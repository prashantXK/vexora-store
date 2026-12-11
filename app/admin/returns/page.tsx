import { PackageCheck, Undo2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import {
  approveReturnAction,
  receiveReturnAction,
  refundReturnAction,
  rejectReturnAction,
} from "@/app/actions/returns";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { requirePermission } from "@/lib/auth/rbac";
import { formatINR } from "@/lib/format/currency";
import { listReturns } from "@/lib/services/returns";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Admin · Returns",
  description: "Customer return requests and refunds.",
};

const FILTERS = ["", "REQUESTED", "APPROVED", "RECEIVED", "REFUNDED", "REJECTED"] as const;

interface PageProps {
  searchParams: Promise<{ status?: string }>;
}

export default async function AdminReturnsPage({ searchParams }: PageProps) {
  const { status } = await searchParams;
  const active = status ?? "";

  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-lg" />}>
      <ReturnsContent entity={active} />
    </Suspense>
  );
}

async function ReturnsContent({ entity }: { entity: string }) {
  await requirePermission("admin:access", "/admin/returns");
  const returns = await listReturns(entity === "" ? undefined : entity);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="font-display text-base font-semibold text-fg">Returns queue</h2>
        <p className="mt-1 text-[12px] leading-relaxed text-fg-subtle">
          Approve or reject requests, mark goods received (restocks the shelf,
          movement reason <span className="font-mono">RETURN</span>), then record the refund
          against the original payment. Refunds are recorded stubs until live
          Razorpay refund credentials land — the payment status always reflects
          the cumulative refunds.
        </p>
      </div>

      <nav aria-label="Return status filter" className="flex flex-wrap gap-1.5">
        {FILTERS.map((f) => (
          <Link
            key={f || "all"}
            href={f === "" ? "/admin/returns" : `/admin/returns?status=${f}`}
            className={cn(
              "rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors",
              entity === f ? "bg-accent-soft text-accent" : "text-fg-muted hover:bg-surface-2 hover:text-fg",
            )}
          >
            {f === "" ? "All" : f}
          </Link>
        ))}
      </nav>

      <div className="flex flex-col gap-3">
        {returns.map((ret) => (
          <ReturnCard key={ret.id} ret={ret} />
        ))}
        {returns.length === 0 && (
          <div className="rounded-lg border border-line bg-surface-1 px-4 py-10 text-center">
            <Undo2 className="mx-auto mb-2 size-6 text-fg-subtle" aria-hidden="true" />
            <p className="text-[13px] text-fg-muted">No returns in this view yet.</p>
          </div>
        )}
      </div>
    </div>
  );
}

type ReturnRow = Awaited<ReturnType<typeof listReturns>>[number];

function ReturnCard({ ret }: { ret: ReturnRow }) {
  const returnedValuePaise = ret.items.reduce(
    (sum, ri) => sum + ri.orderItem.unitPricePaise * ri.qty,
    0,
  );

  return (
    <article className="rounded-lg border border-line bg-surface-1 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/admin/orders`}
            className="font-mono text-[13px] font-semibold text-fg hover:text-accent"
          >
            {ret.order.orderNumber}
          </Link>
          <Badge
            tone={ret.status === "REFUNDED" ? "success" : ret.status === "REJECTED" ? "outline" : "accent"}
          >
            {ret.status}
          </Badge>
        </div>
        <p className="text-[12px] text-fg-subtle">
          {ret.user.profile?.name ?? ret.user.email} ·{" "}
          {new Date(ret.createdAt).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
          })}
        </p>
      </div>

      <ul className="mt-3 flex flex-col gap-1.5 text-[13px]">
        {ret.items.map((ri) => (
          <li key={ri.id} className="flex justify-between gap-3 rounded-md bg-surface-2 px-3 py-2">
            <span className="truncate text-fg">
              {ri.orderItem.nameSnapshot}
              {ri.orderItem.variantNameSnapshot && (
                <span className="text-fg-subtle"> · {ri.orderItem.variantNameSnapshot}</span>
              )}
            </span>
            <span className="font-mono text-[12px] text-fg-muted">
              × {ri.qty} · {formatINR((ri.orderItem.unitPricePaise * ri.qty) / 100)}
            </span>
          </li>
        ))}
      </ul>

      <p className="mt-3 text-[12px] text-fg-muted">
        Reason: <span className="font-medium text-fg">{ret.reason.replace(/_/g, " ")}</span>
        {ret.detail && <span className="text-fg-subtle"> — “{ret.detail}”</span>}
      </p>
      {ret.adminNote && (
        <p className="mt-2 text-[12px] text-fg-subtle">Note: {ret.adminNote}</p>
      )}

      {/* Transitions */}
      <div className="mt-4 flex flex-wrap items-end gap-2 border-t border-line pt-4">
        {ret.status === "REQUESTED" && (
          <>
            <form action={approveReturnAction}>
              <input type="hidden" name="returnId" value={ret.id} />
              <button
                type="submit"
                className="flex items-center gap-1.5 rounded-md bg-accent px-3 py-2 text-[13px] font-medium text-accent-fg transition-opacity hover:opacity-90"
              >
                <PackageCheck className="size-4" aria-hidden="true" /> Approve
              </button>
            </form>
            <form action={rejectReturnAction} className="flex items-end gap-2">
              <input type="hidden" name="returnId" value={ret.id} />
              <label className="flex flex-col gap-1 text-[11px] uppercase tracking-[0.14em] text-fg-subtle">
                Rejection note
                <input
                  name="adminNote"
                  required
                  minLength={4}
                  maxLength={400}
                  placeholder="Shared with the customer"
                  className="w-56 rounded-md border border-line bg-surface-1 px-2.5 py-1.5 text-[13px] text-fg"
                />
              </label>
              <button
                type="submit"
                className="rounded-md border border-danger/40 px-3 py-2 text-[13px] font-medium text-danger transition-colors hover:bg-danger/10"
              >
                Reject
              </button>
            </form>
          </>
        )}
        {ret.status === "APPROVED" && (
          <form action={receiveReturnAction}>
            <input type="hidden" name="returnId" value={ret.id} />
            <button
              type="submit"
              className="flex items-center gap-1.5 rounded-md bg-accent px-3 py-2 text-[13px] font-medium text-accent-fg transition-opacity hover:opacity-90"
            >
              <PackageCheck className="size-4" aria-hidden="true" /> Mark received (restock)
            </button>
          </form>
        )}
        {ret.status === "RECEIVED" && (
          <form action={refundReturnAction} className="flex items-end gap-2">
            <input type="hidden" name="returnId" value={ret.id} />
            <label className="flex flex-col gap-1 text-[11px] uppercase tracking-[0.14em] text-fg-subtle">
              Refund (₹) — returned value {formatINR(returnedValuePaise / 100)}
              <input
                name="amountRupees"
                type="number"
                step="0.01"
                min="0.01"
                required
                defaultValue={(returnedValuePaise / 100).toFixed(2)}
                className="w-32 rounded-md border border-line bg-surface-1 px-2.5 py-1.5 font-mono text-[13px] text-fg"
              />
            </label>
            <label className="flex flex-col gap-1 text-[11px] uppercase tracking-[0.14em] text-fg-subtle">
              Note (optional)
              <input
                name="note"
                maxLength={200}
                placeholder="e.g. Razorpay refund id"
                className="w-56 rounded-md border border-line bg-surface-1 px-2.5 py-1.5 text-[13px] text-fg"
              />
            </label>
            <button
              type="submit"
              className="rounded-md bg-success px-3 py-2 text-[13px] font-medium text-accent-fg transition-opacity hover:opacity-90"
            >
              Record refund
            </button>
          </form>
        )}
        {ret.refunds.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {ret.refunds.map((r) => (
              <span
                key={r.id}
                className="rounded-md border border-success/30 bg-success/10 px-3 py-2 text-[12px] font-medium text-success"
              >
                Refunded {formatINR(r.amountPaise / 100)} · {r.status.replace(/_/g, " ").toLowerCase()}
                {r.note ? ` · ${r.note}` : ""}
              </span>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
