"use server";

// Helper bersama action manajemen user (F4 §4 split dari actions.ts).

import { prisma } from "@/lib/prisma";

export const ACCOUNT_STATUSES = ["ACTIVE", "INACTIVE", "ARCHIVED"] as const;

export function parseDateInput(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return Number.isNaN(date.getTime()) ? null : date;
}

export async function validateStudioAssignment(
  defaultStudioId: string | null,
  placementStudioId: string | null
) {
  if (!defaultStudioId) {
    throw new Error("Default Studio wajib dipilih.");
  }

  if (placementStudioId === defaultStudioId) {
    throw new Error("Placement harus berbeda dari Default Studio.");
  }

  const studioIds = [...new Set([defaultStudioId, placementStudioId].filter(Boolean))] as string[];
  const studioCount = await prisma.studio.count({
    where: { id: { in: studioIds }, isActive: true },
  });

  if (studioCount !== studioIds.length) {
    throw new Error("Studio yang dipilih tidak tersedia atau sudah nonaktif.");
  }
}

export function readInternData(formData: FormData) {
  const program =
    String(formData.get("program") ?? "") === "PKL"
      ? ("PKL" as const)
      : ("MAGANG" as const);
  const institution = String(formData.get("institution") ?? "").trim();
  const startDate = parseDateInput(String(formData.get("startDate") ?? ""));
  const endDate = parseDateInput(String(formData.get("endDate") ?? ""));
  const mentorId = String(formData.get("mentorId") ?? "") || null;

  if (!institution || !startDate || !endDate) {
    throw new Error(
      "Data magang (institusi, tanggal mulai, dan tanggal selesai) wajib diisi untuk Intern."
    );
  }

  if (endDate < startDate) {
    throw new Error("Intern end date cannot be earlier than the start date.");
  }

  return { program, institution, startDate, endDate, mentorId };
}

export async function validateMentor(mentorId: string | null) {
  if (!mentorId) {
    return;
  }

  const mentor = await prisma.user.findFirst({
    where: {
      id: mentorId,
      role: { in: ["ADMIN", "SUPER_ADMIN"] },
      accountStatus: "ACTIVE",
    },
    select: { id: true },
  });

  if (!mentor) {
    throw new Error("Mentor yang dipilih tidak tersedia.");
  }
}
