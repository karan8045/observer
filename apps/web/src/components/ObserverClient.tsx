'use client';

import dynamic from 'next/dynamic';
import { HudOverlay } from './HudOverlay';
import { OpeningSequence } from './OpeningSequence';
import { ScientificModals } from './ScientificModals';

const ObserverScene = dynamic(
  () => import('@/scene/ObserverScene').then((m) => m.ObserverScene),
  {
    ssr: false,
    loading: () => (
      <div className="fixed inset-0 bg-[#020204]" />
    ),
  }
);

export function ObserverClient() {
  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#020204]">
      <ObserverScene />
      <OpeningSequence />
      <HudOverlay />
      <ScientificModals />
    </main>
  );
}
