"use server";

// Barrel re-export — implementasi di-split per tanggung jawab (F4 §4).

export { loginAction, logoutAction } from "./login";
export { loginAndAttendWithQrAction, verifyQrUserAction } from "./qr-login";
