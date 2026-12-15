"use server";

// Action create user + placement + intern profile (F4 §4 split dari actions.ts).

import { requireAnyRole, hashPassword, hashPin } from "@/lib/auth/auth";
import { prisma } from "@/lib/infra/prisma";
import { dateOnly } from "@/lib/calendar/calendar";
import { revalidateRoles, revalidateSuperAdmin } from "@/lib/infra/revalidate";
import { parseDateInput, readInternData, validateMentor, validateStudioAssignment } from "./user-helpers";

export async function createUserAction(formData: FormData) {
  try {
    const actor = await requireAnyRole(["SUPER_ADMIN", "ADMIN"]);
    const role = String(formData.get("role") ?? "") === "ADMIN" ? "ADMIN" : "MEMBER";

    // If Admin, they can only create MEMBER role
    if (actor.role === "ADMIN" && role !== "MEMBER") {
      throw new Error("Anda tidak diizinkan membuat akun dengan hak akses Admin.");
    }

    const name = String(formData.get("name") ?? "").trim();
    const username =
      String(formData.get("username") ?? "").trim().toLowerCase() || null;
    const email = String(formData.get("email") ?? "").trim().toLowerCase();
    const password = String(formData.get("password") ?? "");
    const birthDateStr = String(formData.get("birthDate") ?? "") || null;
    const memberStatus = String(formData.get("memberStatus") ?? "") === "INTERN" ? "INTERN" : "TEAM";
    const defaultStudioId = String(formData.get("defaultStudioId") ?? "") || null;
    const annualLeaveBalanceInput = formData.get("annualLeaveBalance");
    const annualLeaveBalance = memberStatus === "INTERN" ? 0 : (annualLeaveBalanceInput ? Number(annualLeaveBalanceInput) : 12);
    const placementStudioId = memberStatus === "INTERN" ? (String(formData.get("placementStudioId") ?? "") || null) : null;
    const picketDay = String(formData.get("picketDay") ?? "") || null;
    const notes = String(formData.get("notes") ?? "").trim() || null;

    if (!name || !email || password.length < 6) {
      throw new Error("Name, email, and a password of at least 6 characters are required.");
    }

    if (username && !/^[a-z0-9._-]{3,30}$/.test(username)) {
      throw new Error(
        "Username harus 3-30 karakter dan hanya boleh berisi huruf kecil, angka, titik, garis bawah, atau tanda hubung."
      );
    }

    if (actor.role !== "SUPER_ADMIN" && actor.defaultStudioId) {
      if (defaultStudioId !== actor.defaultStudioId) {
        throw new Error("Anda hanya diperbolehkan membuat anggota untuk studio Anda sendiri.");
      }
      if (placementStudioId && placementStudioId !== actor.defaultStudioId) {
        throw new Error("Anda hanya diperbolehkan menugaskan placement untuk studio Anda sendiri.");
      }
    }

    await validateStudioAssignment(defaultStudioId, placementStudioId);

    const existingUser = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existingUser) {
      throw new Error("Email sudah terdaftar.");
    }

    if (username) {
      const existingUsername = await prisma.user.findUnique({
        where: { username },
        select: { id: true },
      });
      if (existingUsername) {
        throw new Error("Username sudah digunakan.");
      }
    }

    const birthDate = birthDateStr ? parseDateInput(birthDateStr) : null;

    if (birthDateStr && !birthDate) {
      throw new Error("Birth date is invalid.");
    }

    const internData =
      memberStatus === "INTERN" ? readInternData(formData) : null;
    await validateMentor(internData?.mentorId ?? null);

    await prisma.$transaction(async (tx) => {
      // 1. Create User
      const user = await tx.user.create({
        data: {
          name,
          email,
          username,
          birthDate,
          passwordHash: hashPassword(password),
          pinHash: hashPin("000000"),
          isPinSet: false,
          role,
          memberStatus,
          accountStatus: "ACTIVE",
          annualLeaveBalance,
          defaultStudioId,
          picketDay,
          notes,
        },
        select: { id: true },
      });

      // 2. If placement studio is chosen
      if (placementStudioId) {
        await tx.placement.create({
          data: {
            userId: user.id,
            studioId: placementStudioId,
            startDate: dateOnly(),
            status: "ACTIVE",
            reason: "Placement awal dari manajemen akun",
            createdById: actor.id,
          },
        });
      }

      // 3. If Intern, create profile
      if (memberStatus === "INTERN") {
        await tx.internProfile.create({
          data: {
            userId: user.id,
            ...internData!,
          },
        });
      }

      // 4. Audit Log
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          entity: "User",
          entityId: user.id,
          action: "USER_CREATED_BY_SUPER_ADMIN",
          metadata: {
            role,
            memberStatus,
            defaultStudioId,
            placementStudioId,
            username,
          },
        },
      });
    });

    revalidateRoles();
    revalidateSuperAdmin();
    return { success: true };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Failed to create user." };
  }
}
