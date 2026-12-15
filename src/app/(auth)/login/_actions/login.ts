"use server";

// Action login/logout credential (F4 §4 split dari actions.ts).

import { redirect } from "next/navigation";
import { clearSession, getDashboardPath, setSession, verifyPassword } from "@/lib/auth/auth";
import { prisma } from "@/lib/infra/prisma";

export async function loginAction(formData: FormData) {
  const identifier = String(formData.get("identifier") ?? formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const rememberMe = formData.get("rememberMe") === "on";
  const intent = String(formData.get("intent") ?? "");

  const user = await prisma.user.findFirst({
    where: {
      OR: [
        { email: identifier },
        { username: identifier },
      ],
    },
    select: {
      id: true,
      role: true,
      accountStatus: true,
      passwordHash: true,
    },
  });

  if (!user || !verifyPassword(password, user.passwordHash)) {
    redirect("/login?error=invalid");
  }

  if (user.accountStatus === "ARCHIVED") {
    redirect("/login?error=archived");
  }

  if (user.accountStatus === "INACTIVE") {
    redirect("/login?error=inactive");
  }

  await setSession(user.id, rememberMe);

  if (intent === "request") {
    if (user.role === "ADMIN") {
      redirect("/admin/requests");
    }

    if (user.role === "MEMBER") {
      redirect("/member/requests");
    }
  }

  redirect(getDashboardPath(user.role));
}

export async function logoutAction() {
  await clearSession();
  redirect("/login");
}
