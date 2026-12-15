import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/auth";
import { prisma } from "@/lib/infra/prisma";
import { isIfNoneMatchHit } from "@/lib/attendance/qr-card-cache";
import {
  buildAttachmentEtag,
  parseBase64DataUrl,
  type AttachmentKind,
} from "@/lib/attendance/attachment-utils";

async function canAdminAccessTarget(
  actor: { role: string; defaultStudioId: string | null },
  target: {
    role: string;
    defaultStudioId: string | null;
    placements: { studioId: string }[];
  }
) {
  if (actor.role === "SUPER_ADMIN") return true;
  if (actor.role !== "ADMIN") return false;
  if (target.role === "ADMIN" || target.role === "SUPER_ADMIN") return false;
  const activeStudioId = target.placements[0]?.studioId ?? target.defaultStudioId;
  return Boolean(actor.defaultStudioId && activeStudioId === actor.defaultStudioId);
}

const targetUserSelect = {
  role: true,
  defaultStudioId: true,
  placements: {
    where: { status: "ACTIVE" as const },
    select: { studioId: true },
    take: 1,
  },
} as const;

export async function GET(
  request: Request,
  context: { params: Promise<{ kind: string; id: string }> }
) {
  const actor = await requireUser();
  const { kind, id } = await context.params;

  if (!["request", "correction", "payslip"].includes(kind) || !id) {
    return NextResponse.json({ error: "Invalid attachment target" }, { status: 400 });
  }

  let rawDataUrl: string | null = null;
  let versionMs = 0;

  if (kind === "payslip") {
    const payslip = await prisma.payslip.findUnique({
      where: { id },
      select: { userId: true, pdfDataUrl: true, updatedAt: true },
    });
    if (!payslip?.pdfDataUrl) return new NextResponse("Not found", { status: 404 });
    if (actor.role !== "SUPER_ADMIN" && actor.id !== payslip.userId) {
      return new NextResponse("Forbidden", { status: 403 });
    }
    rawDataUrl = payslip.pdfDataUrl;
    versionMs = payslip.updatedAt.getTime();
  } else if (kind === "request") {
    const reqRow = await prisma.request.findUnique({
      where: { id },
      select: { userId: true, attachmentUrl: true, updatedAt: true, user: { select: targetUserSelect } },
    });
    if (!reqRow?.attachmentUrl) return new NextResponse("Not found", { status: 404 });
    const allowed =
      reqRow.userId === actor.id || (await canAdminAccessTarget(actor, reqRow.user));
    if (!allowed) return new NextResponse("Forbidden", { status: 403 });
    rawDataUrl = reqRow.attachmentUrl;
    versionMs = reqRow.updatedAt.getTime();
  } else {
    const corr = await prisma.attendanceCorrection.findUnique({
      where: { id },
      select: {
        requestedById: true,
        attachmentUrl: true,
        updatedAt: true,
        requestedBy: { select: targetUserSelect },
      },
    });
    if (!corr?.attachmentUrl) return new NextResponse("Not found", { status: 404 });
    const allowed =
      corr.requestedById === actor.id || (await canAdminAccessTarget(actor, corr.requestedBy));
    if (!allowed) return new NextResponse("Forbidden", { status: 403 });
    rawDataUrl = corr.attachmentUrl;
    versionMs = corr.updatedAt.getTime();
  }

  const parsed = parseBase64DataUrl(rawDataUrl);
  if (!parsed) {
    return NextResponse.json({ error: "Unsupported attachment encoding" }, { status: 415 });
  }

  const etag = buildAttachmentEtag(kind as AttachmentKind, id, versionMs, parsed.bytes.byteLength);
  if (isIfNoneMatchHit(request.headers.get("if-none-match"), etag)) {
    return new NextResponse(null, {
      status: 304,
      headers: {
        "Cache-Control": "private, max-age=86400",
        ETag: etag,
      },
    });
  }

  return new NextResponse(Buffer.from(parsed.bytes), {
    headers: {
      "Content-Type": parsed.mimeType,
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, max-age=86400",
      ETag: etag,
    },
  });
}
