"use client";

import { Loader2, Plus } from "lucide-react";
import { useActionState } from "react";

import { createBannerAction } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** Create form for announcement-strip banners (message, optional href, tone, priority). */
export function BannerForm() {
  const [state, formAction, pending] = useActionState(createBannerAction, {});

  return (
    <form action={formAction} className="flex flex-col gap-3">
      {state.error && <p className="text-[13px] text-danger">{state.error}</p>}
      {state.success && <p className="text-[13px] text-success">{state.success}</p>}
      <div className="grid gap-3 sm:grid-cols-[1fr_200px]">
        <label className="flex flex-col gap-1.5">
          <span className="text-[12px] font-medium text-fg-muted">Message</span>
          <Input name="message" required minLength={4} maxLength={140} placeholder="Free shipping over ₹2,999" />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-[12px] font-medium text-fg-muted">Link (optional, relative)</span>
          <Input name="href" placeholder="/c/pre-orders" />
        </label>
      </div>
      <div className="grid gap-3 sm:grid-cols-[160px_120px_auto] sm:items-end">
        <label className="flex flex-col gap-1.5">
          <span className="text-[12px] font-medium text-fg-muted">Tone</span>
          <select
            name="tone"
            defaultValue="accent"
            className="h-10 rounded-md border border-line bg-surface-1 px-3 text-[13px] text-fg focus:border-accent focus:outline-none"
          >
            <option value="neutral">Neutral</option>
            <option value="accent">Accent</option>
            <option value="success">Success</option>
          </select>
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-[12px] font-medium text-fg-muted">Priority</span>
          <Input type="number" name="priority" min={0} max={100} defaultValue={0} />
        </label>
        <Button type="submit" disabled={pending}>
          {pending ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <>
              <Plus className="size-4" aria-hidden="true" /> Add banner
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
