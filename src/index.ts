export * from './types';
export {
  SessionStore,
  logOddsToProbability,
  probabilityToLogOdds,
  type SessionStoreOptions,
} from './session/lru-store';
export { PraBehavioralEngine, type PraDetectorOptions } from './telemetry/pra-detector';
export { buildClientTelemetryProbeScript } from './telemetry/client-probe';
export {
  tokenizeHtml,
  parseAttributes,
  serializeOpenTag,
  VOID_HTML_ELEMENTS,
  type HtmlAttribute,
  type HtmlToken,
} from './transform/html-tokenizer';
export { PolymorphicFieldSealer, type UnsealResult } from './transform/field-sealer';
export {
  VisualDomCompiler,
  computeNonIdentityPermutation,
  type CompileMetrics,
  type VisualDomCompileOptions,
} from './transform/visual-dom-compiler';
export {
  ShadowViewMutator,
  type ShadowMutationOutput,
  type ShadowMutatorOptions,
} from './shadow/shadow-mutator';
export {
  computeSessionFingerprint,
  createWatermarkedCursor,
  createWatermarkedEntityId,
  extractWatermarks,
  verifyWatermark,
} from './shadow/watermark';
export {
  createBlindfoldMiddleware,
  createBlindfoldProxy,
  createBlindfoldRuntime,
  decompressIfEncoded,
  type BlindfoldProxyServer,
  type BlindfoldRuntime,
} from './middleware/proxy';
export {
  runBenchmark,
  formatBenchmarkReport,
  type BenchmarkReport,
  type ProfileResult,
  type RunBenchmarkOptions,
} from './bench/benchmark';
export {
  CANONICAL_PRODUCTS,
  createTargetApp,
  type ProductEntity,
  type RecordedOrder,
  type TargetAppInstance,
} from './bench/target-app';
