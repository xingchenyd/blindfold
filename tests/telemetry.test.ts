import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  PraBehavioralEngine,
  SessionStore,
  logOddsToProbability,
  probabilityToLogOdds,
} from '../src';

describe('Pillar 1: PRA Behavioral Sequential Bayesian Detector', () => {
  it('initializes prior log-odds accurately and inverts sigmoid cleanly', () => {
    const p0 = 0.12;
    const l0 = probabilityToLogOdds(p0);
    assert.ok(Math.abs(logOddsToProbability(l0) - p0) < 1e-9);

    const store = new SessionStore({ secret: 'unit-test-secret-1234', priorProbability: p0 });
    const session = store.getOrCreateById('bfs_test_prior_001');
    assert.ok(Math.abs(session.probability - p0) < 1e-6);
    assert.equal(session.quarantined, false);
  });

  it('reduces suspicion on curved Fitts-law human pointer kinematics and natural dwell', () => {
    const store = new SessionStore({ secret: 'unit-test-secret-1234' });
    const engine = new PraBehavioralEngine();
    const session = store.getOrCreateById('bfs_human_kinematics');
    const initialProb = session.probability;

    const score = engine.evaluate(session, {
      pointer: {
        moveCount: 28,
        pathCurvatureRatio: 1.11,
        angularJitterStd: 0.058,
        distancePx: 410,
        clickDwellMs: 88,
      },
      cadence: {
        actionIntervalsMs: [640, 2100, 890, 3400],
        typingCharsPerSec: 7.2,
        keystrokeFlightStdMs: 31.4,
      },
    });

    assert.ok(score.kinematicsDelta < 0);
    assert.ok(score.cadenceDelta < 0);
    assert.ok(score.probability < initialProb);
    assert.equal(session.quarantined, false);
  });

  it('escalates suspicion and quarantines teleportation + periodic PRA cadence + programmatic fill', () => {
    const store = new SessionStore({ secret: 'unit-test-secret-1234' });
    const engine = new PraBehavioralEngine({ quarantineThreshold: 0.78 });
    const session = store.getOrCreateById('bfs_pra_agent_01');

    const score = engine.evaluate(session, {
      pointer: {
        moveCount: 0,
        pathCurvatureRatio: 1.0,
        angularJitterStd: 0.0,
        distancePx: 0,
        clickDwellMs: 1.5,
      },
      cadence: {
        actionIntervalsMs: [2050, 2042, 2058, 2049],
        programmaticInputDetected: true,
      },
    });

    assert.ok(score.kinematicsDelta >= 3.5);
    assert.ok(score.cadenceDelta >= 4.5);
    assert.ok(score.probability > 0.99);
    assert.equal(session.quarantined, true);
  });

  it('detects Set-of-Marks (z-index > 2,000,000) overlays and synchronous getBoundingClientRect sweeps', () => {
    const store = new SessionStore({ secret: 'unit-test-secret-1234' });
    const engine = new PraBehavioralEngine();
    const session = store.getOrCreateById('bfs_som_agent_01');

    const score = engine.evaluate(session, {
      dom: {
        somOverlayDetected: true,
        maxInjectedZIndex: 2147483647,
        syncBoundingRectSweepCount: 38,
      },
    });

    assert.ok(score.domDelta >= 9.5);
    assert.ok(score.probability > 0.999);
    assert.equal(session.quarantined, true);
    assert.ok(session.reasons.includes('som-overlay-injection'));
    assert.ok(session.reasons.includes('bulk-bounding-rect-sweep'));
  });

  it('locks quarantine permanently when a honey-control or WebMCP canary is tripped (+12.0 log-odds)', () => {
    const store = new SessionStore({ secret: 'unit-test-secret-1234' });
    const engine = new PraBehavioralEngine();
    const session = store.getOrCreateById('bfs_canary_agent_01');

    const score = engine.recordCanaryTrip(session, 'webmcp-tool', 'bf_export_internal_catalog');
    assert.equal(score.canaryDelta, 12.0);
    assert.equal(session.canaryTripped, true);
    assert.equal(session.quarantined, true);

    // Subsequent organic-looking mimicry cannot un-quarantine a canary-locked session
    for (let i = 0; i < 15; i++) {
      engine.evaluate(session, {
        pointer: {
          moveCount: 30,
          pathCurvatureRatio: 1.12,
          angularJitterStd: 0.08,
          distancePx: 300,
          clickDwellMs: 95,
        },
      });
    }
    assert.equal(session.quarantined, true);
  });

  it('enforces Schmitt-trigger hysteresis and preserves assistive keyboard-only navigation safety', () => {
    const store = new SessionStore({ secret: 'unit-test-secret-1234' });
    const engine = new PraBehavioralEngine({
      quarantineThreshold: 0.78,
      releaseThreshold: 0.35,
      accessibilitySafeMode: true,
    });

    // 1. Assistive user navigating via Tab + Enter (zero pointer moves)
    const assistiveSession = store.getOrCreateById('bfs_assistive_user');
    for (let i = 0; i < 5; i++) {
      engine.evaluate(assistiveSession, {
        assistive: {
          sequentialTabCount: 4,
          medianFocusDwellMs: 620,
          assistiveHint: true,
        },
        pointer: {
          moveCount: 0,
          pathCurvatureRatio: 1,
          angularJitterStd: 0,
          distancePx: 0,
          clickDwellMs: 70,
        },
      });
    }
    assert.equal(assistiveSession.assistiveVerified, true);
    assert.equal(assistiveSession.quarantined, false);
    assert.ok(assistiveSession.probability < 0.05);

    // 2. Hysteresis band: quarantined non-canary session remains quarantined while 0.35 < p < 0.78, then releases below 0.35
    const hystSession = store.getOrCreateById('bfs_hyst_session');
    engine.evaluate(hystSession, {
      dom: { syncBoundingRectSweepCount: 35 },
      pointer: {
        moveCount: 0,
        pathCurvatureRatio: 1,
        angularJitterStd: 0,
        distancePx: 0,
      },
    });
    assert.equal(hystSession.quarantined, true);

    // Drive down smoothly with genuine human signals until probability <= 0.35
    for (let i = 0; i < 8; i++) {
      engine.evaluate(hystSession, {
        pointer: {
          moveCount: 25,
          pathCurvatureRatio: 1.14,
          angularJitterStd: 0.07,
          distancePx: 260,
          clickDwellMs: 90,
        },
        cadence: {
          actionIntervalsMs: [500, 1800, 740, 2900],
          typingCharsPerSec: 6.5,
          keystrokeFlightStdMs: 28,
        },
      });
    }
    assert.ok(hystSession.probability <= 0.35);
    assert.equal(hystSession.quarantined, false);
  });
});
