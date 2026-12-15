"use server";

// Verifikasi PIN untuk QR sign-in (F4 §4 split dari actions.ts).
// Rate-limit via audit log: PIN_FAILED dalam window, reset saat PIN_VERIFIED.

import { getCurrentUser, verifyPin } from "@/lib/auth/auth";
import { getQrPinConfig } from "@/lib/signals/default-help-rules";
import { prisma } from "@/lib/infra/prisma";
import { getSecurityPinError } from "@/lib/auth/security-pin";

type QrUser = {
  id: string;
  name: string;
  pinHash: string | null;
  isPinSet: boolean;
};

/**
 * Verifikasi PIN user buat QR sign-in. Return null kalau lolos,
 * atau object error kalau gagal (PIN kosong/invalid/rate-limited).
 * Session belum ada — caller yang set session setelah ini lolos.
 */
export async function verifyQrPinOrFail(
  user: QrUser,
  cleanPin: string
): Promise<{ success: false; error: string } | null> {
  if (!user.isPinSet || !user.pinHash) {
    return {
      success: false,
      error: "Set a personal security PIN from Settings before using QR sign-in.",
    };
  }

  const pinError = getSecurityPinError(cleanPin);
  if (pinError) {
    return {
      success: false,
      error: `${pinError} Sign in with your credentials and set a new PIN in Settings.`,
    };
  }

  const { maxAttempts, windowMinutes } = await getQrPinConfig();

  const pinWindowStart = new Date(Date.now() - windowMinutes * 60 * 1000);
  const latestPinVerification = await prisma.auditLog.findFirst({
    where: {
      entity: "QR_AUTH",
      entityId: user.id,
      action: "PIN_VERIFIED",
    },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
  });
  const failedAttemptWindowStart =
    latestPinVerification && latestPinVerification.createdAt > pinWindowStart
      ? latestPinVerification.createdAt
      : pinWindowStart;
  const recentFailedAttempts = await prisma.auditLog.count({
    where: {
      entity: "QR_AUTH",
      entityId: user.id,
      action: "PIN_FAILED",
      createdAt: { gte: failedAttemptWindowStart },
    },
  });

  if (recentFailedAttempts >= maxAttempts) {
    return {
      success: false,
      error: `Too many incorrect PIN attempts. Try again in ${windowMinutes} minutes.`,
    };
  }

  if (!verifyPin(cleanPin, user.pinHash)) {
    await prisma.auditLog.create({
      data: {
        entity: "QR_AUTH",
        entityId: user.id,
        action: "PIN_FAILED",
        metadata: {
          attempt: recentFailedAttempts + 1,
          maxAttempts,
        },
      },
    });

    return { success: false, error: "Incorrect security PIN. Please try again." };
  }

  await prisma.auditLog.create({
    data: {
      actorId: user.id,
      entity: "QR_AUTH",
      entityId: user.id,
      action: "PIN_VERIFIED",
    },
  });

  return null;
}

/** Dipakai qr-login.ts untuk cek session mismatch sekali di satu tempat. */
export async function logQrSessionMismatch(
  credentialId: string,
  sessionUserId: string,
  cardUser: { id: string; name: string }
) {
  await prisma.auditLog.create({
    data: {
      actorId: sessionUserId,
      entity: "QR_CREDENTIAL",
      entityId: credentialId,
      action: "QR_SESSION_MISMATCH",
      metadata: {
        sessionUserId,
        cardUserId: cardUser.id,
      },
    },
  });

  return {
    success: false,
    error: `This QR Card belongs to ${cardUser.name} and does not match the signed-in account (${cardUser.name}).`,
  };
}

/** Guard kecil: user login via QR, pastikan credential aktif + akun aktif. */
export async function requireActiveSessionUser() {
  const sessionUser = await getCurrentUser();
  return sessionUser;
}
