/**
 * Audit service (Phase 8): one row per admin mutation. Writes are
 * best-effort by design — an audit insert failure logs loudly and lets
 * the mutation proceed, because losing a stock adjustment to an audit
 * outage would be worse than losing the trail entry. The trail itself is
 * append-only: there is deliberately no edit or delete surface.
 */

import { prisma } from "@/lib/db/prisma";

export type AuditEntity =
  | "product"
  | "return"
  | "order"
  | "shipment"
  | "inventory"
  | "banner"
  | "appearance"
  | "role"
  | "coupon"
  | "bundle"
  | "review";

export async function logAudit(
  actorId: string,
  action: string,
  entity: AuditEntity,
  entityId?: string,
  detail?: Record<string, unknown>,
): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorId,
        action,
        entity,
        entityId: entityId ?? null,
        detail: detail ? JSON.stringify(detail) : null,
      },
    });
  } catch (error) {
    console.error(`[audit] FAILED to record ${action} by ${actorId}:`, error);
  }
}

/** Admin trail view — newest first, optional entity filter. */
export async function getAuditLogs(entity?: string, take = 120) {
  return prisma.auditLog.findMany({
    where: entity ? { entity } : undefined,
    orderBy: { createdAt: "desc" },
    take,
    include: { actor: { select: { email: true, profile: { select: { name: true } } } } },
  });
}
