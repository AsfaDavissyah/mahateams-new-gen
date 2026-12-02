import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DashboardShell } from "@/components/dashboard-shell";
import { ArchivedAccountsClient } from "./archived-accounts-client";

export const dynamic = "force-dynamic";

export default async function ArchivedAccountsPage() {
  const currentUser = await requireRole("SUPER_ADMIN");

  const archivedUsers = await prisma.user.findMany({
    where: {
      accountStatus: {
        in: ["INACTIVE", "ARCHIVED"],
      },
    },
    include: {
      defaultStudio: { select: { name: true } },
      internProfile: {
        select: {
          program: true,
          institution: true,
          endDate: true,
        },
      },
    },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <DashboardShell
      user={currentUser}
      currentPath="/super-admin/archived-accounts"
      badge="Super Admin"
      title="Inactive & Archived Accounts"
      description="Manage deactivated, completed intern, and archived accounts. You can restore any account back to active status."
    >
      <ArchivedAccountsClient initialUsers={archivedUsers} />
    </DashboardShell>
  );
}
