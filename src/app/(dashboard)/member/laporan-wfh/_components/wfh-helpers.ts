export type WfhRecord = {
  id: string;
  attendanceDate: string;
  workMode: string;
  status: string;
  wfhPlan: string | null;
  wfhReport: string | null;
  checkInAt: string | null;
  checkOutAt: string | null;
  ownerStudio: {
    name: string;
  };
};

export function formatWfhTime(dateStr: string | null) {
  if (!dateStr) return "-";
  return new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(new Date(dateStr));
}

export function formatWfhDate(dateStr: string) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "full",
    timeZone: "Asia/Jakarta",
  }).format(new Date(dateStr));
}

export function getNonWorkingText(status: string) {
  switch (status) {
    case "ALPHA":
      return "Absent (Alpha) - Journal is locked.";
    case "SICK":
      return "Sick Leave - Journal is locked.";
    case "LEAVE":
      return "On Leave - Journal is locked.";
    case "PERMISSION":
      return "Permission - Journal is locked.";
    default:
      return "Journal is locked for non-working day.";
  }
}

export function getWfhErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "An error occurred.";
}

export function computeWfhStats(records: WfhRecord[]) {
  let totalWorking = 0;
  let completed = 0;

  records.forEach((r) => {
    const isNonWorking = ["ALPHA", "SICK", "LEAVE", "PERMISSION"].includes(r.status);
    if (!isNonWorking) {
      totalWorking++;
      const isWfh = r.workMode === "WFH";
      const hasPlan = r.wfhPlan && r.wfhPlan.trim() !== "";
      const hasReport = r.wfhReport && r.wfhReport.trim() !== "";
      const isComplete = isWfh ? hasPlan && hasReport : hasReport;
      if (isComplete) completed++;
    }
  });

  return { totalWorking, completed, missing: totalWorking - completed };
}
