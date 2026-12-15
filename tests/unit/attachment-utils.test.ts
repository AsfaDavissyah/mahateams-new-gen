import { describe, expect, it } from "vitest";
import {
  buildAttachmentEtag,
  getAttachmentRouteUrl,
  parseBase64DataUrl,
} from "@/lib/attendance/attachment-utils";

describe("attachment-utils", () => {
  it("builds stable route URLs and ETags", () => {
    expect(getAttachmentRouteUrl("request", "req-1")).toBe("/api/attachments/request/req-1");
    expect(getAttachmentRouteUrl("payslip", "pay-2")).toBe("/api/attachments/payslip/pay-2");

    const etag = buildAttachmentEtag("correction", "cor-9", 1700000000000, 128);
    expect(etag).toBe('"att-correction-cor-9-1700000000000-128"');
  });

  it("parses valid base64 data URLs and rejects invalid ones", () => {
    const rawText = "hello kolega";
    const dataUrl = `data:image/png;base64,${Buffer.from(rawText).toString("base64")}`;
    const parsed = parseBase64DataUrl(dataUrl);

    expect(parsed).not.toBeNull();
    expect(parsed?.mimeType).toBe("image/png");
    expect(Buffer.from(parsed?.bytes ?? []).toString("utf8")).toBe(rawText);

    expect(parseBase64DataUrl("https://example.com/file.png")).toBeNull();
    expect(parseBase64DataUrl("data:text/plain,not-base64")).toBeNull();
  });
});
