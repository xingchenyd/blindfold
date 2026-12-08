import crypto from 'node:crypto';
import type { SessionRecord } from '../types';

export interface SessionStoreOptions {
  secret: string;
  maxSessions?: number;
  sessionTtlMs?: number;
  priorProbability?: number;
  cookieName?: string;
}

export function probabilityToLogOdds(p: number): number {
  const clamped = Math.min(0.999999, Math.max(0.000001, p));
  return Math.log(clamped / (1 - clamped));
}

export function logOddsToProbability(logOdds: number): number {
  if (logOdds >= 35) return 1;
  if (logOdds <= -35) return 0;
  return 1 / (1 + Math.exp(-logOdds));
}

/**
 * Bounded O(1) LRU Session Store with HMAC-SHA256 signed session cookie verification.
 * Protects server memory against cookieless session-flood DoS attacks.
 */
export class SessionStore {
  private readonly store = new Map<string, SessionRecord>();
  private readonly secretKey: Buffer;
  private readonly maxSessions: number;
  private readonly sessionTtlMs: number;
  private readonly initialLogOdds: number;
  private readonly initialProbability: number;
  public readonly cookieName: string;
  private evictedCount = 0;

  constructor(options: SessionStoreOptions) {
    this.secretKey = crypto.createHash('sha256').update(`bf-session:${options.secret}`).digest();
    this.maxSessions = Math.max(16, options.maxSessions ?? 10_000);
    this.sessionTtlMs = Math.max(1_000, options.sessionTtlMs ?? 30 * 60 * 1_000);
    this.initialProbability = Math.min(0.95, Math.max(0.001, options.priorProbability ?? 0.12));
    this.initialLogOdds = probabilityToLogOdds(this.initialProbability);
    this.cookieName = options.cookieName ?? '__bf_sid';
  }

  public get size(): number {
    return this.store.size;
  }

  public get totalEvicted(): number {
    return this.evictedCount;
  }

  public signSessionId(sessionId: string): string {
    const mac = crypto
      .createHmac('sha256', this.secretKey)
      .update(sessionId)
      .digest('base64url')
      .slice(0, 22);
    return `${sessionId}.${mac}`;
  }

  public verifySignedCookie(cookieValue: string | undefined): string | null {
    if (!cookieValue || typeof cookieValue !== 'string') return null;
    const dotIndex = cookieValue.indexOf('.');
    if (dotIndex <= 0 || dotIndex >= cookieValue.length - 1) return null;
    const sessionId = cookieValue.slice(0, dotIndex);
    if (!/^[a-zA-Z0-9_-]{12,64}$/.test(sessionId)) return null;
    const providedMac = cookieValue.slice(dotIndex + 1);
    const expectedMac = crypto
      .createHmac('sha256', this.secretKey)
      .update(sessionId)
      .digest('base64url')
      .slice(0, 22);

    const a = Buffer.from(providedMac, 'utf8');
    const b = Buffer.from(expectedMac, 'utf8');
    if (a.length !== b.length) return null;
    return crypto.timingSafeEqual(a, b) ? sessionId : null;
  }

  public parseSessionFromCookieHeader(cookieHeader: string | undefined): string | null {
    if (!cookieHeader) return null;
    const parts = cookieHeader.split(';');
    for (const part of parts) {
      const eq = part.indexOf('=');
      if (eq === -1) continue;
      const name = part.slice(0, eq).trim();
      if (name === this.cookieName) {
        const rawVal = part.slice(eq + 1).trim();
        let decoded = rawVal;
        try {
          decoded = decodeURIComponent(rawVal);
        } catch {
          decoded = rawVal;
        }
        const verified = this.verifySignedCookie(decoded);
        if (verified) return verified;
      }
    }
    return null;
  }

  public resolveOrCreate(cookieHeader: string | undefined, now = Date.now()): {
    session: SessionRecord;
    isNewCookie: boolean;
    setCookieHeader?: string;
  } {
    const existingId = this.parseSessionFromCookieHeader(cookieHeader);
    if (existingId) {
      const session = this.getOrCreateById(existingId, now);
      return { session, isNewCookie: false };
    }

    const freshId = `bfs_${crypto.randomBytes(12).toString('base64url')}`;
    const session = this.getOrCreateById(freshId, now);
    const signed = this.signSessionId(freshId);
    const maxAgeSec = Math.floor(this.sessionTtlMs / 1000);
    const setCookieHeader = `${this.cookieName}=${encodeURIComponent(signed)}; Path=/; Max-Age=${maxAgeSec}; HttpOnly; SameSite=Lax`;
    return { session, isNewCookie: true, setCookieHeader };
  }

  public get(sessionId: string, now = Date.now()): SessionRecord | undefined {
    const record = this.store.get(sessionId);
    if (!record) return undefined;
    if (now - record.updatedAt > this.sessionTtlMs) {
      this.store.delete(sessionId);
      return undefined;
    }
    // Promote to MRU position in O(1)
    this.store.delete(sessionId);
    this.store.set(sessionId, record);
    return record;
  }

  public getOrCreateById(sessionId: string, now = Date.now()): SessionRecord {
    const existing = this.get(sessionId, now);
    if (existing) {
      existing.updatedAt = now;
      return existing;
    }

    this.evictIfNeeded(now);

    const created: SessionRecord = {
      sessionId,
      createdAt: now,
      updatedAt: now,
      logOdds: this.initialLogOdds,
      probability: this.initialProbability,
      quarantined: false,
      canaryTripped: false,
      assistiveVerified: false,
      eventCount: 0,
      shadowRequestCount: 0,
      reasons: [],
    };
    this.store.set(sessionId, created);
    return created;
  }

  private evictIfNeeded(now: number): void {
    // First sweep expired oldest entries from the LRU head
    while (this.store.size > 0) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey === undefined) break;
      const oldest = this.store.get(oldestKey);
      if (oldest && now - oldest.updatedAt > this.sessionTtlMs) {
        this.store.delete(oldestKey);
        this.evictedCount++;
      } else {
        break;
      }
    }

    // Enforce strict maxSessions cap via O(1) LRU head eviction
    while (this.store.size >= this.maxSessions) {
      const lruKey = this.store.keys().next().value;
      if (lruKey === undefined) break;
      this.store.delete(lruKey);
      this.evictedCount++;
    }
  }
}
