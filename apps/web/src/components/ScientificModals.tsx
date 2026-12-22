'use client';

import type { SaveDataV1, WorldObject } from '@observer/simulation';
import { X } from 'lucide-react';
import { useState } from 'react';
import { downloadSaveJson } from '@/storage/indexedDb';
import {
  INSTRUMENT_META,
  INSTRUMENT_ORDER,
  useObserverStore,
  type GraphicsPreset,
} from '@/store/useObserverStore';

const CHUNK_STATE_COLORS: Record<string, string> = {
  UNDEFINED: '#0F172A',
  PROBABILISTIC: '#22D3EE',
  OBSERVED: '#F1F5F9',
  ANCHORED: '#F59E0B',
  UNSTABLE: '#FB923C',
  FRACTURED: '#EF4444',
};

export function ScientificModals() {
  const activeModal = useObserverStore((s) => s.activeModal);
  const setModal = useObserverStore((s) => s.setModal);
  const snapshot = useObserverStore((s) => s.snapshot);
  const engine = useObserverStore((s) => s.engine);
  const instrument = useObserverStore((s) => s.instrument);
  const setInstrument = useObserverStore((s) => s.setInstrument);
  const performInteract = useObserverStore((s) => s.performInteract);
  const deployDroneAtPlayer = useObserverStore((s) => s.deployDroneAtPlayer);
  const triggerContradiction = useObserverStore((s) => s.triggerContradiction);
  const switchTimeline = useObserverStore((s) => s.switchTimeline);
  const mergeTimelines = useObserverStore((s) => s.mergeTimelines);
  const testFormula = useObserverStore((s) => s.testFormula);
  const requestTeleport = useObserverStore((s) => s.requestTeleport);
  const graphics = useObserverStore((s) => s.graphics);
  const setGraphics = useObserverStore((s) => s.setGraphics);
  const audioEnabled = useObserverStore((s) => s.audioEnabled);
  const setAudioEnabled = useObserverStore((s) => s.setAudioEnabled);
  const audioVolume = useObserverStore((s) => s.audioVolume);
  const setAudioVolume = useObserverStore((s) => s.setAudioVolume);
  const devMode = useObserverStore((s) => s.devMode);
  const toggleDevMode = useObserverStore((s) => s.toggleDevMode);
  const saveNow = useObserverStore((s) => s.saveNow);
  const importSave = useObserverStore((s) => s.importSave);
  const spawnCreatorObject = useObserverStore((s) => s.spawnCreatorObject);
  const wsStatus = useObserverStore((s) => s.wsStatus);
  const wsInviteCode = useObserverStore((s) => s.wsInviteCode);
  const wsPlayerName = useObserverStore((s) => s.wsPlayerName);
  const connectMultiplayer = useObserverStore((s) => s.connectMultiplayer);
  const disconnectMultiplayer = useObserverStore((s) => s.disconnectMultiplayer);
  const fpsEstimate = useObserverStore((s) => s.fpsEstimate);

  const [notebookTab, setNotebookTab] = useState<'EXPERIMENTS' | 'LAWS' | 'FORMULA' | 'EVIDENCE'>('EXPERIMENTS');
  const [formulaTitle, setFormulaTitle] = useState('Observer Stabilization Curve');
  const [formulaExpr, setFormulaExpr] = useState('0.72 + 0.08 * observers');
  const [inviteInput, setInviteInput] = useState(wsInviteCode);
  const [nameInput, setNameInput] = useState(wsPlayerName);
  const [creatorLabel, setCreatorLabel] = useState('Anomaly Prism');
  const [creatorKind, setCreatorKind] = useState<WorldObject['kind']>('SPHERE');

  if (activeModal === 'NONE') return null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#020204]/72 p-4 backdrop-blur-sm">
      <div className="sci-panel relative flex max-h-[86vh] w-full max-w-3xl flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div className="font-mono-sci text-xs tracking-[0.24em] text-[#22D3EE] uppercase">
            {activeModal === 'NOTEBOOK' && 'Scientific Notebook & Laboratory'}
            {activeModal === 'MAP' && '3D Universe Map & Spatial Diagnostics'}
            {activeModal === 'TIMELINE' && 'Branching Timeline Archive'}
            {activeModal === 'INVENTORY' && 'Scientific Instrument Array'}
            {activeModal === 'PAUSE' && 'System Configuration, Creator & Persistence'}
            {activeModal === 'MULTIPLAYER' && 'Collective Reality · Multiplayer Link'}
          </div>
          <button
            onClick={() => setModal('NONE')}
            className="cursor-pointer p-1 text-[#94A3B8] hover:text-[#F1F5F9]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto p-6">
          {/* NOTEBOOK */}
          {activeModal === 'NOTEBOOK' && (
            <div>
              <div className="mb-5 flex flex-wrap gap-2 border-b border-white/10 pb-3">
                {(['EXPERIMENTS', 'LAWS', 'FORMULA', 'EVIDENCE'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setNotebookTab(tab)}
                    className={`font-mono-sci cursor-pointer px-3 py-1.5 text-[10px] tracking-[0.16em] uppercase ${
                      notebookTab === tab
                        ? 'border border-[#22D3EE] bg-[#22D3EE]/15 text-[#22D3EE]'
                        : 'border border-white/10 text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              {notebookTab === 'EXPERIMENTS' && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {snapshot.experiments.map((exp) => (
                    <div key={exp.id} className="border border-white/10 bg-[#020204]/60 p-4">
                      <div className="font-mono-sci flex items-center justify-between text-[10px]">
                        <span className="text-[#22D3EE]">EXP {exp.number}</span>
                        <span
                          className={
                            exp.status === 'COMPLETED'
                              ? 'text-[#F59E0B]'
                              : exp.status === 'IN_PROGRESS'
                                ? 'text-[#22D3EE]'
                                : 'text-[#64748B]'
                          }
                        >
                          {exp.status}
                        </span>
                      </div>
                      <h3 className="mt-1 text-sm font-medium text-[#F1F5F9]">{exp.title}</h3>
                      <p className="mt-1.5 text-[11px] leading-relaxed text-[#94A3B8]">{exp.description}</p>
                      {exp.findings && (
                        <p className="font-mono-sci mt-2 text-[10px] text-[#A5F3FC]">› {exp.findings}</p>
                      )}
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {exp.id === 'exp_closed_box' && (
                          <>
                            <button onClick={() => performInteract('box_closed_01', 'shake')} className="sci-button font-mono-sci cursor-pointer px-2 py-1 text-[9px]">Shake</button>
                            <button onClick={() => performInteract('box_closed_01', 'weigh')} className="sci-button font-mono-sci cursor-pointer px-2 py-1 text-[9px]">Weigh</button>
                            <button onClick={() => performInteract('box_closed_01', 'listen')} className="sci-button font-mono-sci cursor-pointer px-2 py-1 text-[9px]">Listen</button>
                            <button onClick={() => performInteract('box_closed_01', 'open')} className="sci-button font-mono-sci cursor-pointer px-2 py-1 text-[9px]">Open</button>
                          </>
                        )}
                        {exp.id === 'exp_last_observer' && (
                          <button onClick={() => deployDroneAtPlayer()} className="sci-button font-mono-sci cursor-pointer px-2 py-1 text-[9px]">Deploy Drone</button>
                        )}
                        {exp.id === 'exp_empty_chair' && (
                          <button onClick={() => performInteract('chair_empty_01', 'place_weight')} className="sci-button font-mono-sci cursor-pointer px-2 py-1 text-[9px]">Anchor Weight</button>
                        )}
                        {exp.id === 'exp_observer_paradox' && (
                          <button onClick={() => performInteract('terminal_paradox_01', 'inspect_self')} className="sci-button font-mono-sci cursor-pointer px-2 py-1 text-[9px]">Inspect Self</button>
                        )}
                        {exp.id === 'exp_mirror' && (
                          <button onClick={() => performInteract('mirror_a', 'verify_reflection')} className="sci-button font-mono-sci cursor-pointer px-2 py-1 text-[9px]">Verify Mirror</button>
                        )}
                        {exp.id === 'exp_unwatched_clock' && (
                          <button onClick={() => performInteract('clock_unwatched_01', 'compare_timestamps')} className="sci-button font-mono-sci cursor-pointer px-2 py-1 text-[9px]">Compare Clock</button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {notebookTab === 'LAWS' && (
                <div className="space-y-2.5">
                  {snapshot.laws.map((law) => (
                    <div key={law.id} className="border border-white/10 bg-[#020204]/60 p-3.5">
                      <div className="font-mono-sci flex items-center justify-between text-[11px]">
                        <span className={law.discovered ? 'text-[#F59E0B]' : 'text-[#94A3B8]'}>
                          {law.discovered ? law.name : 'UNDISCOVERED LAW'}
                        </span>
                        <span className="text-[#22D3EE]">{Math.round(law.confidence * 100)}%</span>
                      </div>
                      <div className="mt-1.5 h-1 w-full bg-white/10">
                        <div
                          className={`h-full transition-all ${law.discovered ? 'bg-[#F59E0B]' : 'bg-[#22D3EE]'}`}
                          style={{ width: `${Math.round(law.confidence * 100)}%` }}
                        />
                      </div>
                      <p className="mt-2 text-[11px] text-[#94A3B8]">
                        {law.discovered
                          ? `${law.description} — Formula: ${law.formulaHint}`
                          : 'Continue experimenting and recording observations to expose this constraint.'}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {notebookTab === 'FORMULA' && (
                <div className="space-y-4">
                  <p className="text-xs text-[#94A3B8]">
                    Propose a mathematical law evaluated safely by our restricted parser against recorded measurements. Variables:{' '}
                    <code className="text-[#22D3EE]">observers, states, duration, stability, entropy</code>.
                  </p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <input
                      value={formulaTitle}
                      onChange={(e) => setFormulaTitle(e.target.value)}
                      placeholder="Hypothesis Title"
                      className="font-mono-sci border border-white/15 bg-[#020204] px-3 py-2 text-xs text-white outline-none focus:border-[#22D3EE]"
                    />
                    <input
                      value={formulaExpr}
                      onChange={(e) => setFormulaExpr(e.target.value)}
                      placeholder="e.g. 0.7 + 0.1 * observers"
                      className="font-mono-sci border border-white/15 bg-[#020204] px-3 py-2 text-xs text-[#22D3EE] outline-none focus:border-[#22D3EE]"
                    />
                  </div>
                  <button
                    onClick={() => testFormula(formulaTitle, formulaExpr)}
                    className="sci-button font-mono-sci cursor-pointer px-4 py-2 text-[11px]"
                  >
                    Evaluate Hypothesis
                  </button>
                  <div className="space-y-2 border-t border-white/10 pt-3">
                    {snapshot.notebook.slice(0, 8).map((entry) => (
                      <div key={entry.id} className="border border-white/10 bg-[#020204]/50 p-3 font-mono-sci text-[11px]">
                        <div className="flex justify-between text-[#F1F5F9]">
                          <span>{entry.title}</span>
                          <span className="text-[#64748B]">{entry.kind}</span>
                        </div>
                        <div className="mt-1 text-[#94A3B8]">{entry.body}</div>
                        {entry.formulaResult && (
                          <div className={`mt-1 text-[10px] ${entry.formulaResult.valid ? 'text-[#22D3EE]' : 'text-[#EF4444]'}`}>
                            {entry.formulaResult.valid
                              ? `R² = ${entry.formulaResult.rSquared} · mean residual = ${entry.formulaResult.residual}`
                              : `Error: ${entry.formulaResult.error}`}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {notebookTab === 'EVIDENCE' && (
                <div className="space-y-2.5">
                  {snapshot.evidence.length === 0 ? (
                    <p className="font-mono-sci text-xs text-[#64748B]">
                      No evidence captured yet. Aim at an object and press [C] or [R].
                    </p>
                  ) : (
                    snapshot.evidence.map((ev) => (
                      <div key={ev.id} className="border border-[#F59E0B]/30 bg-[#020204]/60 p-3 font-mono-sci text-[11px]">
                        <div className="flex justify-between text-[#F59E0B]">
                          <span>{ev.id} · {ev.type}</span>
                          <span>{ev.timelineId}</span>
                        </div>
                        <div className="mt-1 text-[#E2E8F0]">{ev.summary}</div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {/* UNIVERSE MAP */}
          {activeModal === 'MAP' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-3 font-mono-sci text-[10px] uppercase">
                {Object.entries(CHUNK_STATE_COLORS).map(([state, col]) => (
                  <span key={state} className="flex items-center gap-1.5 text-[#94A3B8]">
                    <span className="h-2.5 w-2.5 border border-white/25" style={{ backgroundColor: col }} />
                    {state}
                  </span>
                ))}
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {snapshot.chunks.map((chunk) => (
                  <div
                    key={chunk.id}
                    className="border p-4"
                    style={{
                      borderColor: CHUNK_STATE_COLORS[chunk.state] ?? '#334155',
                      backgroundColor: 'rgba(2,2,4,0.72)',
                    }}
                  >
                    <div className="font-mono-sci flex items-center justify-between text-[10px]">
                      <span className="text-[#F1F5F9]">{chunk.label}</span>
                      <span style={{ color: CHUNK_STATE_COLORS[chunk.state] }}>{chunk.state}</span>
                    </div>
                    <div className="font-mono-sci mt-2 flex gap-4 text-[10px] text-[#94A3B8]">
                      <span>H: {chunk.entropy.toFixed(2)}b</span>
                      <span>S: {Math.round(chunk.stability * 100)}%</span>
                      <span>OBS: {chunk.observationCount}</span>
                    </div>
                    <button
                      onClick={() => {
                        requestTeleport({ x: chunk.coords.x, y: 1.65, z: chunk.coords.z + 3.2 });
                        setModal('NONE');
                      }}
                      className="sci-button font-mono-sci mt-3 cursor-pointer px-3 py-1.5 text-[9px]"
                    >
                      Teleport To Sector
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between border-t border-white/10 pt-3 font-mono-sci text-[11px] text-[#94A3B8]">
                <span>FPS: {fpsEstimate} · Objects: {snapshot.objects.length} · Coverage: {(snapshot.coverageRatio * 100).toFixed(0)}%</span>
                <button
                  onClick={toggleDevMode}
                  className="sci-button cursor-pointer px-3 py-1 text-[10px]"
                >
                  {devMode ? 'Hide Telemetry' : 'Show Telemetry'}
                </button>
              </div>
            </div>
          )}

          {/* TIMELINE ARCHIVE */}
          {activeModal === 'TIMELINE' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[#94A3B8]">
                  Copy-on-write branching timelines preserve incompatible authoritative observations.
                </p>
                <button
                  onClick={() => triggerContradiction('sphere_dual_state', 'color')}
                  className="sci-button sci-button-danger font-mono-sci cursor-pointer px-3.5 py-2 text-[10px]"
                >
                  Trigger Contradiction
                </button>
              </div>

              <div className="space-y-2.5">
                {snapshot.timelines.map((tl) => {
                  const active = tl.id === snapshot.activeTimelineId;
                  return (
                    <div
                      key={tl.id}
                      className={`border p-4 ${
                        active
                          ? 'border-[#8B5CF6] bg-[#8B5CF6]/10'
                          : 'border-white/12 bg-[#020204]/60'
                      }`}
                    >
                      <div className="font-mono-sci flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="text-[#F1F5F9]">
                          {tl.label} {active && <span className="ml-2 text-[10px] text-[#8B5CF6]">[ACTIVE]</span>}
                        </span>
                        <span className="text-[10px] text-[#64748B]">
                          Parent: {tl.parentId ?? 'ORIGIN'} · Stability: {Math.round(tl.stabilityScore * 100)}%
                        </span>
                      </div>
                      <p className="mt-1.5 text-[11px] text-[#94A3B8]">{tl.divergenceReason}</p>
                      <div className="mt-3 flex gap-2">
                        {!active && (
                          <button
                            onClick={() => switchTimeline(tl.id)}
                            className="sci-button font-mono-sci cursor-pointer px-3 py-1 text-[10px]"
                          >
                            Enter Timeline
                          </button>
                        )}
                        {tl.id !== 'T0' && (
                          <button
                            onClick={() => mergeTimelines(tl.id, 'T0')}
                            className="sci-button font-mono-sci cursor-pointer px-3 py-1 text-[10px]"
                          >
                            Attempt Merge → T0
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* INVENTORY */}
          {activeModal === 'INVENTORY' && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {INSTRUMENT_ORDER.map((id) => {
                const meta = INSTRUMENT_META[id];
                const selected = id === instrument;
                return (
                  <button
                    key={id}
                    onClick={() => {
                      setInstrument(id);
                      setModal('NONE');
                    }}
                    className={`cursor-pointer border p-3.5 text-left transition ${
                      selected
                        ? 'border-[#22D3EE] bg-[#22D3EE]/12'
                        : 'border-white/12 bg-[#020204]/60 hover:border-white/30'
                    }`}
                  >
                    <div className="font-mono-sci text-[10px] tracking-[0.16em] text-[#22D3EE]">
                      {meta.code} · {meta.name}
                    </div>
                    <p className="mt-1 text-[11px] text-[#94A3B8]">{meta.desc}</p>
                  </button>
                );
              })}
            </div>
          )}

          {/* MULTIPLAYER */}
          {activeModal === 'MULTIPLAYER' && (
            <div className="space-y-4">
              <div className="font-mono-sci flex items-center justify-between border border-white/10 bg-[#020204]/60 p-3 text-xs">
                <span className="text-[#94A3B8]">AUTHORITATIVE SERVER STATUS</span>
                <span className={wsStatus === 'CONNECTED' ? 'text-[#22D3EE]' : 'text-[#F59E0B]'}>
                  {wsStatus}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="font-mono-sci text-[10px] text-[#64748B] uppercase">Invite Code</span>
                  <input
                    value={inviteInput}
                    onChange={(e) => setInviteInput(e.target.value.toUpperCase())}
                    className="font-mono-sci mt-1 w-full border border-white/15 bg-[#020204] px-3 py-2 text-xs text-white outline-none focus:border-[#22D3EE]"
                  />
                </label>
                <label className="block">
                  <span className="font-mono-sci text-[10px] text-[#64748B] uppercase">Observer Name</span>
                  <input
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    className="font-mono-sci mt-1 w-full border border-white/15 bg-[#020204] px-3 py-2 text-xs text-white outline-none focus:border-[#22D3EE]"
                  />
                </label>
              </div>
              <div className="flex gap-2">
                {wsStatus !== 'CONNECTED' ? (
                  <button
                    onClick={() => connectMultiplayer(inviteInput, nameInput)}
                    className="sci-button font-mono-sci cursor-pointer px-4 py-2 text-[11px]"
                  >
                    Connect To Shared Universe
                  </button>
                ) : (
                  <button
                    onClick={disconnectMultiplayer}
                    className="sci-button sci-button-danger font-mono-sci cursor-pointer px-4 py-2 text-[11px]"
                  >
                    Disconnect
                  </button>
                )}
              </div>
              <p className="text-[11px] text-[#64748B]">
                Run <code className="text-[#22D3EE]">pnpm dev:server</code> locally to launch the Fastify + WebSocket authoritative server on port 4000. Offline single-player remains fully active otherwise.
              </p>
            </div>
          )}

          {/* PAUSE / SETTINGS / CREATOR */}
          {activeModal === 'PAUSE' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <span className="font-mono-sci block text-[10px] tracking-[0.16em] text-[#64748B] uppercase">
                    Graphics Preset
                  </span>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {(['LOW', 'MEDIUM', 'HIGH', 'CINEMATIC'] as GraphicsPreset[]).map((g) => (
                      <button
                        key={g}
                        onClick={() => setGraphics(g)}
                        className={`font-mono-sci cursor-pointer border px-2.5 py-1 text-[10px] ${
                          graphics === g
                            ? 'border-[#22D3EE] bg-[#22D3EE]/15 text-[#22D3EE]'
                            : 'border-white/15 text-[#94A3B8]'
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="font-mono-sci block text-[10px] tracking-[0.16em] text-[#64748B] uppercase">
                    Procedural Web Audio ({audioEnabled ? 'ON' : 'MUTED'})
                  </span>
                  <div className="mt-2 flex items-center gap-3">
                    <button
                      onClick={() => setAudioEnabled(!audioEnabled)}
                      className="sci-button font-mono-sci cursor-pointer px-3 py-1 text-[10px]"
                    >
                      {audioEnabled ? 'Mute' : 'Unmute'}
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.02}
                      value={audioVolume}
                      onChange={(e) => setAudioVolume(Number(e.target.value))}
                      className="flex-1 accent-[#22D3EE]"
                    />
                  </div>
                </div>
              </div>

              {/* Creator Spawner */}
              <div className="border-t border-white/10 pt-4">
                <div className="font-mono-sci mb-2 text-[10px] tracking-[0.18em] text-[#8B5CF6] uppercase">
                  Creator Mode · Spawn Probabilistic Object
                </div>
                <div className="flex flex-wrap gap-2">
                  <input
                    value={creatorLabel}
                    onChange={(e) => setCreatorLabel(e.target.value)}
                    className="font-mono-sci flex-1 border border-white/15 bg-[#020204] px-3 py-1.5 text-xs text-white outline-none focus:border-[#8B5CF6]"
                  />
                  <select
                    value={creatorKind}
                    onChange={(e) => setCreatorKind(e.target.value as WorldObject['kind'])}
                    className="font-mono-sci border border-white/15 bg-[#020204] px-3 py-1.5 text-xs text-white"
                  >
                    <option value="SPHERE">Sphere</option>
                    <option value="MONOLITH">Monolith</option>
                    <option value="DOOR">Door</option>
                    <option value="CLOCK">Clock</option>
                    <option value="FRACTURE_NODE">Fracture Node</option>
                  </select>
                  <button
                    onClick={() => {
                      spawnCreatorObject(creatorLabel, creatorKind);
                      setModal('NONE');
                    }}
                    className="sci-button font-mono-sci cursor-pointer px-3 py-1.5 text-[10px]"
                  >
                    Spawn
                  </button>
                </div>
              </div>

              {/* Save / Export / Import */}
              <div className="flex flex-wrap gap-2 border-t border-white/10 pt-4">
                <button
                  onClick={() => saveNow()}
                  className="sci-button font-mono-sci cursor-pointer px-3.5 py-2 text-[10px]"
                >
                  Save Universe
                </button>
                <button
                  onClick={() => downloadSaveJson(engine.exportSave())}
                  className="sci-button font-mono-sci cursor-pointer px-3.5 py-2 text-[10px]"
                >
                  Export JSON
                </button>
                <label className="sci-button font-mono-sci cursor-pointer px-3.5 py-2 text-[10px]">
                  Import JSON
                  <input
                    type="file"
                    accept="application/json"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        const parsed = JSON.parse(await file.text()) as SaveDataV1;
                        importSave(parsed);
                      } catch {
                        // ignore invalid json
                      }
                    }}
                  />
                </label>
                <button
                  onClick={() => setModal('MULTIPLAYER')}
                  className="sci-button font-mono-sci cursor-pointer px-3.5 py-2 text-[10px]"
                >
                  Multiplayer
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
