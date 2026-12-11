import type { Metadata } from "next";
import { Suspense } from "react";

import { AuthShell } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/auth/auth-forms";

export const metadata: Metadata = {
  title: "Create account",
  description: "Create your Vexora account.",
};

interface PageProps {
  searchParams: Promise<{ next?: string }>;
}

export default function RegisterPage({ searchParams }: PageProps) {
  return (
    <AuthShell
      eyebrow="Join the vault"
      title="Create account"
      subtitle="One account for wishlists, addresses and — soon — checkout."
    >
      <Suspense fallback={<div className="h-80 animate-pulse rounded-md bg-surface-2" />}>
        <RegisterFormWithNext searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

/** searchParams is dynamic IO — await it inside the streamed area. */
async function RegisterFormWithNext({ searchParams }: PageProps) {
  const { next } = await searchParams;
  return <RegisterForm next={next} />;
}
