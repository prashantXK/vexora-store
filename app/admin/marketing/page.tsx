import { Power, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import {
  deleteBannerAction,
  deleteCouponAction,
  toggleBannerAction,
  toggleCouponAction,
} from "@/app/actions/admin";
import { BannerForm } from "@/components/admin/banner-form";
import { CouponForm } from "@/components/admin/coupon-form";
import { Skeleton } from "@/components/ui/skeleton";
import { Suspense } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requirePermission } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db/prisma";

export const metadata: Metadata = {
  title: "Admin · Marketing",
  description: "Announcement banners, campaigns and coupons.",
};

export default function AdminMarketingPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-lg" />}>
      <MarketingContent />
    </Suspense>
  );
}

async function MarketingContent() {
  await requirePermission("admin:access", "/admin/marketing");

  const [banners, coupons] = await Promise.all([
    prisma.banner.findMany({
      where: { slot: "ANNOUNCEMENT" },
      orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
    }),
    prisma.coupon.findMany({
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-lg border border-line bg-surface-1 p-5">
        <h2 className="font-display text-base font-semibold text-fg">New announcement banner</h2>
        <p className="mt-1 text-[12px] text-fg-subtle">
          Active banners lead the announcement strip above the header (highest
          priority first), ahead of the seasonal campaign message. Changes go
          live instantly.
        </p>
        <div className="mt-4">
          <BannerForm />
        </div>
      </section>

      <section className="overflow-x-auto rounded-lg border border-line bg-surface-1">
        <table className="w-full min-w-[640px] text-[13px]">
          <thead>
            <tr className="border-b border-line text-left text-[11px] uppercase tracking-[0.1em] text-fg-subtle">
              <th className="px-4 py-3 font-medium">Message</th>
              <th className="px-4 py-3 font-medium">Tone / priority</th>
              <th className="px-4 py-3 font-medium">State</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {banners.map((b) => (
              <tr key={b.id} className="border-b border-line/60 last:border-0">
                <td className="px-4 py-3">
                  <p className="font-medium text-fg">{b.message}</p>
                  {b.href && <p className="font-mono text-[11px] text-accent">{b.href}</p>}
                </td>
                <td className="px-4 py-3 text-fg-muted">
                  {b.tone} · P{b.priority}
                </td>
                <td className="px-4 py-3">
                  <Badge tone={b.active ? "success" : "outline"}>{b.active ? "Live" : "Off"}</Badge>
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1.5">
                    <form action={toggleBannerAction}>
                      <input type="hidden" name="id" value={b.id} />
                      <Button type="submit" variant="ghost" size="sm">
                        <Power className="size-3.5" aria-hidden="true" />
                        {b.active ? "Pause" : "Resume"}
                      </Button>
                    </form>
                    <form action={deleteBannerAction}>
                      <input type="hidden" name="id" value={b.id} />
                      <Button type="submit" variant="ghost" size="sm" className="text-danger">
                        <Trash2 className="size-3.5" aria-hidden="true" /> Delete
                      </Button>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
            {banners.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-fg-muted">
                  No banners yet — the strip falls back to the configured site messages.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      {/* ── Coupons (Phase 7) ── */}
      <section className="rounded-lg border border-line bg-surface-1 p-5">
        <h2 className="font-display text-base font-semibold text-fg">Create a coupon</h2>
        <p className="mt-1 text-[12px] leading-relaxed text-fg-subtle">
          Codes are validated server-side against the net subtotal (after
          bundle discounts): expiry, global max-uses and per-account limits.
          Usage is recorded only on verified payment — unpaid drafts never
          consume a use. Label sample codes as such in the description.
        </p>
        <CouponForm />
      </section>

      <section className="overflow-x-auto rounded-lg border border-line bg-surface-1">
        <table className="w-full min-w-[760px] text-[13px]">
          <thead>
            <tr className="border-b border-line text-left text-[11px] uppercase tracking-[0.1em] text-fg-subtle">
              <th className="px-4 py-3 font-medium">Code</th>
              <th className="px-4 py-3 font-medium">Discount</th>
              <th className="px-4 py-3 font-medium">Rules</th>
              <th className="px-4 py-3 font-medium">Usage</th>
              <th className="px-4 py-3 font-medium">State</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {coupons.map((c) => (
              <tr key={c.id} className="border-b border-line/60 last:border-0">
                <td className="px-4 py-3">
                  <p className="font-mono font-semibold text-fg">{c.code}</p>
                  {c.description && (
                    <p className="mt-0.5 max-w-56 truncate text-[11px] text-fg-subtle">{c.description}</p>
                  )}
                </td>
                <td className="px-4 py-3 text-fg-muted">
                  {c.kind === "PERCENT"
                    ? `${c.value}%${c.maxPaise ? ` (max ₹${(c.maxPaise / 100).toLocaleString("en-IN")})` : ""}`
                    : `₹${(c.value / 100).toLocaleString("en-IN")} flat`}
                </td>
                <td className="px-4 py-3 text-[12px] text-fg-muted">
                  min ₹{(c.minPaise / 100).toLocaleString("en-IN")}
                  {c.maxUses !== null && ` · max ${c.maxUses} uses`}
                  {c.perUserLimit > 0 && ` · ${c.perUserLimit}/account`}
                  {c.expiresAt && ` · exp ${c.expiresAt.toLocaleDateString("en-IN")}`}
                </td>
                <td className="px-4 py-3 font-mono text-[12px] text-fg-muted">
                  {c.usedCount}
                  {c.maxUses !== null ? ` / ${c.maxUses}` : ""}
                </td>
                <td className="px-4 py-3">
                  <Badge tone={c.active ? "success" : "outline"}>{c.active ? "Live" : "Off"}</Badge>
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1.5">
                    <form action={toggleCouponAction}>
                      <input type="hidden" name="id" value={c.id} />
                      <Button type="submit" variant="ghost" size="sm">
                        <Power className="size-3.5" aria-hidden="true" />
                        {c.active ? "Pause" : "Resume"}
                      </Button>
                    </form>
                    <form action={deleteCouponAction}>
                      <input type="hidden" name="id" value={c.id} />
                      <Button type="submit" variant="ghost" size="sm" className="text-danger">
                        <Trash2 className="size-3.5" aria-hidden="true" />
                        {c.usedCount > 0 ? "Retire" : "Delete"}
                      </Button>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
            {coupons.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-fg-muted">
                  No coupons yet — create one above and it is usable at checkout immediately.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      <p className="text-[12px] text-fg-subtle">
        Bundles are managed separately under{" "}
        <Link href="/admin/bundles" className="text-accent hover:underline">
          Admin → Bundles
        </Link>
        ; review moderation lives under{" "}
        <Link href="/admin/reviews" className="text-accent hover:underline">
          Admin → Reviews
        </Link>
        .
      </p>
    </div>
  );
}
