"use server";

import { requireAnyRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidateArchivedAccounts, revalidateRoles } from "@/lib/revalidate";
import { dateOnlyFromKey, getJakartaDateKey } from "@/lib/attendance-time";

export type RestoreAccountOptions =
  | { actionType: "DIRECT" }
  | { actionType: "EXTEND_INTERNSHIP"; newEndDate: string }
  | { actionType: "PROMOTE_TO_TEAM" };

export async function restoreAccountAction(userId: string, options: RestoreAccountOptions = { actionType: "DIRECT" }) {
  const actor = await requireAnyRole(["SUPER_ADMIN"]);

  const existingUser = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      internProfile: true,
    },
  });

  if (!existingUser) {
    throw new Error("User not found.");
  }

  const updatedUser = await prisma.$transaction(async (tx) => {
    if (options.actionType === "EXTEND_INTERNSHIP") {
      if (!options.newEndDate || !/^\d{4}-\d{2}-\d{2}$/.test(options.newEndDate)) {
        throw new Error("A valid new end date (YYYY-MM-DD) is required.");
      }

      const todayKey = getJakartaDateKey(new Date());
      if (options.newEndDate <= todayKey) {
        throw new Error("The new internship end date must be in the future.");
      }

      const newEndDateObj = dateOnlyFromKey(options.newEndDate);

      const user = await tx.user.update({
        where: { id: userId },
        data: { accountStatus: "ACTIVE" },
      });

      if (existingUser.internProfile) {
        await tx.internProfile.update({
          where: { userId },
          data: { endDate: newEndDateObj },
        });
      }

      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          entity: "User",
          entityId: user.id,
          action: "RESTORE_AND_EXTEND_INTERNSHIP",
          metadata: {
            name: user.name,
            email: user.email,
            newEndDate: options.newEndDate,
            previousEndDate: existingUser.internProfile?.endDate
              ? existingUser.internProfile.endDate.toISOString().split("T")[0]
              : null,
          },
        },
      });

      return user;
    }

    if (options.actionType === "PROMOTE_TO_TEAM") {
      const user = await tx.user.update({
        where: { id: userId },
        data: {
          accountStatus: "ACTIVE",
          memberStatus: "TEAM",
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          entity: "User",
          entityId: user.id,
          action: "RESTORE_AND_PROMOTE_TO_TEAM",
          metadata: {
            name: user.name,
            email: user.email,
            previousMemberStatus: existingUser.memberStatus,
          },
        },
      });

      return user;
    }

    // Default: Direct restore to ACTIVE
    const user = await tx.user.update({
      where: { id: userId },
      data: { accountStatus: "ACTIVE" },
    });

    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        entity: "User",
        entityId: user.id,
        action: "RESTORE_ACCOUNT",
        metadata: {
          name: user.name,
          email: user.email,
        },
      },
    });

    return user;
  });

  revalidateArchivedAccounts();
  revalidateRoles();
  return { success: true, user: updatedUser };
}
