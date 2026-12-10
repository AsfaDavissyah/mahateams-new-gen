export type AttachmentKind = "request" | "correction" | "payslip";

/** Build on-demand API URL for a stored base64 attachment or payslip PDF. */
export function getAttachmentRouteUrl(kind: AttachmentKind, id: string): string {
  return `/api/attachments/${kind}/${id}`;
}

/** Parse a `data:<mime>;base64,<payload>` string into raw bytes + MIME type. */
export function parseBase64DataUrl(
  dataUrl: string
): { mimeType: string; bytes: Uint8Array } | null {
  if (!dataUrl.startsWith("data:")) {
    return null;
  }

  const marker = ";base64,";
  const markerIndex = dataUrl.indexOf(marker);
  if (markerIndex === -1) {
    return null;
  }

  const mimeType = dataUrl.slice(5, markerIndex).trim() || "application/octet-stream";
  const base64Payload = dataUrl.slice(markerIndex + marker.length);
  const buffer = Buffer.from(base64Payload, "base64");

  return {
    mimeType,
    bytes: new Uint8Array(buffer),
  };
}

/** Build a deterministic weak-safe ETag for immutable/rarely-changing stored blobs. */
export function buildAttachmentEtag(
  kind: AttachmentKind,
  id: string,
  versionMs: number,
  byteLength: number
): string {
  return `"att-${kind}-${id}-${versionMs}-${byteLength}"`;
}
