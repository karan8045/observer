'use client';

import type { GameMode } from '@observer/simulation';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { useObserverStore } from '@/store/useObserverStore';

export function OpeningSequence() {
  const phase = useObserverStore((s) => s.phase);
  const beginObservation = useObserverStore((s) => s.beginObservation);
  const continueSavedUniverse = useObserverStore((s) => s.continueSavedUniverse);
  const createNewUniverse = useObserverStore((s) => s.createNewUniverse);
  const setModal = useObserverStore((s) => s.setModal);

  const [step, setStep] = useState(0);
  const [showMenu, setShowMenu] = useState(false);
  const [seedInput, setSeedInput] = useState('OBSERVER-ALPHA-001');
  const [selectedMode, setSelectedMode] = useState<GameMode>('DISCOVERY');

  useEffect(() => {
    if (phase !== 'OPENING') return;
    const t1 = setTimeout(() => setStep(1), 650);
    const t2 = setTimeout(() => setStep(2), 2100);
    const t3 = setTimeout(() => setStep(3), 3100);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [phase]);

  if (phase === 'PLAYING') return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#020204] text-[#F1F5F9]">
      {/* Subtle radial abyss vignette */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at center, rgba(34,211,238,0.06) 0%, rgba(2,2,4,0.96) 55%, #020204 100%)',
        }}
      />

      <AnimatePresence mode="wait">
        {!showMenu ? (
          <motion.div
            key="intro"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.7 }}
            className="relative z-10 flex max-w-2xl flex-col items-center px-6 text-center"
          >
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: step >= 1 ? 1 : 0, y: step >= 1 ? 0 : 12 }}
              transition={{ duration: 1.1, ease: 'easeOut' }}
              className="text-2xl font-light tracking-wide text-[#F1F5F9] sm:text-3xl leading-relaxed"
            >
              Before you opened your eyes,
              <br />
              there was no universe.
            </motion.p>

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: step >= 2 ? 0.8 : 0, y: step >= 2 ? 0 : 10 }}
              transition={{ duration: 0.9, ease: 'easeOut' }}
              className="mt-8 text-base font-light tracking-[0.16em] text-[#94A3B8] uppercase"
            >
              Are you ready to create one?
            </motion.p>

            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: step >= 3 ? 1 : 0, scale: step >= 3 ? 1 : 0.96 }}
              transition={{ duration: 0.8 }}
              className="mt-12 flex flex-col items-center gap-5"
            >
              <button
                onClick={() => beginObservation(selectedMode)}
                className="sci-button font-mono-sci cursor-pointer px-12 py-4 text-sm tracking-[0.35em]"
              >
                [ OBSERVE ]
              </button>

              <button
                onClick={() => setShowMenu(true)}
                className="font-mono-sci cursor-pointer text-[11px] tracking-[0.22em] text-[#64748B] uppercase transition-colors hover:text-[#22D3EE]"
              >
                System Archive & Modes
              </button>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: step >= 3 ? 0.45 : 0 }}
              className="font-mono-sci mt-14 text-[10px] tracking-[0.2em] text-[#64748B] uppercase"
            >
              OBSERVER · Fictional Computational Universe · No External APIs
            </motion.div>
          </motion.div>
        ) : (
          <motion.div
            key="menu"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="sci-panel relative z-10 w-full max-w-xl p-8"
          >
            <div className="mb-6 flex items-baseline justify-between border-b border-white/10 pb-4">
              <div>
                <h1 className="font-mono-sci text-xl tracking-[0.28em] text-[#F1F5F9]">OBSERVER</h1>
                <p className="mt-1 text-xs tracking-[0.14em] text-[#64748B] uppercase">
                  Reality Is a Consequence of Observation
                </p>
              </div>
              <button
                onClick={() => setShowMenu(false)}
                className="font-mono-sci cursor-pointer text-xs text-[#64748B] hover:text-[#F1F5F9]"
              >
                BACK
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                onClick={() => beginObservation(selectedMode)}
                className="sci-button font-mono-sci cursor-pointer px-4 py-3 text-left text-xs"
              >
                Begin Observation
              </button>
              <button
                onClick={() => continueSavedUniverse()}
                className="sci-button font-mono-sci cursor-pointer px-4 py-3 text-left text-xs"
              >
                Continue Universe
              </button>
              <button
                onClick={() => createNewUniverse(seedInput, selectedMode)}
                className="sci-button font-mono-sci cursor-pointer px-4 py-3 text-left text-xs"
              >
                Create Universe
              </button>
              <button
                onClick={() => {
                  beginObservation('MULTIPLAYER');
                  setModal('MULTIPLAYER');
                }}
                className="sci-button font-mono-sci cursor-pointer px-4 py-3 text-left text-xs"
              >
                Join Universe
              </button>
              <button
                onClick={() => {
                  beginObservation('RESEARCH');
                  setModal('NOTEBOOK');
                }}
                className="sci-button font-mono-sci cursor-pointer px-4 py-3 text-left text-xs"
              >
                Experimental Laboratory
              </button>
              <button
                onClick={() => {
                  beginObservation('PARADOX');
                  setModal('TIMELINE');
                }}
                className="sci-button font-mono-sci cursor-pointer px-4 py-3 text-left text-xs"
              >
                Timeline Archive
              </button>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 border-t border-white/10 pt-5 sm:grid-cols-2">
              <label className="block">
                <span className="font-mono-sci text-[10px] tracking-[0.18em] text-[#64748B] uppercase">
                  Universe Seed
                </span>
                <input
                  value={seedInput}
                  onChange={(e) => setSeedInput(e.target.value)}
                  className="font-mono-sci mt-1.5 w-full border border-white/15 bg-[#020204] px-3 py-2 text-xs text-[#F1F5F9] outline-none focus:border-[#22D3EE]"
                />
              </label>

              <label className="block">
                <span className="font-mono-sci text-[10px] tracking-[0.18em] text-[#64748B] uppercase">
                  Simulation Mode
                </span>
                <select
                  value={selectedMode}
                  onChange={(e) => setSelectedMode(e.target.value as GameMode)}
                  className="font-mono-sci mt-1.5 w-full border border-white/15 bg-[#020204] px-3 py-2 text-xs text-[#F1F5F9] outline-none focus:border-[#22D3EE]"
                >
                  <option value="DISCOVERY">Discovery Mode</option>
                  <option value="SANDBOX">Sandbox Mode</option>
                  <option value="MULTIPLAYER">Multiplayer Mode</option>
                  <option value="PARADOX">Paradox Mode</option>
                  <option value="RESEARCH">Research Mode</option>
                  <option value="CREATOR">Creator Mode</option>
                </select>
              </label>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                onClick={() => {
                  beginObservation(selectedMode);
                  setModal('PAUSE');
                }}
                className="font-mono-sci cursor-pointer text-[11px] tracking-[0.18em] text-[#64748B] uppercase hover:text-[#22D3EE]"
              >
                Settings →
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
