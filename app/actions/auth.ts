"use server";

/**
 * Auth actions — register / login / logout. Validation is zod; errors
 * return field-level messages through useActionState, sessions are
 * created only after a bcrypt verify. redirect() is always called
 * outside try/catch so Next's redirect control flow is never swallowed.
 */

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { safeRelativePath } from "@/lib/auth/rbac";
import { createSession, destroySession, purgeExpiredSessions } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { clientIpFrom, rateLimit } from "@/lib/security/rate-limit";
import type { ActionState } from "@/types/auth";

const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Please enter your name (2+ characters).").max(80),
    email: z.email("Enter a valid email address.").transform((v) => v.toLowerCase()),
    password: z.string().min(8, "Password must be at least 8 characters.").max(72),
    confirmPassword: z.string(),
    next: z.string().optional(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

const loginSchema = z.object({
  email: z.email("Enter a valid email address.").transform((v) => v.toLowerCase()),
  password: z.string().min(1, "Enter your password."),
  next: z.string().optional(),
});

function firstError(error: z.ZodError): { error: string; field?: string } {
  const issue = error.issues[0];
  return { error: issue.message, field: String(issue.path[0] ?? "") };
}

export async function registerAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  // Registration is the expensive path (bcrypt cost) — a tight per-IP
  // window blunts scripted account creation without hurting humans.
  const ip = clientIpFrom(await headers());
  const regLimit = rateLimit(`auth:register:${ip}`, 3, 10 * 60_000);
  if (!regLimit.ok) {
    return {
      error: `Too many sign-up attempts from this network — try again in ${regLimit.retryAfterSeconds}s.`,
    };
  }

  const parsed = registerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return firstError(parsed.error);
  const { name, email, password, next } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) {
    return { error: "An account with this email already exists.", field: "email" };
  }

  const customerRole = await prisma.role.findUnique({ where: { name: "CUSTOMER" } });
  if (!customerRole) return { error: "Registration is temporarily unavailable." };

  const user = await prisma.user.create({
    data: {
      email,
      passwordHash: await hashPassword(password),
      roleId: customerRole.id,
      profile: { create: { name } },
    },
    select: { id: true },
  });

  const ua = (await headers()).get("user-agent") ?? undefined;
  await createSession(user.id, ua);
  redirect(safeRelativePath(next, "/account"));
}

export async function loginAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  // Brute-force throttle: per-IP sliding window (10 attempts / 5 min).
  // Failures count only until the window passes; successes are cheap.
  const ip = clientIpFrom(await headers());
  const loginLimit = rateLimit(`auth:login:${ip}`, 10, 5 * 60_000);
  if (!loginLimit.ok) {
    return {
      error: `Too many sign-in attempts from this network — try again in ${loginLimit.retryAfterSeconds}s.`,
    };
  }

  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return firstError(parsed.error);
  const { email, password, next } = parsed.data;

  // One generic error for both cases — no account enumeration.
  const failure: ActionState = { error: "Invalid email or password." };

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, passwordHash: true, role: { select: { name: true } } },
  });
  if (!user) return failure;
  if (!(await verifyPassword(password, user.passwordHash))) return failure;

  await purgeExpiredSessions();
  const ua = (await headers()).get("user-agent") ?? undefined;
  await createSession(user.id, ua);

  // Staff sign-in lands straight in the admin dashboard — only an
  // explicit ?next= target overrides the destination.
  const fallback = user.role.name === "ADMIN" ? "/admin" : "/account";
  redirect(safeRelativePath(next, fallback));
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/");
}
