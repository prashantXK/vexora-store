/**
 * Auth domain types shared between server actions, services and client
 * components. Mirrors the Phase 4 Prisma models (User/UserProfile/Role).
 */

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  /** Role name: CUSTOMER | ADMIN */
  role: string;
  /** Permission keys granted through the role */
  permissions: string[];
  /** ISO timestamp of account creation */
  createdAt: string;
}

/** Uniform action result for forms rendered with useActionState. */
export interface ActionState {
  error?: string;
  success?: string;
  /** Field the error relates to, when known */
  field?: string;
}
