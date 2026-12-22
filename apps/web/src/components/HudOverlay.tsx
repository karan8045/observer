'use client';

import { AnimatePresence, motion } from 'framer-motion';
import {
  Camera,
  Eye,
  EyeOff,
  GitBranch,
  Map as MapIcon,
  NotebookPen,
  Radio,
  Sparkles,
} from 'lucide-react';
import { INSTRUMENT_META, useObserverStore } from '@/store/useObserverStore';

export function HudOverlay() {
  const phase = useObserverStore((s) => s.phase);
  const snapshot = useObserverStore((s) => s.snapshot);
  const instrument = useObserverStore((s) => s.instrument);
  const eyesOpen = useObserverStore((s) => s.eyesOpen);
  const hudMinimal = useObserverStore((s) => s.hudMinimal);
  const targetedObjectId = useObserverStore((s) => s.targetedObjectId);
  const activeModal = useObserverStore((s) => s.activeModal);
  const activeContradiction = useObserverStore((s) => s.activeContradiction);
  const toasts = useObserverStore((s) => s.toasts);
  const wsStatus = useObserverStore((s) => s.wsStatus);
  const cameraFlash = useObserverStore((s) => s.cameraFlash);
  const devMode = useObserverStore((s) => s.devMode);
  const fpsEstimate = useObserverStore((s) => s.fpsEstimate);

  const setModal = useObserverStore((s) => s.setModal);
  const switchTimeline = useObserverStore((s) => s.switchTimeline);
  const dismissContradiction = useObserverStore((s) => s.dismissContradiction);
  const performInteract = useObserverStore((s) => s.performInteract);
  const performRecordOrAnchor = useObserverStore((s) => s.performRecordOrAnchor);
  const performInstrumentAction = useObserverStore((s) => s.performInstrumentAction);

  if (phase !== 'PLAYING') return null;

  const targeted = targetedObjectId
    ? snapshot.objects.find((o) => o.id === targetedObjectId) ?? null
    : null;
  const inst = INSTRUMENT_META[instrument];
  const flashVisible = Date.now() - cameraFlash < 180;

  return (
    <>
      {/* Eye-closing simulation overlay (Hold B) */}
      <AnimatePresence>
        {!eyesOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.96 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="pointer-events-none fixed inset-0 z-30 flex flex-col items-center justify-center bg-[#020204]"
          >
            <EyeOff className="mb-4 h-7 w-7 text-[#F59E0B]" />
            <p className="font-mono-sci text-sm tracking-[0.28em] text-[#F1F5F9] uppercase">
              EYES CLOSED
            </p>
            <p className="font-mono-sci mt-2 text-xs text-[#64748B]">
              Unanchored matter decaying · Global Stability {(snapshot.globalStability * 100).toFixed(1)}% · H ={' '}
              {snapshot.globalEntropy.toFixed(2)} bits
            </p>
            <p className="font-mono-sci mt-5 text-[10px] tracking-[0.2em] text-[#475569] uppercase">
              Release [B] to re-observe reality
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Camera shutter flash */}
      {flashVisible && (
        <div className="pointer-events-none fixed inset-0 z-40 bg-[#F1F5F9]/35 transition-opacity" />
      )}

      {/* Subtle scanlines */}
      <div className="scanlines pointer-events-none fixed inset-0 z-10 opacity-40" />

      {/* Center Minimal Observation Reticle */}
      {activeModal === 'NONE' && eyesOpen && (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-center">
          <div
            className={`relative flex h-6 w-6 items-center justify-center rounded-full border transition-all duration-150 ${
              targeted
                ? 'scale-125 border-[#22D3EE] shadow-[0_0_16px_rgba(34,211,238,0.5)]'
                : 'border-[#F1F5F9]/45'
            }`}
          >
            <div className={`h-1 w-1 rounded-full ${targeted ? 'bg-[#22D3EE]' : 'bg-[#F1F5F9]/75'}`} />
          </div>

          {targeted && (
            <div className="sci-panel font-mono-sci mt-4 max-w-xs px-3.5 py-2 text-center text-[11px]">
              <div className="tracking-[0.16em] text-[#F1F5F9] uppercase">{targeted.label}</div>
              <div className="mt-1 flex items-center justify-center gap-3 text-[10px] text-[#94A3B8]">
                <span>H: {targeted.entropy.toFixed(2)}b</span>
                <span>S: {Math.round(targeted.stability * 100)}%</span>
                {targeted.anchored && <span className="text-[#F59E0B]">ANCHORED</span>}
              </div>
              <div className="mt-1.5 flex flex-wrap justify-center gap-1.5 text-[9px] text-[#22D3EE]">
                {Object.values(targeted.properties).map((p) => (
                  <span key={p.name} className="border border-[#22D3EE]/30 px-1.5 py-0.5">
                    {p.name}: {p.observedState ?? 'SUPERPOSED'}
                  </span>
                ))}
              </div>
              <div className="mt-1.5 text-[9px] tracking-[0.14em] text-[#64748B] uppercase">
                [E] Interact · [R] Anchor · [C] Photograph
              </div>
            </div>
          )}
        </div>
      )}

      {/* Corner HUD Panels */}
      {!hudMinimal && (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-5">
          {/* Top row */}
          <div className="flex items-start justify-between gap-4">
            {/* Top Left */}
            <div className="sci-panel pointer-events-auto px-4 py-2.5">
              <div className="font-mono-sci flex items-center gap-2 text-[10px] tracking-[0.2em] text-[#64748B] uppercase">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#22D3EE]" />
                {snapshot.universeId} · {snapshot.mode}
                {wsStatus === 'CONNECTED' && (
                  <span className="ml-1 flex items-center gap-1 text-[#22D3EE]">
                    <Radio className="h-3 w-3" /> ONLINE
                  </span>
                )}
              </div>
              <div className="font-mono-sci mt-1 flex items-center gap-4 text-xs">
                <span className="text-[#8B5CF6]">{snapshot.activeTimelineId}</span>
                <span className="text-[#F1F5F9]">
                  OBS {String(snapshot.observationCount).padStart(6, '0')}
                </span>
              </div>
            </div>

            {/* Top Right */}
            <div className="sci-panel pointer-events-auto px-4 py-2.5 text-right">
              <div className="font-mono-sci flex items-center justify-end gap-4 text-xs">
                <div>
                  <span className="block text-[9px] tracking-[0.18em] text-[#64748B] uppercase">
                    Stability
                  </span>
                  <span className="text-[#F1F5F9]">
                    {(snapshot.globalStability * 100).toFixed(0)}%
                  </span>
                </div>
                <div>
                  <span className="block text-[9px] tracking-[0.18em] text-[#64748B] uppercase">
                    Entropy
                  </span>
                  <span className="text-[#22D3EE]">{snapshot.globalEntropy.toFixed(2)}b</span>
                </div>
                <div>
                  <span className="block text-[9px] tracking-[0.18em] text-[#64748B] uppercase">
                    Observers
                  </span>
                  <span className="text-[#F1F5F9]">{snapshot.activeObserverCount}</span>
                </div>
                <div>
                  <span className="block text-[9px] tracking-[0.18em] text-[#64748B] uppercase">
                    Coverage
                  </span>
                  <span className="text-[#F59E0B]">
                    {(snapshot.coverageRatio * 100).toFixed(0)}%
                  </span>
                </div>
              </div>
              {devMode && (
                <div className="font-mono-sci mt-1 border-t border-white/10 pt-1 text-[9px] text-[#64748B]">
                  {fpsEstimate} FPS · {snapshot.objects.length} OBJ · {snapshot.timelines.length} TL · t={snapshot.simTime.toFixed(1)}s
                </div>
              )}
            </div>
          </div>

          {/* Bottom row */}
          <div className="flex items-end justify-between gap-4">
            {/* Bottom Left: Instrument */}
            <div className="sci-panel pointer-events-auto max-w-xs px-4 py-2.5">
              <div className="font-mono-sci flex items-center justify-between gap-3">
                <span className="text-[10px] tracking-[0.2em] text-[#22D3EE] uppercase">
                  {inst.code} · {inst.name}
                </span>
                <button
                  onClick={() => performInstrumentAction()}
                  className="cursor-pointer border border-[#22D3EE]/40 px-1.5 py-0.5 text-[9px] text-[#22D3EE] hover:bg-[#22D3EE]/20"
                >
                  USE
                </button>
              </div>
              <p className="mt-1 text-[10px] text-[#94A3B8]">{inst.desc}</p>
              <div className="font-mono-sci mt-2 flex flex-wrap gap-1.5 text-[9px] text-[#64748B] uppercase">
                <button onClick={() => performInteract()} className="cursor-pointer hover:text-[#F1F5F9]">
                  [E] Act
                </button>
                <button onClick={() => performRecordOrAnchor(true)} className="cursor-pointer hover:text-[#F1F5F9]">
                  [C] Photo
                </button>
                <span>[Q] Cycle</span>
                <span>[B] Eyes</span>
                <span>[V] Lens</span>
                <span>[Esc] Menu</span>
              </div>
            </div>

            {/* Bottom Right: Quick Action Buttons */}
            <div className="sci-panel pointer-events-auto flex items-center gap-1.5 px-2.5 py-2">
              <button
                onClick={() => setModal('NOTEBOOK')}
                className="font-mono-sci flex cursor-pointer items-center gap-1.5 px-2.5 py-1.5 text-[10px] text-[#CBD5E1] transition hover:bg-white/10 hover:text-[#22D3EE]"
                title="Scientific Notebook (N)"
              >
                <NotebookPen className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Lab [N]</span>
              </button>
              <button
                onClick={() => setModal('MAP')}
                className="font-mono-sci flex cursor-pointer items-center gap-1.5 px-2.5 py-1.5 text-[10px] text-[#CBD5E1] transition hover:bg-white/10 hover:text-[#22D3EE]"
                title="Universe Map (M)"
              >
                <MapIcon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Map [M]</span>
              </button>
              <button
                onClick={() => setModal('TIMELINE')}
                className="font-mono-sci flex cursor-pointer items-center gap-1.5 px-2.5 py-1.5 text-[10px] text-[#CBD5E1] transition hover:bg-white/10 hover:text-[#8B5CF6]"
                title="Timeline Archive (T)"
              >
                <GitBranch className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">TL [T]</span>
              </button>
              <button
                onClick={() => setModal('INVENTORY')}
                className="font-mono-sci flex cursor-pointer items-center gap-1.5 px-2.5 py-1.5 text-[10px] text-[#CBD5E1] transition hover:bg-white/10 hover:text-[#F59E0B]"
                title="Instruments (Tab)"
              >
                <Camera className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Tools</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Subtle Toast Notifications */}
      <div className="pointer-events-none fixed bottom-24 left-1/2 z-30 flex -translate-x-1/2 flex-col items-center gap-1.5">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className={`sci-panel font-mono-sci px-4 py-1.5 text-[11px] tracking-[0.08em] ${
                t.tone === 'red'
                  ? 'border-[#EF4444]/60 text-[#FCA5A5]'
                  : t.tone === 'violet'
                    ? 'border-[#8B5CF6]/60 text-[#DDD6FE]'
                    : t.tone === 'amber'
                      ? 'border-[#F59E0B]/60 text-[#FDE68A]'
                      : t.tone === 'cyan'
                        ? 'border-[#22D3EE]/60 text-[#A5F3FC]'
                        : 'text-[#E2E8F0]'
              }`}
            >
              {t.text}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Pointer Lock Hint */}
      {activeModal === 'NONE' && eyesOpen && !hudMinimal && (
        <div className="pointer-events-none fixed bottom-20 left-1/2 z-10 hidden -translate-x-1/2 md:block">
          <div className="font-mono-sci flex items-center gap-1.5 whitespace-nowrap text-[9px] tracking-[0.2em] text-[#475569] uppercase">
            <Eye className="h-3 w-3" /> Drag or double-click to look · WASD to move · [H] Hide HUD
          </div>
        </div>
      )}

      {/* Contradiction Alert Modal */}
      <AnimatePresence>
        {activeContradiction && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#020204]/75 p-4 backdrop-blur-sm"
          >
            <div className="sci-panel w-full max-w-md border-[#EF4444]/60 p-6">
              <div className="font-mono-sci text-[11px] tracking-[0.26em] text-[#EF4444] uppercase">
                REALITY CONTRADICTION DETECTED
              </div>
              <h2 className="mt-2 text-lg font-light text-[#F1F5F9]">
                Two incompatible histories have been recorded.
              </h2>
              <p className="font-mono-sci mt-3 text-xs leading-relaxed text-[#94A3B8]">
                {activeContradiction.reason}
              </p>
              <div className="mt-4 grid grid-cols-2 gap-2 border border-white/10 bg-[#020204]/60 p-3 font-mono-sci text-[11px]">
                <div>
                  <span className="block text-[9px] text-[#64748B]">EXISTING ({activeContradiction.timelineId})</span>
                  <span className="text-[#F1F5F9]">{activeContradiction.existingValue}</span>
                </div>
                <div>
                  <span className="block text-[9px] text-[#64748B]">
                    NEW ({activeContradiction.spawnedTimelineId ?? 'BRANCH'})
                  </span>
                  <span className="text-[#EF4444]">{activeContradiction.incomingValue}</span>
                </div>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                {activeContradiction.spawnedTimelineId && (
                  <button
                    onClick={() => switchTimeline(activeContradiction.spawnedTimelineId!)}
                    className="sci-button sci-button-danger font-mono-sci flex-1 cursor-pointer px-3 py-2 text-[10px]"
                  >
                    Enter {activeContradiction.spawnedTimelineId}
                  </button>
                )}
                <button
                  onClick={() => {
                    dismissContradiction();
                    setModal('TIMELINE');
                  }}
                  className="sci-button font-mono-sci flex-1 cursor-pointer px-3 py-2 text-[10px]"
                >
                  Inspect Fracture
                </button>
                <button
                  onClick={dismissContradiction}
                  className="sci-button font-mono-sci cursor-pointer px-3 py-2 text-[10px]"
                >
                  Stabilize
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Complete Observation Ending Banner */}
      {snapshot.endingState.reached && activeModal === 'NONE' && (
        <div className="fixed top-24 left-1/2 z-30 -translate-x-1/2">
          <div className="sci-panel flex items-center gap-3 border-[#F59E0B]/60 px-5 py-2.5">
            <Sparkles className="h-4 w-4 text-[#F59E0B]" />
            <div className="font-mono-sci">
              <div className="text-[10px] tracking-[0.2em] text-[#F59E0B] uppercase">
                COMPLETE OBSERVATION · {snapshot.endingState.title}
              </div>
              <div className="text-[10px] text-[#CBD5E1]">{snapshot.endingState.summary}</div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
