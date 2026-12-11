import type { Metadata } from "next";
import { Suspense } from "react";

import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/auth-forms";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your Vexora account.",
};

interface PageProps {
  searchParams: Promise<{ next?: string }>;
}

export default function LoginPage({ searchParams }: PageProps) {
  return (
    <AuthShell
      eyebrow="Welcome back"
      title="Sign in"
      subtitle="Your wishlist, addresses and orders live here."
    >
      <Suspense fallback={<div className="h-64 animate-pulse rounded-md bg-surface-2" />}>
        <LoginFormWithNext searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

/** searchParams is dynamic IO — await it inside the streamed area. */
async function LoginFormWithNext({ searchParams }: PageProps) {
  const { next } = await searchParams;
  return <LoginForm next={next} />;
}
