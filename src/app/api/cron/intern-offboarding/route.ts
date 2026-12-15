import { prisma } from "@/lib/infra/prisma";
import { dateOnlyFromKey, getJakartaDateKey } from "@/lib/attendance/attendance-time";
import { CACHE_TAGS, expireTagFromHandler } from "@/lib/infra/cache-tags";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const cronSecret = process.env.CRON_SECRET;
    const authorization = request.headers.get("authorization");

    if (!cronSecret || authorization !== `Bearer ${cronSecret}`) {
      return Response.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const todayKey = getJakartaDateKey(new Date());
    const todayDate = dateOnlyFromKey(todayKey);

    let warningNotificationsSent = 0;
    let finalNotificationsSent = 0;
    let autoDeactivatedCount = 0;

    // ─── Stage 1: T-3 Days Advance Warning ───
    const tMinus3Date = new Date(todayDate);
    tMinus3Date.setUTCDate(tMinus3Date.getUTCDate() + 3);

    const internsEndingIn3Days = await prisma.user.findMany({
      where: {
        accountStatus: "ACTIVE",
        memberStatus: "INTERN",
        internProfile: {
          endDate: tMinus3Date,
        },
      },
      select: {
        id: true,
        name: true,
        email: true,
        defaultStudioId: true,
        internProfile: {
          select: {
            program: true,
            institution: true,
            endDate: true,
            mentor: { select: { id: true, name: true, email: true } },
          },
        },
      },
    });

    for (const intern of internsEndingIn3Days) {
      const formattedEnd = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "Asia/Jakarta" }).format(tMinus3Date);
      const title = "Notice: Internship Ending in 3 Days";
      const message = `The internship duration for ${intern.name} (${intern.internProfile?.institution ?? "Intern"}) is scheduled to end on ${formattedEnd}. Please review extension or promotion options in Roles Management.`;

      // Notify intern
      await prisma.notification.create({
        data: {
          userId: intern.id,
          title: "Internship Period Ending Soon",
          message: `Your internship period at MahaTeams is scheduled to conclude on ${formattedEnd}. Please coordinate with your mentor or administrator.`,
        },
      });

      // Notify mentor if exists
      if (intern.internProfile?.mentor) {
        await prisma.notification.create({
          data: {
            userId: intern.internProfile.mentor.id,
            title,
            message,
          },
        });
      }

      warningNotificationsSent++;
    }

    // ─── Stage 2: T-0 Final Day Warning ───
    const internsEndingToday = await prisma.user.findMany({
      where: {
        accountStatus: "ACTIVE",
        memberStatus: "INTERN",
        internProfile: {
          endDate: todayDate,
        },
      },
      select: {
        id: true,
        name: true,
        email: true,
        defaultStudioId: true,
        internProfile: {
          select: {
            program: true,
            institution: true,
            endDate: true,
            mentor: { select: { id: true, name: true, email: true } },
          },
        },
      },
    });

    for (const intern of internsEndingToday) {
      const title = "Internship Completed Today";
      const message = `Today marks the final day of the internship period for ${intern.name}. A 3-day grace period is now active before automatic account deactivation.`;

      // Notify intern
      await prisma.notification.create({
        data: {
          userId: intern.id,
          title,
          message: "Today is the final day of your internship period. Thank you for your outstanding dedication and contributions to MahaTeams!",
        },
      });

      // Notify mentor if exists
      if (intern.internProfile?.mentor) {
        await prisma.notification.create({
          data: {
            userId: intern.internProfile.mentor.id,
            title: `${intern.name}'s Internship Completed Today`,
            message,
          },
        });
      }

      finalNotificationsSent++;
    }

    // ─── Stage 3: T+3 Days Grace Period Expired -> Auto-Deactivate ───
    const gracePeriodCutoff = new Date(todayDate);
    gracePeriodCutoff.setUTCDate(gracePeriodCutoff.getUTCDate() - 3);

    const expiredInterns = await prisma.user.findMany({
      where: {
        accountStatus: "ACTIVE",
        memberStatus: "INTERN",
        internProfile: {
          endDate: { lte: gracePeriodCutoff },
        },
      },
      include: {
        internProfile: {
          include: {
            mentor: { select: { id: true, name: true, email: true } },
          },
        },
        defaultStudio: { select: { id: true, name: true } },
      },
    });

    // Find Super Admins for notification
    const superAdmins = await prisma.user.findMany({
      where: { role: "SUPER_ADMIN", accountStatus: "ACTIVE" },
      select: { id: true, email: true },
    });

    for (const intern of expiredInterns) {
      await prisma.$transaction(async (tx) => {
        // 1. Soft-lock user account
        await tx.user.update({
          where: { id: intern.id },
          data: { accountStatus: "INACTIVE" },
        });

        // 2. Auto-complete any active placements
        await tx.placement.updateMany({
          where: { userId: intern.id, status: "ACTIVE" },
          data: {
            status: "COMPLETED",
            endDate: todayDate,
          },
        });

        // 3. Audit Log (actorId must be null for system actions as it references User)
        await tx.auditLog.create({
          data: {
            actorId: null,
            entity: "User",
            entityId: intern.id,
            action: "INTERN_AUTO_DEACTIVATED",
            metadata: {
              actor: "SYSTEM",
              reason: "Internship duration completed and 3-day grace period expired",
              internName: intern.name,
              email: intern.email,
              institution: intern.internProfile?.institution,
              endDate: intern.internProfile?.endDate,
              deactivatedAt: todayDate,
            },
          },
        });

        // 4. In-app notification for the user
        await tx.notification.create({
          data: {
            userId: intern.id,
            title: "Account Deactivated (Internship Completed)",
            message: "Your internship duration and 3-day grace period have concluded. Your account has now been deactivated. Please contact an administrator if you have any questions.",
          },
        });
      });

      // Notify Super Admins
      for (const sa of superAdmins) {
        await prisma.notification.create({
          data: {
            userId: sa.id,
            title: `Intern Account Auto-Deactivated: ${intern.name}`,
            message: `The intern account for ${intern.name} (${intern.internProfile?.institution ?? "Intern"}) has been automatically deactivated following the 3-day grace period.`,
          },
        });
      }

      autoDeactivatedCount++;
    }

    if (autoDeactivatedCount > 0 || warningNotificationsSent > 0 || finalNotificationsSent > 0) {
      expireTagFromHandler(CACHE_TAGS.userSessions, CACHE_TAGS.notificationsAll);
    }

    return Response.json({
      success: true,
      warningNotificationsSent,
      finalNotificationsSent,
      autoDeactivatedCount,
    });
  } catch (err: unknown) {
    console.error("[Intern Offboarding Cron Error]:", err);
    return Response.json(
      {
        success: false,
        error: err instanceof Error ? err.message : "Internal Server Error",
      },
      { status: 500 }
    );
  }
}
