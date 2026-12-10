import { createHash } from "node:crypto";

export type QrCardVersionInput = {
  qrUid: string;
  issuedAtLabel: string;
  name: string;
  email: string;
  studioName: string;
};

export type QrCardFormat = "html" | "svg" | "png" | "jpeg";
export type QrCardBinaryFormat = "png" | "jpeg";

const MAX_CACHE_ENTRIES = 100;
const svgCache = new Map<string, string>();
const binaryCache = new Map<string, Uint8Array>();

function setBounded<T>(cache: Map<string, T>, key: string, value: T, maxEntries: number) {
  if (cache.has(key)) {
    cache.delete(key);
  } else if (cache.size >= maxEntries) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) {
      cache.delete(oldestKey);
    }
  }
  cache.set(key, value);
}

/** Generate a short content-version hash so QR rotation or profile edits invalidate cache immediately. */
export function buildQrCardVersionHash(input: QrCardVersionInput): string {
  return createHash("sha256")
    .update(
      JSON.stringify([
        input.qrUid,
        input.issuedAtLabel,
        input.name,
        input.email,
        input.studioName,
      ])
    )
    .digest("hex")
    .slice(0, 16);
}

/** Build a quoted ETag for the QR card variant. */
export function buildQrCardEtag(
  versionHash: string,
  format: QrCardFormat,
  embed = false
): string {
  const variant = format === "html" && embed ? "html-embed" : format;
  return `"qr-${versionHash}-${variant}"`;
}

/** Check whether the request If-None-Match header matches the current ETag. */
export function isIfNoneMatchHit(
  ifNoneMatchHeader: string | null,
  etag: string
): boolean {
  if (!ifNoneMatchHeader) {
    return false;
  }

  return ifNoneMatchHeader
    .split(",")
    .map((candidate) => candidate.trim())
    .some((candidate) => {
      if (candidate === "*") {
        return true;
      }
      const normalized = candidate.startsWith("W/") ? candidate.slice(2).trim() : candidate;
      return normalized === etag;
    });
}

export function getCachedQrCardSvg(versionHash: string): string | undefined {
  return svgCache.get(versionHash);
}

export function setCachedQrCardSvg(
  versionHash: string,
  svg: string,
  maxEntries = MAX_CACHE_ENTRIES
): void {
  setBounded(svgCache, versionHash, svg, maxEntries);
}

export function getCachedQrCardBinary(
  versionHash: string,
  format: QrCardBinaryFormat
): Uint8Array | undefined {
  return binaryCache.get(`${versionHash}:${format}`);
}

export function setCachedQrCardBinary(
  versionHash: string,
  format: QrCardBinaryFormat,
  bytes: Uint8Array,
  maxEntries = MAX_CACHE_ENTRIES
): void {
  setBounded(binaryCache, `${versionHash}:${format}`, bytes, maxEntries);
}

export function clearQrCardCacheForTests(): void {
  svgCache.clear();
  binaryCache.clear();
}
