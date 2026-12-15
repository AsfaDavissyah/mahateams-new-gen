import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isProtectedPath, isSessionShapeValid } from "@/lib/auth/proxy/routes";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (isProtectedPath(pathname)) {
    const sessionCookie = request.cookies.get("kolega_session");

    if (!isSessionShapeValid(sessionCookie?.value)) {
      return redirectToLogin(request);
    }
  }

  return NextResponse.next();
}

function redirectToLogin(request: NextRequest) {
  const loginUrl = new URL("/login", request.url);
  const response = NextResponse.redirect(loginUrl);

  // Bersihkan cookie yang tidak valid/kadaluwarsa
  response.cookies.delete("kolega_session");
  return response;
}

export const config = {
  matcher: [
    "/member/:path*",
    "/admin/:path*",
    "/super-admin/:path*",
    "/roles/:path*",
    "/schedules/:path*",
    "/laporan-presensi/:path*",
    "/settings/:path*",
    "/calendar/:path*",
    "/piket/:path*",
    "/notifications/:path*",
    "/checkout/:path*",
    "/payslip/:path*",
  ],
};
