import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ArchivedAccountsClient } from "./archived-accounts-client";
import { PageHeader } from "@/components/shared/page-header";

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
    <>
      <PageHeader badge="Super Admin" title="Inactive & Archived Accounts" description="Manage deactivated, completed intern, and archived accounts. You can restore any account back to active status." />
      <ArchivedAccountsClient initialUsers={archivedUsers} />
    </>
  );
}
