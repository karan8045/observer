import { createDefaultArtificialObservers, stepArtificialObserver } from './agents.js';
import { applyConstraintToProperty, hasSupportingDependency } from './constraints.js';
import { evaluateContradiction } from './contradiction.js';
import { createInitialExperiments } from './experiments.js';
import { generateHiddenLaws, getLawBoolean, getLawNumeric } from './laws.js';
import { fitFormulaToData } from './mathParser.js';
import { deriveSeed, SeededRNG } from './prng.js';
import {
  bayesianUpdate,
  collapseDistributionToState,
  collapseWeighted,
  computeShannonEntropy,
  relaxTowardPrior,
} from './probability.js';
import { TimelineManager } from './timeline.js';
import type {
  CausalDependency,
  Constraint,
  ContradictionEvent,
  DecayConfig,
  EvidenceRecord,
  ExperimentState,
  GameMode,
  HiddenLaw,
  NotebookEntry,
  ObservationCandidate,
  ObservationRecord,
  ObserverEntity,
  SaveDataV1,
  SimulationEvent,
  SpatialChunk,
  UniverseSnapshot,
  Vec3,
  WorldObject,
} from './types.js';
import { generateUniverseWorld } from './worldGen.js';

export interface RealityEngineOptions {
  universeId?: string;
  seed?: string;
  mode?: GameMode;
  decayConfig?: Partial<DecayConfig>;
}

const DEFAULT_DECAY_CONFIG: DecayConfig = {
  enabled: true,
  stableSeconds: 10,
  driftSeconds: 30,
  regenerateSeconds: 60,
  baseRate: 0.045,
};

function dot3(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

function normalize3(v: Vec3): Vec3 {
  const len = Math.max(1e-6, Math.hypot(v.x, v.y, v.z));
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

function dist3(a: Vec3, b: Vec3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

/**
 * Pure headless simulation engine for OBSERVER.
 * Has zero DOM, React, or Three.js dependencies so it runs identically in browsers,
 * Node.js multiplayer servers, Web Workers, and automated acceptance tests.
 */
export class RealityEngine {
  universeId: string;
  seed: string;
  mode: GameMode;
  simTime = 0;
  eventSeq = 0;
  activeTimelineId = 'T0';
  decayConfig: DecayConfig;

  chunks = new Map<string, SpatialChunk>();
  objects = new Map<string, WorldObject>();
  observers = new Map<string, ObserverEntity>();
  dependencies: CausalDependency[] = [];
  constraints: Constraint[] = [];
  laws: HiddenLaw[] = [];
  timelineManager = new TimelineManager(0);
  observations: ObservationRecord[] = [];
  contradictions: ContradictionEvent[] = [];
  evidence: EvidenceRecord[] = [];
  experiments: ExperimentState[] = [];
  notebook: NotebookEntry[] = [];
  events: SimulationEvent[] = [];

  unwatchedClockTime = 0;
  observedClockTime = 0;
  endingState: UniverseSnapshot['endingState'] = {
    reached: false,
    id: null,
    title: null,
    summary: null,
  };

  private measurementSamples: Array<{ vars: Record<string, number>; observed: number }> = [];
  private observationCount = 0;
  private droneCounter = 0;
  private evidenceCounter = 0;
  private contradictionCounter = 0;
  private mirrorRecursionActive = false;

  constructor(options: RealityEngineOptions = {}) {
    this.seed = options.seed ?? 'OBSERVER-ALPHA-001';
    this.universeId = options.universeId ?? `U-${deriveSeed(this.seed).toString(16).toUpperCase().slice(0, 6)}`;
    this.mode = options.mode ?? 'DISCOVERY';
    this.decayConfig = { ...DEFAULT_DECAY_CONFIG, ...(options.decayConfig ?? {}) };
    this.initialize();
  }

  private initialize(): void {
    this.simTime = 0;
    this.eventSeq = 0;
    this.observationCount = 0;
    this.droneCounter = 0;
    this.evidenceCounter = 0;
    this.contradictionCounter = 0;
    this.unwatchedClockTime = 0;
    this.observedClockTime = 0;
    this.activeTimelineId = 'T0';
    this.endingState = { reached: false, id: null, title: null, summary: null };

    this.chunks.clear();
    this.objects.clear();
    this.observers.clear();
    this.dependencies = [];
    this.constraints = [];
    this.observations = [];
    this.contradictions = [];
    this.evidence = [];
    this.notebook = [];
    this.events = [];
    this.measurementSamples = [];
    this.timelineManager.reset(0);

    this.laws = generateHiddenLaws(this.seed);
    if (this.decayConfig.stableSeconds === DEFAULT_DECAY_CONFIG.stableSeconds) {
      this.decayConfig.stableSeconds = getLawNumeric(this.laws, 'decayGraceSeconds', 10);
    }

    const world = generateUniverseWorld(this.seed, 'T0');
    for (const chunk of world.chunks) this.chunks.set(chunk.id, chunk);
    for (const obj of world.objects) this.objects.set(obj.id, obj);
    this.dependencies = world.dependencies;
    this.experiments = createInitialExperiments();

    // Primary local player observer
    this.addObserver({
      id: 'player_local',
      name: 'Observer 01',
      kind: 'PLAYER',
      position: { x: 0, y: 1.65, z: 0 },
      forward: { x: 0, y: 0, z: -1 },
      fovDegrees: 78,
      range: 20,
      eyesOpen: true,
      timelineId: 'T0',
      accuracy: 1,
      canSeeColor: true,
      acousticOnly: false,
      active: true,
      memory: [],
      pathHistory: [{ time: 0, position: { x: 0, y: 1.65, z: 0 }, forward: { x: 0, y: 0, z: -1 } }],
      color: '#F1F5F9',
    });

    // Autonomous artificial observers
    for (const agent of createDefaultArtificialObservers('T0')) {
      this.addObserver(agent);
    }

    this.emitEvent('UNIVERSE_CREATED', {
      universeId: this.universeId,
      seed: this.seed,
      mode: this.mode,
    });
    this.recomputeAllMetrics();
  }

  private emitEvent(type: SimulationEvent['type'], payload: Record<string, unknown>): SimulationEvent {
    this.eventSeq += 1;
    const evt: SimulationEvent = {
      seq: this.eventSeq,
      timestamp: this.simTime,
      type,
      timelineId: this.activeTimelineId,
      payload,
    };
    this.events.push(evt);
    this.timelineManager.appendEventId(this.activeTimelineId, `${evt.seq}`);
    return evt;
  }

  addObserver(observer: ObserverEntity): void {
    this.observers.set(observer.id, observer);
    this.timelineManager.registerObserver(observer.timelineId, observer.id);
    this.emitEvent('OBSERVER_ADDED', {
      observerId: observer.id,
      kind: observer.kind,
      name: observer.name,
    });
  }

  removeObserver(observerId: string): void {
    this.observers.delete(observerId);
  }

  updateObserverPose(observerId: string, position: Vec3, forward: Vec3): void {
    const obs = this.observers.get(observerId);
    if (!obs) return;
    obs.position = { ...position };
    obs.forward = normalize3(forward);
    const last = obs.pathHistory[obs.pathHistory.length - 1];
    if (!last || this.simTime - last.time >= 0.35 || dist3(last.position, position) > 0.45) {
      obs.pathHistory.push({
        time: this.simTime,
        position: { ...position },
        forward: { ...obs.forward },
      });
      if (obs.pathHistory.length > 220) obs.pathHistory.shift();
    }
  }

  setEyesOpen(observerId: string, open: boolean): void {
    const obs = this.observers.get(observerId);
    if (!obs || obs.eyesOpen === open) return;
    obs.eyesOpen = open;
    this.emitEvent('EYES_TOGGLED', { observerId, eyesOpen: open });
    if (!open) {
      this.touchExperiment('exp_unwatched_clock', 'closed_eyes', 'Clock detached from direct visual watch.');
      this.touchExperiment('exp_last_observer', 'closed_eyes', 'Testing persistence under indirect/autonomous observation.');
    }
  }

  /**
   * Advances simulation clock, autonomous agents, direct/indirect observation,
   * clock asymmetry, reality decay, entropy diffusion, and endgame coverage check.
   */
  step(dt: number, options: { runAutoObservation?: boolean } = {}): void {
    const clampedDt = Math.max(0, Math.min(dt, 10));
    if (clampedDt <= 0) return;
    this.simTime += clampedDt;

    const runAuto = options.runAutoObservation ?? true;

    // 1. Update artificial observers
    const objList = Array.from(this.objects.values());
    for (const obs of this.observers.values()) {
      if (obs.kind === 'AGENT' && obs.active) {
        stepArtificialObserver(obs, clampedDt, objList, this.simTime);
      }
    }

    // 2. Evaluate visibility & observe objects
    if (runAuto) {
      this.processActiveObservations(clampedDt);
    }

    // 3. Mirror bounded reflection recursion (Experiment 03)
    const mirrorTarget = this.objects.get('sphere_mirror_target');
    const mirrorA = this.objects.get('mirror_a');
    const mirrorB = this.objects.get('mirror_b');
    if (mirrorTarget && mirrorA && mirrorB) {
      const mirrorFactor = getLawNumeric(this.laws, 'mirrorObserverFactor', 0.6);
      const anyMirrorWatched = mirrorA.observers.length > 0 || mirrorB.observers.length > 0;
      this.mirrorRecursionActive = anyMirrorWatched;
      if (anyMirrorWatched) {
        for (const prop of Object.values(mirrorTarget.properties)) {
          prop.stability = Math.min(1, prop.stability + clampedDt * 0.14 * mirrorFactor);
          prop.lastObservedAt = this.simTime;
        }
        this.recordLawEvidence('law_mirror_observer', 0.18 * clampedDt);
      }
    }

    // 4. Unwatched clock temporal asymmetry (Experiment 04)
    const clockObj = this.objects.get('clock_unwatched_01');
    const unwatchedRate = getLawNumeric(this.laws, 'unwatchedTimeRate', 1.7);
    if (clockObj && clockObj.observers.length > 0) {
      this.observedClockTime += clampedDt;
    } else {
      this.unwatchedClockTime += clampedDt * unwatchedRate;
      if (this.unwatchedClockTime > 3) {
        this.recordLawEvidence('law_unwatched_clock', 0.08 * clampedDt);
      }
    }

    // 5. Reality decay for unobserved unanchored properties
    if (this.decayConfig.enabled) {
      this.applyRealityDecay(clampedDt);
    }

    // 6. Subtle entropy diffusion between neighboring chunks
    const diffusion = getLawNumeric(this.laws, 'uncertaintyDiffusion', 0.1);
    if (diffusion > 0) {
      const chunks = Array.from(this.chunks.values());
      const meanEntropy =
        chunks.reduce((sum, c) => sum + c.entropy, 0) / Math.max(1, chunks.length);
      for (const obj of this.objects.values()) {
        if (!obj.anchored && obj.observers.length === 0 && obj.stability < 0.9) {
          for (const prop of Object.values(obj.properties)) {
            if (!prop.anchored && !prop.recorded && prop.observedState) {
              prop.stability = Math.max(0, prop.stability - clampedDt * diffusion * 0.01 * meanEntropy);
            }
          }
        }
      }
    }

    // 7. Recompute chunk/object metrics & check Complete Observation Problem
    this.recomputeAllMetrics();
    this.checkCompleteObservationEnding();
  }

  private processActiveObservations(dt: number): void {
    // Clear live observer lists before refreshing
    for (const obj of this.objects.values()) {
      obj.observers = [];
    }

    for (const obs of this.observers.values()) {
      if (!obs.active || obs.timelineId !== this.activeTimelineId) continue;

      // Blind acoustic observer only resolves existence via proximity sound
      if (obs.acousticOnly) {
        for (const obj of this.objects.values()) {
          const d = dist3(obs.position, obj.position);
          if (d <= obs.range) {
            obj.observers.push(obs.id);
            const props = Object.keys(obj.properties).filter(
              (p) => p === 'existence' || p === 'hiddenSource'
            );
            if (props.length > 0) {
              this.observe({
                observerId: obs.id,
                objectId: obj.id,
                type: 'PARTIAL',
                properties: props,
                distance: d,
                inFov: true,
                occluded: false,
                illuminated: true,
                duration: dt,
                authoritative: true,
              });
              this.recordLawEvidence('law_sound_partial', 0.12 * dt);
              if (obj.experimentId === 'exp_blind_observer' || obj.id === 'wall_water_01') {
                this.touchExperiment('exp_blind_observer', 'acoustic_collapse', 'Acoustic scan resolved existence without color.');
              }
            }
          }
        }
        continue;
      }

      if (!obs.eyesOpen) continue;
      const cosHalfFov = Math.cos(((obs.fovDegrees / 2) * Math.PI) / 180);

      for (const obj of this.objects.values()) {
        const toObj = {
          x: obj.position.x - obs.position.x,
          y: obj.position.y - obs.position.y,
          z: obj.position.z - obs.position.z,
        };
        const distance = Math.hypot(toObj.x, toObj.y, toObj.z);
        if (distance > obs.range || distance < 0.05) continue;

        const dir = { x: toObj.x / distance, y: toObj.y / distance, z: toObj.z / distance };
        const alignment = dot3(normalize3(obs.forward), dir);
        const inFov = alignment >= cosHalfFov;
        if (!inFov) continue;

        const occluded = this.checkSimpleOcclusion(obs.position, obj.position, obj.id);
        if (occluded) continue;

        if (!obj.observers.includes(obs.id)) {
          obj.observers.push(obs.id);
        }

        const obsType = obj.observers.length > 1
          ? 'COLLECTIVE'
          : obj.illuminated
            ? 'DIRECT'
            : 'PARTIAL';

        const propsToObserve =
          obsType === 'PARTIAL' && !obj.illuminated
            ? Object.keys(obj.properties).filter((k) => k === 'shape' || k === 'existence')
            : undefined;

        this.observe({
          observerId: obs.id,
          objectId: obj.id,
          type: obsType,
          properties: propsToObserve && propsToObserve.length > 0 ? propsToObserve : undefined,
          distance,
          inFov: true,
          occluded: false,
          illuminated: obj.illuminated || obs.kind === 'DRONE',
          duration: dt,
          authoritative: true,
        });
      }
    }
  }

  private checkSimpleOcclusion(from: Vec3, to: Vec3, targetId: string): boolean {
    const segLen = dist3(from, to);
    if (segLen < 0.8) return false;
    const dir = {
      x: (to.x - from.x) / segLen,
      y: (to.y - from.y) / segLen,
      z: (to.z - from.z) / segLen,
    };
    for (const blocker of this.objects.values()) {
      if (blocker.id === targetId || blocker.kind !== 'WALL_ACOUSTIC') continue;
      const toBlocker = {
        x: blocker.position.x - from.x,
        y: blocker.position.y - from.y,
        z: blocker.position.z - from.z,
      };
      const proj = dot3(toBlocker, dir);
      if (proj <= 0.4 || proj >= segLen - 0.4) continue;
      const closest = {
        x: from.x + dir.x * proj,
        y: from.y + dir.y * proj,
        z: from.z + dir.z * proj,
      };
      const perp = dist3(closest, blocker.position);
      const radius = Math.max(blocker.dimensions.x, blocker.dimensions.z) * 0.42;
      if (perp < radius) return true;
    }
    return false;
  }

  /**
   * Core Observation Mechanic.
   * Validates FOV, occlusion, range, illumination, duration, constraints, and contradictions.
   */
  observe(candidate: ObservationCandidate): {
    accepted: boolean;
    collapsedProperties: Record<string, string>;
    contradiction?: ContradictionEvent;
    reason?: string;
  } {
    const obj = this.objects.get(candidate.objectId);
    const observer = this.observers.get(candidate.observerId);
    if (!obj || !observer) {
      return { accepted: false, collapsedProperties: {}, reason: 'Unknown object or observer.' };
    }

    const signatureValid = candidate.signatureValid ?? true;
    const authoritative = candidate.authoritative ?? true;

    // Direct observations require FOV, range, unoccluded sightline, and illumination
    if (candidate.type === 'DIRECT') {
      if (candidate.occluded) {
        return { accepted: false, collapsedProperties: {}, reason: 'Object is occluded.' };
      }
      if (!candidate.inFov) {
        return { accepted: false, collapsedProperties: {}, reason: 'Object is outside observer FOV.' };
      }
      if (candidate.distance > observer.range) {
        return { accepted: false, collapsedProperties: {}, reason: 'Object is beyond observation range.' };
      }
      if (!candidate.illuminated) {
        return { accepted: false, collapsedProperties: {}, reason: 'Object is insufficiently illuminated.' };
      }
    }

    if (!signatureValid) {
      const check = evaluateContradiction({
        id: `ctr_${++this.contradictionCounter}`,
        timestamp: candidate.timestamp ?? this.simTime,
        timelineId: this.activeTimelineId,
        objectId: obj.id,
        property: Object.values(obj.properties)[0],
        incomingValue: Object.values(candidate.forcedState ?? {})[0] ?? 'INVALID',
        incomingObserverId: observer.id,
        authoritative,
        signatureValid: false,
        physicalTransformationOccurred: false,
      });
      if (check.contradiction) {
        this.contradictions.push(check.contradiction);
        this.emitEvent('EVENT_REJECTED', {
          reason: check.contradiction.reason,
          observerId: observer.id,
          objectId: obj.id,
        });
      }
      return {
        accepted: false,
        collapsedProperties: {},
        contradiction: check.contradiction ?? undefined,
        reason: 'Invalid observation signature rejected.',
      };
    }

    const targetPropNames =
      candidate.properties && candidate.properties.length > 0
        ? candidate.properties.filter((p) => p in obj.properties)
        : Object.keys(obj.properties);

    const collapsedProperties: Record<string, string> = {};
    let triggeredContradiction: ContradictionEvent | undefined;
    const repeatBonus = getLawNumeric(this.laws, 'repeatMeasureStabilityBonus', 0.14);
    const collectiveExp = getLawNumeric(this.laws, 'collectiveExponent', 1.5);

    for (const propName of targetPropNames) {
      const prop = obj.properties[propName];
      prop.observationDuration += Math.max(0.05, candidate.duration);

      const forced = candidate.forcedState?.[propName];

      // Check contradiction if an explicit state is asserted (e.g. multiplayer or paradox test)
      if (forced !== undefined) {
        const resolution = evaluateContradiction({
          id: `ctr_${++this.contradictionCounter}`,
          timestamp: candidate.timestamp ?? this.simTime,
          timelineId: this.activeTimelineId,
          objectId: obj.id,
          property: prop,
          incomingValue: forced,
          incomingObserverId: observer.id,
          authoritative,
          signatureValid,
          physicalTransformationOccurred: false,
        });

        if (resolution.shouldReject) {
          if (resolution.contradiction) this.contradictions.push(resolution.contradiction);
          this.emitEvent('EVENT_REJECTED', {
            objectId: obj.id,
            propertyName: propName,
            reason: resolution.contradiction?.reason ?? 'Rejected',
          });
          triggeredContradiction = resolution.contradiction ?? undefined;
          continue;
        }

        if (resolution.shouldFracture && resolution.contradiction) {
          const branch = this.timelineManager.createBranch({
            parentId: this.activeTimelineId,
            label: `T${this.timelineManager.getAll().length} — ${obj.label} (${forced})`,
            createdAt: this.simTime,
            branchingEventId: resolution.contradiction.id,
            divergenceReason: resolution.contradiction.reason,
            initialDiff: {
              objectId: obj.id,
              propertyName: propName,
              observedState: forced,
              anchored: true,
              stability: 0.9,
              hardConstraint: forced,
            },
            modifiedConstraint: `${obj.id}.${propName}=${forced}`,
            observerId: observer.id,
          });
          resolution.contradiction.spawnedTimelineId = branch.id;
          this.contradictions.push(resolution.contradiction);
          triggeredContradiction = resolution.contradiction;

          const chunk = this.chunks.get(obj.chunkId);
          if (chunk) chunk.state = 'FRACTURED';

          this.emitEvent('CONTRADICTION_DETECTED', {
            contradictionId: resolution.contradiction.id,
            objectId: obj.id,
            propertyName: propName,
            existingValue: resolution.contradiction.existingValue,
            incomingValue: forced,
            spawnedTimelineId: branch.id,
          });
          this.emitEvent('TIMELINE_CREATED', {
            timelineId: branch.id,
            parentId: branch.parentId,
            reason: branch.divergenceReason,
          });
          continue;
        }
      }

      // Duration threshold gate for soft continuous direct observation
      if (
        candidate.type === 'DIRECT' &&
        forced === undefined &&
        prop.observedState === null &&
        prop.observationDuration < obj.minObservationDuration
      ) {
        continue;
      }

      if (!prop.observers.includes(observer.id)) {
        prop.observers.push(observer.id);
      }
      prop.lastObservedAt = this.simTime;

      const observerMultiplier = Math.pow(Math.max(1, obj.observers.length), collectiveExp - 1);
      if (obj.observers.length > 1) {
        this.recordLawEvidence('law_collective_stability', 0.1 * candidate.duration);
      }

      if (prop.observedState === null || forced !== undefined) {
        const rng = new SeededRNG(
          deriveSeed(this.seed, this.activeTimelineId, obj.id, propName, this.observationCount)
        );
        const chosen = forced ?? collapseWeighted(prop.possibleStates, rng);
        prop.observedState = chosen;
        prop.hardConstraint = chosen;
        prop.lastCollapsedAt = this.simTime;
        prop.possibleStates = collapseDistributionToState(prop.possibleStates, chosen);
        prop.entropy = computeShannonEntropy(prop.possibleStates);
        prop.stability = Math.min(1, 0.72 + repeatBonus * 0.5);
        collapsedProperties[propName] = chosen;

        this.timelineManager.recordDiff(this.activeTimelineId, {
          objectId: obj.id,
          propertyName: propName,
          observedState: chosen,
          anchored: prop.anchored,
          stability: prop.stability,
          hardConstraint: prop.hardConstraint,
        });

        this.emitEvent('PROPERTY_COLLAPSED', {
          objectId: obj.id,
          propertyName: propName,
          state: chosen,
          observerId: observer.id,
          type: candidate.type,
        });

        // Save measurement sample for formula fitting
        this.measurementSamples.push({
          vars: {
            observers: Math.max(1, obj.observers.length),
            states: prop.possibleStates.length,
            duration: Number(prop.observationDuration.toFixed(2)),
            stability: Number(prop.stability.toFixed(2)),
            entropy: Number(prop.entropy.toFixed(2)),
          },
          observed: Number(prop.stability.toFixed(3)),
        });
        if (this.measurementSamples.length > 80) this.measurementSamples.shift();
      } else {
        // Reinforce already-collapsed property
        prop.stability = Math.min(
          1,
          prop.stability + Math.max(0.02, candidate.duration * 0.18 * observerMultiplier + repeatBonus * 0.04)
        );
        this.recordLawEvidence('law_repeat_measure', 0.05 * candidate.duration);
      }

      if (observer.kind === 'AGENT' && prop.observedState) {
        observer.memory.push({
          objectId: obj.id,
          property: propName,
          value: prop.observedState,
          time: this.simTime,
        });
      }
    }

    if (Object.keys(collapsedProperties).length > 0 || candidate.type === 'RECORDED' || candidate.type === 'INSTRUMENTAL') {
      this.observationCount += 1;
      const obsRec: ObservationRecord = {
        id: `obs_${this.observationCount}`,
        seq: this.eventSeq + 1,
        timestamp: this.simTime,
        observerId: observer.id,
        objectId: obj.id,
        propertyNames: targetPropNames,
        values: { ...collapsedProperties },
        type: candidate.type,
        timelineId: this.activeTimelineId,
        authoritative,
        confidence: observer.accuracy,
        position: { ...observer.position },
        notes: candidate.note,
      };
      this.observations.push(obsRec);
      obj.observationHistory.push(obsRec.id);
      if (this.observations.length > 300) this.observations.shift();

      const chunk = this.chunks.get(obj.chunkId);
      if (chunk) {
        chunk.observationCount += 1;
        chunk.lastObservedAt = this.simTime;
      }

      this.emitEvent('OBSERVATION_RECORDED', {
        observationId: obsRec.id,
        observerId: observer.id,
        objectId: obj.id,
        type: candidate.type,
        collapsedProperties,
      });
    }

    this.recomputeObjectMetrics(obj);
    return {
      accepted: true,
      collapsedProperties,
      contradiction: triggeredContradiction,
    };
  }

  /**
   * Applies Bayesian evidence update to a property (e.g. weighing/shaking Closed Box,
   * hearing water behind wall, seeing smoke behind mountain).
   */
  applyBayesianEvidence(
    objectId: string,
    propertyName: string,
    likelihoods: Record<string, number>,
    label: string,
    hard = false
  ): { valid: boolean; entropyBefore: number; entropyAfter: number } {
    const obj = this.objects.get(objectId);
    const prop = obj?.properties[propertyName];
    if (!obj || !prop) {
      return { valid: false, entropyBefore: 0, entropyAfter: 0 };
    }
    const entropyBefore = prop.entropy;
    const res = bayesianUpdate(prop.possibleStates, likelihoods, hard);
    if (!res.valid) {
      return { valid: false, entropyBefore, entropyAfter: entropyBefore };
    }
    prop.possibleStates = res.options;
    prop.entropy = prop.observedState ? 0 : computeShannonEntropy(prop.possibleStates);
    this.emitEvent('BAYESIAN_UPDATE', {
      objectId,
      propertyName,
      label,
      entropyBefore,
      entropyAfter: prop.entropy,
    });
    this.recomputeObjectMetrics(obj);
    return { valid: true, entropyBefore, entropyAfter: prop.entropy };
  }

  addConstraint(constraint: Constraint): boolean {
    this.constraints.push(constraint);
    const obj = this.objects.get(constraint.objectId);
    const prop = obj?.properties[constraint.propertyName];
    if (!obj || !prop) return false;
    const result = applyConstraintToProperty(prop, constraint);
    this.recomputeObjectMetrics(obj);
    return result.satisfied;
  }

  /**
   * Records persistent evidence (photograph / camera / R record).
   * Protects recorded properties against reality decay.
   */
  recordEvidence(
    objectId: string,
    observerId = 'player_local',
    type: EvidenceRecord['type'] = 'PHOTOGRAPH',
    summary?: string
  ): EvidenceRecord | null {
    const obj = this.objects.get(objectId);
    if (!obj) return null;

    // Ensure at least one observation happens when taking a photo
    this.observe({
      observerId,
      objectId,
      type: 'RECORDED',
      distance: 1,
      inFov: true,
      occluded: false,
      illuminated: true,
      duration: 0.6,
      authoritative: true,
      note: summary ?? `Recorded ${type.toLowerCase()} of ${obj.label}`,
    });

    const recordedProps: Record<string, string> = {};
    const anchorsLaw = getLawBoolean(this.laws, 'recordingAnchorsProperties', true);
    const id = `ev_${++this.evidenceCounter}`;

    for (const [k, p] of Object.entries(obj.properties)) {
      if (p.observedState) {
        recordedProps[k] = p.observedState;
        if (anchorsLaw) {
          p.recorded = true;
          p.anchored = true;
          p.stability = 1;
          if (!p.evidenceIds.includes(id)) p.evidenceIds.push(id);
        }
      }
    }

    obj.anchored = anchorsLaw && Object.keys(recordedProps).length > 0;
    obj.evidenceIds.push(id);

    const record: EvidenceRecord = {
      id,
      timestamp: this.simTime,
      observerId,
      objectId,
      timelineId: this.activeTimelineId,
      type,
      properties: recordedProps,
      entropyAtCapture: obj.entropy,
      summary: summary ?? `${type}: ${obj.label} — ${JSON.stringify(recordedProps)}`,
      locked: anchorsLaw,
    };
    this.evidence.push(record);
    this.recordLawEvidence('law_recording_anchor', 0.4);
    this.emitEvent('EVIDENCE_CAPTURED', { evidenceId: id, objectId, type, properties: recordedProps });

    if (obj.experimentId) {
      this.touchExperiment(obj.experimentId, `recorded_${type.toLowerCase()}`, `Captured ${id}`);
    }
    this.recomputeObjectMetrics(obj);
    return record;
  }

  anchorObject(objectId: string): boolean {
    const obj = this.objects.get(objectId);
    if (!obj) return false;
    obj.anchored = true;
    for (const prop of Object.values(obj.properties)) {
      if (!prop.observedState) {
        const rng = new SeededRNG(deriveSeed(this.seed, this.activeTimelineId, obj.id, prop.name, 'anchor'));
        const chosen = collapseWeighted(prop.possibleStates, rng);
        prop.observedState = chosen;
        prop.hardConstraint = chosen;
        prop.possibleStates = collapseDistributionToState(prop.possibleStates, chosen);
        prop.entropy = 0;
        prop.lastObservedAt = this.simTime;
      }
      prop.anchored = true;
      prop.stability = 1;
      this.timelineManager.recordDiff(this.activeTimelineId, {
        objectId: obj.id,
        propertyName: prop.name,
        observedState: prop.observedState,
        anchored: true,
        stability: 1,
        hardConstraint: prop.hardConstraint,
      });
    }
    this.emitEvent('PROPERTY_ANCHORED', { objectId });
    if (obj.experimentId === 'exp_disappearing_room') {
      this.touchExperiment('exp_disappearing_room', 'anchored', 'Stabilized disappearing room core.');
    }
    this.recomputeObjectMetrics(obj);
    return true;
  }

  eraseEvidence(objectId: string): boolean {
    const obj = this.objects.get(objectId);
    if (!obj) return false;
    obj.anchored = false;
    obj.evidenceIds = [];
    for (const prop of Object.values(obj.properties)) {
      prop.anchored = false;
      prop.recorded = false;
      prop.evidenceIds = [];
      prop.hardConstraint = null;
      prop.observedState = null;
      prop.stability = 0;
      prop.possibleStates = relaxTowardPrior(prop.possibleStates, 1);
      prop.entropy = computeShannonEntropy(prop.possibleStates);
    }
    this.emitEvent('PROPERTY_ERASED', { objectId });
    this.recomputeObjectMetrics(obj);
    return true;
  }

  deployDrone(position: Vec3, forward: Vec3 = { x: 0, y: -0.1, z: -1 }): ObserverEntity {
    this.droneCounter += 1;
    const drone: ObserverEntity = {
      id: `drone_${this.droneCounter}`,
      name: `DRONE-0${this.droneCounter}`,
      kind: 'DRONE',
      position: { ...position },
      forward: normalize3(forward),
      fovDegrees: 95,
      range: 14,
      eyesOpen: true,
      timelineId: this.activeTimelineId,
      accuracy: 0.94,
      canSeeColor: true,
      acousticOnly: false,
      active: true,
      memory: [],
      pathHistory: [],
      color: '#22D3EE',
    };
    this.addObserver(drone);
    this.emitEvent('DRONE_DEPLOYED', { droneId: drone.id, position });
    this.touchExperiment('exp_last_observer', 'drone_deployed', `Deployed ${drone.name} to maintain observation.`);
    return drone;
  }

  /**
   * Perform interactive experiment action on an object.
   */
  interact(objectId: string, action: string): { message: string; entropyDelta?: number } {
    const obj = this.objects.get(objectId);
    if (!obj) return { message: 'No target object in range.' };
    obj.physicalInteractionCount += 1;

    // Experiment 01: Closed Box
    if (objectId === 'box_closed_01') {
      if (action === 'shake') {
        const res = this.applyBayesianEvidence(
          objectId,
          'contents',
          { heavy_metallic_core: 0.15, hollow_glass_prism: 0.85, flowing_water_vessel: 0.7, empty_vacuum: 0.05 },
          'Acoustic rattle heard inside box'
        );
        this.touchExperiment('exp_closed_box', 'shake', `Distinct resonant rattle. H=${res.entropyAfter.toFixed(2)} bits.`);
        return { message: 'Box shaken: faint glassy/liquid resonance detected.', entropyDelta: res.entropyAfter - res.entropyBefore };
      }
      if (action === 'weigh') {
        const res = this.applyBayesianEvidence(
          objectId,
          'contents',
          { heavy_metallic_core: 0.9, hollow_glass_prism: 0.25, flowing_water_vessel: 0.65, empty_vacuum: 0.01 },
          'Scale reads 4.82 kg'
        );
        this.touchExperiment('exp_closed_box', 'weigh', `Mass 4.82 kg eliminates vacuum. H=${res.entropyAfter.toFixed(2)} bits.`);
        return { message: 'Scale measurement: 4.82 kg. Vacuum hypothesis suppressed.', entropyDelta: res.entropyAfter - res.entropyBefore };
      }
      if (action === 'listen') {
        const res = this.applyBayesianEvidence(
          objectId,
          'contents',
          { heavy_metallic_core: 0.45, hollow_glass_prism: 0.3, flowing_water_vessel: 0.85, empty_vacuum: 0.05 },
          'Subtle fluid motion detected'
        );
        this.touchExperiment('exp_closed_box', 'listen', `Subtle harmonic hum & drip. H=${res.entropyAfter.toFixed(2)} bits.`);
        return { message: 'Acoustic sensor detects soft rhythmic flow inside.' };
      }
      if (action === 'open' || action === 'default') {
        const res = this.observe({
          observerId: 'player_local',
          objectId,
          type: 'INSTRUMENTAL',
          properties: ['contents', 'seal'],
          forcedState: { seal: 'open' },
          distance: 1,
          inFov: true,
          occluded: false,
          illuminated: true,
          duration: 1,
          authoritative: true,
          note: 'Box opened',
        });
        const contents = obj.properties.contents.observedState ?? 'unknown';
        this.touchExperiment('exp_closed_box', 'open', `Collapsed contents: ${contents}`, true);
        return {
          message: `Closed Box opened. Contents collapsed to: ${contents.replace(/_/g, ' ')}.`,
          entropyDelta: Object.keys(res.collapsedProperties).length ? -1 : 0,
        };
      }
    }

    // Acoustic wall (smoke / water Bayesian test)
    if (objectId === 'wall_water_01') {
      const res = this.applyBayesianEvidence(
        objectId,
        'hiddenSource',
        { dry_machinery: 0.05, underground_stream: 0.88, cooling_conduit: 0.72, void_cavity: 0.02 },
        'Flowing water audio detected behind wall'
      );
      this.touchExperiment('exp_blind_observer', 'listen_wall', `Water audio constrained hidden room. H=${res.entropyAfter.toFixed(2)} bits.`);
      return {
        message: 'Flowing water verified behind wall — stream & conduit probabilities elevated.',
        entropyDelta: res.entropyAfter - res.entropyBefore,
      };
    }

    // Paradox Terminal (Experiment 08)
    if (objectId === 'terminal_paradox_01') {
      const player = this.observers.get('player_local');
      const count = player?.pathHistory.length ?? 0;
      this.touchExperiment(
        'exp_observer_paradox',
        'inspect_self',
        `Terminal echoed ${count} historical pose samples. Bounded recursion active.`,
        true
      );
      return {
        message: `Self-observation terminal active. Mirroring ${count} recorded movement samples.`,
      };
    }

    // Unwatched Clock (Experiment 04)
    if (objectId === 'clock_unwatched_01') {
      const drift = Math.abs(this.unwatchedClockTime - this.observedClockTime);
      this.touchExperiment(
        'exp_unwatched_clock',
        'compare_timestamps',
        `Observed=${this.observedClockTime.toFixed(1)}s vs Unwatched=${this.unwatchedClockTime.toFixed(1)}s (Δ=${drift.toFixed(1)}s).`,
        this.unwatchedClockTime > 1.0
      );
      return {
        message: `Clock delta: observed ${this.observedClockTime.toFixed(1)}s vs unwatched ${this.unwatchedClockTime.toFixed(1)}s.`,
      };
    }

    // Empty Chair (Experiment 06)
    if (objectId === 'chair_empty_01') {
      this.anchorObject('sphere_on_chair');
      this.touchExperiment(
        'exp_empty_chair',
        'place_weight',
        'Weight sphere anchored atop chair. Structural dependency prevents collapse.',
        true
      );
      this.recordLawEvidence('law_support_invariant', 0.65);
      return { message: 'Dependent weight locked onto Empty Chair. Supporting state protected.' };
    }

    // Mirror target (Experiment 03)
    if (objectId === 'mirror_a' || objectId === 'mirror_b' || objectId === 'sphere_mirror_target') {
      this.recordLawEvidence('law_mirror_observer', 0.55);
      this.touchExperiment(
        'exp_mirror',
        'verify_reflection',
        `Mirror recursion ${this.mirrorRecursionActive ? 'ACTIVE' : 'IDLE'}. Indirect observation sustains specimen.`,
        this.mirrorRecursionActive
      );
      return { message: 'Bounded mirror recursion verified (depth=2). Specimen receives indirect stability.' };
    }

    // Default: direct instrumental inspection
    const res = this.observe({
      observerId: 'player_local',
      objectId,
      type: 'INSTRUMENTAL',
      distance: 1,
      inFov: true,
      occluded: false,
      illuminated: true,
      duration: 0.8,
      authoritative: true,
    });
    this.emitEvent('INTERACTION', { objectId, action });
    return {
      message: `Measured ${obj.label}. Collapsed: ${Object.entries(res.collapsedProperties)
        .map(([k, v]) => `${k}=${v}`)
        .join(', ') || 'already stabilized'}.`,
    };
  }

  /**
   * Intentionally triggers an authoritative contradiction scenario (Paradox Mode
   * or Fracture Chamber experiment) to demonstrate reconciliation & branching.
   */
  triggerContradictionScenario(objectId = 'sphere_dual_state', propertyName = 'color'): ContradictionEvent | null {
    const obj = this.objects.get(objectId);
    const prop = obj?.properties[propertyName];
    if (!obj || !prop) return null;

    // Ensure an authoritative record exists first
    if (!prop.observedState) {
      this.observe({
        observerId: 'player_local',
        objectId,
        type: 'RECORDED',
        properties: [propertyName],
        forcedState: { [propertyName]: prop.possibleStates[0].state },
        distance: 1,
        inFov: true,
        occluded: false,
        illuminated: true,
        duration: 1,
        authoritative: true,
      });
      this.recordEvidence(objectId, 'player_local', 'PHOTOGRAPH', 'Sealed Room Record A');
    }

    const existing = prop.observedState!;
    const alternative = prop.possibleStates.find((o) => o.state !== existing)?.state ?? 'blue';
    const res = this.observe({
      observerId: 'agent_cam_lab',
      objectId,
      type: 'RECORDED',
      properties: [propertyName],
      forcedState: { [propertyName]: alternative },
      distance: 1,
      inFov: true,
      occluded: false,
      illuminated: true,
      duration: 1,
      authoritative: true,
    });
    return res.contradiction ?? null;
  }

  switchTimeline(timelineId: string): boolean {
    if (!this.timelineManager.has(timelineId)) return false;
    this.activeTimelineId = timelineId;

    // Reset observed overrides to base prior, then apply copy-on-write branch diffs
    const diffs = this.timelineManager.resolveEffectiveDiffs(timelineId);
    for (const obj of this.objects.values()) {
      for (const [propName, prop] of Object.entries(obj.properties)) {
        const key = `${obj.id}:${propName}`;
        const diff = diffs[key];
        if (diff) {
          prop.observedState = diff.observedState;
          prop.anchored = diff.anchored;
          prop.stability = diff.stability;
          prop.hardConstraint = diff.hardConstraint;
          if (diff.observedState) {
            prop.possibleStates = collapseDistributionToState(prop.possibleStates, diff.observedState);
            prop.entropy = 0;
          } else {
            prop.possibleStates = relaxTowardPrior(prop.possibleStates, 1);
            prop.entropy = computeShannonEntropy(prop.possibleStates);
          }
        } else {
          prop.observedState = null;
          prop.anchored = false;
          prop.recorded = false;
          prop.stability = 0;
          prop.hardConstraint = null;
          prop.possibleStates = relaxTowardPrior(prop.possibleStates, 1);
          prop.entropy = computeShannonEntropy(prop.possibleStates);
        }
      }
      this.recomputeObjectMetrics(obj);
    }

    const player = this.observers.get('player_local');
    if (player) player.timelineId = timelineId;
    this.emitEvent('TIMELINE_SWITCHED', { timelineId });
    this.recomputeAllMetrics();
    return true;
  }

  mergeTimelines(sourceId: string, targetId: string) {
    const result = this.timelineManager.mergeTimelines(sourceId, targetId, this.simTime);
    if (result.success) {
      this.emitEvent('TIMELINE_MERGED', { sourceId, targetId });
      if (this.activeTimelineId === targetId) {
        this.switchTimeline(targetId);
      }
    }
    return result;
  }

  /**
   * Proposes a mathematical formula in the Scientific Notebook using our
   * safe recursive-descent parser (never eval).
   */
  testHypothesisFormula(title: string, expression: string): NotebookEntry {
    const samples =
      this.measurementSamples.length >= 2
        ? this.measurementSamples
        : [
            { vars: { observers: 1, states: 2, duration: 1, stability: 0.75, entropy: 0.5 }, observed: 0.75 },
            { vars: { observers: 2, states: 3, duration: 2, stability: 0.9, entropy: 0.2 }, observed: 0.9 },
          ];
    const fit = fitFormulaToData(expression, samples);
    const entry: NotebookEntry = {
      id: `note_${Date.now()}_${this.notebook.length + 1}`,
      timestamp: this.simTime,
      kind: 'FORMULA',
      title,
      body: expression,
      formulaResult: fit,
    };
    this.notebook.unshift(entry);
    if (fit.valid && (fit.rSquared ?? 0) >= 0.65) {
      this.recordLawEvidence('law_decay_grace', 0.35);
    }
    return entry;
  }

  addNotebookEntry(kind: NotebookEntry['kind'], title: string, body: string): NotebookEntry {
    const entry: NotebookEntry = {
      id: `note_${Date.now()}_${this.notebook.length + 1}`,
      timestamp: this.simTime,
      kind,
      title,
      body,
    };
    this.notebook.unshift(entry);
    return entry;
  }

  addCustomObject(obj: WorldObject): void {
    this.objects.set(obj.id, obj);
    const chunk = this.chunks.get(obj.chunkId);
    if (chunk && !chunk.objectIds.includes(obj.id)) {
      chunk.objectIds.push(obj.id);
    }
    this.recomputeAllMetrics();
  }

  private applyRealityDecay(dt: number): void {
    const grace = this.decayConfig.stableSeconds;
    const rateMult = getLawNumeric(this.laws, 'decayRateMultiplier', 1.0);
    const supportProtects = getLawBoolean(this.laws, 'supportPreventsDecay', true);
    const recordingProtects = getLawBoolean(this.laws, 'recordingAnchorsProperties', true);

    for (const obj of this.objects.values()) {
      if (!obj.decayEligible || obj.anchored) continue;
      if (obj.observers.length > 0) continue;
      if (supportProtects && hasSupportingDependency(obj.id, this.dependencies, this.objects)) {
        continue;
      }

      let decayed = false;
      for (const prop of Object.values(obj.properties)) {
        if (prop.anchored) continue;
        if (recordingProtects && prop.recorded) continue;
        if (prop.lastObservedAt === null) continue;

        const elapsed = this.simTime - prop.lastObservedAt;
        if (elapsed <= grace) continue;

        const driftSpeed = this.decayConfig.baseRate * rateMult * (elapsed >= this.decayConfig.driftSeconds ? 1.8 : 1.0);
        prop.stability = Math.max(0, prop.stability - dt * driftSpeed);

        if (elapsed >= this.decayConfig.driftSeconds) {
          prop.possibleStates = relaxTowardPrior(prop.possibleStates, Math.min(0.45, dt * 0.08));
          prop.entropy = computeShannonEntropy(prop.possibleStates);
        }

        if (prop.stability <= 0.02 || elapsed >= this.decayConfig.regenerateSeconds) {
          prop.observedState = null;
          prop.hardConstraint = null;
          prop.possibleStates = relaxTowardPrior(prop.possibleStates, 1);
          prop.entropy = computeShannonEntropy(prop.possibleStates);
          prop.observationDuration = 0;
          decayed = true;
        }
      }

      if (decayed) {
        this.emitEvent('REALITY_DECAY', { objectId: obj.id, timelineId: this.activeTimelineId });
        if (obj.id === 'monolith_lab_color') {
          this.touchExperiment('exp_disappearing_room', 'decayed', 'Unobserved room core reverted to superposition.', true);
        }
      }
      this.recomputeObjectMetrics(obj);
    }
  }

  private recordLawEvidence(lawId: string, delta: number): void {
    const law = this.laws.find((l) => l.id === lawId);
    if (!law || law.discovered) return;
    law.confidence = Math.min(1, law.confidence + delta);
    law.evidenceCount += 1;
    if (law.confidence >= 0.99) {
      law.discovered = true;
      law.confidence = 1;
      this.emitEvent('LAW_DISCOVERED', { lawId: law.id, name: law.name });
      this.notebook.unshift({
        id: `disc_${law.id}`,
        timestamp: this.simTime,
        kind: 'DISCOVERY',
        title: `Law Discovered: ${law.name}`,
        body: `${law.description} (${law.formulaHint})`,
        confidence: 1,
        relatedLawId: law.id,
      });
    }
  }

  private touchExperiment(expId: string, action: string, finding: string, complete = false): void {
    const exp = this.experiments.find((e) => e.id === expId);
    if (!exp) return;
    if (!exp.actionsPerformed.includes(action)) exp.actionsPerformed.push(action);
    if (exp.status === 'PENDING') exp.status = 'IN_PROGRESS';
    if (complete && exp.status !== 'COMPLETED') exp.status = 'COMPLETED';
    exp.findings = finding;
    exp.measurements.push({
      timestamp: this.simTime,
      label: action,
      value: finding,
      entropy: this.computeGlobalEntropy(),
    });
    if (exp.measurements.length > 15) exp.measurements.shift();
    this.emitEvent('EXPERIMENT_UPDATED', { expId, status: exp.status, action });
  }

  private recomputeObjectMetrics(obj: WorldObject): void {
    const props = Object.values(obj.properties);
    if (props.length === 0) return;
    obj.entropy = props.reduce((s, p) => s + p.entropy, 0) / props.length;
    obj.stability = props.reduce((s, p) => s + p.stability, 0) / props.length;
    obj.anchored = props.every((p) => p.anchored) || obj.evidenceIds.length > 0;
  }

  private recomputeAllMetrics(): void {
    for (const obj of this.objects.values()) {
      this.recomputeObjectMetrics(obj);
    }
    for (const chunk of this.chunks.values()) {
      const objs = chunk.objectIds
        .map((id) => this.objects.get(id))
        .filter((o): o is WorldObject => Boolean(o));
      if (objs.length === 0) continue;
      chunk.entropy = objs.reduce((s, o) => s + o.entropy, 0) / objs.length;
      chunk.stability = objs.reduce((s, o) => s + o.stability, 0) / objs.length;

      if (chunk.state === 'FRACTURED') continue;
      if (objs.every((o) => o.anchored)) {
        chunk.state = 'ANCHORED';
      } else if (objs.some((o) => o.stability > 0.25 && o.entropy < 0.35)) {
        chunk.state = objs.some((o) => o.entropy > 0.8) ? 'UNSTABLE' : 'OBSERVED';
      } else if (chunk.observationCount > 0) {
        chunk.state = 'PROBABILISTIC';
      } else {
        chunk.state = 'UNDEFINED';
      }
    }
  }

  private computeGlobalEntropy(): number {
    const list = Array.from(this.objects.values());
    if (list.length === 0) return 0;
    return list.reduce((s, o) => s + o.entropy, 0) / list.length;
  }

  private computeCoverageRatio(): number {
    const list = Array.from(this.objects.values());
    if (list.length === 0) return 0;
    const determined = list.filter((o) => o.stability >= 0.6 || o.anchored).length;
    return determined / list.length;
  }

  private checkCompleteObservationEnding(): void {
    if (this.endingState.reached) return;
    const coverage = this.computeCoverageRatio();
    if (coverage < 0.92) return;

    const discoveredCount = this.laws.filter((l) => l.discovered).length;
    const branches = this.timelineManager.getAll().length;

    if (branches > 1) {
      this.endingState = {
        reached: true,
        id: 'MULTIVERSE_EQUILIBRIUM',
        title: 'Equilibrium of Divergent Histories',
        summary: `Coverage reached ${(coverage * 100).toFixed(0)}% across ${branches} timelines with ${discoveredCount} laws discovered.`,
      };
    } else if (discoveredCount >= 3) {
      this.endingState = {
        reached: true,
        id: 'DETERMINISTIC_UNIVERSE',
        title: 'Total Deterministic Collapse',
        summary: `Every measurable region stabilized with ${discoveredCount} fundamental laws verified.`,
      };
    } else {
      this.endingState = {
        reached: true,
        id: 'HIDDEN_LAYER_EXPOSED',
        title: 'A Deeper Layer Becomes Measurable',
        summary: `Full observation coverage exposed structural dependencies beneath the simulation substrate.`,
      };
    }
    this.emitEvent('COMPLETE_OBSERVATION_REACHED', { endingId: this.endingState.id, coverage });
  }

  getSnapshot(): UniverseSnapshot {
    const objs = Array.from(this.objects.values()).map((o) => ({
      ...o,
      position: { ...o.position },
      dimensions: { ...o.dimensions },
      observers: [...o.observers],
      evidenceIds: [...o.evidenceIds],
      properties: Object.fromEntries(
        Object.entries(o.properties).map(([k, p]) => [
          k,
          {
            ...p,
            possibleStates: p.possibleStates.map((s) => ({ ...s })),
            observers: [...p.observers],
            evidenceIds: [...p.evidenceIds],
          },
        ])
      ),
    }));

    const globalStability = objs.length
      ? objs.reduce((s, o) => s + o.stability, 0) / objs.length
      : 0;
    const globalEntropy = this.computeGlobalEntropy();

    const playerGhostPaths = Array.from(this.observers.values())
      .filter((o) => o.kind === 'PLAYER' && o.pathHistory.length > 1)
      .map((o) => ({
        id: o.id,
        timelineId: o.timelineId,
        points: o.pathHistory.map((pt) => ({ time: pt.time, position: { ...pt.position } })),
      }));

    return {
      universeId: this.universeId,
      seed: this.seed,
      mode: this.mode,
      simTime: this.simTime,
      activeTimelineId: this.activeTimelineId,
      observationCount: this.observationCount,
      globalStability,
      globalEntropy,
      coverageRatio: this.computeCoverageRatio(),
      activeObserverCount: Array.from(this.observers.values()).filter((o) => o.active).length,
      chunks: Array.from(this.chunks.values()).map((c) => ({ ...c, objectIds: [...c.objectIds] })),
      objects: objs,
      observers: Array.from(this.observers.values()).map((o) => ({
        ...o,
        position: { ...o.position },
        forward: { ...o.forward },
      })),
      laws: this.laws.map((l) => ({ ...l })),
      timelines: this.timelineManager.getAll().map((t) => ({
        ...t,
        observers: [...t.observers],
        modifiedConstraints: [...t.modifiedConstraints],
        diffs: { ...t.diffs },
      })),
      contradictions: [...this.contradictions],
      evidence: [...this.evidence],
      experiments: this.experiments.map((e) => ({
        ...e,
        actionsPerformed: [...e.actionsPerformed],
        measurements: [...e.measurements],
      })),
      notebook: [...this.notebook],
      dependencies: [...this.dependencies],
      recentEvents: this.events.slice(-40),
      decayConfig: { ...this.decayConfig },
      endingState: { ...this.endingState },
      playerGhostPaths,
      unwatchedClockTime: this.unwatchedClockTime,
      observedClockTime: this.observedClockTime,
    };
  }

  exportSave(): SaveDataV1 {
    const player = this.observers.get('player_local');
    return {
      format: 'OBSERVER_SAVE_V1',
      savedAt: Date.now(),
      universeId: this.universeId,
      seed: this.seed,
      mode: this.mode,
      simTime: this.simTime,
      activeTimelineId: this.activeTimelineId,
      eventSeq: this.eventSeq,
      events: [...this.events],
      laws: this.laws.map((l) => ({ ...l })),
      notebook: [...this.notebook],
      evidence: [...this.evidence],
      experiments: this.experiments.map((e) => ({ ...e })),
      playerPosition: player ? { ...player.position } : { x: 0, y: 1.65, z: 0 },
      playerForward: player ? { ...player.forward } : { x: 0, y: 0, z: -1 },
      customObjects: [],
      decayConfig: { ...this.decayConfig },
      contradictions: [...this.contradictions],
    };
  }

  /**
   * Deterministic replay loader: reconstructs state from seed + authoritative event history.
   */
  static fromSave(save: SaveDataV1): RealityEngine {
    if (save.format !== 'OBSERVER_SAVE_V1') {
      throw new Error('Unsupported save format.');
    }
    const engine = new RealityEngine({
      universeId: save.universeId,
      seed: save.seed,
      mode: save.mode,
      decayConfig: save.decayConfig,
    });

    // Replay authoritative events deterministically
    for (const evt of save.events) {
      engine.simTime = Math.max(engine.simTime, evt.timestamp);
      if (evt.type === 'PROPERTY_COLLAPSED') {
        const { objectId, propertyName, state, observerId } = evt.payload as {
          objectId: string;
          propertyName: string;
          state: string;
          observerId: string;
        };
        engine.observe({
          observerId: observerId || 'player_local',
          objectId,
          type: 'RECORDED',
          properties: [propertyName],
          forcedState: { [propertyName]: state },
          distance: 1,
          inFov: true,
          occluded: false,
          illuminated: true,
          duration: 0.5,
          authoritative: true,
        });
      } else if (evt.type === 'PROPERTY_ANCHORED') {
        const { objectId } = evt.payload as { objectId: string };
        engine.anchorObject(objectId);
      } else if (evt.type === 'CONTRADICTION_DETECTED') {
        const { objectId, propertyName } = evt.payload as {
          objectId: string;
          propertyName: string;
        };
        engine.triggerContradictionScenario(objectId, propertyName);
      } else if (evt.type === 'DRONE_DEPLOYED') {
        const { position } = evt.payload as { position: Vec3 };
        if (position) engine.deployDrone(position);
      }
    }

    engine.simTime = save.simTime;
    engine.laws = save.laws.map((l) => ({ ...l }));
    engine.notebook = [...save.notebook];
    engine.evidence = [...save.evidence];
    engine.experiments = save.experiments.map((e) => ({ ...e }));
    engine.updateObserverPose('player_local', save.playerPosition, save.playerForward);
    engine.recomputeAllMetrics();
    return engine;
  }
}
