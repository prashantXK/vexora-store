"use server";

/**
 * Return actions (Phase 9). Customer actions re-assert ownership through
 * the services layer (every query is user-scoped); admin transitions
 * re-assert admin:access per call — the /admin layout guard is never
 * trusted alone. Every admin transition lands in the audit trail.
 */

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import type { ActionState } from "@/types/auth";
import { getSessionUser } from "@/lib/auth/session";
import { assertPermission } from "@/lib/auth/rbac";
import { logAudit } from "@/lib/services/audit";
import { prisma } from "@/lib/db/prisma";
import {
  ReturnError,
  RETURN_REASONS,
  approveReturn,
  cancelOwnReturn,
  createReturnRequest,
  markReturnReceived,
  recordReturnRefund,
  rejectReturn,
} from "@/lib/services/returns";

const requestSchema = z.object({
  orderId: z.string().min(1),
  reason: z.enum(RETURN_REASONS),
  detail: z.string().trim().max(500).optional(),
  items: z
    .array(z.object({ orderItemId: z.string().min(1), qty: z.coerce.number().int().min(0) }))
    .min(1),
});

export async function requestReturnAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Please sign in to request a return." };

  // Hidden inputs carry the per-item maxima — qty fields are named per item.
  const orderItems = await prisma.orderItem.findMany({
    where: { order: { id: String(formData.get("orderId") ?? ""), userId: user.id } },
    select: { id: true, qty: true },
  });

  const items = orderItems.map((item) => ({
    orderItemId: item.id,
    qty: Math.min(item.qty, Math.max(0, Number(formData.get(`qty-${item.id}`) ?? 0))),
  }));

  const parsed = requestSchema.safeParse({
    orderId: formData.get("orderId") ?? "",
    reason: formData.get("reason") ?? "",
    detail: formData.get("detail") ?? undefined,
    items,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid return request." };
  }

  try {
    const created = await createReturnRequest({
      userId: user.id,
      orderId: parsed.data.orderId,
      reason: parsed.data.reason,
      detail: parsed.data.detail,
      items: parsed.data.items,
    });
    revalidatePath(`/orders/${parsed.data.orderId}`);
    revalidatePath("/admin/returns");
    return {
      success: `Return requested for ${created.orderNumber} — the store team will review it shortly.`,
    };
  } catch (error) {
    return {
      error:
        error instanceof ReturnError ? error.message : "The return request could not be created.",
    };
  }
}

export async function cancelReturnAction(formData: FormData): Promise<void> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const returnId = z.string().min(1).parse(formData.get("returnId"));
  const orderId = z.string().min(1).parse(formData.get("orderId"));

  // Ownership: the updateMany scope means a foreign returnId is a no-op.
  await cancelOwnReturn(user.id, returnId);
  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/admin/returns");
}

// ── Admin transitions ───────────────────────────────────────────────────

async function guardAdmin() {
  const user = await getSessionUser();
  return assertPermission(user, "admin:access");
}

export async function approveReturnAction(formData: FormData): Promise<void> {
  const admin = await guardAdmin();
  const returnId = z.string().min(1).parse(formData.get("returnId"));
  await approveReturn(returnId);
  await logAudit(admin.id, "return.approve", "return", returnId);
  revalidatePath("/admin/returns");
}

export async function rejectReturnAction(formData: FormData): Promise<void> {
  const admin = await guardAdmin();
  const returnId = z.string().min(1).parse(formData.get("returnId"));
  const adminNote = z.string().trim().min(4, "Write a short note for the customer.").max(400)
    .parse(formData.get("adminNote") ?? "");
  await rejectReturn(returnId, adminNote);
  await logAudit(admin.id, "return.reject", "return", returnId, { adminNote });
  revalidatePath("/admin/returns");
}

export async function receiveReturnAction(formData: FormData): Promise<void> {
  const admin = await guardAdmin();
  const returnId = z.string().min(1).parse(formData.get("returnId"));
  await markReturnReceived(returnId);
  await logAudit(admin.id, "return.receive", "return", returnId);
  revalidatePath("/admin/returns");
  revalidateTag("catalog", "max");
}

export async function refundReturnAction(formData: FormData): Promise<void> {
  const admin = await guardAdmin();
  const returnId = z.string().min(1).parse(formData.get("returnId"));
  const rupees = z.coerce.number().positive("Enter the refund amount in rupees.")
    .parse(formData.get("amountRupees"));
  const note = z.string().trim().max(200).optional().parse(formData.get("note") ?? "") ?? undefined;

  await recordReturnRefund(returnId, Math.round(rupees * 100), note);
  await logAudit(admin.id, "return.refund", "return", returnId, { amountPaise: Math.round(rupees * 100) });
  revalidatePath("/admin/returns");
}
