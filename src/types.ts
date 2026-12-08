import type { IncomingMessage, ServerResponse } from 'node:http';

export type DefenseActionMode = 'shadow' | 'tarpit' | 'block';

export interface BlindfoldOptions {
  /**
   * Cryptographic master secret used for HMAC-SHA256 session cookies,
   * AES-256-GCM polymorphic field sealing, shadow seeds, and forensic watermarks.
   */
  secret: string;
  /**
   * Defense action when a session enters quarantine.
   * - 'shadow' (default): Zero-403 referential shadow JSON + pagination budget drain.
   * - 'tarpit': Progressive artificial latency followed by shadow response.
   * - 'block': Explicit 403 Forbidden (legacy WAF mode).
   */
  mode?: DefenseActionMode;
  /**
   * Upstream origin URL when running as a standalone reverse proxy (e.g. "http://127.0.0.1:3000").
   */
  targetUrl?: string;
  /**
   * Cookie name used for signed session tracking. Defaults to "__bf_sid".
   */
  cookieName?: string;
  /**
   * Maximum active sessions retained in the O(1) bounded LRU session store. Defaults to 10_000.
   */
  maxSessions?: number;
  /**
   * Session idle TTL in milliseconds. Defaults to 30 minutes (1_800_000 ms).
   */
  sessionTtlMs?: number;
  /**
   * Prior suspicion probability p_0 in (0, 1). Defaults to 0.12.
   */
  priorProbability?: number;
  /**
   * Upper hysteresis probability threshold to enter quarantine. Defaults to 0.78.
   */
  quarantineThreshold?: number;
  /**
   * Lower hysteresis probability threshold to exit quarantine (if no canary tripped). Defaults to 0.35.
   */
  releaseThreshold?: number;
  /**
   * Preserve clean WAI-ARIA assistive semantics and suppress false positives for keyboard-only / screen-reader users.
   * Defaults to true.
   */
  accessibilitySafeMode?: boolean;
  /**
   * Additional CSS class names known to represent flex or grid containers eligible for order permutation.
   */
  flexGridClasses?: string[];
  /**
   * Enable AES-256-GCM polymorphic sealing of HTML form fields and automatic ingress unsealing.
   * Defaults to true.
   */
  sealForms?: boolean;
  /**
   * Inject zero-footprint semantic honey-controls and client-side WebMCP decoy tools.
   * Defaults to true.
   */
  injectCanaries?: boolean;
  /**
   * Inject cognitive budget-draining pagination cursors and watermarked decoy records in shadow JSON.
   * Defaults to true.
   */
  enablePaginationTarpit?: boolean;
  /**
   * Base delay in milliseconds when mode === 'tarpit'. Defaults to 450 ms.
   */
  tarpitDelayMs?: number;
  /**
   * Internal control endpoint prefix. Defaults to "/__blindfold".
   */
  controlPrefix?: string;
  /**
   * Attach debug headers (`x-blindfold-session`, `x-blindfold-mode`) for observability/testing.
   * Defaults to false in production so zero oracle headers leak to agents.
   */
  exposeDebugHeaders?: boolean;
}

export interface PointerKinematicsSample {
  /** Number of pointermove events preceding the action. */
  moveCount: number;
  /** Ratio of actual arc length to straight-line Euclidean distance (>= 1.0). */
  pathCurvatureRatio: number;
  /** Standard deviation (radians) of step-to-step heading deltas. */
  angularJitterStd: number;
  /** Euclidean travel distance in CSS pixels. */
  distancePx: number;
  /** Duration between mousedown and mouseup in milliseconds. */
  clickDwellMs?: number;
  /** Time since previous click at nearby coordinates (<10px) in milliseconds, if double/multi-click. */
  interClickIntervalMs?: number;
  /** Travel distance from previous click in pixels. */
  interClickDistancePx?: number;
}

export interface PraCadenceSample {
  /** Recent inter-action pause intervals in milliseconds (e.g. [2105, 2098, 2112]). */
  actionIntervalsMs: number[];
  /** Observed effective character insertion rate in chars/sec during text entry. */
  typingCharsPerSec?: number;
  /** Standard deviation of keystroke flight times (keydown -> next keydown) in milliseconds. */
  keystrokeFlightStdMs?: number;
  /** Whether an input value changed without matching keydown/keyup events (programmatic value assignment). */
  programmaticInputDetected?: boolean;
  /** Whether power-user modifier shortcuts (Ctrl/Cmd/Alt) or Tab navigation occurred. */
  keyboardShortcutBurst?: boolean;
}

export interface DomIntrospectionSample {
  /** Detected fixed/absolute overlay injection with extreme z-index (> 2_000_000) or numbered SoM badges. */
  somOverlayDetected?: boolean;
  /** Maximum z-index observed on dynamically injected overlay elements. */
  maxInjectedZIndex?: number;
  /** Number of distinct elements queried via getBoundingClientRect() within a single <25ms tick. */
  syncBoundingRectSweepCount?: number;
  /** Number of bulk interactive querySelectorAll sweeps observed. */
  bulkSelectorSweepCount?: number;
}

export interface CanaryTripSample {
  kind: 'honey-link' | 'honey-field' | 'webmcp-tool';
  canaryId: string;
}

export interface AssistiveSignalSample {
  /** Sequential keyboard Tab focus transitions observed without pointer teleportation. */
  sequentialTabCount?: number;
  /** Median focus dwell duration on elements in milliseconds. */
  medianFocusDwellMs?: number;
  /** Explicit assistive / reduced-motion / screen-reader indicator. */
  assistiveHint?: boolean;
}

export interface TelemetryBatch {
  timestamp?: number;
  pointer?: PointerKinematicsSample;
  cadence?: PraCadenceSample;
  dom?: DomIntrospectionSample;
  canary?: CanaryTripSample;
  assistive?: AssistiveSignalSample;
}

export interface PraScoreBreakdown {
  kinematicsDelta: number;
  cadenceDelta: number;
  domDelta: number;
  canaryDelta: number;
  assistiveDelta: number;
  decayDelta: number;
  totalDelta: number;
  logOdds: number;
  probability: number;
  quarantined: boolean;
  canaryTripped: boolean;
}

export interface SessionRecord {
  sessionId: string;
  createdAt: number;
  updatedAt: number;
  logOdds: number;
  probability: number;
  quarantined: boolean;
  canaryTripped: boolean;
  assistiveVerified: boolean;
  eventCount: number;
  shadowRequestCount: number;
  reasons: string[];
}

export interface VerifiedWatermark {
  valid: boolean;
  type: 'entity-id' | 'pagination-cursor';
  rawToken: string;
  sessionFingerprint: string;
  issuedAtMinuteUtc: string;
  issuedAtEpochMinutes: number;
  pageDepth: number;
}

export type NextFunction = (err?: unknown) => void;
export type BlindfoldMiddleware = (
  req: IncomingMessage & { body?: unknown; rawBody?: Buffer },
  res: ServerResponse,
  next: NextFunction
) => void | Promise<void>;
