/**
 * Sessions: a random 256-bit token lives in an httpOnly cookie; the
 * database stores only its SHA-256 — stealing the sessions table cannot
 * be replayed as valid cookies. 30-day expiry; getSessionUser is
 * memoized per request via React cache().
 */

import { createHash, randomBytes } from "node:crypto";

import { cache } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";

import { prisma } from "@/lib/db/prisma";
import type { SessionUser } from "@/types/auth";

const COOKIE_NAME = "gv_session";
const MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function createSession(userId: string, userAgent?: string): Promise<void> {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + MAX_AGE_SECONDS * 1000);

  await prisma.session.create({
    data: { userId, tokenHash: hashToken(token), expiresAt, userAgent: userAgent ?? null },
  });

  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

/** Per-request memoized session lookup; null when signed out or expired. */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  // Session reads (cookie + expiry comparison against the current clock)
  // are inherently request-time work — mark the render dynamic before
  // any unstable reads so Cache Components can schedule them.
  await connection();
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: {
      user: {
        include: {
          profile: true,
          role: { include: { permissions: { include: { permission: true } } } },
        },
      },
    },
  });

  if (!session) return null;

  if (session.expiresAt < new Date()) {
    await prisma.session
      .delete({ where: { id: session.id } })
      .catch(() => undefined); // already gone — treat as signed out
    return null;
  }

  const { user } = session;
  return {
    id: user.id,
    email: user.email,
    name: user.profile?.name ?? user.email.split("@")[0],
    phone: user.profile?.phone ?? null,
    role: user.role.name,
    permissions: user.role.permissions.map((rp) => rp.permission.key),
    createdAt: user.createdAt.toISOString(),
  };
});

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (token) {
    await prisma.session
      .deleteMany({ where: { tokenHash: hashToken(token) } })
      .catch(() => undefined);
  }
  store.delete(COOKIE_NAME);
}

/** Internal hygiene: drop expired rows (called from seed and sign-in). */
export async function purgeExpiredSessions(): Promise<number> {
  const { count } = await prisma.session.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  return count;
}
