"use client";

import { useActionState } from "react";

import { assignRoleAction } from "@/app/actions/admin";

/** Role selector per user row — submits on change via a submit button (no-JS safe). */
export function RoleAssignForm({
  userId,
  roles,
  currentRoleId,
  disabled,
}: {
  userId: string;
  roles: { id: string; name: string }[];
  currentRoleId: string;
  disabled?: boolean;
}) {
  const [state, formAction, pending] = useActionState(assignRoleAction, {});

  return (
    <form action={formAction} className="flex flex-col items-end gap-1">
      <input type="hidden" name="userId" value={userId} />
      <div className="flex items-center gap-1.5">
        <select
          name="roleId"
          defaultValue={currentRoleId}
          disabled={disabled}
          aria-label="Role"
          className="h-8 rounded-md border border-line bg-surface-1 px-2 text-[12px] text-fg focus:border-accent focus:outline-none disabled:opacity-50"
        >
          {roles.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={pending || disabled}
          className="rounded-md border border-line px-2.5 py-1 text-[12px] font-medium text-fg-muted transition-colors hover:border-accent hover:text-accent disabled:opacity-50"
        >
          {pending ? "…" : "Set"}
        </button>
      </div>
      {state.error && <p className="text-[11px] text-danger">{state.error}</p>}
      {state.success && <p className="text-[11px] text-success">{state.success}</p>}
    </form>
  );
}
