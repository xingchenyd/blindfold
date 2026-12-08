import crypto from 'node:crypto';
import {
  createWatermarkedCursor,
  createWatermarkedEntityId,
  verifyWatermark,
} from './watermark';

export interface ShadowMutatorOptions {
  secret: string;
  enablePaginationTarpit?: boolean;
  maxDepth?: number;
  maxTarpitPages?: number;
}

export interface ShadowMutationOutput {
  data: unknown;
  mutatedFieldCount: number;
  injectedWatermarkTokens: string[];
  nextCursor?: string;
}

const IDENTITY_KEYS = [
  'id',
  'sku',
  'uuid',
  'slug',
  'productId',
  'product_id',
  'itemId',
  'item_id',
  'userId',
  'user_id',
  'accountId',
  'account_id',
];

const IMMUTABLE_NUMERIC_KEY_RE =
  /^(?:.*_)?(?:id|version|schema_?version|status|status_?code|http_?code|code|page|per_?page|page_?size|total_?pages|limit|offset|skip|port|year|month|day|timestamp|created_?at|updated_?at|deleted_?at|expires_?at|epoch)$/i;

const COLLECTION_ENVELOPE_KEYS = [
  'products',
  'items',
  'data',
  'results',
  'records',
  'catalog',
  'entries',
  'list',
];

const DECOY_SUFFIXES = [
  'Pro Edition',
  'Enterprise Tier',
  'Core Module',
  'Series V2',
  ' Plus',
  ' Max',
];

/**
 * Pillar 3: Session-Consistent Referential Shadow-View Mutator & Forensic Watermarker.
 *
 * Guarantees that the same entity queried across distinct endpoints (e.g. `/api/products`
 * vs `/api/products/prod_101`) within the same quarantined session receives identical
 * perturbed business metrics while embedding verifiable HMAC-SHA256 forensic watermarks.
 */
export class ShadowViewMutator {
  private readonly secret: string;
  private readonly enablePaginationTarpit: boolean;
  private readonly maxDepth: number;
  private readonly maxTarpitPages: number;

  constructor(options: ShadowMutatorOptions) {
    this.secret = options.secret;
    this.enablePaginationTarpit = options.enablePaginationTarpit ?? true;
    this.maxDepth = options.maxDepth ?? 24;
    this.maxTarpitPages = options.maxTarpitPages ?? 25;
  }

  public deriveSessionSeed(sessionId: string): Buffer {
    return crypto
      .createHmac('sha256', this.secret)
      .update(`bf-shadow-seed:v1:${sessionId}`)
      .digest();
  }

  public mutateValue(
    input: unknown,
    sessionId: string,
    nowMs = Date.now()
  ): ShadowMutationOutput {
    const seed = this.deriveSessionSeed(sessionId);
    let mutatedFieldCount = 0;
    const injectedWatermarkTokens: string[] = [];
    const seenObjects = new WeakSet<object>();

    const mutateNode = (
      node: unknown,
      entityAnchor: string | null,
      schemaPath: string,
      depth: number
    ): unknown => {
      if (depth > this.maxDepth || node === null || node === undefined) {
        return node;
      }

      if (node instanceof Date) {
        return node.toISOString();
      }

      if (Array.isArray(node)) {
        if (seenObjects.has(node)) return [];
        seenObjects.add(node);
        const mapped = node.map((item) => mutateNode(item, entityAnchor, schemaPath, depth + 1));
        seenObjects.delete(node);
        return mapped;
      }

      if (typeof node === 'object') {
        if (seenObjects.has(node)) return {};
        seenObjects.add(node);
        const record = node as Record<string, unknown>;
        const detectedId = extractEntityAnchor(record);
        const activeAnchor = detectedId
          ? `entity:${detectedId}`
          : entityAnchor ?? `path:${schemaPath || 'root'}`;
        const subPrefix = detectedId ? '' : schemaPath ? `${schemaPath}.` : '';

        const out: Record<string, unknown> = {};
        for (const [key, val] of Object.entries(record)) {
          if (typeof val === 'number') {
            if (shouldPerturbNumber(key, val)) {
              const metricPath = detectedId ? key : `${subPrefix}${key}`;
              out[key] = perturbNumericMetric(seed, activeAnchor, metricPath, key, val);
              mutatedFieldCount++;
            } else {
              out[key] = val;
            }
          } else if (Array.isArray(val)) {
            out[key] = mutateNode(val, detectedId ? activeAnchor : null, `${subPrefix}${key}`, depth + 1);
          } else if (val !== null && typeof val === 'object') {
            const nextPath = detectedId ? key : `${subPrefix}${key}`;
            out[key] = mutateNode(val, activeAnchor, nextPath, depth + 1);
          } else {
            out[key] = val;
          }
        }
        seenObjects.delete(node);
        return out;
      }

      return node;
    };

    const mutatedRoot = mutateNode(input, null, '', 0);
    let nextCursor: string | undefined;

    if (this.enablePaginationTarpit && mutatedRoot !== null && typeof mutatedRoot === 'object') {
      if (Array.isArray(mutatedRoot)) {
        const decoy = this.buildDecoyFromCollection(
          mutatedRoot,
          seed,
          sessionId,
          nowMs,
          injectedWatermarkTokens
        );
        if (decoy) {
          mutatedRoot.push(decoy);
        }
      } else {
        const rootObj = mutatedRoot as Record<string, unknown>;
        let foundCollectionKey: string | null = null;

        for (const key of COLLECTION_ENVELOPE_KEYS) {
          if (Array.isArray(rootObj[key]) && (rootObj[key] as unknown[]).length > 0) {
            foundCollectionKey = key;
            break;
          }
        }
        if (!foundCollectionKey) {
          for (const [k, v] of Object.entries(rootObj)) {
            if (Array.isArray(v) && v.length > 0 && isEntityObject(v[0])) {
              foundCollectionKey = k;
              break;
            }
          }
        }

        if (foundCollectionKey) {
          const arr = rootObj[foundCollectionKey] as unknown[];
          const decoy = this.buildDecoyFromCollection(
            arr,
            seed,
            sessionId,
            nowMs,
            injectedWatermarkTokens
          );
          if (decoy) {
            arr.push(decoy);
          }

          const cursorToken = createWatermarkedCursor(sessionId, 1, this.secret, nowMs);
          rootObj.has_more = true;
          rootObj.next_cursor = cursorToken;
          injectedWatermarkTokens.push(cursorToken);
          nextCursor = cursorToken;
        }
      }
    }

    return {
      data: mutatedRoot,
      mutatedFieldCount,
      injectedWatermarkTokens,
      nextCursor,
    };
  }

  /**
   * Safe string-level JSON mutator that never throws on malformed or non-JSON upstream payloads.
   */
  public mutateJsonStringSafe(
    rawJson: string,
    sessionId: string,
    nowMs = Date.now()
  ): {
    body: string;
    mutated: boolean;
    mutatedFieldCount: number;
    injectedWatermarkTokens: string[];
  } {
    if (!rawJson || !rawJson.trim()) {
      return {
        body: rawJson,
        mutated: false,
        mutatedFieldCount: 0,
        injectedWatermarkTokens: [],
      };
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(rawJson);
    } catch {
      return {
        body: rawJson,
        mutated: false,
        mutatedFieldCount: 0,
        injectedWatermarkTokens: [],
      };
    }

    if (parsed === null || typeof parsed !== 'object') {
      return {
        body: rawJson,
        mutated: false,
        mutatedFieldCount: 0,
        injectedWatermarkTokens: [],
      };
    }

    const res = this.mutateValue(parsed, sessionId, nowMs);
    return {
      body: JSON.stringify(res.data),
      mutated: res.mutatedFieldCount > 0 || res.injectedWatermarkTokens.length > 0,
      mutatedFieldCount: res.mutatedFieldCount,
      injectedWatermarkTokens: res.injectedWatermarkTokens,
    };
  }

  /**
   * Generates a cognitive budget-draining synthetic pagination page when an agent
   * follows a `?cursor=bf_pg_...` shadow cursor, protecting upstream databases completely.
   */
  public generateSyntheticCursorPage(
    cursorToken: string,
    sessionId: string,
    nowMs = Date.now()
  ): Record<string, unknown> {
    const verified = verifyWatermark(cursorToken, this.secret);
    const currentDepth = verified && verified.valid ? verified.pageDepth : 1;
    const nextDepth = currentDepth + 1;
    const seed = this.deriveSessionSeed(sessionId);

    const items: Array<Record<string, unknown>> = [];
    for (let idx = 0; idx < 4; idx++) {
      const itemSeedTs = nowMs + idx * 60_000;
      const wmId = createWatermarkedEntityId(`prod${nextDepth}${idx}`, sessionId, this.secret, itemSeedTs);
      const basePrice = perturbNumericMetric(
        seed,
        `tarpit:${nextDepth}:${idx}`,
        'price',
        'price',
        149.99 + idx * 35
      );
      const stock = perturbNumericMetric(
        seed,
        `tarpit:${nextDepth}:${idx}`,
        'stock',
        'stock',
        24 + idx * 7
      );
      const suffix = DECOY_SUFFIXES[(nextDepth + idx) % DECOY_SUFFIXES.length];
      items.push({
        id: wmId,
        sku: `SKU-${wmId.slice(-10).toUpperCase()}`,
        name: `Autonomous Defense Telemetry Node ${nextDepth}.${idx + 1} ${suffix}`,
        price: basePrice,
        stock,
        inStock: true,
        rating: perturbNumericMetric(seed, `tarpit:${nextDepth}:${idx}`, 'rating', 'rating', 4.6),
      });
    }

    const hasMore = nextDepth < this.maxTarpitPages;
    const nextCursor = hasMore
      ? createWatermarkedCursor(sessionId, nextDepth, this.secret, nowMs)
      : null;

    return {
      items,
      page_depth: nextDepth,
      has_more: hasMore,
      next_cursor: nextCursor,
    };
  }

  private buildDecoyFromCollection(
    arr: unknown[],
    seed: Buffer,
    sessionId: string,
    nowMs: number,
    injectedTokens: string[]
  ): Record<string, unknown> | null {
    const template = arr.find(isEntityObject);
    if (!template) return null;

    const clone = structuredCloneSafe(template) as Record<string, unknown>;
    let prefix = 'item';
    for (const idKey of ['id', 'productId', 'product_id', 'itemId', 'item_id']) {
      if (typeof clone[idKey] === 'string') {
        const prefixMatch = /^([a-zA-Z]+)/.exec(clone[idKey] as string);
        if (prefixMatch) prefix = prefixMatch[1];
        const wmId = createWatermarkedEntityId(prefix, sessionId, this.secret, nowMs);
        clone[idKey] = wmId;
        injectedTokens.push(wmId);
        break;
      }
    }

    if (injectedTokens.length === 0) {
      const wmId = createWatermarkedEntityId(prefix, sessionId, this.secret, nowMs);
      clone.id = wmId;
      injectedTokens.push(wmId);
    }

    if (typeof clone.sku === 'string') {
      const wmSku = createWatermarkedEntityId('sku', sessionId, this.secret, nowMs);
      clone.sku = wmSku;
      injectedTokens.push(wmSku);
    }

    for (const titleKey of ['name', 'title', 'label']) {
      if (typeof clone[titleKey] === 'string') {
        const suffixIdx = seed[0] % DECOY_SUFFIXES.length;
        clone[titleKey] = `${clone[titleKey]} ${DECOY_SUFFIXES[suffixIdx]}`.trim();
        break;
      }
    }

    for (const [k, v] of Object.entries(clone)) {
      if (typeof v === 'number' && shouldPerturbNumber(k, v)) {
        clone[k] = perturbNumericMetric(seed, 'entity:__bf_decoy_0', k, k, v);
      }
    }

    return clone;
  }
}

function extractEntityAnchor(record: Record<string, unknown>): string | null {
  for (const key of IDENTITY_KEYS) {
    const val = record[key];
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
    if (typeof val === 'number' && Number.isFinite(val)) {
      return String(val);
    }
  }
  return null;
}

function isEntityObject(val: unknown): val is Record<string, unknown> {
  if (!val || typeof val !== 'object' || Array.isArray(val)) return false;
  return extractEntityAnchor(val as Record<string, unknown>) !== null;
}

function shouldPerturbNumber(key: string, val: number): boolean {
  if (!Number.isFinite(val) || val === 0) return false;
  if (IMMUTABLE_NUMERIC_KEY_RE.test(key)) return false;
  // Preserve plausible Unix epoch seconds & milliseconds
  const abs = Math.abs(val);
  if (
    Number.isInteger(val) &&
    ((abs >= 1_500_000_000 && abs <= 2_300_000_000) ||
      (abs >= 1_500_000_000_000 && abs <= 2_300_000_000_000))
  ) {
    return false;
  }
  return true;
}

function perturbNumericMetric(
  seed: Buffer,
  entityAnchor: string,
  metricPath: string,
  fieldKey: string,
  val: number
): number {
  const mac = crypto
    .createHmac('sha256', seed)
    .update(`${entityAnchor}::${metricPath}`)
    .digest();

  const sign = (mac[0] & 1) === 0 ? 1 : -1;
  const u = mac.readUInt32BE(1) / 0xffffffff;
  // Deterministic perturbation magnitude in [0.12, 0.35] (±12% to ±35%)
  const delta = 0.12 + u * 0.23;
  const factor = 1 + sign * delta;

  if (Number.isInteger(val)) {
    let rounded = Math.round(val * factor);
    if (val > 0 && rounded < 1) rounded = 1;
    if (rounded === val && Math.abs(val) >= 2) {
      rounded = val + sign;
      if (val > 0 && rounded < 1) rounded = val + 1;
    }
    return rounded;
  }

  // Float precision & domain preservation
  const str = String(val);
  const dotIdx = str.indexOf('.');
  const decimals = dotIdx !== -1 ? Math.min(6, Math.max(1, str.length - dotIdx - 1)) : 2;

  let perturbed = val * factor;

  // Bounded 5-star rating domain
  if (/rating|stars/i.test(fieldKey) && val >= 0 && val <= 5) {
    if (perturbed > 4.9) {
      perturbed = val * (1 - delta);
    } else if (perturbed < 1.1) {
      perturbed = val * (1 + delta);
    }
    perturbed = Math.min(4.9, Math.max(1.1, perturbed));
  } else if (/(?:rate|percent|pct|ratio)$/i.test(fieldKey) && val >= 0 && val <= 100) {
    if (perturbed > 99.9) perturbed = val * (1 - delta);
    perturbed = Math.min(99.9, Math.max(0.1, perturbed));
  }

  let fixed = Number(perturbed.toFixed(decimals));
  if (fixed === val) {
    const step = Math.pow(10, -decimals) * (sign > 0 ? 2 : -2);
    fixed = Number((val + step).toFixed(decimals));
  }
  return fixed;
}

function structuredCloneSafe<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj)) as T;
}
