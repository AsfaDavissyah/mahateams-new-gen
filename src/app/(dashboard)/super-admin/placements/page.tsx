import { requireUser } from "@/lib/auth";
import { getPlacementsAdminData } from "@/data/placements";
import { PlacementsClient } from "./placements-client";
import { PageHeader } from "@/components/shared/page-header";

export const dynamic = "force-dynamic";

export default async function PlacementsPage() {
  const currentUser = await requireUser();

  const { placements, users, studios } = await getPlacementsAdminData();

  return (
    <>
      <PageHeader badge="Super Admin" title="Placement Management" description="Assign staff or interns to a specific branch studio to validate their WFO check-in location." />
      <PlacementsClient
        initialPlacements={placements}
        users={users}
        studios={studios}
      />
    </>
  );
}
