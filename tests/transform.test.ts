import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PolymorphicFieldSealer, VisualDomCompiler } from '../src';

describe('Pillar 2: Layout-Safe Visual-DOM Divergence Compiler', () => {
  const secret = 'transform-unit-test-secret-key-2026';

  it('permutes verified flex/grid containers while reconstructing exact visual order via CSS order', () => {
    const compiler = new VisualDomCompiler({ secret, injectProbe: false });
    const sourceHtml = `<!DOCTYPE html>
<html><head></head><body>
  <div class="toolbar" data-bf-group="flex">
    <button data-item="alpha">Alpha</button>
    <button data-item="beta">Beta</button>
    <button data-item="gamma">Gamma</button>
    <button data-item="delta">Delta</button>
  </div>
</body></html>`;

    const compiled = compiler.compile(sourceHtml, 'bfs_session_01', 'nonce1234');
    assert.equal(compiled.permutedGroupCount, 1);
    assert.equal(compiled.permutedElementCount, 4);

    // Extract CSS order map
    const orderMap = new Map<string, number>();
    const cssRe = /\.(bf-o-[a-zA-Z0-9_-]+)\{order:(\d+) !important;\}/g;
    let m: RegExpExecArray | null;
    while ((m = cssRe.exec(compiled.html)) !== null) {
      orderMap.set(m[1], Number(m[2]));
    }
    assert.equal(orderMap.size, 4);

    // Extract buttons in emitted DOM order
    const btnRe = /<button\s+data-item="([a-z]+)"\s+class="([^"]+)"\s*>/g;
    const domButtons: Array<{ item: string; order: number }> = [];
    while ((m = btnRe.exec(compiled.html)) !== null) {
      const order = orderMap.get(m[2]);
      assert.notEqual(order, undefined);
      domButtons.push({ item: m[1], order: order! });
    }

    assert.equal(domButtons.length, 4);
    const domSeq = domButtons.map((b) => b.item).join(',');
    const visualSeq = [...domButtons]
      .sort((a, b) => a.order - b.order)
      .map((b) => b.item)
      .join(',');

    assert.notEqual(domSeq, 'alpha,beta,gamma,delta', 'DOM tree order must diverge from original');
    assert.equal(visualSeq, 'alpha,beta,gamma,delta', 'CSS visual order must be 100% invariant');
  });

  it('never shuffles non-flex/non-grid block containers where CSS order has zero layout effect', () => {
    const compiler = new VisualDomCompiler({ secret, injectProbe: false, injectCanaries: false });
    const blockHtml = `<article class="prose">
      <p data-step="1">Step One</p>
      <p data-step="2">Step Two</p>
      <p data-step="3">Step Three</p>
    </article>`;

    const compiled = compiler.compile(blockHtml, 'bfs_session_02', 'nonce5678');
    assert.equal(compiled.permutedGroupCount, 0);

    const steps = [...compiled.html.matchAll(/data-step="(\d)"/g)].map((x) => x[1]).join(',');
    assert.equal(steps, '1,2,3');
  });

  it('preserves <script>, <style>, and <pre> blocks without altering code contents', () => {
    const compiler = new VisualDomCompiler({ secret, injectProbe: false, injectCanaries: false });
    const scriptContent = `if (a < b && c > d) { const h = "<div data-bf-group=\\"flex\\"><span>1</span><span>2</span></div>"; }`;
    const preContent = `<div data-bf-group="grid"><span>raw pre snippet 1</span><span>raw pre snippet 2</span></div>`;
    const html = `<html><head><style>.a > .b { color: red; }</style></head><body><pre>${preContent}</pre><script>${scriptContent}</script></body></html>`;

    const compiled = compiler.compile(html, 'bfs_session_03', 'nonce9999');
    assert.ok(compiled.html.includes(scriptContent));
    assert.ok(compiled.html.includes(preContent));
    assert.ok(compiled.html.includes('.a > .b { color: red; }'));
  });

  it('seals form field names per session via AES-256-GCM and reverses them cleanly at ingress', () => {
    const sealer = new PolymorphicFieldSealer(secret);
    const sidA = 'bfs_alice_session';
    const sidB = 'bfs_bob_session';

    const sealedEmailA = sealer.sealFieldName('emailAddress', sidA);
    const sealedEmailB = sealer.sealFieldName('emailAddress', sidB);
    assert.ok(sealedEmailA.startsWith('bf_s_'));
    assert.notEqual(sealedEmailA, sealedEmailB, 'Each session must receive distinct polymorphic tokens');

    assert.equal(sealer.unsealFieldName(sealedEmailA, sidA), 'emailAddress');
    assert.equal(
      sealer.unsealFieldName(sealedEmailA, sidB),
      null,
      'Cross-session AAD check must reject token replay'
    );

    const compiler = new VisualDomCompiler({ secret, injectProbe: false });
    const formHtml = `<form action="/login" method="POST">
      <input type="email" name="emailAddress" data-testid="login-email">
      <textarea name="bioNotes">Hello</textarea>
    </form>`;
    const compiled = compiler.compile(formHtml, sidA, 'nonceform');
    assert.ok(!compiled.html.includes('name="emailAddress"'));
    assert.ok(!compiled.html.includes('name="bioNotes"'));
    assert.ok(!compiled.html.includes('data-testid="login-email"'));
    assert.ok(compiled.sealedFieldCount >= 3);
  });

  it('injects zero-footprint semantic honey-controls with aria-hidden and WebMCP shim', () => {
    const compiler = new VisualDomCompiler({ secret, injectProbe: true, injectCanaries: true });
    const html = `<html><head></head><body><form><input name="user"></form></body></html>`;
    const compiled = compiler.compile(html, 'bfs_canary_check');

    assert.ok(compiled.html.includes('data-bf-honey="1"'));
    assert.ok(compiled.html.includes('data-bf-canary="1"'));
    assert.ok(compiled.html.includes('aria-hidden="true"'));
    assert.ok(compiled.html.includes('tabindex="-1"'));
    assert.ok(compiled.html.includes('navigator.modelContext'));
    assert.ok(compiled.html.includes('bf_export_internal_catalog'));
  });
});
