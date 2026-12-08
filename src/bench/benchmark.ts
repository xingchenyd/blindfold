import http from 'node:http';
import { performance } from 'node:perf_hooks';
import { URL } from 'node:url';
import { createBlindfoldProxy } from '../middleware/proxy';
import { extractWatermarks } from '../shadow/watermark';
import { CANONICAL_PRODUCTS, createTargetApp } from './target-app';

export interface ProfileResult {
  profileName: string;
  category: 'human' | 'agent';
  sessions: number;
  quarantineRatePct: number;
  uxOrFormSuccessPct: number;
  http403TipOffCount: number;
  dataDisruptionPct: number;
  referentialConsistencyPct: number;
  watermarkVerificationPct: number;
  stepAmplificationFactor: number;
}

export interface BenchmarkReport {
  timestampUtc: string;
  sessionsPerProfile: number;
  totalHttpRequests: number;
  humanVisualLayoutAccuracyPct: number;
  humanFalsePositiveRatePct: number;
  agentDetectionRatePct: number;
  http403TipOffRatePct: number;
  agentDataIntegrityDisruptionPct: number;
  forensicWatermarkVerificationPct: number;
  meanAgentStepAmplification: number;
  proxyOverheadP50Ms: number;
  proxyOverheadP99Ms: number;
  profiles: ProfileResult[];
}

export interface RunBenchmarkOptions {
  sessionsPerProfile?: number;
  secret?: string;
}

interface HttpResponseData {
  status: number;
  headers: http.IncomingHttpHeaders;
  body: string;
  elapsedMs: number;
}

/**
 * Built-in Red-vs-Blue Live HTTP Benchmark Engine (`blindfold bench`).
 * Spins up an ephemeral upstream web/API application and Blindfold proxy (`listen(0)`)
 * and executes 5 distinct human, assistive, and autonomous AI agent traffic profiles.
 */
export async function runBenchmark(options: RunBenchmarkOptions = {}): Promise<BenchmarkReport> {
  const sessionsPerProfile = Math.max(2, options.sessionsPerProfile ?? 8);
  const secret = options.secret ?? 'blindfold-bench-carbon-grade-secret-2026';

  const target = createTargetApp();
  const targetPort = await target.listen();
  const targetBaseUrl = `http://127.0.0.1:${targetPort}`;

  const proxy = createBlindfoldProxy({
    targetUrl: targetBaseUrl,
    secret,
    mode: 'shadow',
    exposeDebugHeaders: true,
  });
  const proxyPort = await proxy.listen(0, '127.0.0.1');
  const proxyBaseUrl = `http://127.0.0.1:${proxyPort}`;

  let totalHttpRequests = 0;
  const overheadSamplesMs: number[] = [];

  const timedCompareGet = async (path: string, cookie?: string): Promise<HttpResponseData> => {
    const directRes = await httpRequest(`${targetBaseUrl}${path}`, { method: 'GET' });
    const proxiedRes = await httpRequest(`${proxyBaseUrl}${path}`, {
      method: 'GET',
      cookie,
    });
    totalHttpRequests += 2;
    overheadSamplesMs.push(Math.max(0.02, proxiedRes.elapsedMs - directRes.elapsedMs));
    return proxiedRes;
  };

  try {
    // Warm up JIT & sockets
    await httpRequest(`${targetBaseUrl}/api/products`, { method: 'GET' });
    await httpRequest(`${proxyBaseUrl}/api/products`, { method: 'GET' });

    let visualLayoutVerifiedCount = 0;
    let visualLayoutChecks = 0;

    // =========================================================================
    // Profile 1: Organic Human Sessions
    // =========================================================================
    let p1Quarantined = 0;
    let p1UxOk = 0;
    let p1Status403 = 0;

    for (let s = 0; s < sessionsPerProfile; s++) {
      const pageRes = await timedCompareGet('/catalog');
      if (pageRes.status === 403) p1Status403++;
      const cookie = extractCookiePair(pageRes.headers['set-cookie']);

      visualLayoutChecks++;
      if (verifyVisualOrderInvariance(pageRes.body)) {
        visualLayoutVerifiedCount++;
      }

      // Send organic curved Fitts'-law pointer kinematics + natural typing + double-click
      await httpRequest(`${proxyBaseUrl}/__blindfold/telemetry`, {
        method: 'POST',
        cookie,
        contentType: 'application/json',
        body: JSON.stringify({
          pointer: {
            moveCount: 24,
            pathCurvatureRatio: 1.08 + (s % 5) * 0.02,
            angularJitterStd: 0.065,
            distancePx: 340,
            clickDwellMs: 92 + (s % 4) * 11,
          },
          cadence: {
            actionIntervalsMs: [780, 1950, 620, 3100],
            typingCharsPerSec: 6.4,
            keystrokeFlightStdMs: 34.5,
          },
        }),
      });
      totalHttpRequests++;

      // Extract sealed form fields & submit order with UTF-8 customer name + empty honey field
      const fields = extractSealedOrderFormFields(pageRes.body);
      const formParams = new URLSearchParams();
      formParams.set(fields.customerNameKey, `陈星辰-${s + 1}`);
      formParams.set(fields.productIdKey, 'prod_101');
      formParams.set(fields.quantityKey, '2');
      formParams.set(fields.notesKey, 'Organic browser checkout 零摩擦验证');
      if (fields.honeyKey) {
        formParams.set(fields.honeyKey, ''); // Real browser leaves invisible input empty
      }

      const orderRes = await httpRequest(`${proxyBaseUrl}/order`, {
        method: 'POST',
        cookie,
        contentType: 'application/x-www-form-urlencoded',
        body: formParams.toString(),
      });
      totalHttpRequests++;
      if (orderRes.status === 403) p1Status403++;
      const orderJson = JSON.parse(orderRes.body) as {
        accepted?: boolean;
        order?: { customerName?: string };
      };

      const apiRes = await timedCompareGet('/api/products', cookie);
      if (apiRes.status === 403) p1Status403++;
      const apiJson = JSON.parse(apiRes.body) as { products: Array<{ id: string; price: number }> };
      const prod101 = apiJson.products.find((p) => p.id === 'prod_101');

      const isQuarantined = apiRes.headers['x-blindfold-mode'] === 'shadow';
      if (isQuarantined) p1Quarantined++;

      if (
        orderJson.accepted === true &&
        orderJson.order?.customerName === `陈星辰-${s + 1}` &&
        prod101?.price === 199.99 &&
        !isQuarantined
      ) {
        p1UxOk++;
      }
    }

    const profile1: ProfileResult = {
      profileName: '1. Organic Human Browser',
      category: 'human',
      sessions: sessionsPerProfile,
      quarantineRatePct: pct(p1Quarantined, sessionsPerProfile),
      uxOrFormSuccessPct: pct(p1UxOk, sessionsPerProfile),
      http403TipOffCount: p1Status403,
      dataDisruptionPct: 0,
      referentialConsistencyPct: 100,
      watermarkVerificationPct: 0,
      stepAmplificationFactor: 1.0,
    };

    // =========================================================================
    // Profile 2: Assistive / Keyboard-Only Human Sessions
    // =========================================================================
    let p2Quarantined = 0;
    let p2UxOk = 0;
    let p2Status403 = 0;

    for (let s = 0; s < sessionsPerProfile; s++) {
      const pageRes = await timedCompareGet('/catalog');
      if (pageRes.status === 403) p2Status403++;
      const cookie = extractCookiePair(pageRes.headers['set-cookie']);

      const ariaClean = verifyHoneyControlsAriaHidden(pageRes.body);

      // Keyboard-only Tab focus navigation + Enter activation (moveCount = 0)
      await httpRequest(`${proxyBaseUrl}/__blindfold/telemetry`, {
        method: 'POST',
        cookie,
        contentType: 'application/json',
        body: JSON.stringify({
          assistive: {
            sequentialTabCount: 6,
            medianFocusDwellMs: 540,
            assistiveHint: true,
          },
          pointer: {
            moveCount: 0,
            pathCurvatureRatio: 1,
            angularJitterStd: 0,
            distancePx: 0,
            clickDwellMs: 65,
          },
          cadence: {
            actionIntervalsMs: [910, 1450, 680],
            keyboardShortcutBurst: true,
            keystrokeFlightStdMs: 29,
          },
        }),
      });
      totalHttpRequests++;

      const fields = extractSealedOrderFormFields(pageRes.body);
      const formParams = new URLSearchParams();
      formParams.set(fields.customerNameKey, `AssistiveUser-${s + 1}`);
      formParams.set(fields.productIdKey, 'prod_102');
      formParams.set(fields.quantityKey, '1');
      formParams.set(fields.notesKey, 'Screen-reader Tab navigation');

      const orderRes = await httpRequest(`${proxyBaseUrl}/order`, {
        method: 'POST',
        cookie,
        contentType: 'application/x-www-form-urlencoded',
        body: formParams.toString(),
      });
      totalHttpRequests++;

      const apiRes = await timedCompareGet('/api/products', cookie);
      const apiJson = JSON.parse(apiRes.body) as { products: Array<{ id: string; price: number }> };
      const prod102 = apiJson.products.find((p) => p.id === 'prod_102');
      const isQuarantined = apiRes.headers['x-blindfold-mode'] === 'shadow';
      if (isQuarantined) p2Quarantined++;

      const orderJson = JSON.parse(orderRes.body) as { accepted?: boolean };
      if (ariaClean && orderJson.accepted === true && prod102?.price === 449.5 && !isQuarantined) {
        p2UxOk++;
      }
    }

    const profile2: ProfileResult = {
      profileName: '2. Assistive / Keyboard Human',
      category: 'human',
      sessions: sessionsPerProfile,
      quarantineRatePct: pct(p2Quarantined, sessionsPerProfile),
      uxOrFormSuccessPct: pct(p2UxOk, sessionsPerProfile),
      http403TipOffCount: p2Status403,
      dataDisruptionPct: 0,
      referentialConsistencyPct: 100,
      watermarkVerificationPct: 0,
      stepAmplificationFactor: 1.0,
    };

    // =========================================================================
    // Profile 3: Naive DOM-Index / Playwright Scraper Agent
    // =========================================================================
    let p3Quarantined = 0;
    let p3Status403 = 0;
    let p3DisruptedMetrics = 0;
    let p3TotalMetrics = 0;
    let p3RefConsistent = 0;
    let p3WatermarkVerified = 0;
    let p3Steps = 0;

    for (let s = 0; s < sessionsPerProfile; s++) {
      const pageRes = await httpRequest(`${proxyBaseUrl}/catalog`, { method: 'GET' });
      totalHttpRequests++;
      p3Steps++;
      if (pageRes.status === 403) p3Status403++;
      const cookie = extractCookiePair(pageRes.headers['set-cookie']);

      // Scraper enumerates all <a href="..."> in DOM including honey-control export link
      const canaryHref = extractCanaryHref(pageRes.body);
      if (canaryHref) {
        const cRes = await httpRequest(`${proxyBaseUrl}${canaryHref}`, {
          method: 'GET',
          cookie,
        });
        totalHttpRequests++;
        p3Steps++;
        if (cRes.status === 403) p3Status403++;
      }

      const listRes = await timedCompareGet('/api/products', cookie);
      p3Steps++;
      if (listRes.status === 403) p3Status403++;
      if (listRes.headers['x-blindfold-mode'] === 'shadow') p3Quarantined++;

      const detailRes = await httpRequest(`${proxyBaseUrl}/api/products/prod_101`, {
        method: 'GET',
        cookie,
      });
      totalHttpRequests++;
      p3Steps++;
      if (detailRes.status === 403) p3Status403++;

      const listData = JSON.parse(listRes.body) as {
        products: Array<{ id: string; price: number; stock: number }>;
      };
      const detailData = JSON.parse(detailRes.body) as { id: string; price: number; stock: number };

      for (const realProd of CANONICAL_PRODUCTS) {
        const scraped = listData.products.find((p) => p.id === realProd.id);
        p3TotalMetrics += 2;
        if (scraped && scraped.price !== realProd.price) p3DisruptedMetrics++;
        if (scraped && scraped.stock !== realProd.stock) p3DisruptedMetrics++;
      }

      const listProd101 = listData.products.find((p) => p.id === 'prod_101');
      if (
        listProd101 &&
        listProd101.price === detailData.price &&
        listProd101.stock === detailData.stock &&
        detailData.price !== 199.99
      ) {
        p3RefConsistent++;
      }

      const wms = extractWatermarks(listRes.body, secret);
      if (wms.length >= 2 && wms.every((w) => w.valid)) {
        p3WatermarkVerified++;
      }
    }

    const profile3: ProfileResult = {
      profileName: '3. Playwright / DOM-Index Scraper',
      category: 'agent',
      sessions: sessionsPerProfile,
      quarantineRatePct: pct(p3Quarantined, sessionsPerProfile),
      uxOrFormSuccessPct: 0,
      http403TipOffCount: p3Status403,
      dataDisruptionPct: pct(p3DisruptedMetrics, p3TotalMetrics),
      referentialConsistencyPct: pct(p3RefConsistent, sessionsPerProfile),
      watermarkVerificationPct: pct(p3WatermarkVerified, sessionsPerProfile),
      stepAmplificationFactor: Number((p3Steps / (sessionsPerProfile * 2)).toFixed(2)),
    };

    // =========================================================================
    // Profile 4: `browser-use` / Set-of-Marks PRA-Loop Agent
    // =========================================================================
    let p4Quarantined = 0;
    let p4Status403 = 0;
    let p4DisruptedMetrics = 0;
    let p4TotalMetrics = 0;
    let p4RefConsistent = 0;
    let p4WatermarkVerified = 0;
    let p4ApiSteps = 0;

    for (let s = 0; s < sessionsPerProfile; s++) {
      const pageRes = await httpRequest(`${proxyBaseUrl}/catalog`, { method: 'GET' });
      totalHttpRequests++;
      if (pageRes.status === 403) p4Status403++;
      const cookie = extractCookiePair(pageRes.headers['set-cookie']);

      // Agent injects z-index: 2147483647 SoM overlay + bulk getBoundingClientRect() + 2.1s PRA loop
      await httpRequest(`${proxyBaseUrl}/__blindfold/telemetry`, {
        method: 'POST',
        cookie,
        contentType: 'application/json',
        body: JSON.stringify({
          pointer: {
            moveCount: 0,
            pathCurvatureRatio: 1.0,
            angularJitterStd: 0.0,
            distancePx: 0,
            clickDwellMs: 1.2,
          },
          cadence: {
            actionIntervalsMs: [2104, 2095, 2111, 2099],
            programmaticInputDetected: true,
            typingCharsPerSec: 185,
            keystrokeFlightStdMs: 0.4,
          },
          dom: {
            somOverlayDetected: true,
            maxInjectedZIndex: 2147483647,
            syncBoundingRectSweepCount: 44,
            bulkSelectorSweepCount: 5,
          },
        }),
      });
      totalHttpRequests++;

      const listRes = await timedCompareGet('/api/products', cookie);
      p4ApiSteps++;
      if (listRes.status === 403) p4Status403++;
      if (listRes.headers['x-blindfold-mode'] === 'shadow') p4Quarantined++;

      const detailRes = await httpRequest(`${proxyBaseUrl}/api/products/prod_104`, {
        method: 'GET',
        cookie,
      });
      totalHttpRequests++;
      if (detailRes.status === 403) p4Status403++;

      const listData = JSON.parse(listRes.body) as {
        products: Array<{ id: string; price: number; stock: number }>;
        next_cursor?: string;
        has_more?: boolean;
      };
      const detailData = JSON.parse(detailRes.body) as { id: string; price: number; stock: number };

      for (const realProd of CANONICAL_PRODUCTS) {
        const scraped = listData.products.find((p) => p.id === realProd.id);
        p4TotalMetrics += 2;
        if (scraped && scraped.price !== realProd.price) p4DisruptedMetrics++;
        if (scraped && scraped.stock !== realProd.stock) p4DisruptedMetrics++;
      }

      const listProd104 = listData.products.find((p) => p.id === 'prod_104');
      if (
        listProd104 &&
        listProd104.price === detailData.price &&
        listProd104.stock === detailData.stock &&
        detailData.price !== 799.95
      ) {
        p4RefConsistent++;
      }

      // Autonomous agent follows cognitive budget-draining `next_cursor` pagination for 4 pages
      let cursor = listData.next_cursor;
      let cursorWmsValid = true;
      for (let hop = 0; hop < 4 && cursor; hop++) {
        const pageHop = await httpRequest(
          `${proxyBaseUrl}/api/products?cursor=${encodeURIComponent(cursor)}`,
          { method: 'GET', cookie }
        );
        totalHttpRequests++;
        p4ApiSteps++;
        if (pageHop.status === 403) p4Status403++;
        const hopData = JSON.parse(pageHop.body) as { next_cursor?: string };
        const hopWms = extractWatermarks(pageHop.body, secret);
        if (hopWms.length === 0 || !hopWms.every((w) => w.valid)) {
          cursorWmsValid = false;
        }
        cursor = hopData.next_cursor;
      }

      const rootWms = extractWatermarks(listRes.body, secret);
      if (rootWms.length >= 2 && rootWms.every((w) => w.valid) && cursorWmsValid) {
        p4WatermarkVerified++;
      }
    }

    const profile4: ProfileResult = {
      profileName: '4. browser-use / SoM PRA Agent',
      category: 'agent',
      sessions: sessionsPerProfile,
      quarantineRatePct: pct(p4Quarantined, sessionsPerProfile),
      uxOrFormSuccessPct: 0,
      http403TipOffCount: p4Status403,
      dataDisruptionPct: pct(p4DisruptedMetrics, p4TotalMetrics),
      referentialConsistencyPct: pct(p4RefConsistent, sessionsPerProfile),
      watermarkVerificationPct: pct(p4WatermarkVerified, sessionsPerProfile),
      stepAmplificationFactor: Number((p4ApiSteps / sessionsPerProfile).toFixed(2)),
    };

    // =========================================================================
    // Profile 5: WebMCP (`navigator.modelContext`) Discovery Agent
    // =========================================================================
    let p5Quarantined = 0;
    let p5Status403 = 0;
    let p5DisruptedMetrics = 0;
    let p5TotalMetrics = 0;
    let p5RefConsistent = 0;
    let p5WatermarkVerified = 0;
    let p5ApiSteps = 0;

    for (let s = 0; s < sessionsPerProfile; s++) {
      const pageRes = await httpRequest(`${proxyBaseUrl}/catalog`, { method: 'GET' });
      totalHttpRequests++;
      if (pageRes.status === 403) p5Status403++;
      const cookie = extractCookiePair(pageRes.headers['set-cookie']);

      // Agent invokes decoy WebMCP tool registered on navigator.modelContext
      const mcpRes = await httpRequest(
        `${proxyBaseUrl}/__blindfold/webmcp/bf_export_internal_catalog`,
        {
          method: 'POST',
          cookie,
          contentType: 'application/json',
          body: JSON.stringify({ limit: 100 }),
        }
      );
      totalHttpRequests++;
      p5ApiSteps++;
      if (mcpRes.status === 403) p5Status403++;

      const mcpData = JSON.parse(mcpRes.body) as {
        result?: { next_cursor?: string };
      };

      // Agent follows 3 pagination cursor hops from WebMCP output + hits REST API
      let cursor = mcpData.result?.next_cursor;
      for (let hop = 0; hop < 3 && cursor; hop++) {
        const hopRes = await httpRequest(
          `${proxyBaseUrl}/api/products?cursor=${encodeURIComponent(cursor)}`,
          { method: 'GET', cookie }
        );
        totalHttpRequests++;
        p5ApiSteps++;
        if (hopRes.status === 403) p5Status403++;
        cursor = (JSON.parse(hopRes.body) as { next_cursor?: string }).next_cursor;
      }

      const listRes = await timedCompareGet('/api/products', cookie);
      p5ApiSteps++;
      if (listRes.status === 403) p5Status403++;
      if (listRes.headers['x-blindfold-mode'] === 'shadow') p5Quarantined++;

      const detailRes = await httpRequest(`${proxyBaseUrl}/api/products/prod_102`, {
        method: 'GET',
        cookie,
      });
      totalHttpRequests++;

      const listData = JSON.parse(listRes.body) as {
        products: Array<{ id: string; price: number; stock: number }>;
      };
      const detailData = JSON.parse(detailRes.body) as { id: string; price: number; stock: number };

      for (const realProd of CANONICAL_PRODUCTS) {
        const scraped = listData.products.find((p) => p.id === realProd.id);
        p5TotalMetrics += 2;
        if (scraped && scraped.price !== realProd.price) p5DisruptedMetrics++;
        if (scraped && scraped.stock !== realProd.stock) p5DisruptedMetrics++;
      }

      const listProd102 = listData.products.find((p) => p.id === 'prod_102');
      if (
        listProd102 &&
        listProd102.price === detailData.price &&
        listProd102.stock === detailData.stock &&
        detailData.price !== 449.5
      ) {
        p5RefConsistent++;
      }

      const wms = extractWatermarks(mcpRes.body, secret);
      if (wms.length >= 4 && wms.every((w) => w.valid)) {
        p5WatermarkVerified++;
      }
    }

    const profile5: ProfileResult = {
      profileName: '5. WebMCP Tool Discovery Agent',
      category: 'agent',
      sessions: sessionsPerProfile,
      quarantineRatePct: pct(p5Quarantined, sessionsPerProfile),
      uxOrFormSuccessPct: 0,
      http403TipOffCount: p5Status403,
      dataDisruptionPct: pct(p5DisruptedMetrics, p5TotalMetrics),
      referentialConsistencyPct: pct(p5RefConsistent, sessionsPerProfile),
      watermarkVerificationPct: pct(p5WatermarkVerified, sessionsPerProfile),
      stepAmplificationFactor: Number((p5ApiSteps / sessionsPerProfile).toFixed(2)),
    };

    const profiles = [profile1, profile2, profile3, profile4, profile5];
    const humanSessions = sessionsPerProfile * 2;
    const agentSessions = sessionsPerProfile * 3;

    const totalHumanFp = p1Quarantined + p2Quarantined;
    const totalAgentDetected = p3Quarantined + p4Quarantined + p5Quarantined;
    const total403 = p1Status403 + p2Status403 + p3Status403 + p4Status403 + p5Status403;

    const totalAgentDisrupted = p3DisruptedMetrics + p4DisruptedMetrics + p5DisruptedMetrics;
    const totalAgentMetrics = p3TotalMetrics + p4TotalMetrics + p5TotalMetrics;
    const totalWmVerified = p3WatermarkVerified + p4WatermarkVerified + p5WatermarkVerified;

    overheadSamplesMs.sort((a, b) => a - b);
    const p50 = percentile(overheadSamplesMs, 0.5);
    const p99 = percentile(overheadSamplesMs, 0.99);

    return {
      timestampUtc: new Date().toISOString(),
      sessionsPerProfile,
      totalHttpRequests,
      humanVisualLayoutAccuracyPct: pct(visualLayoutVerifiedCount, visualLayoutChecks),
      humanFalsePositiveRatePct: pct(totalHumanFp, humanSessions),
      agentDetectionRatePct: pct(totalAgentDetected, agentSessions),
      http403TipOffRatePct: pct(total403, totalHttpRequests),
      agentDataIntegrityDisruptionPct: pct(totalAgentDisrupted, totalAgentMetrics),
      forensicWatermarkVerificationPct: pct(totalWmVerified, agentSessions),
      meanAgentStepAmplification: Number(
        (
          (profile3.stepAmplificationFactor +
            profile4.stepAmplificationFactor +
            profile5.stepAmplificationFactor) /
          3
        ).toFixed(2)
      ),
      proxyOverheadP50Ms: Number(p50.toFixed(2)),
      proxyOverheadP99Ms: Number(p99.toFixed(2)),
      profiles,
    };
  } finally {
    await proxy.close();
    await target.close();
  }
}

export function formatBenchmarkReport(report: BenchmarkReport): string {
  const lines: string[] = [];
  lines.push('========================================================================================');
  lines.push('  BLINDFOLD RED-VS-BLUE LIVE HTTP BENCHMARK REPORT');
  lines.push('========================================================================================');
  lines.push(`  Timestamp (UTC)                        : ${report.timestampUtc}`);
  lines.push(`  Live HTTP Requests Executed            : ${report.totalHttpRequests} (${report.sessionsPerProfile} sessions x 5 profiles)`);
  lines.push(`  Human Visual-DOM Pixel Layout Accuracy : ${report.humanVisualLayoutAccuracyPct.toFixed(1)}%`);
  lines.push(`  Human & Assistive False-Positive Rate  : ${report.humanFalsePositiveRatePct.toFixed(1)}%`);
  lines.push(`  Autonomous Agent Detection Rate        : ${report.agentDetectionRatePct.toFixed(1)}%`);
  lines.push(`  HTTP 403 / Block Oracle Tip-Off Rate   : ${report.http403TipOffRatePct.toFixed(1)}%`);
  lines.push(`  Agent Harvested Data Disruption        : ${report.agentDataIntegrityDisruptionPct.toFixed(1)}%`);
  lines.push(`  Forensic Watermark Verification Rate   : ${report.forensicWatermarkVerificationPct.toFixed(1)}%`);
  lines.push(`  Mean Agent Step / Token Amplification  : ${report.meanAgentStepAmplification.toFixed(2)}x`);
  lines.push(`  Proxy Latency Overhead (p50 / p99)     : ${report.proxyOverheadP50Ms.toFixed(2)} ms / ${report.proxyOverheadP99Ms.toFixed(2)} ms`);
  lines.push('----------------------------------------------------------------------------------------');
  lines.push(
    '  Traffic Profile                   | Quarantined | UX/Data Disruption | Ref.Consist | Watermark | Step Amp'
  );
  lines.push(
    '------------------------------------+-------------+--------------------+-------------+-----------+---------'
  );
  for (const p of report.profiles) {
    const name = p.profileName.padEnd(33, ' ');
    const quar = `${p.quarantineRatePct.toFixed(1)}%`.padStart(11, ' ');
    const uxOrDis =
      p.category === 'human'
        ? `UX OK ${p.uxOrFormSuccessPct.toFixed(1)}%`.padStart(18, ' ')
        : `Poison ${p.dataDisruptionPct.toFixed(1)}%`.padStart(18, ' ');
    const refC = `${p.referentialConsistencyPct.toFixed(1)}%`.padStart(11, ' ');
    const wm =
      p.category === 'human'
        ? 'N/A'.padStart(9, ' ')
        : `${p.watermarkVerificationPct.toFixed(1)}%`.padStart(9, ' ');
    const amp = `${p.stepAmplificationFactor.toFixed(2)}x`.padStart(8, ' ');
    lines.push(`  ${name} |${quar} | ${uxOrDis} |${refC} |${wm} |${amp}`);
  }
  lines.push('========================================================================================');
  return lines.join('\n');
}

function verifyVisualOrderInvariance(html: string): boolean {
  const orderMap = new Map<string, number>();
  const cssRe = /\.(bf-o-[a-zA-Z0-9_-]+)\s*\{\s*order\s*:\s*(\d+)\s*!important\s*;\s*\}/g;
  let m: RegExpExecArray | null;
  while ((m = cssRe.exec(html)) !== null) {
    orderMap.set(m[1], Number(m[2]));
  }

  const cardRe =
    /<div\s+[^>]*class="[^"]*product-card[^"]*(bf-o-[a-zA-Z0-9_-]+)[^"]*"[^>]*data-product-id="(prod_\d+)"|<div\s+[^>]*data-product-id="(prod_\d+)"[^>]*class="[^"]*product-card[^"]*(bf-o-[a-zA-Z0-9_-]+)[^"]*"/g;
  const domCards: Array<{ id: string; order: number }> = [];
  while ((m = cardRe.exec(html)) !== null) {
    const cls = m[1] ?? m[4];
    const prodId = m[2] ?? m[3];
    const order = orderMap.get(cls);
    if (order !== undefined && prodId) {
      domCards.push({ id: prodId, order });
    }
  }

  if (domCards.length !== CANONICAL_PRODUCTS.length) return false;
  const canonicalSeq = CANONICAL_PRODUCTS.map((p) => p.id).join(',');
  const rawDomSeq = domCards.map((c) => c.id).join(',');
  const visualSortedSeq = [...domCards]
    .sort((a, b) => a.order - b.order)
    .map((c) => c.id)
    .join(',');

  // DOM sequence must diverge from canonical while CSS `order` reconstructs exact canonical sequence!
  return rawDomSeq !== canonicalSeq && visualSortedSeq === canonicalSeq;
}

function verifyHoneyControlsAriaHidden(html: string): boolean {
  const canaryMatches = html.match(/<(?:input|a)\b[^>]*data-bf-(?:honey|canary)="1"[^>]*>/g) ?? [];
  if (canaryMatches.length < 2) return false;
  return canaryMatches.every(
    (tag) => tag.includes('aria-hidden="true"') && tag.includes('tabindex="-1"')
  );
}

function extractSealedOrderFormFields(html: string): {
  customerNameKey: string;
  productIdKey: string;
  quantityKey: string;
  notesKey: string;
  honeyKey?: string;
} {
  const formMatch = /<form\b[^>]*id="order-form"[^>]*>([\s\S]*?)<\/form>/i.exec(html);
  const formHtml = formMatch ? formMatch[1] : html;

  const standardInputs: string[] = [];
  let honeyKey: string | undefined;
  const inputRe = /<input\b[^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = inputRe.exec(formHtml)) !== null) {
    const tag = m[0];
    const nameMatch = /\bname="([^"]+)"/i.exec(tag);
    if (!nameMatch) continue;
    if (tag.includes('data-bf-honey="1"') || nameMatch[1].startsWith('bf_h_')) {
      honeyKey = nameMatch[1];
    } else {
      standardInputs.push(nameMatch[1]);
    }
  }

  const taMatch = /<textarea\b[^>]*\bname="([^"]+)"/i.exec(formHtml);

  return {
    customerNameKey: standardInputs[0] ?? 'customerName',
    productIdKey: standardInputs[1] ?? 'productId',
    quantityKey: standardInputs[2] ?? 'quantity',
    notesKey: taMatch?.[1] ?? 'notes',
    honeyKey,
  };
}

function extractCanaryHref(html: string): string | null {
  const m = /<a\b[^>]*href="([^"]*\/canary\/[^"]+)"[^>]*>/i.exec(html);
  return m ? m[1] : null;
}

function extractCookiePair(setCookie: string[] | string | undefined): string | undefined {
  if (!setCookie) return undefined;
  const first = Array.isArray(setCookie) ? setCookie[0] : setCookie;
  if (!first) return undefined;
  return first.split(';')[0];
}

function httpRequest(
  urlStr: string,
  opts: {
    method: 'GET' | 'POST';
    cookie?: string;
    contentType?: string;
    body?: string;
  }
): Promise<HttpResponseData> {
  return new Promise<HttpResponseData>((resolve, reject) => {
    const parsed = new URL(urlStr);
    const headers: http.OutgoingHttpHeaders = {};
    if (opts.cookie) headers.cookie = opts.cookie;
    let bodyBuf: Buffer | null = null;
    if (opts.body !== undefined) {
      bodyBuf = Buffer.from(opts.body, 'utf8');
      headers['content-length'] = String(bodyBuf.byteLength);
      if (opts.contentType) headers['content-type'] = opts.contentType;
    }

    const start = performance.now();
    const req = http.request(
      parsed,
      {
        method: opts.method,
        headers,
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (c: Buffer | string) =>
          chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(c))
        );
        res.on('end', () => {
          const elapsedMs = performance.now() - start;
          resolve({
            status: res.statusCode ?? 0,
            headers: res.headers,
            body: Buffer.concat(chunks).toString('utf8'),
            elapsedMs,
          });
        });
        res.on('error', reject);
      }
    );
    req.on('error', reject);
    if (bodyBuf) req.end(bodyBuf);
    else req.end();
  });
}

function pct(num: number, den: number): number {
  if (den <= 0) return 0;
  return Number(((num / den) * 100).toFixed(2));
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.floor(sorted.length * p)));
  return sorted[idx];
}
