import { Info } from "lucide-react";
import type { ReactNode } from "react";

import { LogoMark } from "@/components/brand/logo";
import { site } from "@/lib/config/site";

/**
 * Centered card shell for /login and /register. The preview note is
 * honest: accounts are real database rows, but there is no email
 * verification in the sandbox (no SMTP).
 */
export function AuthShell({
  eyebrow,
  title,
  subtitle,
  children,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="container-v flex min-h-[70vh] items-center justify-center py-12">
      <div className="w-full max-w-md">
        <div className="rounded-xl border border-line bg-surface-1 p-6 shadow-card sm:p-8">
          <div className="mb-6 flex flex-col gap-3">
            <LogoMark className="size-9" />
            <div>
              <p className="text-eyebrow">{eyebrow}</p>
              <h1 className="text-display mt-1.5 text-3xl">{title}</h1>
              <p className="mt-2 text-[13px] leading-relaxed text-fg-muted">{subtitle}</p>
            </div>
          </div>
          {children}
        </div>

        <p className="mt-4 flex items-start gap-2 text-[11px] leading-relaxed text-fg-subtle">
          <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          Preview build — accounts are created in the local database and no email
          verification is sent. Passwords are bcrypt-hashed; sessions use httpOnly
          cookies. {site.name} staff demo: admin@gamevault.example · gv-admin-demo
          (sample credentials — rotate before any real deployment).
        </p>
      </div>
    </div>
  );
}
