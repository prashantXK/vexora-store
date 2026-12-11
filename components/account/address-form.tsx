"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { useFormStatus } from "react-dom";

import { saveAddressAction } from "@/app/actions/account";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ActionState } from "@/types/auth";

export interface AddressDefaults {
  id?: string;
  label?: string;
  fullName?: string;
  phone?: string;
  line1?: string;
  line2?: string;
  city?: string;
  state?: string;
  pincode?: string;
  isDefault?: boolean;
}

const INDIA_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
  "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir",
  "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur",
  "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim",
  "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand",
  "West Bengal",
] as const;

function SubmitButton({ editMode }: { editMode: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? (
        <>
          <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Saving…
        </>
      ) : editMode ? (
        "Update address"
      ) : (
        "Add address"
      )}
    </Button>
  );
}

/** Address book form — add or edit (?edit=<id>) with server-side validation. */
export function AddressForm({
  defaults = {},
  editMode = false,
  onSaved,
}: {
  defaults?: AddressDefaults;
  editMode?: boolean;
  /** Called after a successful save (e.g. close the inline form). */
  onSaved?: () => void;
}) {
  const router = useRouter();
  const [state, formAction] = useActionState<ActionState, FormData>(saveAddressAction, {});

  // After a successful edit, leave ?edit= mode so the list is the focus again.
  useEffect(() => {
    if (state.success && editMode) {
      router.replace("/account/addresses");
    }
    if (state.success) {
      onSaved?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.success, editMode, router]);

  return (
    <form action={formAction} className="flex flex-col gap-4" key={defaults.id ?? "new"}>
      {defaults.id && <input type="hidden" name="id" value={defaults.id} />}
      {state.error && (
        <p className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-[13px] text-danger">
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="rounded-md border border-success/30 bg-success/10 px-3 py-2 text-[13px] text-success">
          {state.success}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="addr-label" className="text-[13px] font-medium text-fg-muted">
            Label
          </label>
          <select
            id="addr-label"
            name="label"
            defaultValue={defaults.label ?? "Home"}
            className="h-10 w-full rounded-md border border-line bg-surface-1 px-3 text-sm text-fg focus-visible:outline-2 focus-visible:outline-accent"
          >
            <option>Home</option>
            <option>Work</option>
            <option>Other</option>
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="addr-fullname" className="text-[13px] font-medium text-fg-muted">
            Recipient name
          </label>
          <Input id="addr-fullname" name="fullName" defaultValue={defaults.fullName} required />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="addr-phone" className="text-[13px] font-medium text-fg-muted">
          Mobile number
        </label>
        <Input
          id="addr-phone"
          name="phone"
          type="tel"
          inputMode="tel"
          placeholder="98765 43210"
          defaultValue={defaults.phone}
          required
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="addr-line1" className="text-[13px] font-medium text-fg-muted">
          House no. / street
        </label>
        <Input id="addr-line1" name="line1" defaultValue={defaults.line1} required />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="addr-line2" className="text-[13px] font-medium text-fg-muted">
          Landmark / area <span className="font-normal text-fg-subtle">(optional)</span>
        </label>
        <Input id="addr-line2" name="line2" defaultValue={defaults.line2} />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="addr-city" className="text-[13px] font-medium text-fg-muted">
            City
          </label>
          <Input id="addr-city" name="city" defaultValue={defaults.city} required />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="addr-state" className="text-[13px] font-medium text-fg-muted">
            State
          </label>
          <select
            id="addr-state"
            name="state"
            defaultValue={defaults.state ?? "Maharashtra"}
            className="h-10 w-full rounded-md border border-line bg-surface-1 px-3 text-sm text-fg focus-visible:outline-2 focus-visible:outline-accent"
          >
            {INDIA_STATES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="addr-pincode" className="text-[13px] font-medium text-fg-muted">
            PIN code
          </label>
          <Input
            id="addr-pincode"
            name="pincode"
            inputMode="numeric"
            pattern="[1-9][0-9]{5}"
            maxLength={6}
            defaultValue={defaults.pincode}
            required
          />
        </div>
      </div>

      <label className="flex items-center gap-2.5 text-[13px] text-fg-muted">
        <input
          type="checkbox"
          name="isDefault"
          defaultChecked={defaults.isDefault}
          className="size-4 rounded border-line accent-[var(--accent)]"
        />
        Use as my default address
      </label>

      <div>
        <SubmitButton editMode={editMode} />
      </div>
    </form>
  );
}
