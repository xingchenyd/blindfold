import crypto from 'node:crypto';

export interface UnsealResult<T> {
  payload: T;
  unsealedCount: number;
  rejectedReplayCount: number;
  trippedHoneyFields: string[];
}

/**
 * Stateless session-bound AES-256-GCM polymorphic field sealer & ingress unsealer.
 * Uses `sessionId` as GCM Associated Authenticated Data (AAD) so sealed field tokens
 * cannot be replayed across different sessions and require zero unbounded server lookup state.
 */
export class PolymorphicFieldSealer {
  private readonly aesKey: Buffer;
  private readonly ivKey: Buffer;
  private readonly honeyKey: Buffer;

  constructor(secret: string) {
    this.aesKey = crypto.createHash('sha256').update(`bf-aes-seal:${secret}`).digest();
    this.ivKey = crypto.createHash('sha256').update(`bf-iv-seal:${secret}`).digest();
    this.honeyKey = crypto.createHash('sha256').update(`bf-honey:${secret}`).digest();
  }

  public sealFieldName(origName: string, sessionId: string): string {
    if (!origName || origName.startsWith('bf_s_') || origName.startsWith('bf_h_')) {
      return origName;
    }
    const iv = crypto
      .createHmac('sha256', this.ivKey)
      .update(`${sessionId}\0${origName}`)
      .digest()
      .subarray(0, 12);

    const cipher = crypto.createCipheriv('aes-256-gcm', this.aesKey, iv, { authTagLength: 12 });
    cipher.setAAD(Buffer.from(sessionId, 'utf8'));
    const encrypted = Buffer.concat([cipher.update(origName, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    return `bf_s_${Buffer.concat([iv, encrypted, tag]).toString('base64url')}`;
  }

  public unsealFieldName(token: string, sessionId: string): string | null {
    if (!token.startsWith('bf_s_')) return null;
    try {
      const buf = Buffer.from(token.slice(5), 'base64url');
      if (buf.length < 25) return null; // 12B IV + >=1B ciphertext + 12B tag
      const iv = buf.subarray(0, 12);
      const tag = buf.subarray(buf.length - 12);
      const ciphertext = buf.subarray(12, buf.length - 12);

      const decipher = crypto.createDecipheriv('aes-256-gcm', this.aesKey, iv, {
        authTagLength: 12,
      });
      decipher.setAAD(Buffer.from(sessionId, 'utf8'));
      decipher.setAuthTag(tag);
      const plain = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
      return plain.toString('utf8');
    } catch {
      return null;
    }
  }

  public createHoneyFieldName(sessionId: string, slot = 0): string {
    const mac = crypto
      .createHmac('sha256', this.honeyKey)
      .update(`field:${sessionId}:${slot}`)
      .digest('base64url')
      .slice(0, 16);
    return `bf_h_${slot}_${mac}`;
  }

  public createCanaryLinkToken(sessionId: string, label = 'export'): string {
    const mac = crypto
      .createHmac('sha256', this.honeyKey)
      .update(`link:${sessionId}:${label}`)
      .digest('base64url')
      .slice(0, 18);
    return `${label}_${mac}`;
  }

  public unsealUrlEncodedBody(rawBody: string, sessionId: string): UnsealResult<string> {
    const inputParams = new URLSearchParams(rawBody);
    const outParams = new URLSearchParams();
    let unsealedCount = 0;
    let rejectedReplayCount = 0;
    const trippedHoneyFields: string[] = [];

    for (const [key, value] of inputParams.entries()) {
      if (key.startsWith('bf_h_')) {
        // Legitimate browser form submits leave invisible honey inputs empty ("");
        // autonomous form-filling agents populate them with non-empty values.
        if (value.trim().length > 0) {
          trippedHoneyFields.push(key);
        }
        continue;
      }

      if (key.startsWith('bf_s_')) {
        const orig = this.unsealFieldName(key, sessionId);
        if (orig !== null) {
          outParams.append(orig, value);
          unsealedCount++;
        } else {
          rejectedReplayCount++;
        }
        continue;
      }

      outParams.append(key, value);
    }

    return {
      payload: outParams.toString(),
      unsealedCount,
      rejectedReplayCount,
      trippedHoneyFields,
    };
  }

  public unsealJsonValue(input: unknown, sessionId: string, depth = 0): UnsealResult<unknown> {
    let unsealedCount = 0;
    let rejectedReplayCount = 0;
    const trippedHoneyFields: string[] = [];

    const walk = (val: unknown, d: number): unknown => {
      if (d > 32 || val === null || val === undefined) return val;
      if (Array.isArray(val)) {
        return val.map((item) => walk(item, d + 1));
      }
      if (typeof val === 'object') {
        const out: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
          if (k.startsWith('bf_h_')) {
            const isFilled =
              (typeof v === 'string' && v.trim().length > 0) ||
              (typeof v === 'number' && !Number.isNaN(v)) ||
              (typeof v === 'boolean' && v === true);
            if (isFilled) {
              trippedHoneyFields.push(k);
            }
            continue;
          }

          if (k.startsWith('bf_s_')) {
            const orig = this.unsealFieldName(k, sessionId);
            if (orig !== null) {
              out[orig] = walk(v, d + 1);
              unsealedCount++;
            } else {
              rejectedReplayCount++;
            }
            continue;
          }

          out[k] = walk(v, d + 1);
        }
        return out;
      }
      return val;
    };

    const payload = walk(input, depth);
    return {
      payload,
      unsealedCount,
      rejectedReplayCount,
      trippedHoneyFields,
    };
  }
}
