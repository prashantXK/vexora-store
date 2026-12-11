import { Check, EyeOff, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { deleteReviewAction, moderateReviewAction } from "@/app/actions/admin";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { requirePermission } from "@/lib/auth/rbac";
import { getAllReviews } from "@/lib/services/reviews";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Admin · Reviews",
  description: "Moderate customer product reviews.",
};

const TABS = [
  { id: "PENDING", label: "Pending" },
  { id: "APPROVED", label: "Approved" },
  { id: "HIDDEN", label: "Hidden" },
  { id: "", label: "All" },
] as const;

interface PageProps {
  searchParams: Promise<{ status?: string }>;
}

export default async function AdminReviewsPage({ searchParams }: PageProps) {
  const { status } = await searchParams;
  const active = status ?? "PENDING";

  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-lg" />}>
      <ReviewsContent status={active} />
    </Suspense>
  );
}

async function ReviewsContent({ status }: { status: string }) {
  await requirePermission("admin:access", "/admin/reviews");
  const reviews = await getAllReviews(status === "" ? undefined : status);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="font-display text-base font-semibold text-fg">Review moderation</h2>
        <p className="mt-1 text-[12px] leading-relaxed text-fg-subtle">
          New and edited reviews start pending. Approving publishes them and
          recomputes the product&apos;s aggregate rating from approved reviews only;
          hiding keeps the text but removes it from the storefront.
        </p>
      </div>

      <nav aria-label="Review status filter" className="flex gap-1.5">
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={t.id === "" ? "/admin/reviews?status=" : `/admin/reviews?status=${t.id}`}
            className={cn(
              "rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors",
              status === t.id
                ? "bg-accent-soft text-accent"
                : "text-fg-muted hover:bg-surface-2 hover:text-fg",
            )}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      <div className="flex flex-col gap-3">
        {reviews.map((r) => (
          <article key={r.id} className="rounded-lg border border-line bg-surface-1 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-fg">
                  {"★".repeat(r.rating)}
                  {"☆".repeat(5 - r.rating)} <span className="ml-2">{r.title}</span>
                </p>
                <p className="mt-1 text-[12px] text-fg-subtle">
                  on{" "}
                  <Link href={`/p/${r.productSlug}`} className="text-accent hover:underline">
                    {r.productName}
                  </Link>{" "}
                  · {r.authorName} ({r.authorEmail}) ·{" "}
                  {r.createdAt.toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {r.verified && <Badge tone="success">Verified purchase</Badge>}
                <Badge tone={r.status === "APPROVED" ? "success" : r.status === "PENDING" ? "accent" : "outline"}>
                  {r.status}
                </Badge>
              </div>
            </div>

            <p className="mt-3 text-[13px] leading-relaxed text-fg-muted">{r.body}</p>

            <div className="mt-3 flex gap-1.5">
              {r.status !== "APPROVED" && (
                <form action={moderateReviewAction}>
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="to" value="APPROVED" />
                  <Button type="submit" variant="secondary" size="sm">
                    <Check className="size-3.5 text-success" aria-hidden="true" /> Approve
                  </Button>
                </form>
              )}
              {r.status !== "HIDDEN" && (
                <form action={moderateReviewAction}>
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="to" value="HIDDEN" />
                  <Button type="submit" variant="ghost" size="sm">
                    <EyeOff className="size-3.5" aria-hidden="true" /> Hide
                  </Button>
                </form>
              )}
              <form action={deleteReviewAction}>
                <input type="hidden" name="id" value={r.id} />
                <Button type="submit" variant="ghost" size="sm" className="text-danger">
                  <Trash2 className="size-3.5" aria-hidden="true" /> Delete
                </Button>
              </form>
            </div>
          </article>
        ))}

        {reviews.length === 0 && (
          <p className="rounded-lg border border-dashed border-line bg-surface-1 px-6 py-10 text-center text-[13px] text-fg-muted">
            {status === "PENDING"
              ? "Nothing awaiting moderation — reviews appear here the moment a customer submits one."
              : "No reviews in this state."}
          </p>
        )}
      </div>
    </div>
  );
}
