'use client';

import {
  createProperty,
  deriveSeed,
  RealityEngine,
  type ContradictionEvent,
  type GameMode,
  type InstrumentId,
  type SaveDataV1,
  type UniverseSnapshot,
  type Vec3,
  type WorldObject,
} from '@observer/simulation';
import { create } from 'zustand';
import { soundEngine } from '@/audio/soundEngine';
import { loadUniverseFromDb, saveUniverseToDb } from '@/storage/indexedDb';

export type AppPhase = 'OPENING' | 'MENU' | 'PLAYING';
export type ModalId =
  | 'NONE'
  | 'NOTEBOOK'
  | 'MAP'
  | 'TIMELINE'
  | 'INVENTORY'
  | 'PAUSE'
  | 'MULTIPLAYER';
export type GraphicsPreset = 'LOW' | 'MEDIUM' | 'HIGH' | 'CINEMATIC';

export const INSTRUMENT_ORDER: InstrumentId[] = [
  'PROBABILITY_SCANNER',
  'REALITY_ANCHOR',
  'ENTROPY_METER',
  'OBSERVATION_CAMERA',
  'CAUSALITY_TRACKER',
  'TIMELINE_COMPASS',
  'REALITY_ERASER',
  'DIMENSIONAL_LENS',
  'OBSERVER_DRONE',
  'TEMPORAL_RECORDER',
  'LAW_ANALYZER',
];

export const INSTRUMENT_META: Record<InstrumentId, { name: string; code: string; desc: string }> = {
  PROBABILITY_SCANNER: {
    name: 'Probability Scanner',
    code: 'PS-01',
    desc: 'Inspects unresolved state distributions and conditional likelihoods.',
  },
  REALITY_ANCHOR: {
    name: 'Reality Anchor',
    code: 'RA-02',
    desc: 'Locks targeted object properties against observation decay.',
  },
  ENTROPY_METER: {
    name: 'Entropy Meter',
    code: 'EM-03',
    desc: 'Measures Shannon uncertainty H(X) in bits across local chunks.',
  },
  OBSERVATION_CAMERA: {
    name: 'Observation Camera',
    code: 'OC-04',
    desc: 'Captures persistent photographic evidence preventing unauthorized shifts.',
  },
  CAUSALITY_TRACKER: {
    name: 'Causality Tracker',
    code: 'CT-05',
    desc: 'Reveals physical support, reflection, and entanglement links.',
  },
  TIMELINE_COMPASS: {
    name: 'Timeline Compass',
    code: 'TC-06',
    desc: 'Detects nearby alternative timeline divergences and fractures.',
  },
  REALITY_ERASER: {
    name: 'Reality Eraser',
    code: 'RE-07',
    desc: 'Clears evidence on eligible targets, returning properties to superposition.',
  },
  DIMENSIONAL_LENS: {
    name: 'Dimensional Lens',
    code: 'DL-08',
    desc: 'Overlays ghost projections from parallel timeline branches.',
  },
  OBSERVER_DRONE: {
    name: 'Observer Drone',
    code: 'OD-09',
    desc: 'Deploys an autonomous floating camera preserving line-of-sight stability.',
  },
  TEMPORAL_RECORDER: {
    name: 'Temporal Recorder',
    code: 'TR-10',
    desc: 'Logs and replays timestamped observation events and ghost trails.',
  },
  LAW_ANALYZER: {
    name: 'Law Analyzer',
    code: 'LA-11',
    desc: 'Correlates measurements against hidden universe laws.',
  },
};

export interface ToastNotice {
  id: string;
  text: string;
  tone: 'neutral' | 'cyan' | 'violet' | 'red' | 'amber';
}

interface ObserverStore {
  engine: RealityEngine;
  snapshot: UniverseSnapshot;
  phase: AppPhase;
  activeModal: ModalId;
  instrument: InstrumentId;
  eyesOpen: boolean;
  flashlightOn: boolean;
  dimensionalLens: boolean;
  hudMinimal: boolean;
  devMode: boolean;
  graphics: GraphicsPreset;
  audioEnabled: boolean;
  audioVolume: number;
  targetedObjectId: string | null;
  playerPos: Vec3;
  playerYaw: number;
  playerPitch: number;
  firstObservationShown: boolean;
  doorwayAppeared: boolean;
  cameraFlash: number;
  activeContradiction: ContradictionEvent | null;
  toasts: ToastNotice[];
  teleportTarget: Vec3 | null;
  fpsEstimate: number;

  // Multiplayer
  wsStatus: 'OFFLINE' | 'CONNECTING' | 'CONNECTED' | 'ERROR';
  wsInviteCode: string;
  wsPlayerName: string;
  wsServerUrl: string;
  wsSocket: WebSocket | null;
  remotePlayerId: string | null;

  // Actions
  beginObservation: (mode?: GameMode) => void;
  setPhase: (phase: AppPhase) => void;
  setModal: (modal: ModalId) => void;
  createNewUniverse: (seed: string, mode: GameMode) => void;
  continueSavedUniverse: () => Promise<boolean>;
  saveNow: () => Promise<void>;
  importSave: (save: SaveDataV1) => void;
  setInstrument: (id: InstrumentId) => void;
  cycleInstrument: () => void;
  setEyesOpen: (open: boolean) => void;
  toggleFlashlight: () => void;
  toggleDimensionalLens: () => void;
  toggleHudMinimal: () => void;
  toggleDevMode: () => void;
  setGraphics: (g: GraphicsPreset) => void;
  setAudioEnabled: (enabled: boolean) => void;
  setAudioVolume: (vol: number) => void;
  setTargetedObjectId: (id: string | null) => void;
  setFpsEstimate: (fps: number) => void;
  updatePlayerPose: (pos: Vec3, forward: Vec3, yaw: number, pitch: number) => void;
  stepSimulation: (dt: number) => void;
  performInteract: (objectId?: string, action?: string) => void;
  performRecordOrAnchor: (asPhoto?: boolean) => void;
  performInstrumentAction: () => void;
  deployDroneAtPlayer: () => void;
  triggerContradiction: (objectId?: string, propertyName?: string) => void;
  dismissContradiction: () => void;
  switchTimeline: (timelineId: string) => void;
  mergeTimelines: (sourceId: string, targetId: string) => void;
  testFormula: (title: string, expression: string) => void;
  spawnCreatorObject: (label: string, kind: WorldObject['kind']) => void;
  requestTeleport: (pos: Vec3) => void;
  consumeTeleport: () => void;
  pushToast: (text: string, tone?: ToastNotice['tone']) => void;
  connectMultiplayer: (inviteCode: string, playerName: string, serverUrl?: string) => void;
  disconnectMultiplayer: () => void;
}

const initialEngine = new RealityEngine({
  seed: 'OBSERVER-ALPHA-001',
  mode: 'DISCOVERY',
});

let toastCounter = 0;

export const useObserverStore = create<ObserverStore>((set, get) => ({
  engine: initialEngine,
  snapshot: initialEngine.getSnapshot(),
  phase: 'OPENING',
  activeModal: 'NONE',
  instrument: 'PROBABILITY_SCANNER',
  eyesOpen: true,
  flashlightOn: true,
  dimensionalLens: false,
  hudMinimal: false,
  devMode: false,
  graphics: 'HIGH',
  audioEnabled: true,
  audioVolume: 0.26,
  targetedObjectId: null,
  playerPos: { x: 0, y: 1.65, z: 0 },
  playerYaw: 0,
  playerPitch: 0,
  firstObservationShown: false,
  doorwayAppeared: false,
  cameraFlash: 0,
  activeContradiction: null,
  toasts: [],
  teleportTarget: null,
  fpsEstimate: 60,

  wsStatus: 'OFFLINE',
  wsInviteCode: 'OBS001',
  wsPlayerName: 'Observer',
  wsServerUrl: 'ws://localhost:4000/ws',
  wsSocket: null,
  remotePlayerId: null,

  pushToast: (text, tone = 'neutral') => {
    const id = `t_${++toastCounter}`;
    set((s) => ({ toasts: [...s.toasts.slice(-3), { id, text, tone }] }));
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 4200);
  },

  beginObservation: (mode) => {
    soundEngine.unlock();
    soundEngine.playObservePing();
    const { engine, firstObservationShown } = get();
    if (mode && engine.mode !== mode) {
      engine.mode = mode;
    }
    set({
      phase: 'PLAYING',
      activeModal: 'NONE',
      snapshot: engine.getSnapshot(),
      doorwayAppeared: true,
    });
    if (!firstObservationShown) {
      setTimeout(() => {
        get().pushToast('Observation 000001 recorded.', 'cyan');
        set({ firstObservationShown: true });
      }, 650);
    }
  },

  setPhase: (phase) => set({ phase }),
  setModal: (activeModal) => set({ activeModal }),

  createNewUniverse: (seed, mode) => {
    soundEngine.unlock();
    const eng = new RealityEngine({ seed: seed.trim() || `OBS-${Date.now()}`, mode });
    set({
      engine: eng,
      snapshot: eng.getSnapshot(),
      phase: 'PLAYING',
      activeModal: 'NONE',
      activeContradiction: null,
      firstObservationShown: false,
      doorwayAppeared: true,
      teleportTarget: { x: 0, y: 1.65, z: 0 },
    });
    get().pushToast(`Universe ${eng.universeId} initialized (seed: ${eng.seed}).`, 'cyan');
    saveUniverseToDb(eng.exportSave());
  },

  continueSavedUniverse: async () => {
    soundEngine.unlock();
    const saved = await loadUniverseFromDb();
    if (!saved) {
      get().pushToast('No saved universe found — beginning fresh observation.', 'amber');
      get().beginObservation('DISCOVERY');
      return false;
    }
    const eng = RealityEngine.fromSave(saved);
    set({
      engine: eng,
      snapshot: eng.getSnapshot(),
      phase: 'PLAYING',
      activeModal: 'NONE',
      doorwayAppeared: true,
      firstObservationShown: true,
      teleportTarget: { ...saved.playerPosition },
    });
    get().pushToast(`Resumed ${eng.universeId} (${eng.activeTimelineId}).`, 'cyan');
    return true;
  },

  saveNow: async () => {
    const { engine } = get();
    await saveUniverseToDb(engine.exportSave());
    get().pushToast('Universe snapshot persisted to IndexedDB.', 'cyan');
  },

  importSave: (save) => {
    const eng = RealityEngine.fromSave(save);
    set({
      engine: eng,
      snapshot: eng.getSnapshot(),
      phase: 'PLAYING',
      activeModal: 'NONE',
      doorwayAppeared: true,
      teleportTarget: { ...save.playerPosition },
    });
    get().pushToast(`Imported universe ${eng.universeId}.`, 'cyan');
  },

  setInstrument: (instrument) => {
    soundEngine.playObservePing();
    set({ instrument });
    if (instrument === 'DIMENSIONAL_LENS') {
      set({ dimensionalLens: true });
    }
  },

  cycleInstrument: () => {
    const cur = get().instrument;
    const idx = INSTRUMENT_ORDER.indexOf(cur);
    const next = INSTRUMENT_ORDER[(idx + 1) % INSTRUMENT_ORDER.length];
    get().setInstrument(next);
    get().pushToast(`Instrument: ${INSTRUMENT_META[next].name}`, 'neutral');
  },

  setEyesOpen: (open) => {
    const { engine, eyesOpen, wsSocket, wsStatus } = get();
    if (eyesOpen === open) return;
    engine.setEyesOpen('player_local', open);
    set({ eyesOpen: open, snapshot: engine.getSnapshot() });
    if (wsStatus === 'CONNECTED' && wsSocket?.readyState === WebSocket.OPEN) {
      wsSocket.send(JSON.stringify({ type: 'EYES', open }));
    }
    if (!open) {
      get().pushToast('Eyes closed — unanchored reality begins to decay.', 'amber');
    }
  },

  toggleFlashlight: () => set((s) => ({ flashlightOn: !s.flashlightOn })),
  toggleDimensionalLens: () => {
    const next = !get().dimensionalLens;
    set({ dimensionalLens: next });
    get().pushToast(next ? 'Dimensional Lens ACTIVE — viewing parallel states.' : 'Dimensional Lens offline.', 'violet');
  },
  toggleHudMinimal: () => set((s) => ({ hudMinimal: !s.hudMinimal })),
  toggleDevMode: () => set((s) => ({ devMode: !s.devMode })),
  setGraphics: (graphics) => set({ graphics }),
  setAudioEnabled: (audioEnabled) => {
    soundEngine.setEnabled(audioEnabled);
    set({ audioEnabled });
  },
  setAudioVolume: (audioVolume) => {
    soundEngine.setVolume(audioVolume);
    set({ audioVolume });
  },
  setTargetedObjectId: (targetedObjectId) => set({ targetedObjectId }),
  setFpsEstimate: (fpsEstimate) => set({ fpsEstimate }),

  updatePlayerPose: (pos, forward, yaw, pitch) => {
    const { engine, wsSocket, wsStatus } = get();
    engine.updateObserverPose('player_local', pos, forward);
    if (wsStatus === 'CONNECTED' && wsSocket?.readyState === WebSocket.OPEN) {
      wsSocket.send(JSON.stringify({ type: 'MOVE', position: pos, forward }));
    }
    set({ playerPos: pos, playerYaw: yaw, playerPitch: pitch });
  },

  stepSimulation: (dt) => {
    const { engine, eyesOpen, phase } = get();
    if (phase !== 'PLAYING') return;
    const prevObsCount = engine.getSnapshot().observationCount;
    engine.step(dt);
    const snap = engine.getSnapshot();

    if (snap.observationCount > prevObsCount) {
      soundEngine.playCollapseChime();
    }

    soundEngine.updateAmbience({
      entropy: snap.globalEntropy,
      stability: snap.globalStability,
      fractured: snap.timelines.length > 1 || snap.chunks.some((c) => c.state === 'FRACTURED'),
      eyesOpen,
    });

    set({ snapshot: snap });
  },

  performInteract: (objectId, action = 'default') => {
    const { engine, targetedObjectId, wsSocket, wsStatus } = get();
    const target = objectId ?? targetedObjectId;
    if (!target) {
      get().pushToast('Look directly at an object or anomaly to interact.', 'neutral');
      return;
    }
    soundEngine.unlock();
    const res = engine.interact(target, action);
    if (target === 'wall_water_01') soundEngine.playWaterCue();
    else soundEngine.playCollapseChime();

    if (wsStatus === 'CONNECTED' && wsSocket?.readyState === WebSocket.OPEN) {
      wsSocket.send(JSON.stringify({ type: 'INTERACT', objectId: target, action }));
    }

    set({ snapshot: engine.getSnapshot() });
    get().pushToast(res.message, 'cyan');
  },

  performRecordOrAnchor: (asPhoto = false) => {
    const { engine, targetedObjectId, wsSocket, wsStatus } = get();
    soundEngine.unlock();
    if (!targetedObjectId) {
      get().pushToast('No target within observation reticle.', 'amber');
      return;
    }
    const ev = engine.recordEvidence(
      targetedObjectId,
      'player_local',
      asPhoto ? 'PHOTOGRAPH' : 'RECORDING'
    );
    soundEngine.playShutter();
    set({ cameraFlash: Date.now(), snapshot: engine.getSnapshot() });
    if (wsStatus === 'CONNECTED' && wsSocket?.readyState === WebSocket.OPEN) {
      wsSocket.send(JSON.stringify({ type: 'OBSERVE', objectId: targetedObjectId, record: true }));
    }
    if (ev) {
      get().pushToast(
        asPhoto
          ? `Photograph ${ev.id} captured — properties anchored.`
          : `Observation ${ev.id} recorded & locked.`,
        'amber'
      );
    }
    saveUniverseToDb(engine.exportSave());
  },

  performInstrumentAction: () => {
    const { instrument, targetedObjectId, engine } = get();
    if (instrument === 'OBSERVER_DRONE') {
      get().deployDroneAtPlayer();
      return;
    }
    if (instrument === 'DIMENSIONAL_LENS') {
      get().toggleDimensionalLens();
      return;
    }
    if (instrument === 'REALITY_ANCHOR' && targetedObjectId) {
      engine.anchorObject(targetedObjectId);
      set({ snapshot: engine.getSnapshot() });
      soundEngine.playCollapseChime();
      get().pushToast(`Reality Anchor locked onto ${targetedObjectId}.`, 'amber');
      return;
    }
    if (instrument === 'REALITY_ERASER' && targetedObjectId) {
      engine.eraseEvidence(targetedObjectId);
      set({ snapshot: engine.getSnapshot() });
      soundEngine.playContradiction();
      get().pushToast(`Evidence erased on ${targetedObjectId} — reverted to superposition.`, 'violet');
      return;
    }
    if (instrument === 'OBSERVATION_CAMERA') {
      get().performRecordOrAnchor(true);
      return;
    }
    if (instrument === 'LAW_ANALYZER') {
      set({ activeModal: 'NOTEBOOK' });
      return;
    }
    if (instrument === 'TIMELINE_COMPASS') {
      set({ activeModal: 'TIMELINE' });
      return;
    }
    get().performRecordOrAnchor(false);
  },

  deployDroneAtPlayer: () => {
    const { engine, playerPos, playerYaw, playerPitch, wsSocket, wsStatus } = get();
    const forward = {
      x: -Math.sin(playerYaw) * Math.cos(playerPitch),
      y: Math.sin(playerPitch),
      z: -Math.cos(playerYaw) * Math.cos(playerPitch),
    };
    const pos = {
      x: playerPos.x + forward.x * 1.8,
      y: Math.max(1.2, playerPos.y + 0.35),
      z: playerPos.z + forward.z * 1.8,
    };
    const drone = engine.deployDrone(pos, forward);
    if (wsStatus === 'CONNECTED' && wsSocket?.readyState === WebSocket.OPEN) {
      wsSocket.send(JSON.stringify({ type: 'PLACE_DRONE', position: pos, forward }));
    }
    soundEngine.playObservePing();
    set({ snapshot: engine.getSnapshot() });
    get().pushToast(`${drone.name} deployed — maintaining autonomous line-of-sight.`, 'cyan');
  },

  triggerContradiction: (objectId = 'sphere_dual_state', propertyName = 'color') => {
    const { engine, wsSocket, wsStatus } = get();
    soundEngine.unlock();
    const ctr = engine.triggerContradictionScenario(objectId, propertyName);
    if (wsStatus === 'CONNECTED' && wsSocket?.readyState === WebSocket.OPEN) {
      wsSocket.send(JSON.stringify({ type: 'TEST_CONTRADICTION', objectId, propertyName }));
    }
    if (ctr) {
      soundEngine.playContradiction();
      set({ activeContradiction: ctr, snapshot: engine.getSnapshot() });
      get().pushToast(`REALITY CONTRADICTION DETECTED — Branch ${ctr.spawnedTimelineId} created.`, 'red');
    }
  },

  dismissContradiction: () => set({ activeContradiction: null }),

  switchTimeline: (timelineId) => {
    const { engine, wsSocket, wsStatus } = get();
    if (engine.switchTimeline(timelineId)) {
      if (wsStatus === 'CONNECTED' && wsSocket?.readyState === WebSocket.OPEN) {
        wsSocket.send(JSON.stringify({ type: 'SWITCH_TIMELINE', timelineId }));
      }
      soundEngine.playCollapseChime();
      set({ snapshot: engine.getSnapshot(), activeContradiction: null });
      get().pushToast(`Entered timeline ${timelineId}.`, 'violet');
    }
  },

  mergeTimelines: (sourceId, targetId) => {
    const { engine } = get();
    const res = engine.mergeTimelines(sourceId, targetId);
    set({ snapshot: engine.getSnapshot() });
    get().pushToast(res.reason, res.success ? 'cyan' : 'red');
  },

  testFormula: (title, expression) => {
    const { engine } = get();
    const entry = engine.testHypothesisFormula(title, expression);
    set({ snapshot: engine.getSnapshot() });
    if (entry.formulaResult?.valid) {
      get().pushToast(
        `Formula evaluated: R² = ${entry.formulaResult.rSquared}, residual = ${entry.formulaResult.residual}`,
        'cyan'
      );
    } else {
      get().pushToast(`Formula error: ${entry.formulaResult?.error}`, 'red');
    }
  },

  spawnCreatorObject: (label, kind) => {
    const { engine, playerPos, playerYaw } = get();
    const id = `custom_${Date.now().toString(36)}`;
    const pos = {
      x: playerPos.x - Math.sin(playerYaw) * 3.5,
      y: kind === 'SPHERE' ? 1.4 : 1.6,
      z: playerPos.z - Math.cos(playerYaw) * 3.5,
    };
    const obj: WorldObject = {
      id,
      label: label || `Custom ${kind}`,
      kind,
      chunkId: 'chunk_white_lab',
      position: pos,
      dimensions: { x: 1.2, y: 1.6, z: 1.2 },
      properties: {
        color: createProperty('color', [
          { state: 'cyan', probability: 0.4 },
          { state: 'violet', probability: 0.35 },
          { state: 'white', probability: 0.25 },
        ]),
        existence: createProperty('existence', [
          { state: 'present', probability: 0.8 },
          { state: 'absent', probability: 0.2 },
        ]),
      },
      observationHistory: [],
      observers: [],
      entropy: 1.2,
      stability: 0,
      anchored: false,
      evidenceIds: [],
      timelineId: engine.activeTimelineId,
      dependencies: [],
      seed: deriveSeed(engine.seed, id),
      decayEligible: true,
      minObservationDuration: 0.2,
      illuminated: true,
      physicalInteractionCount: 0,
    };
    engine.addCustomObject(obj);
    set({ snapshot: engine.getSnapshot() });
    get().pushToast(`Spawned probabilistic ${obj.label}.`, 'cyan');
  },

  requestTeleport: (teleportTarget) => set({ teleportTarget }),
  consumeTeleport: () => set({ teleportTarget: null }),

  connectMultiplayer: (inviteCode, playerName, serverUrl) => {
    const url = serverUrl ?? get().wsServerUrl;
    const prev = get().wsSocket;
    if (prev) prev.close();

    set({ wsStatus: 'CONNECTING', wsInviteCode: inviteCode, wsPlayerName: playerName, wsServerUrl: url });
    try {
      const ws = new WebSocket(url);
      ws.onopen = () => {
        set({ wsStatus: 'CONNECTED', wsSocket: ws });
        ws.send(JSON.stringify({ type: 'JOIN_ROOM', inviteCode, playerName }));
        get().pushToast(`Connected to shared universe ${inviteCode.toUpperCase()}.`, 'cyan');
      };
      ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(evt.data as string);
          if (msg.type === 'ROOM_STATE') {
            set({ remotePlayerId: msg.playerId });
          } else if (msg.type === 'CONTRADICTION_ALERT' && msg.contradiction) {
            soundEngine.playContradiction();
            set({ activeContradiction: msg.contradiction });
          } else if (msg.type === 'PLAYER_JOINED') {
            get().pushToast(`Observer ${msg.playerName} entered reality.`, 'violet');
          } else if (msg.type === 'PLAYER_LEFT') {
            get().pushToast(`An observer disconnected.`, 'amber');
          }
        } catch {
          // ignore malformed frame
        }
      };
      ws.onerror = () => {
        set({ wsStatus: 'ERROR' });
        get().pushToast('Multiplayer server unreachable — remaining in offline mode.', 'amber');
      };
      ws.onclose = () => {
        if (get().wsStatus === 'CONNECTED') {
          set({ wsStatus: 'OFFLINE', wsSocket: null });
        }
      };
    } catch {
      set({ wsStatus: 'ERROR' });
    }
  },

  disconnectMultiplayer: () => {
    const { wsSocket } = get();
    if (wsSocket) wsSocket.close();
    set({ wsStatus: 'OFFLINE', wsSocket: null });
    get().pushToast('Disconnected — switched to offline local universe.', 'neutral');
  },
}));
