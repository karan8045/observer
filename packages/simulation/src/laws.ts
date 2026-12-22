import { SeededRNG } from './prng.js';
import type { HiddenLaw } from './types.js';

/**
 * Generates a seeded, logically compatible set of hidden physical laws
 * for a newly created universe.
 */
export function generateHiddenLaws(seed: string): HiddenLaw[] {
  const rng = new SeededRNG(`laws:${seed}`);
  const decayGrace = rng.int(10, 22); // e.g., 17 seconds
  const decayRate = Number(rng.range(0.6, 1.45).toFixed(2));
  const mirrorFactor = Number(rng.range(0.35, 0.85).toFixed(2));
  const collectiveExp = Number(rng.range(1.25, 2.2).toFixed(2));
  const unwatchedTimeRate = Number(rng.range(0.35, 2.4).toFixed(2));
  const gravityFactor = Number(rng.range(0.05, 0.35).toFixed(2));
  const repeatBonus = Number(rng.range(0.08, 0.25).toFixed(2));
  const diffusion = Number(rng.range(0.05, 0.28).toFixed(2));

  return [
    {
      id: 'law_decay_grace',
      name: 'Persistence Interval',
      description: `Unanchored objects remain completely stable for ${decayGrace} seconds after observation ends.`,
      formulaHint: `stability(t) = 1 for t <= ${decayGrace}`,
      parameterKey: 'decayGraceSeconds',
      numericValue: decayGrace,
      discovered: false,
      confidence: 0,
      evidenceCount: 0,
    },
    {
      id: 'law_mirror_observer',
      name: 'Reflective Observation',
      description: `Mirrors act as partial observers with effectiveness ${mirrorFactor}.`,
      formulaHint: `mirror_power = ${mirrorFactor}`,
      parameterKey: 'mirrorObserverFactor',
      numericValue: mirrorFactor,
      discovered: false,
      confidence: 0,
      evidenceCount: 0,
    },
    {
      id: 'law_collective_stability',
      name: 'Collective Stabilization',
      description: `Multiple simultaneous observers stabilize matter with exponent ${collectiveExp}.`,
      formulaHint: `stability_gain = observers^${collectiveExp}`,
      parameterKey: 'collectiveExponent',
      numericValue: collectiveExp,
      discovered: false,
      confidence: 0,
      evidenceCount: 0,
    },
    {
      id: 'law_recording_anchor',
      name: 'Archival Permanence',
      description: 'Recorded photographs and instruments lock measured properties against natural decay.',
      formulaHint: 'recorded == 1 => decay = 0',
      parameterKey: 'recordingAnchorsProperties',
      numericValue: 1,
      booleanValue: true,
      discovered: false,
      confidence: 0,
      evidenceCount: 0,
    },
    {
      id: 'law_sound_partial',
      name: 'Acoustic Partiality',
      description: 'Blind acoustic observation resolves existence and position, while leaving color probabilistic.',
      formulaHint: 'acoustic => H(existence)=0, H(color)>0',
      parameterKey: 'soundFixesExistenceOnly',
      numericValue: 1,
      booleanValue: true,
      discovered: false,
      confidence: 0,
      evidenceCount: 0,
    },
    {
      id: 'law_unwatched_clock',
      name: 'Temporal Asymmetry',
      description: `Time flows at ${unwatchedTimeRate}× ordinary rate inside unobserved regions.`,
      formulaHint: `dt_unwatched = ${unwatchedTimeRate} * dt`,
      parameterKey: 'unwatchedTimeRate',
      numericValue: unwatchedTimeRate,
      discovered: false,
      confidence: 0,
      evidenceCount: 0,
    },
    {
      id: 'law_observation_gravity',
      name: 'Observer-Weighted Gravity',
      description: `Effective local gravity scales subtly with observation density (coefficient ${gravityFactor}).`,
      formulaHint: `g_eff = g0 * (1 + ${gravityFactor} * density)`,
      parameterKey: 'observationGravityFactor',
      numericValue: gravityFactor,
      discovered: false,
      confidence: 0,
      evidenceCount: 0,
    },
    {
      id: 'law_repeat_measure',
      name: 'Zeno Reinforcement',
      description: `Repeated measurements increase an object's decay resistance by +${repeatBonus} per scan.`,
      formulaHint: `resistance = 1 + ${repeatBonus} * scans`,
      parameterKey: 'repeatMeasureStabilityBonus',
      numericValue: repeatBonus,
      discovered: false,
      confidence: 0,
      evidenceCount: 0,
    },
    {
      id: 'law_support_invariant',
      name: 'Structural Dependency Lock',
      description: 'Structures cannot collapse or change state while physically supporting another observed object.',
      formulaHint: 'supports_active == 1 => immutable',
      parameterKey: 'supportPreventsDecay',
      numericValue: 1,
      booleanValue: true,
      discovered: false,
      confidence: 0,
      evidenceCount: 0,
    },
    {
      id: 'law_uncertainty_diffusion',
      name: 'Entropy Diffusion',
      description: `High uncertainty bleeds into adjacent unanchored chunks at rate ${diffusion}.`,
      formulaHint: `dH/dt = ${diffusion} * (H_neighbor - H_local)`,
      parameterKey: 'uncertaintyDiffusion',
      numericValue: diffusion,
      discovered: false,
      confidence: 0,
      evidenceCount: 0,
    },
    {
      id: 'law_decay_multiplier',
      name: 'Decay Velocity',
      description: `Unobserved properties lose stability at ${decayRate}× baseline decay speed.`,
      formulaHint: `rate = ${decayRate} * base`,
      parameterKey: 'decayRateMultiplier',
      numericValue: decayRate,
      discovered: false,
      confidence: 0,
      evidenceCount: 0,
    },
  ];
}

export function getLawNumeric(laws: readonly HiddenLaw[], key: HiddenLaw['parameterKey'], fallback: number): number {
  const law = laws.find((l) => l.parameterKey === key);
  return law ? law.numericValue : fallback;
}

export function getLawBoolean(laws: readonly HiddenLaw[], key: HiddenLaw['parameterKey'], fallback: boolean): boolean {
  const law = laws.find((l) => l.parameterKey === key);
  return law?.booleanValue ?? fallback;
}
