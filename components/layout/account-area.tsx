import { Suspense } from "react";

import { AccountMenu, SignInLink } from "@/components/layout/account-menu";
import { getSessionUser } from "@/lib/auth/session";

/**
 * Session-aware header slot. Reading the cookie is dynamic IO, so the
 * resolved menu streams inside Suspense while the header shell renders
 * instantly (Cache Components / partial prerendering).
 */
export function AccountArea() {
  return (
    <Suspense
      fallback={
        <div className="size-9 animate-pulse rounded-md bg-surface-2" aria-hidden="true" />
      }
    >
      <AccountAreaContent />
    </Suspense>
  );
}

async function AccountAreaContent() {
  const user = await getSessionUser();
  if (!user) return <SignInLink />;
  return <AccountMenu name={user.name} email={user.email} isAdmin={user.role === "ADMIN"} />;
}
