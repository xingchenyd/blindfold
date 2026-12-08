import { logOddsToProbability, probabilityToLogOdds } from '../session/lru-store';
import type {
  AssistiveSignalSample,
  CanaryTripSample,
  DomIntrospectionSample,
  PointerKinematicsSample,
  PraCadenceSample,
  PraScoreBreakdown,
  SessionRecord,
  TelemetryBatch,
} from '../types';

export interface PraDetectorOptions {
  priorProbability?: number;
  quarantineThreshold?: number;
  releaseThreshold?: number;
  accessibilitySafeMode?: boolean;
  minLogOdds?: number;
  maxLogOdds?: number;
}

/**
 * Pillar 1: Multi-Signal PRA-Loop (Perception-Reasoning-Action) Sequential Bayesian Detector.
 * Updates session log-odds L_t across 5 orthogonal behavioral & structural evidence channels.
 */
export class PraBehavioralEngine {
  private readonly initialLogOdds: number;
  private readonly quarantineThreshold: number;
  private readonly releaseThreshold: number;
  private readonly accessibilitySafeMode: boolean;
  private readonly minLogOdds: number;
  private readonly maxLogOdds: number;

  constructor(options: PraDetectorOptions = {}) {
    this.initialLogOdds = probabilityToLogOdds(options.priorProbability ?? 0.12);
    this.quarantineThreshold = options.quarantineThreshold ?? 0.78;
    this.releaseThreshold = options.releaseThreshold ?? 0.35;
    this.accessibilitySafeMode = options.accessibilitySafeMode ?? true;
    this.minLogOdds = options.minLogOdds ?? -10.0;
    this.maxLogOdds = options.maxLogOdds ?? 20.0;
  }

  public evaluate(session: SessionRecord, batch: TelemetryBatch): PraScoreBreakdown {
    const reasons: string[] = [];

    const assistiveDelta = this.evaluateAssistive(session, batch.assistive, batch.dom, batch.canary, reasons);
    const kinematicsDelta = this.evaluatePointer(session, batch.pointer, reasons);
    const cadenceDelta = this.evaluateCadence(batch.cadence, reasons);
    const domDelta = this.evaluateDom(batch.dom, reasons);
    const canaryDelta = this.evaluateCanary(session, batch.canary, reasons);

    const rawSignalDelta = kinematicsDelta + cadenceDelta + domDelta + canaryDelta + assistiveDelta;

    // Smooth human-entropy relaxation toward neutral prior when organic signals dominate
    let decayDelta = 0;
    if (rawSignalDelta < 0 && !session.canaryTripped && session.logOdds > this.initialLogOdds) {
      decayDelta = -0.15 * (session.logOdds - this.initialLogOdds);
    }

    const totalDelta = rawSignalDelta + decayDelta;
    const updatedLogOdds = Math.min(
      this.maxLogOdds,
      Math.max(this.minLogOdds, session.logOdds + totalDelta)
    );
    const probability = logOddsToProbability(updatedLogOdds);

    session.logOdds = updatedLogOdds;
    session.probability = probability;
    session.eventCount += 1;
    session.updatedAt = batch.timestamp ?? Date.now();

    for (const r of reasons) {
      if (!session.reasons.includes(r) && session.reasons.length < 16) {
        session.reasons.push(r);
      }
    }

    // Schmitt-trigger dual-threshold hysteresis
    if (session.canaryTripped || probability >= this.quarantineThreshold) {
      session.quarantined = true;
    } else if (session.quarantined && !session.canaryTripped && probability <= this.releaseThreshold) {
      session.quarantined = false;
    }

    return {
      kinematicsDelta,
      cadenceDelta,
      domDelta,
      canaryDelta,
      assistiveDelta,
      decayDelta,
      totalDelta,
      logOdds: updatedLogOdds,
      probability,
      quarantined: session.quarantined,
      canaryTripped: session.canaryTripped,
    };
  }

  public recordCanaryTrip(
    session: SessionRecord,
    kind: CanaryTripSample['kind'],
    canaryId: string
  ): PraScoreBreakdown {
    return this.evaluate(session, {
      timestamp: Date.now(),
      canary: { kind, canaryId },
    });
  }

  private evaluatePointer(
    session: SessionRecord,
    sample: PointerKinematicsSample | undefined,
    reasons: string[]
  ): number {
    if (!sample) return 0;

    // Explicit safe handling for rapid legitimate human double-clicks
    if (
      sample.interClickIntervalMs !== undefined &&
      sample.interClickIntervalMs >= 70 &&
      sample.interClickIntervalMs <= 420 &&
      (sample.interClickDistancePx ?? 0) <= 12 &&
      (sample.clickDwellMs === undefined || (sample.clickDwellMs >= 25 && sample.clickDwellMs <= 280))
    ) {
      return -0.45;
    }

    // Keyboard / assistive click activation emits click without pointermove; preserve safety when verified
    if (sample.moveCount === 0 && session.assistiveVerified && this.accessibilitySafeMode) {
      return 0;
    }

    let delta = 0;

    // Teleportation click (zero pointer approach trajectory)
    if (sample.moveCount === 0) {
      delta += 2.2;
      reasons.push('pointer-teleport-click');
    } else if (
      sample.moveCount >= 3 &&
      sample.distancePx > 80 &&
      sample.pathCurvatureRatio < 1.001 &&
      sample.angularJitterStd < 0.003
    ) {
      // Zero-jitter mathematical straight-line cursor interpolation
      delta += 2.4;
      reasons.push('pointer-zero-jitter-linear');
    } else if (
      sample.moveCount >= 5 &&
      sample.pathCurvatureRatio >= 1.012 &&
      sample.pathCurvatureRatio <= 1.95 &&
      sample.angularJitterStd >= 0.02
    ) {
      // Fitts'-law curved organic approach with human micro-tremor
      delta -= 0.65;
    }

    // Click mousedown -> mouseup dwell timing
    if (sample.clickDwellMs !== undefined) {
      if (sample.clickDwellMs < 5) {
        delta += 1.4;
        reasons.push('synthetic-sub5ms-dwell');
      } else if (sample.clickDwellMs >= 45 && sample.clickDwellMs <= 185 && delta <= 0) {
        delta -= 0.30;
      }
    }

    return delta;
  }

  private evaluateCadence(sample: PraCadenceSample | undefined, reasons: string[]): number {
    if (!sample) return 0;
    let delta = 0;

    // 1. Periodic 1.0s - 5.0s LLM inference loop plateau detection
    const intervals = sample.actionIntervalsMs ?? [];
    if (intervals.length >= 3) {
      const mean = intervals.reduce((acc, v) => acc + v, 0) / intervals.length;
      const variance =
        intervals.reduce((acc, v) => acc + (v - mean) * (v - mean), 0) / intervals.length;
      const std = Math.sqrt(variance);
      const cv = mean > 0 ? std / mean : 1;

      if (mean >= 1000 && mean <= 5000 && cv < 0.18) {
        delta += 2.4;
        reasons.push('pra-periodic-inference-cadence');
      } else if (cv >= 0.32) {
        // High-entropy organic timing variability
        delta -= 0.25;
      }
    }

    // 2. High-velocity programmatic value assignment vs human keystroke flight variance
    if (sample.programmaticInputDetected) {
      delta += 2.2;
      reasons.push('programmatic-input-assignment');
    } else if (
      sample.typingCharsPerSec !== undefined &&
      sample.typingCharsPerSec > 40 &&
      (sample.keystrokeFlightStdMs ?? 0) < 4
    ) {
      delta += 2.2;
      reasons.push('superhuman-zero-variance-typing');
    } else if (
      sample.keyboardShortcutBurst &&
      (sample.keystrokeFlightStdMs === undefined || sample.keystrokeFlightStdMs >= 8)
    ) {
      // Power-user keyboard shortcut burst (Ctrl+K, Tab, Enter, rapid chords)
      delta -= 0.45;
    } else if (
      sample.typingCharsPerSec !== undefined &&
      sample.typingCharsPerSec >= 1.5 &&
      sample.typingCharsPerSec <= 24 &&
      (sample.keystrokeFlightStdMs ?? 0) >= 12
    ) {
      delta -= 0.50;
    }

    return delta;
  }

  private evaluateDom(sample: DomIntrospectionSample | undefined, reasons: string[]): number {
    if (!sample) return 0;
    let delta = 0;

    if (sample.somOverlayDetected || (sample.maxInjectedZIndex ?? 0) > 2_000_000) {
      delta += 6.5;
      reasons.push('som-overlay-injection');
    }

    if ((sample.syncBoundingRectSweepCount ?? 0) > 25) {
      delta += 3.2;
      reasons.push('bulk-bounding-rect-sweep');
    }

    if ((sample.bulkSelectorSweepCount ?? 0) >= 3) {
      delta += 1.8;
      reasons.push('bulk-selector-enumeration');
    }

    return delta;
  }

  private evaluateCanary(
    session: SessionRecord,
    sample: CanaryTripSample | undefined,
    reasons: string[]
  ): number {
    if (!sample) return 0;
    session.canaryTripped = true;
    reasons.push(`canary-trip:${sample.kind}`);
    return 12.0;
  }

  private evaluateAssistive(
    session: SessionRecord,
    sample: AssistiveSignalSample | undefined,
    dom: DomIntrospectionSample | undefined,
    canary: CanaryTripSample | undefined,
    _reasons: string[]
  ): number {
    if (!this.accessibilitySafeMode || !sample) return 0;
    const hasDomAbuse =
      Boolean(dom?.somOverlayDetected) ||
      (dom?.maxInjectedZIndex ?? 0) > 2_000_000 ||
      (dom?.syncBoundingRectSweepCount ?? 0) > 25 ||
      Boolean(canary);
    if (hasDomAbuse) return 0;

    const validFocusDwell =
      sample.medianFocusDwellMs === undefined ||
      (sample.medianFocusDwellMs >= 120 && sample.medianFocusDwellMs <= 6000);

    if (sample.assistiveHint || ((sample.sequentialTabCount ?? 0) >= 2 && validFocusDwell)) {
      session.assistiveVerified = true;
      return -0.75;
    }

    return 0;
  }
}
