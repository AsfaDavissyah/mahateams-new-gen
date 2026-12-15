import { requireUser } from "@/lib/auth/auth";
import { getArchivedAccounts } from "@/data/payslips";
import { ArchivedAccountsClient } from "./archived-accounts-client";
import { PageHeader } from "@/components/shared/page-header";

export default async function ArchivedAccountsPage() {
  await requireUser();

  const archivedUsers = await getArchivedAccounts();

  return (
    <>
      <PageHeader badge="Super Admin" title="Inactive & Archived Accounts" description="Manage deactivated, completed intern, and archived accounts. You can restore any account back to active status." />
      <ArchivedAccountsClient initialUsers={archivedUsers} />
    </>
  );
}
