import crypto from 'node:crypto';
import type { VerifiedWatermark } from '../types';

function deriveWatermarkKey(secret: string): Buffer {
  return crypto.createHash('sha256').update(`bf-watermark-v1:${secret}`).digest();
}

export function computeSessionFingerprint(sessionId: string, secret: string): string {
  const key = deriveWatermarkKey(secret);
  return crypto
    .createHmac('sha256', key)
    .update(`sid:${sessionId}`)
    .digest()
    .subarray(0, 4)
    .toString('hex');
}

/**
 * Generates a verifiable forensic watermarked entity ID (e.g. `prod_bfwm_<32-hex>`)
 * embedding a 32-bit session fingerprint, 32-bit UTC minute timestamp, and 64-bit HMAC-SHA256 tag.
 */
export function createWatermarkedEntityId(
  prefix: string,
  sessionId: string,
  secret: string,
  nowMs = Date.now()
): string {
  const key = deriveWatermarkKey(secret);
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9]/g, '').slice(0, 12) || 'item';
  const sidBytes = crypto
    .createHmac('sha256', key)
    .update(`sid:${sessionId}`)
    .digest()
    .subarray(0, 4);

  const epochMinutes = Math.max(0, Math.floor(nowMs / 60_000));
  const payload = Buffer.alloc(8);
  sidBytes.copy(payload, 0);
  payload.writeUInt32BE(epochMinutes >>> 0, 4);

  const tag = crypto
    .createHmac('sha256', key)
    .update('ent:')
    .update(payload)
    .digest()
    .subarray(0, 8);

  return `${cleanPrefix}_bfwm_${Buffer.concat([payload, tag]).toString('hex')}`;
}

/**
 * Generates a signed pagination cursor (`bf_pg_<base64url>`) for cognitive budget-draining pagination loops.
 */
export function createWatermarkedCursor(
  sessionId: string,
  pageDepth: number,
  secret: string,
  nowMs = Date.now()
): string {
  const key = deriveWatermarkKey(secret);
  const sidBytes = crypto
    .createHmac('sha256', key)
    .update(`sid:${sessionId}`)
    .digest()
    .subarray(0, 4);

  const epochMinutes = Math.max(0, Math.floor(nowMs / 60_000));
  const clampedDepth = Math.min(65535, Math.max(1, Math.floor(pageDepth)));

  const payload = Buffer.alloc(10);
  sidBytes.copy(payload, 0);
  payload.writeUInt32BE(epochMinutes >>> 0, 4);
  payload.writeUInt16BE(clampedDepth, 8);

  const tag = crypto
    .createHmac('sha256', key)
    .update('cur:')
    .update(payload)
    .digest()
    .subarray(0, 10);

  return `bf_pg_${Buffer.concat([payload, tag]).toString('base64url')}`;
}

/**
 * Cryptographically verifies a single Blindfold watermark token (either `*_bfwm_*` entity ID or `bf_pg_*` cursor).
 */
export function verifyWatermark(rawToken: string, secret: string): VerifiedWatermark | null {
  if (!rawToken || typeof rawToken !== 'string') return null;
  const trimmed = rawToken.trim();
  const key = deriveWatermarkKey(secret);

  // 1. Entity ID watermark: <prefix>_bfwm_<32-hex>
  const entMatch = /(?:^|[a-zA-Z0-9]+_)bfwm_([0-9a-fA-F]{32})$/.exec(trimmed);
  if (entMatch) {
    const buf = Buffer.from(entMatch[1].toLowerCase(), 'hex');
    if (buf.length !== 16) return null;
    const payload = buf.subarray(0, 8);
    const providedTag = buf.subarray(8, 16);
    const expectedTag = crypto
      .createHmac('sha256', key)
      .update('ent:')
      .update(payload)
      .digest()
      .subarray(0, 8);

    const valid = crypto.timingSafeEqual(providedTag, expectedTag);
    const sessionFingerprint = payload.subarray(0, 4).toString('hex');
    const epochMinutes = payload.readUInt32BE(4);
    return {
      valid,
      type: 'entity-id',
      rawToken: trimmed,
      sessionFingerprint,
      issuedAtEpochMinutes: epochMinutes,
      issuedAtMinuteUtc: new Date(epochMinutes * 60_000).toISOString(),
      pageDepth: 0,
    };
  }

  // 2. Pagination cursor watermark: bf_pg_<27-char-base64url>
  if (trimmed.startsWith('bf_pg_')) {
    try {
      const buf = Buffer.from(trimmed.slice(6), 'base64url');
      if (buf.length !== 20) return null;
      const payload = buf.subarray(0, 10);
      const providedTag = buf.subarray(10, 20);
      const expectedTag = crypto
        .createHmac('sha256', key)
        .update('cur:')
        .update(payload)
        .digest()
        .subarray(0, 10);

      const valid = crypto.timingSafeEqual(providedTag, expectedTag);
      const sessionFingerprint = payload.subarray(0, 4).toString('hex');
      const epochMinutes = payload.readUInt32BE(4);
      const pageDepth = payload.readUInt16BE(8);
      return {
        valid,
        type: 'pagination-cursor',
        rawToken: trimmed,
        sessionFingerprint,
        issuedAtEpochMinutes: epochMinutes,
        issuedAtMinuteUtc: new Date(epochMinutes * 60_000).toISOString(),
        pageDepth,
      };
    } catch {
      return null;
    }
  }

  return null;
}

/**
 * Scans an arbitrary text dump, JSON response, CSV export, or log snippet
 * and extracts + verifies every embedded Blindfold forensic watermark.
 */
export function extractWatermarks(
  input: string | unknown,
  secret: string,
  onlyValid = true
): VerifiedWatermark[] {
  const text = typeof input === 'string' ? input : JSON.stringify(input ?? '');
  const candidates = new Set<string>();

  const entRegex = /\b([a-zA-Z0-9]+_bfwm_[0-9a-fA-F]{32}|bfwm_[0-9a-fA-F]{32})\b/g;
  let m: RegExpExecArray | null;
  while ((m = entRegex.exec(text)) !== null) {
    candidates.add(m[1]);
  }

  const curRegex = /\b(bf_pg_[A-Za-z0-9_-]{24,32})\b/g;
  while ((m = curRegex.exec(text)) !== null) {
    candidates.add(m[1]);
  }

  const results: VerifiedWatermark[] = [];
  for (const token of candidates) {
    const verified = verifyWatermark(token, secret);
    if (verified && (!onlyValid || verified.valid)) {
      results.push(verified);
    }
  }
  return results;
}
