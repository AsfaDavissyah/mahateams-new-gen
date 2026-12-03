import { requireUser } from "@/lib/auth";
import { getAllStudios } from "@/data/payslips";
import { StudiosClient } from "./studios-client";
import { PageHeader } from "@/components/shared/page-header";

export const dynamic = "force-dynamic";

export default async function StudiosPage() {
  const currentUser = await requireUser();

  const studios = await getAllStudios();

  return (
    <>
      <PageHeader badge="Super Admin" title="Studio & Location Management" description="Register new branch studios, modify geofence coordinates, radius, and active status globally." />
      <StudiosClient initialStudios={studios} />
    </>
  );
}
