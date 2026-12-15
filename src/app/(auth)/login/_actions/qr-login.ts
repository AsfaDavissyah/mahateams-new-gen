"use server";

// Action login + presensi via office QR scanner (F4 §4 split dari actions.ts).
// Flow presensi WFO ada di qr-attend.ts, verifikasi PIN di pin.ts.

import { getCurrentUser, setSession } from "@/lib/auth/auth";
import { prisma } from "@/lib/infra/prisma";
import { attendWithQrFlow } from "./qr-attend";
import { verifyQrPinOrFail } from "./pin";

type QrAttendanceInput = {
  action?: string;
  latitude?: number;
  longitude?: number;
};

export async function verifyQrUserAction(qrUid: string) {
  const cleanQrUid = qrUid.trim();

  const credential = await prisma.qrCredential.findUnique({
    where: { qrUid: cleanQrUid },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          role: true,
          accountStatus: true,
          isPinSet: true,
          defaultStudio: {
            select: { name: true },
          },
          placements: {
            where: { status: "ACTIVE" },
            select: { studio: { select: { name: true } } },
            take: 1,
          },
        },
      },
    },
  });

  if (!credential || credential.status !== "ACTIVE" || credential.user.accountStatus !== "ACTIVE") {
    return { success: false, error: "This QR Card is invalid or inactive." };
  }

  const user = credential.user;

  const sessionUser = await getCurrentUser();

  if (sessionUser && sessionUser.id !== user.id) {
    await prisma.auditLog.create({
      data: {
        actorId: sessionUser.id,
        entity: "QR_CREDENTIAL",
        entityId: credential.id,
        action: "QR_SESSION_MISMATCH",
        metadata: {
          sessionUserId: sessionUser.id,
          cardUserId: user.id,
        },
      },
    });

    return {
      success: false,
      error: `This QR Card belongs to ${user.name} and does not match the signed-in account (${sessionUser.name}).`,
    };
  }

  if (!sessionUser && !user.isPinSet) {
    return {
      success: false,
      error: "Set a personal security PIN from Settings before using QR sign-in.",
    };
  }

  const studioName = user.placements[0]?.studio.name ?? user.defaultStudio?.name ?? "Studio";

  return {
    success: true,
    requiresPin: !sessionUser,
    user: {
      id: user.id,
      name: user.name,
      role: user.role,
      studioName,
    },
  };
}

export async function loginAndAttendWithQrAction(
  qrUid: string,
  pin: string | undefined,
  input: QrAttendanceInput = {}
) {
  const cleanQrUid = qrUid.trim();
  const cleanPin = pin?.trim() ?? "";

  const credential = await prisma.qrCredential.findUnique({
    where: { qrUid: cleanQrUid },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          role: true,
          defaultStudioId: true,
          accountStatus: true,
          pinHash: true,
          isPinSet: true,
        },
      },
    },
  });

  if (!credential || credential.status !== "ACTIVE" || credential.user.accountStatus !== "ACTIVE") {
    return { success: false, error: "This QR Card is invalid or inactive." };
  }

  const user = credential.user;

  const sessionUser = await getCurrentUser();

  if (sessionUser && sessionUser.id !== user.id) {
    await prisma.auditLog.create({
      data: {
        actorId: sessionUser.id,
        entity: "QR_CREDENTIAL",
        entityId: credential.id,
        action: "QR_SESSION_MISMATCH",
        metadata: {
          sessionUserId: sessionUser.id,
          cardUserId: user.id,
        },
      },
    });

    return {
      success: false,
      error: `This QR Card belongs to ${user.name} and does not match the signed-in account (${sessionUser.name}).`,
    };
  }

  if (!sessionUser) {
    const pinFailure = await verifyQrPinOrFail(user, cleanPin);
    if (pinFailure) return pinFailure;
  }

  const completeQrAuthentication = async <T>(result: T) => {
    if (!sessionUser) {
      await setSession(user.id, true);
    }
    return result;
  };

  return attendWithQrFlow(user, input, completeQrAuthentication);
}
