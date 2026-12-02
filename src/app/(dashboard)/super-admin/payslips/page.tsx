import { requireRole } from "@/lib/auth";
import { getPayslips, getMembers, getPayslipStudios } from "./actions";
import { PayslipClient } from "./payslip-client";
import { PageHeader } from "@/components/shared/page-header";

export const dynamic = "force-dynamic";

export default async function PayslipsPage() {
  const actor = await requireRole("SUPER_ADMIN");
  
  const [initialPayslips, members, studios] = await Promise.all([
    getPayslips(),
    getMembers(),
    getPayslipStudios(),
  ]);

  return (
    <>
      <PageHeader badge="Management" title="Payslips" description="Management of monthly team payslip details and distribution." />
      <div className="p-6">
        <PayslipClient
          initialPayslips={initialPayslips.map((p) => ({
            ...p,
            createdAt: p.createdAt,
          }))}
          members={members}
          studios={studios}
        />
      </div>
    </>
  );
}
