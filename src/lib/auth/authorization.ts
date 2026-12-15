// Matriks otorisasi lintas action — satu tempat untuk aturan "siapa boleh apa".
// Semua fungsi THROW (bukan return) supaya dipakai guard di awal action.

type SessionUser = {
  id: string;
  role: "SUPER_ADMIN" | "ADMIN" | "MEMBER";
  defaultStudioId: string | null;
};

type ReviewTarget = {
  role: "SUPER_ADMIN" | "ADMIN" | "MEMBER" | (string & {});
  defaultStudioId: string | null;
  placements?: { studioId: string }[];
};

/** Admin hanya boleh review request anggota dari studio aktifnya sendiri, dan bukan sesama admin. */
export function assertCanReviewRequest(
  reviewer: SessionUser,
  target: ReviewTarget
): void {
  const activeStudioId =
    target.placements?.[0]?.studioId ?? target.defaultStudioId;

  if (reviewer.role !== "ADMIN") return; // SUPER_ADMIN boleh semua

  if (activeStudioId !== reviewer.defaultStudioId) {
    throw new Error(
      "Only the admin of the member's current active studio can review this request."
    );
  }
  if (target.role === "ADMIN" || target.role === "SUPER_ADMIN") {
    throw new Error("Admins cannot review another administrator's request.");
  }
}

/** SUPER_ADMIN bebas; ADMIN hanya boleh target MEMBER dari studio asalnya sendiri. */
export function assertCanManageMember(
  actor: SessionUser,
  target: { role: string; defaultStudioId: string | null },
  action: "ubah data" | "reset PIN"
): void {
  if (target.role === "SUPER_ADMIN") {
    throw new Error(
      action === "reset PIN"
        ? "User tidak ditemukan atau tidak dapat direset PIN-nya."
        : "User tidak ditemukan atau tidak dapat diubah."
    );
  }
  if (actor.role === "SUPER_ADMIN") return;

  if (actor.role === "ADMIN" && target.role !== "MEMBER") {
    throw new Error("Anda tidak diizinkan mengelola data Admin lainnya.");
  }
  // Sisa kemungkinan: actor ADMIN (dengan atau tanpa defaultStudioId).
  if (
    actor.defaultStudioId &&
    target.defaultStudioId !== actor.defaultStudioId
  ) {
    throw new Error(
      action === "reset PIN"
        ? "Anda hanya diperbolehkan mereset PIN anggota dari studio Anda sendiri."
        : "Anda hanya diperbolehkan mengelola user dari studio Anda sendiri."
    );
  }
}

/** SUPER_ADMIN global boleh semua studio; ADMIN hanya studio asalnya. */
export function assertCanManageStudio(
  actor: SessionUser,
  studioId: string | null | undefined,
  message = "Anda hanya dapat melakukan aksi ini untuk studio asal Anda."
): void {
  if (actor.role !== "ADMIN" || !actor.defaultStudioId) return;
  if (actor.defaultStudioId !== studioId) {
    throw new Error(message);
  }
}
