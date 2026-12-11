"use client";

import { Loader2, Star } from "lucide-react";
import { useActionState } from "react";

import { saveReviewAction } from "@/app/actions/community";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface ExistingReview {
  rating: number;
  title: string;
  body: string;
  status: string;
}

/**
 * Write/edit a review. One review per user per product — editing keeps
 * that invariant and re-enters moderation (PENDING), which the form says
 * out loud. No fabricated defaults: the rating starts unset.
 */
export function ReviewForm({
  productId,
  existing,
}: {
  productId: string;
  existing: ExistingReview | null;
}) {
  const [state, formAction, pending] = useActionState(saveReviewAction, {});

  return (
    <form action={formAction} className="mt-4 flex flex-col gap-3">
      <input type="hidden" name="productId" value={productId} />

      <fieldset className="flex items-center gap-1.5">
        <legend className="sr-only">Rating</legend>
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="cursor-pointer" title={`${n} of 5`}>
            <input
              type="radio"
              name="rating"
              value={n}
              defaultChecked={existing?.rating === n}
              required
              className="peer sr-only"
            />
            <Star
              aria-hidden="true"
              className={cn(
                "size-6 text-fg-subtle transition-colors peer-checked:fill-accent peer-checked:text-accent hover:fill-accent/40",
              )}
            />
          </label>
        ))}
        <span className="ml-2 font-mono text-[10px] uppercase tracking-[0.14em] text-fg-subtle">
          {existing ? "Your rating — click to change" : "Tap to rate"}
        </span>
      </fieldset>

      <Input
        name="title"
        defaultValue={existing?.title ?? ""}
        placeholder="Headline — e.g. Great pad, mediocre software"
        aria-label="Review title"
        maxLength={80}
        required
      />
      <textarea
        name="body"
        defaultValue={existing?.body ?? ""}
        placeholder="What worked, what didn't, who it's for. Reviews from real accounts only."
        aria-label="Review body"
        rows={4}
        maxLength={1500}
        required
        className="w-full rounded-md border border-line bg-surface-1 px-3 py-2 text-[13px] text-fg placeholder:text-fg-subtle focus-visible:outline-2 focus-visible:outline-accent"
      />

      {state.error && (
        <p className="text-[12px] text-danger" role="alert">
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="text-[12px] text-success" role="status">
          {state.success}
        </p>
      )}

      <div className="flex items-center gap-3">
        <Button type="submit" size="sm" disabled={pending}>
          {pending && <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />}
          {existing ? "Update review" : "Submit review"}
        </Button>
        <p className="text-[11px] leading-snug text-fg-subtle">
          Every review enters moderation before it shows publicly —
          {existing?.status === "PENDING" ? " your current one is awaiting approval." : " nothing is auto-published."}
        </p>
      </div>
    </form>
  );
}
