// Helper bersama untuk action presensi (check-in/out WFO & WFH, QR).
// Dipakai lintas file split — tidak dieksekusi langsung dari client.

import { revalidatePath } from "next/cache";
import { type AppRole, getDashboardPath } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidateAttendanceRiwayat } from "@/lib/revalidate";

export function createQrUid() {
  return `MHT-${globalThis.crypto.randomUUID().slice(0, 8).toUpperCase()}`;
}

export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371e3; // Earth's radius in meters
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
  const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // in meters
}

export function isUniqueConstraintError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2002"
  );
}

export function revalidatePersonalAttendance(role: AppRole) {
  revalidatePath(getDashboardPath(role));
  revalidatePath("/member/presensi");
  revalidateAttendanceRiwayat();
}

/** Studio aktif user: placement ACTIVE terakhir, fallback ke default studio. */
export async function getActivePlacementStudioId(
  userId: string,
  fallbackStudioId: string | null
): Promise<string | null> {
  const activePlacement = await prisma.placement.findFirst({
    where: { userId, status: "ACTIVE" },
    select: { studioId: true },
  });
  return activePlacement?.studioId ?? fallbackStudioId;
}
