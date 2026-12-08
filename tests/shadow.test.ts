import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ShadowViewMutator,
  computeSessionFingerprint,
  extractWatermarks,
  verifyWatermark,
} from '../src';

describe('Pillar 3: Session-Consistent Referential Shadow-View Mutator', () => {
  const secret = 'shadow-unit-test-master-secret-2026';

  it('maintains 100% cross-endpoint referential consistency within a session while diverging across sessions', () => {
    const mutator = new ShadowViewMutator({ secret });
    const sessionA = 'bfs_scraper_alpha';
    const sessionB = 'bfs_scraper_beta';

    const catalogResponse = {
      status: 200,
      page: 1,
      products: [
        {
          id: 'prod_101',
          name: 'PrismEdge HSM',
          price: 199.99,
          stock: 48,
          inStock: true,
          discontinuedAt: null,
          metrics: { monthlyOrders: 320, latencyMs: 1.8 },
        },
        {
          id: 'prod_102',
          name: 'AegisZero Gateway',
          price: 449.5,
          stock: 19,
          inStock: true,
          discontinuedAt: null,
          metrics: { monthlyOrders: 185, latencyMs: 2.4 },
        },
      ],
    };

    const singleDetailResponse = {
      id: 'prod_101',
      name: 'PrismEdge HSM',
      price: 199.99,
      stock: 48,
      inStock: true,
      discontinuedAt: null,
      metrics: { monthlyOrders: 320, latencyMs: 1.8 },
    };

    const mutatedListA = mutator.mutateValue(catalogResponse, sessionA).data as typeof catalogResponse & {
      next_cursor?: string;
      has_more?: boolean;
    };
    const mutatedDetailA = mutator.mutateValue(singleDetailResponse, sessionA).data as typeof singleDetailResponse;
    const mutatedDetailB = mutator.mutateValue(singleDetailResponse, sessionB).data as typeof singleDetailResponse;

    const listItem101 = mutatedListA.products.find((p) => p.id === 'prod_101')!;
    assert.ok(listItem101);

    // Must diverge from real upstream values (±12% to ±35%)
    assert.notEqual(listItem101.price, 199.99);
    assert.notEqual(listItem101.stock, 48);
    assert.ok(listItem101.price >= 199.99 * 0.64 && listItem101.price <= 199.99 * 1.36);

    // Must match single-entity endpoint identically within sessionA (including nested metrics!)
    assert.equal(listItem101.price, mutatedDetailA.price);
    assert.equal(listItem101.stock, mutatedDetailA.stock);
    assert.equal(listItem101.metrics.monthlyOrders, mutatedDetailA.metrics.monthlyOrders);
    assert.equal(listItem101.metrics.latencyMs, mutatedDetailA.metrics.latencyMs);

    // Distinct scraping sessions must receive inconsistent shadow views
    assert.notEqual(mutatedDetailA.price, mutatedDetailB.price);

    // Control fields & types preserved
    assert.equal(mutatedListA.status, 200);
    assert.equal(mutatedListA.page, 1);
    assert.equal(Number.isInteger(mutatedDetailA.stock), true);
    assert.equal(mutatedDetailA.inStock, true);
    assert.equal(mutatedDetailA.discontinuedAt, null);
  });

  it('embeds cryptographically verifiable forensic watermarks in decoy entities and pagination cursors', () => {
    const mutator = new ShadowViewMutator({ secret });
    const sessionId = 'bfs_leaked_dataset_culprit';
    const fixedNow = Date.UTC(2026, 11, 8, 9, 30, 0);

    const payload = {
      products: [
        { id: 'prod_101', sku: 'SKU-101', name: 'Core Node', price: 120.5, stock: 15 },
      ],
    };

    const out = mutator.mutateValue(payload, sessionId, fixedNow);
    const jsonDump = JSON.stringify(out.data);

    const watermarks = extractWatermarks(jsonDump, secret);
    assert.ok(watermarks.length >= 2, 'Should extract both decoy entity ID and pagination cursor watermarks');

    const expectedFp = computeSessionFingerprint(sessionId, secret);
    for (const wm of watermarks) {
      assert.equal(wm.valid, true);
      assert.equal(wm.sessionFingerprint, expectedFp);
      assert.equal(wm.issuedAtMinuteUtc, '2026-12-08T09:30:00.000Z');
    }

    // Wrong secret must fail verification
    const wrongSecretCheck = extractWatermarks(jsonDump, 'wrong-secret-key-0000', false);
    assert.ok(wrongSecretCheck.length >= 2);
    assert.ok(wrongSecretCheck.every((w) => w.valid === false));

    // Tampered token byte must fail timing-safe HMAC verification
    const cursorToken = out.nextCursor!;
    const tampered =
      cursorToken.slice(0, -2) + (cursorToken.endsWith('AA') ? 'BB' : 'AA');
    const tamperedResult = verifyWatermark(tampered, secret);
    assert.ok(tamperedResult === null || tamperedResult.valid === false);
  });

  it('generates progressive synthetic cursor tarpit pages with advancing pageDepth watermarks', () => {
    const mutator = new ShadowViewMutator({ secret });
    const sessionId = 'bfs_cursor_crawler';

    const initial = mutator.mutateValue(
      { items: [{ id: 'prod_1', name: 'Alpha', price: 50, stock: 10 }] },
      sessionId
    );
    assert.ok(initial.nextCursor);

    const page2 = mutator.generateSyntheticCursorPage(initial.nextCursor!, sessionId);
    assert.equal(page2.page_depth, 2);
    assert.equal(page2.has_more, true);
    assert.ok(typeof page2.next_cursor === 'string');

    const verifiedCursor2 = verifyWatermark(page2.next_cursor as string, secret);
    assert.ok(verifiedCursor2 && verifiedCursor2.valid);
    assert.equal(verifiedCursor2!.pageDepth, 2);
  });
});
