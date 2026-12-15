"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MissedCheckoutCorrectionDialog } from "@/components/widgets/missed-checkout-dialog";
import type { MissedCheckoutPromptData } from "@/lib/attendance/missed-checkout";

export function MissedCheckoutDashboardPrompt({
  initialMissedRecord,
}: {
  initialMissedRecord: MissedCheckoutPromptData | null;
}) {
  const router = useRouter();
  const [missedRecord, setMissedRecord] = useState<MissedCheckoutPromptData | null>(initialMissedRecord);

  if (!missedRecord) return null;

  return (
    <MissedCheckoutCorrectionDialog
      missedRecord={missedRecord}
      onSuccess={(res) => {
        if (res.nextMissedRecord) {
          setMissedRecord(res.nextMissedRecord);
          return;
        }
        setMissedRecord(null);
        router.refresh();
      }}
    />
  );
}
