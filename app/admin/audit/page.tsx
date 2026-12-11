import { ScrollText } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { requirePermission } from "@/lib/auth/rbac";
import { getAuditLogs } from "@/lib/services/audit";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Admin · Audit trail",
  description: "Append-only record of admin mutations.",
};

const ENTITIES = ["", "product", "order", "inventory", "coupon", "bundle", "review", "banner", "role", "appearance"] as const;

interface PageProps {
  searchParams: Promise<{ entity?: string }>;
}

export default async function AdminAuditPage({ searchParams }: PageProps) {
  const { entity } = await searchParams;
  const active = entity ?? "";

  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-lg" />}>
      <AuditContent entity={active} />
    </Suspense>
  );
}

async function AuditContent({ entity }: { entity: string }) {
  await requirePermission("admin:access", "/admin/audit");
  const logs = await getAuditLogs(entity === "" ? undefined : entity);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="font-display text-base font-semibold text-fg">Audit trail</h2>
        <p className="mt-1 text-[12px] leading-relaxed text-fg-subtle">
          Append-only — every admin mutation lands here with its actor and a
          compact detail snapshot. There is no edit or delete surface by
          design; the trail is the tamper-evidence.
        </p>
      </div>

      <nav aria-label="Audit entity filter" className="flex flex-wrap gap-1.5">
        {ENTITIES.map((e) => (
          <Link
            key={e || "all"}
            href={e === "" ? "/admin/audit" : `/admin/audit?entity=${e}`}
            className={cn(
              "rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors",
              entity === e ? "bg-accent-soft text-accent" : "text-fg-muted hover:bg-surface-2 hover:text-fg",
            )}
          >
            {e === "" ? "All" : e}
          </Link>
        ))}
      </nav>

      <div className="overflow-x-auto rounded-lg border border-line bg-surface-1">
        <table className="w-full min-w-[720px] text-[13px]">
          <thead>
            <tr className="border-b border-line text-left text-[11px] uppercase tracking-[0.1em] text-fg-subtle">
              <th className="px-4 py-3 font-medium">When</th>
              <th className="px-4 py-3 font-medium">Actor</th>
              <th className="px-4 py-3 font-medium">Action</th>
              <th className="px-4 py-3 font-medium">Detail</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((l) => (
              <tr key={l.id} className="border-b border-line/60 last:border-0 align-top">
                <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] text-fg-muted">
                  {l.createdAt.toLocaleString("en-IN", {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </td>
                <td className="px-4 py-3 text-fg-muted">
                  {l.actor.profile?.name ?? l.actor.email}
                </td>
                <td className="px-4 py-3">
                  <Badge tone={l.action.endsWith(".delete") || l.action.endsWith(".retire") ? "outline" : "accent"}>
                    {l.action}
                  </Badge>
                </td>
                <td className="px-4 py-3">
                  <code className="break-all text-[11px] leading-snug text-fg-muted">
                    {l.detail ?? l.entityId ?? "—"}
                  </code>
                </td>
              </tr>
            ))}
            {logs.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-fg-muted">
                  <ScrollText className="mx-auto mb-2 size-6 text-fg-subtle" aria-hidden="true" />
                  No audit entries in this view yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
