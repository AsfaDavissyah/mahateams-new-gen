export type RestoreAccountOptions =
  | { actionType: "DIRECT" }
  | { actionType: "EXTEND_INTERNSHIP"; newEndDate: string }
  | { actionType: "PROMOTE_TO_TEAM" };
