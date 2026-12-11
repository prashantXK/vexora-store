"use server";

/**
 * Account actions — profile update and address book CRUD. Every action
 * re-reads the session server-side; ownership is enforced per row, and
 * default-address swaps run in a transaction.
 */

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import type { ActionState } from "@/types/auth";

const profileSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name (2+ characters).").max(80),
  phone: z
    .string()
    .trim()
    .regex(/^(\+91[\s-]?|[0-9]{0,2}[\s-]?)?[6-9]\d{9}$/, "Enter a valid Indian mobile number.")
    .or(z.literal(""))
    .optional(),
});

const INDIA_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
  "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir",
  "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur",
  "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim",
  "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand",
  "West Bengal",
] as const;

const addressSchema = z.object({
  label: z.enum(["Home", "Work", "Other"]),
  fullName: z.string().trim().min(2, "Enter the recipient name.").max(80),
  phone: z
    .string()
    .trim()
    .regex(/^(\+91[\s-]?|[0-9]{0,2}[\s-]?)?[6-9]\d{9}$/, "Enter a valid Indian mobile number."),
  line1: z.string().trim().min(4, "Enter the house / street address.").max(120),
  line2: z.string().trim().max(120).optional(),
  city: z.string().trim().min(2, "Enter the city.").max(60),
  state: z.enum(INDIA_STATES, { message: "Select the state." }),
  pincode: z.string().trim().regex(/^[1-9]\d{5}$/, "Enter a valid 6-digit PIN code."),
  isDefault: z.enum(["on", ""]).optional(),
});

function firstError(error: z.ZodError): ActionState {
  const issue = error.issues[0];
  return { error: issue.message, field: String(issue.path[0] ?? "") };
}

export async function updateProfileAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Please sign in first." };

  const parsed = profileSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return firstError(parsed.error);
  const { name, phone } = parsed.data;

  await prisma.userProfile.upsert({
    where: { userId: user.id },
    update: { name, phone: phone ? phone.replace(/[\s-]/g, "") : null },
    create: { userId: user.id, name, phone: phone ? phone.replace(/[\s-]/g, "") : null },
  });

  revalidatePath("/account");
  return { success: "Profile saved." };
}

export async function saveAddressAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Please sign in first." };

  const parsed = addressSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return firstError(parsed.error);
  const data = parsed.data;

  const idRaw = String(formData.get("id") ?? "");
  const makeDefault = data.isDefault === "on";

  if (idRaw) {
    const address = await prisma.address.findUnique({ where: { id: idRaw } });
    if (!address || address.userId !== user.id) {
      return { error: "That address could not be found." };
    }
    await prisma.$transaction(async (tx) => {
      if (makeDefault) {
        await tx.address.updateMany({
          where: { userId: user.id, isDefault: true, id: { not: idRaw } },
          data: { isDefault: false },
        });
      }
      await tx.address.update({
        where: { id: idRaw },
        data: {
          label: data.label,
          fullName: data.fullName,
          phone: data.phone.replace(/[\s-]/g, ""),
          line1: data.line1,
          line2: data.line2 || null,
          city: data.city,
          state: data.state,
          pincode: data.pincode,
          isDefault: makeDefault,
        },
      });
    });
  } else {
    const count = await prisma.address.count({ where: { userId: user.id } });
    await prisma.$transaction(async (tx) => {
      if (makeDefault || count === 0) {
        await tx.address.updateMany({
          where: { userId: user.id, isDefault: true },
          data: { isDefault: false },
        });
      }
      await tx.address.create({
        data: {
          userId: user.id,
          label: data.label,
          fullName: data.fullName,
          phone: data.phone.replace(/[\s-]/g, ""),
          line1: data.line1,
          line2: data.line2 || null,
          city: data.city,
          state: data.state,
          pincode: data.pincode,
          isDefault: makeDefault || count === 0,
        },
      });
    });
  }

  revalidatePath("/account/addresses");
  revalidatePath("/account");
  revalidatePath("/checkout");
  return { success: idRaw ? "Address updated." : "Address added." };
}

export async function deleteAddressAction(formData: FormData): Promise<void> {
  const user = await getSessionUser();
  if (!user) return;

  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const address = await prisma.address.findUnique({ where: { id } });
  if (!address || address.userId !== user.id) return;

  await prisma.address.delete({ where: { id } });
  revalidatePath("/account/addresses");
}

export async function setDefaultAddressAction(formData: FormData): Promise<void> {
  const user = await getSessionUser();
  if (!user) return;

  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const address = await prisma.address.findUnique({ where: { id } });
  if (!address || address.userId !== user.id) return;

  await prisma.$transaction([
    prisma.address.updateMany({
      where: { userId: user.id, isDefault: true },
      data: { isDefault: false },
    }),
    prisma.address.update({ where: { id }, data: { isDefault: true } }),
  ]);
  revalidatePath("/account/addresses");
}
