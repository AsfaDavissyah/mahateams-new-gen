import { describe, expect, it, beforeEach } from "vitest";
import {
  buildQrCardEtag,
  buildQrCardVersionHash,
  clearQrCardCacheForTests,
  getCachedQrCardBinary,
  getCachedQrCardSvg,
  isIfNoneMatchHit,
  setCachedQrCardBinary,
  setCachedQrCardSvg,
} from "@/lib/attendance/qr-card-cache";

describe("qr-card-cache", () => {
  const baseInput = {
    qrUid: "QR-001",
    issuedAtLabel: "Dec 10, 2026",
    name: "Jane Doe",
    email: "jane@kolega.local",
    studioName: "Mahative",
  };

  beforeEach(() => {
    clearQrCardCacheForTests();
  });

  it("produces stable version hash and changes when credential or profile changes", () => {
    const h1 = buildQrCardVersionHash(baseInput);
    const h2 = buildQrCardVersionHash({ ...baseInput });
    const hRotated = buildQrCardVersionHash({ ...baseInput, qrUid: "QR-002" });
    const hRenamed = buildQrCardVersionHash({ ...baseInput, name: "Jane Roe" });

    expect(h1).toBe(h2);
    expect(h1).toHaveLength(16);
    expect(hRotated).not.toBe(h1);
    expect(hRenamed).not.toBe(h1);
  });

  it("matches ETag variants including weak tags and comma-separated lists", () => {
    const hash = buildQrCardVersionHash(baseInput);
    const etag = buildQrCardEtag(hash, "png");
    const embedEtag = buildQrCardEtag(hash, "html", true);

    expect(etag).not.toBe(embedEtag);
    expect(isIfNoneMatchHit(etag, etag)).toBe(true);
    expect(isIfNoneMatchHit(`W/${etag}`, etag)).toBe(true);
    expect(isIfNoneMatchHit(`"other", ${etag}`, etag)).toBe(true);
    expect(isIfNoneMatchHit("*", etag)).toBe(true);
    expect(isIfNoneMatchHit(`"wrong"`, etag)).toBe(false);
    expect(isIfNoneMatchHit(null, etag)).toBe(false);
  });

  it("stores SVG and binary buffers and evicts oldest entry at capacity", () => {
    setCachedQrCardSvg("v1", "<svg>1</svg>", 2);
    setCachedQrCardSvg("v2", "<svg>2</svg>", 2);
    setCachedQrCardSvg("v3", "<svg>3</svg>", 2);

    expect(getCachedQrCardSvg("v1")).toBeUndefined();
    expect(getCachedQrCardSvg("v2")).toBe("<svg>2</svg>");
    expect(getCachedQrCardSvg("v3")).toBe("<svg>3</svg>");

    const bytes = new Uint8Array([1, 2, 3, 4]);
    setCachedQrCardBinary("v2", "png", bytes, 2);
    expect(getCachedQrCardBinary("v2", "png")).toEqual(bytes);
    expect(getCachedQrCardBinary("v2", "jpeg")).toBeUndefined();
  });
});
