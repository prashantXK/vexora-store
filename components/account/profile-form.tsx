"use client";

import { CheckCircle2, Loader2 } from "lucide-react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import { updateProfileAction } from "@/app/actions/account";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ActionState } from "@/types/auth";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="secondary" disabled={pending}>
      {pending ? (
        <>
          <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Saving…
        </>
      ) : (
        "Save changes"
      )}
    </Button>
  );
}

export function ProfileForm({ name, phone }: { name: string; phone: string | null }) {
  const [state, formAction] = useActionState<ActionState, FormData>(updateProfileAction, {});

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {state.error && (
        <p className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-[13px] text-danger">
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="flex items-center gap-2 rounded-md border border-success/30 bg-success/10 px-3 py-2 text-[13px] text-success">
          <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
          {state.success}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="profile-name" className="text-[13px] font-medium text-fg-muted">
            Name
          </label>
          <Input id="profile-name" name="name" defaultValue={name} required minLength={2} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="profile-phone" className="text-[13px] font-medium text-fg-muted">
            Mobile (optional)
          </label>
          <Input
            id="profile-phone"
            name="phone"
            type="tel"
            inputMode="tel"
            placeholder="98765 43210"
            defaultValue={phone ?? ""}
          />
        </div>
      </div>
      <div>
        <SubmitButton />
      </div>
    </form>
  );
}
