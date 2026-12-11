import { Check } from "lucide-react";
import type { Metadata } from "next";

import { saveAppearanceAction } from "@/app/actions/admin";
import { Skeleton } from "@/components/ui/skeleton";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { requirePermission } from "@/lib/auth/rbac";
import { APPEARANCE_PRESETS } from "@/lib/config/appearance";
import { getAppearancePresetId } from "@/lib/services/config";

export const metadata: Metadata = {
  title: "Admin · Appearance",
  description: "Accent presets for the storefront.",
};

export default function AdminAppearancePage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-lg" />}>
      <AppearanceContent />
    </Suspense>
  );
}

async function AppearanceContent() {
  await requirePermission("admin:access", "/admin/appearance");
  const currentId = await getAppearancePresetId();

  return (
    <div className="flex flex-col gap-4">
      <p className="text-[13px] text-fg-muted">
        The accent palette is a config value in the database, applied by the
        root layout as CSS variables — the storefront updates immediately and
        stays consistent on every page.
      </p>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {APPEARANCE_PRESETS.map((preset) => {
          const isCurrent = preset.id === currentId;
          return (
            <div
              key={preset.id}
              className={`rounded-lg border p-4 transition-colors ${
                isCurrent ? "border-accent bg-accent-soft" : "border-line bg-surface-1"
              }`}
            >
              <div className="flex items-center justify-between">
                <p className="text-[13px] font-semibold text-fg">{preset.label}</p>
                {isCurrent && (
                  <span className="flex items-center gap-1 text-[11px] font-medium uppercase tracking-wide text-accent">
                    <Check className="size-3" aria-hidden="true" /> Live
                  </span>
                )}
              </div>
              <div className="mt-3 flex gap-1.5">
                <span className="h-7 w-14 rounded-md" style={{ background: preset.vars["--accent"] }} />
                <span className="h-7 w-10 rounded-md" style={{ background: preset.vars["--accent-strong"] }} />
                <span className="h-7 w-7 rounded-md" style={{ background: preset.vars["--accent-soft"], border: "1px solid var(--line)" }} />
              </div>
              {!isCurrent && (
                <form action={saveAppearanceAction} className="mt-3">
                  <input type="hidden" name="presetId" value={preset.id} />
                  <Button type="submit" variant="secondary" size="sm">
                    Apply preset
                  </Button>
                </form>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
