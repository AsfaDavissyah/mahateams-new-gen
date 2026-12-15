"use server";

// Action update user + placement/intern transitions (F4 §4 split dari actions.ts).

import { requireAnyRole } from "@/lib/auth/auth";
import { prisma } from "@/lib/infra/prisma";
import { dateOnly } from "@/lib/calendar/calendar";
import { revalidateRoles, revalidateSuperAdmin } from "@/lib/infra/revalidate";
import { ACCOUNT_STATUSES, parseDateInput, readInternData, validateMentor, validateStudioAssignment } from "./user-helpers";

export async function updateUserAction(formData: FormData) {
  try {
    const actor = await requireAnyRole(["SUPER_ADMIN", "ADMIN"]);
    const role = String(formData.get("role") ?? "") === "ADMIN" ? "ADMIN" : "MEMBER";

    // If Admin, they can only update to MEMBER role
    if (actor.role === "ADMIN" && role !== "MEMBER") {
      throw new Error("Anda tidak diizinkan mengubah role anggota menjadi Admin.");
    }

    const userId = String(formData.get("userId") ?? "");
    const name = String(formData.get("name") ?? "").trim();
    const username =
      String(formData.get("username") ?? "").trim().toLowerCase() || null;
    const email = String(formData.get("email") ?? "").trim().toLowerCase();
    const birthDateStr = String(formData.get("birthDate") ?? "") || null;
    const memberStatus = String(formData.get("memberStatus") ?? "") === "INTERN" ? "INTERN" : "TEAM";
    const requestedAccountStatus = String(formData.get("accountStatus") ?? "");
    const accountStatus = ACCOUNT_STATUSES.find(
      (status) => status === requestedAccountStatus
    );
    const defaultStudioId = String(formData.get("defaultStudioId") ?? "") || null;
    const placementStudioId = memberStatus === "INTERN" ? (String(formData.get("placementStudioId") ?? "") || null) : null;
    const picketDay = String(formData.get("picketDay") ?? "") || null;
    const notes = String(formData.get("notes") ?? "").trim() || null;
    const annualLeaveBalanceInput = formData.get("annualLeaveBalance");
    const annualLeaveBalance = memberStatus === "INTERN" ? 0 : (annualLeaveBalanceInput ? Number(annualLeaveBalanceInput) : 12);
    const workDayBalanceInput = formData.get("workDayBalance");
    const workDayBalance = workDayBalanceInput === null || workDayBalanceInput === ""
      ? 0
      : Number(workDayBalanceInput);

    if (!userId || !name || !email || !accountStatus) {
      throw new Error("ID, name, and email are required.");
    }

    if (!Number.isFinite(workDayBalance)) {
      throw new Error("Saldo hari kerja harus berupa angka.");
    }

    if (username && !/^[a-z0-9._-]{3,30}$/.test(username)) {
      throw new Error(
        "Username harus 3-30 karakter dan hanya boleh berisi huruf kecil, angka, titik, garis bawah, atau tanda hubung."
      );
    }

    await validateStudioAssignment(defaultStudioId, placementStudioId);

    const target = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        role: true,
        email: true,
        username: true,
        accountStatus: true,
        defaultStudioId: true,
        workDayBalance: true,
      },
    });

    if (!target || target.role === "SUPER_ADMIN") {
      throw new Error("User tidak ditemukan atau tidak dapat diubah.");
    }

    if (actor.role === "ADMIN") {
      if (target.role !== "MEMBER") {
        throw new Error("Anda tidak diizinkan mengubah data Admin lainnya.");
      }
      if (role !== "MEMBER") {
        throw new Error("Anda tidak diizinkan mengubah role anggota menjadi Admin.");
      }
    }

    if (actor.role !== "SUPER_ADMIN" && actor.defaultStudioId) {
      if (target.defaultStudioId !== actor.defaultStudioId) {
        throw new Error("Anda hanya diperbolehkan mengubah user dari studio Anda sendiri.");
      }
      if (defaultStudioId !== actor.defaultStudioId) {
        throw new Error("Anda hanya diperbolehkan mengubah default studio ke studio Anda sendiri.");
      }
      if (placementStudioId && placementStudioId !== actor.defaultStudioId) {
        throw new Error("Anda hanya diperbolehkan menugaskan placement untuk studio Anda sendiri.");
      }
      const mentorId = memberStatus === "INTERN" ? String(formData.get("mentorId") ?? "") || null : null;
      if (mentorId) {
        const mentor = await prisma.user.findFirst({
          where: { id: mentorId, defaultStudioId: actor.defaultStudioId },
          select: { id: true }
        });
        if (!mentor) {
          throw new Error("Mentor yang dipilih harus berasal dari studio yang sama.");
        }
      }
    } else {
      // For Super Admin
      const mentorId = memberStatus === "INTERN" ? String(formData.get("mentorId") ?? "") || null : null;
      if (mentorId) {
        const mentor = await prisma.user.findFirst({
          where: { id: mentorId, defaultStudioId: defaultStudioId || undefined },
          select: { id: true }
        });
        if (!mentor) {
          throw new Error("Mentor yang dipilih harus berasal dari studio yang sama dengan user.");
        }
      }
    }

    // Check unique constraints if changed
    if (email !== target.email) {
      const existingEmail = await prisma.user.findUnique({
        where: { email },
        select: { id: true },
      });
      if (existingEmail) {
        throw new Error("Email sudah terdaftar.");
      }
    }

    if (username && username !== target.username) {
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
      // 1. Update User fields
      await tx.user.update({
        where: { id: userId },
        data: {
          name,
          email,
          username,
          birthDate,
          role,
          memberStatus,
          accountStatus,
          annualLeaveBalance,
          workDayBalance: actor.role === "SUPER_ADMIN" ? workDayBalance : target.workDayBalance,
          defaultStudioId,
          picketDay,
          notes,
        },
      });

      // 2. Handle InternProfile transitions
      if (memberStatus === "INTERN") {
        await tx.internProfile.upsert({
          where: { userId },
          update: {
            ...internData!,
          },
          create: {
            userId,
            ...internData!,
          },
        });
      } else {
        // If changed to TEAM, delete profile if exists
        const existingProfile = await tx.internProfile.findUnique({
          where: { userId },
        });
        if (existingProfile) {
          await tx.internProfile.delete({
            where: { userId },
          });
        }
      }

      // 3. Handle Placement transitions
      const activePlacement = await tx.placement.findFirst({
        where: {
          userId,
          status: "ACTIVE",
        },
        orderBy: {
          createdAt: "desc",
        },
        select: {
          id: true,
          studioId: true,
        },
      });

      if (!placementStudioId && activePlacement) {
        await tx.placement.update({
          where: { id: activePlacement.id },
          data: {
            status: "COMPLETED",
            endDate: dateOnly(),
          },
        });
      }

      if (
        placementStudioId &&
        (!activePlacement || activePlacement.studioId !== placementStudioId)
      ) {
        await tx.placement.updateMany({
          where: {
            userId,
            status: "ACTIVE",
          },
          data: {
            status: "COMPLETED",
            endDate: dateOnly(),
          },
        });

        await tx.placement.create({
          data: {
            userId,
            studioId: placementStudioId,
            startDate: dateOnly(),
            status: "ACTIVE",
            reason: "Diatur dari manajemen akun",
            createdById: actor.id,
          },
        });
      }

      // 4. Audit Log
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          entity: "User",
          entityId: userId,
          action:
            accountStatus !== target.accountStatus
              ? "ACCOUNT_STATUS_APPROVED_BY_SUPER_ADMIN"
              : "USER_UPDATED_BY_SUPER_ADMIN",
          metadata: {
            name,
            username,
            email,
            role,
            memberStatus,
            accountStatus,
            previousAccountStatus: target.accountStatus,
            defaultStudioId,
            placementStudioId,
          },
        },
      });
    });

    revalidateRoles();
    revalidateSuperAdmin();
    return { success: true };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Failed to update user." };
  }
}
