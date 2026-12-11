import type { Metadata } from "next";

import { RoleAssignForm } from "@/components/admin/role-assign-form";
import { Skeleton } from "@/components/ui/skeleton";
import { Suspense } from "react";
import { Badge } from "@/components/ui/badge";
import { requirePermission } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db/prisma";

export const metadata: Metadata = {
  title: "Admin · Roles & users",
  description: "Permission matrix and role assignment.",
};

export default function AdminRolesPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-lg" />}>
      <RolesContent />
    </Suspense>
  );
}

async function RolesContent() {
  const me = await requirePermission("admin:access", "/admin/roles");

  const [roles, permissions, rolePermissions, users] = await Promise.all([
    prisma.role.findMany({ orderBy: { name: "asc" }, include: { permissions: { include: { permission: true } } } }),
    prisma.permission.findMany({ orderBy: { key: "asc" } }),
    prisma.rolePermission.findMany(),
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      select: { id: true, email: true, roleId: true, role: { select: { name: true } }, createdAt: true },
    }),
  ]);

  const granted = new Set(rolePermissions.map((rp) => `${rp.roleId}:${rp.permissionId}`));

  return (
    <div className="flex flex-col gap-6">
      <section className="overflow-x-auto rounded-lg border border-line bg-surface-1">
        <table className="w-full min-w-[560px] text-[13px]">
          <thead>
            <tr className="border-b border-line text-left text-[11px] uppercase tracking-[0.1em] text-fg-subtle">
              <th className="px-4 py-3 font-medium">Permission</th>
              {roles.map((r) => (
                <th key={r.id} className="px-4 py-3 text-center font-medium">
                  {r.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {permissions.map((perm) => (
              <tr key={perm.id} className="border-b border-line/60 last:border-0">
                <td className="px-4 py-2.5">
                  <span className="font-mono text-[12px] text-fg">{perm.key}</span>
                  <span className="block text-[11px] text-fg-subtle">{perm.description}</span>
                </td>
                {roles.map((r) => (
                  <td key={r.id} className="px-4 py-2.5 text-center">
                    {granted.has(`${r.id}:${perm.id}`) ? (
                      <span className="text-success">✓</span>
                    ) : (
                      <span className="text-fg-subtle">—</span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <p className="text-[12px] text-fg-subtle">
        Permissions are read-only in this phase — the matrix is enforced on
        every admin action server-side. Editing the grant rows themselves is
        Phase 8 hardening alongside audit trails.
      </p>

      <section className="overflow-x-auto rounded-lg border border-line bg-surface-1">
        <table className="w-full min-w-[560px] text-[13px]">
          <thead>
            <tr className="border-b border-line text-left text-[11px] uppercase tracking-[0.1em] text-fg-subtle">
              <th className="px-4 py-3 font-medium">User</th>
              <th className="px-4 py-3 font-medium">Role</th>
              <th className="px-4 py-3 text-right font-medium">Change</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-line/60 last:border-0">
                <td className="px-4 py-3">
                  <p className="font-medium text-fg">{u.email}</p>
                  <p className="text-[11px] text-fg-subtle">
                    joined {new Date(u.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                  </p>
                </td>
                <td className="px-4 py-3">
                  <Badge tone={u.role.name === "ADMIN" ? "accent" : "neutral"}>{u.role.name}</Badge>
                </td>
                <td className="px-4 py-3">
                  {u.id === me.id ? (
                    <span className="text-[12px] text-fg-subtle">your own account</span>
                  ) : (
                    <RoleAssignForm userId={u.id} roles={roles.map((r) => ({ id: r.id, name: r.name }))} currentRoleId={u.roleId} />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
