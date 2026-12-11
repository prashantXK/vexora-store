/**
 * RBAC helpers. Roles and permissions are database rows (Phase 4 schema);
 * these helpers are the only way server code interprets them.
 */

import { redirect } from "next/navigation";

import { getSessionUser } from "@/lib/auth/session";
import type { SessionUser } from "@/types/auth";

/** Only allow same-site relative redirect targets ("/c/x", not "//evil"). */
export function safeRelativePath(value: string | undefined | null, fallback = "/"): string {
  if (value && value.startsWith("/") && !value.startsWith("//") && !value.includes("://")) {
    return value;
  }
  return fallback;
}

/** Server-component guard: redirects to /login?next=<path> when signed out. */
export async function requireUser(nextPath: string): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }
  return user;
}

/** Permission check for actions and admin surfaces. */
export function hasPermission(user: SessionUser | null, permission: string): boolean {
  return user?.permissions.includes(permission) ?? false;
}

/**
 * Server-component guard for the admin area: signed-out users go to the
 * login redirect; signed-in users without the permission land on the
 * /restricted page (403 semantics — no admin surface renders).
 */
export async function requirePermission(permission: string, nextPath: string): Promise<SessionUser> {
  const user = await requireUser(nextPath);
  if (!hasPermission(user, permission)) {
    redirect("/restricted");
  }
  return user;
}

/** Action-side check — throws instead of redirecting (actions can't render 403s). */
export function assertPermission(user: SessionUser | null, permission: string): SessionUser {
  if (!user || !hasPermission(user, permission)) {
    throw new Error("FORBIDDEN");
  }
  return user;
}
