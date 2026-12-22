export type ChunkState =
  | 'UNDEFINED'
  | 'PROBABILISTIC'
  | 'OBSERVED'
  | 'ANCHORED'
  | 'UNSTABLE'
  | 'FRACTURED';

export type ObservationType =
  | 'DIRECT'
  | 'INDIRECT'
  | 'INSTRUMENTAL'
  | 'RECORDED'
  | 'COLLECTIVE'
  | 'PARTIAL';

export type GameMode =
  | 'DISCOVERY'
  | 'SANDBOX'
  | 'MULTIPLAYER'
  | 'PARADOX'
  | 'RESEARCH'
  | 'CREATOR';

export type EnvironmentType =
  | 'VOID'
  | 'WHITE_LAB'
  | 'INFINITE_CORRIDOR'
  | 'WITNESSLESS_CITY'
  | 'OCEAN_OF_POSSIBILITIES'
  | 'ARCHIVE'
  | 'FRACTURE'
  | 'OBSERVATORY'
  | 'MIRROR_DIMENSION'
  | 'FINAL_ROOM';

export type InstrumentId =
  | 'PROBABILITY_SCANNER'
  | 'REALITY_ANCHOR'
  | 'ENTROPY_METER'
  | 'OBSERVATION_CAMERA'
  | 'CAUSALITY_TRACKER'
  | 'TIMELINE_COMPASS'
  | 'REALITY_ERASER'
  | 'DIMENSIONAL_LENS'
  | 'OBSERVER_DRONE'
  | 'TEMPORAL_RECORDER'
  | 'LAW_ANALYZER';

export type AgentArchetype =
  | 'BIOLOGICAL'
  | 'MECHANICAL_CAMERA'
  | 'BLIND_ACOUSTIC'
  | 'AUTONOMOUS_SCIENTIST'
  | 'MEMORY_LIMITED';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface StateOption {
  state: string;
  probability: number;
  priorProbability?: number;
}

export interface PropertyState {
  name: string;
  possibleStates: StateOption[];
  observedState: string | null;
  lastObservedAt: number | null;
  lastCollapsedAt: number | null;
  observationDuration: number;
  stability: number; // 0..1
  entropy: number; // Shannon entropy in bits
  anchored: boolean;
  recorded: boolean;
  observers: string[];
  evidenceIds: string[];
  hardConstraint: string | null;
}

export interface ObservationRecord {
  id: string;
  seq: number;
  timestamp: number;
  observerId: string;
  objectId: string;
  propertyNames: string[];
  values: Record<string, string>;
  type: ObservationType;
  timelineId: string;
  authoritative: boolean;
  confidence: number;
  position: Vec3;
  notes?: string;
}

export interface EvidenceRecord {
  id: string;
  timestamp: number;
  observerId: string;
  objectId: string;
  timelineId: string;
  type: 'PHOTOGRAPH' | 'RECORDING' | 'MEASUREMENT' | 'EXPERIMENT';
  properties: Record<string, string>;
  entropyAtCapture: number;
  summary: string;
  locked: boolean;
}

export interface CausalDependency {
  id: string;
  sourceObjectId: string;
  targetObjectId: string;
  kind: 'SUPPORTS' | 'EMITS' | 'MIRRORS' | 'RECORDS' | 'ENTANGLES';
  property?: string;
  strength: number; // 0..1
}

export interface WorldObject {
  id: string;
  label: string;
  kind:
    | 'DOOR'
    | 'BOX'
    | 'CHAIR'
    | 'CLOCK'
    | 'MIRROR'
    | 'MONOLITH'
    | 'SPHERE'
    | 'BRIDGE'
    | 'TERMINAL'
    | 'WALL_ACOUSTIC'
    | 'BUILDING'
    | 'BOOK_STACK'
    | 'ISLAND'
    | 'DRONE'
    | 'FRACTURE_NODE'
    | 'PORTAL';
  chunkId: string;
  position: Vec3;
  dimensions: Vec3;
  properties: Record<string, PropertyState>;
  observationHistory: string[]; // observation IDs
  observers: string[];
  entropy: number;
  stability: number;
  anchored: boolean;
  evidenceIds: string[];
  timelineId: string;
  dependencies: string[]; // object IDs this object depends on / supports
  seed: number;
  decayEligible: boolean;
  minObservationDuration: number;
  illuminated: boolean;
  physicalInteractionCount: number;
  soundSignature?: string;
  experimentId?: string;
}

export interface SpatialChunk {
  id: string;
  coords: Vec3;
  environment: EnvironmentType;
  label: string;
  state: ChunkState;
  entropy: number;
  stability: number;
  objectIds: string[];
  seed: number;
  lastObservedAt: number | null;
  observationCount: number;
}

export interface ObserverEntity {
  id: string;
  name: string;
  kind: 'PLAYER' | 'REMOTE_PLAYER' | 'AGENT' | 'DRONE' | 'MIRROR_VIRTUAL';
  archetype?: AgentArchetype;
  position: Vec3;
  forward: Vec3;
  fovDegrees: number;
  range: number;
  eyesOpen: boolean;
  timelineId: string;
  accuracy: number; // 0..1
  canSeeColor: boolean;
  acousticOnly: boolean;
  active: boolean;
  memoryLimit?: number;
  memory: Array<{ objectId: string; property: string; value: string; time: number }>;
  pathHistory: Array<{ time: number; position: Vec3; forward: Vec3 }>;
  waypointIndex?: number;
  targetPosition?: Vec3;
  color: string;
}

export interface HiddenLaw {
  id: string;
  name: string;
  description: string;
  formulaHint: string;
  parameterKey:
    | 'decayGraceSeconds'
    | 'decayRateMultiplier'
    | 'mirrorObserverFactor'
    | 'collectiveExponent'
    | 'recordingAnchorsProperties'
    | 'soundFixesExistenceOnly'
    | 'observationGravityFactor'
    | 'unwatchedTimeRate'
    | 'repeatMeasureStabilityBonus'
    | 'supportPreventsDecay'
    | 'observerAccuracyVariance'
    | 'uncertaintyDiffusion';
  numericValue: number;
  booleanValue?: boolean;
  discovered: boolean;
  confidence: number; // 0..1
  evidenceCount: number;
}

export interface Constraint {
  id: string;
  kind: 'HARD' | 'SOFT';
  objectId: string;
  propertyName: string;
  allowedStates?: string[];
  likelihoods?: Record<string, number>;
  source: string;
  timelineId: string;
  active: boolean;
}

export interface ContradictionEvent {
  id: string;
  timestamp: number;
  timelineId: string;
  objectId: string;
  propertyName: string;
  existingValue: string;
  existingObserverId: string;
  incomingValue: string;
  incomingObserverId: string;
  outcome:
    | 'RECONCILED'
    | 'REJECTED_INVALID'
    | 'TIMELINE_FRACTURE'
    | 'LOCAL_INSTABILITY'
    | 'CAUSAL_ISOLATION';
  spawnedTimelineId?: string;
  reason: string;
}

export interface TimelineDiffEntry {
  objectId: string;
  propertyName: string;
  observedState: string | null;
  anchored: boolean;
  stability: number;
  hardConstraint: string | null;
}

export interface TimelineNode {
  id: string;
  label: string;
  parentId: string | null;
  createdAt: number;
  branchingEventId: string | null;
  divergenceReason: string;
  modifiedConstraints: string[];
  observers: string[];
  diffs: Record<string, TimelineDiffEntry>; // key: `${objectId}:${propertyName}`
  eventIds: string[];
  stabilityScore: number;
}

export interface ExperimentState {
  id: string;
  number: string;
  title: string;
  description: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
  objectIds: string[];
  actionsPerformed: string[];
  measurements: Array<{ timestamp: number; label: string; value: string; entropy: number }>;
  findings: string | null;
}

export interface NotebookEntry {
  id: string;
  timestamp: number;
  kind: 'HYPOTHESIS' | 'MEASUREMENT' | 'FORMULA' | 'DISCOVERY' | 'EXPERIMENT';
  title: string;
  body: string;
  confidence?: number;
  relatedLawId?: string;
  formulaResult?: { valid: boolean; rSquared?: number; error?: string; residual?: number };
}

export interface SimulationEvent {
  seq: number;
  timestamp: number;
  type:
    | 'UNIVERSE_CREATED'
    | 'OBSERVER_ADDED'
    | 'OBSERVATION_RECORDED'
    | 'PROPERTY_COLLAPSED'
    | 'BAYESIAN_UPDATE'
    | 'REALITY_DECAY'
    | 'EVIDENCE_CAPTURED'
    | 'PROPERTY_ANCHORED'
    | 'PROPERTY_ERASED'
    | 'CONTRADICTION_DETECTED'
    | 'EVENT_REJECTED'
    | 'TIMELINE_CREATED'
    | 'TIMELINE_SWITCHED'
    | 'TIMELINE_MERGED'
    | 'LAW_DISCOVERED'
    | 'EXPERIMENT_UPDATED'
    | 'DRONE_DEPLOYED'
    | 'EYES_TOGGLED'
    | 'INTERACTION'
    | 'COMPLETE_OBSERVATION_REACHED';
  timelineId: string;
  payload: Record<string, unknown>;
}

export interface ObservationCandidate {
  observerId: string;
  objectId: string;
  type: ObservationType;
  properties?: string[];
  forcedState?: Record<string, string>;
  distance: number;
  inFov: boolean;
  occluded: boolean;
  illuminated: boolean;
  duration: number;
  authoritative?: boolean;
  timestamp?: number;
  signatureValid?: boolean;
  note?: string;
}

export interface SaveDataV1 {
  format: 'OBSERVER_SAVE_V1';
  savedAt: number;
  universeId: string;
  seed: string;
  mode: GameMode;
  simTime: number;
  activeTimelineId: string;
  eventSeq: number;
  events: SimulationEvent[];
  laws: HiddenLaw[];
  notebook: NotebookEntry[];
  evidence: EvidenceRecord[];
  experiments: ExperimentState[];
  playerPosition: Vec3;
  playerForward: Vec3;
  customObjects: WorldObject[];
  decayConfig: DecayConfig;
  contradictions: ContradictionEvent[];
}

export interface DecayConfig {
  enabled: boolean;
  stableSeconds: number;
  driftSeconds: number;
  regenerateSeconds: number;
  baseRate: number;
}

export interface UniverseSnapshot {
  universeId: string;
  seed: string;
  mode: GameMode;
  simTime: number;
  activeTimelineId: string;
  observationCount: number;
  globalStability: number;
  globalEntropy: number;
  coverageRatio: number;
  activeObserverCount: number;
  chunks: SpatialChunk[];
  objects: WorldObject[];
  observers: ObserverEntity[];
  laws: HiddenLaw[];
  timelines: TimelineNode[];
  contradictions: ContradictionEvent[];
  evidence: EvidenceRecord[];
  experiments: ExperimentState[];
  notebook: NotebookEntry[];
  dependencies: CausalDependency[];
  recentEvents: SimulationEvent[];
  decayConfig: DecayConfig;
  endingState: {
    reached: boolean;
    id: string | null;
    title: string | null;
    summary: string | null;
  };
  playerGhostPaths: Array<{ id: string; timelineId: string; points: Array<{ time: number; position: Vec3 }> }>;
  unwatchedClockTime: number;
  observedClockTime: number;
}
