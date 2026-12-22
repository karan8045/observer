import { SeededRNG } from './prng.js';
import type { PropertyState, StateOption } from './types.js';

const EPSILON = 1e-12;

/**
 * Normalize discrete probability distribution so probabilities sum to 1.
 * Returns empty-sum flag if all options were eliminated by constraints.
 */
export function normalizeDistribution(options: StateOption[]): {
  options: StateOption[];
  valid: boolean;
  total: number;
} {
  const clamped = options.map((o) => ({
    ...o,
    probability: Number.isFinite(o.probability) && o.probability > 0 ? o.probability : 0,
  }));
  const total = clamped.reduce((acc, o) => acc + o.probability, 0);
  if (total <= EPSILON) {
    return { options: clamped, valid: false, total: 0 };
  }
  return {
    options: clamped.map((o) => ({
      ...o,
      probability: o.probability / total,
    })),
    valid: true,
    total,
  };
}

/**
 * Shannon entropy in bits: H(X) = -Σ p(x) log2(p(x))
 */
export function computeShannonEntropy(options: readonly StateOption[]): number {
  let entropy = 0;
  for (const option of options) {
    const p = option.probability;
    if (p > EPSILON) {
      entropy -= p * Math.log2(p);
    }
  }
  return Math.max(0, entropy);
}

/**
 * Bayesian update: P(A | B) = P(B | A) * P(A) / P(B)
 * Hard constraints supply likelihood 0 for incompatible states.
 */
export function bayesianUpdate(
  options: readonly StateOption[],
  likelihoods: Record<string, number>,
  hardConstraint = false
): { options: StateOption[]; valid: boolean; marginal: number } {
  const unnormalized = options.map((opt) => {
    const rawLikelihood =
      opt.state in likelihoods ? likelihoods[opt.state] : hardConstraint ? 0 : 1;
    const likelihood = Math.max(0, rawLikelihood);
    return {
      ...opt,
      priorProbability: opt.priorProbability ?? opt.probability,
      probability: opt.probability * likelihood,
    };
  });

  const normalized = normalizeDistribution(unnormalized);
  return {
    options: normalized.options,
    valid: normalized.valid,
    marginal: normalized.total,
  };
}

/**
 * Weighted random collapse using deterministic seeded RNG.
 */
export function collapseWeighted(options: readonly StateOption[], rng: SeededRNG): string {
  const norm = normalizeDistribution(options.map((o) => ({ ...o })));
  if (!norm.valid) {
    throw new Error('Cannot collapse an empty or zero-mass probability distribution');
  }
  const r = rng.next();
  let cumulative = 0;
  for (const opt of norm.options) {
    cumulative += opt.probability;
    if (r <= cumulative) return opt.state;
  }
  return norm.options[norm.options.length - 1].state;
}

/**
 * Builds a properly normalized and entropy-computed PropertyState.
 */
export function createProperty(
  name: string,
  rawOptions: Array<{ state: string; probability: number }>,
  initialObserved: string | null = null
): PropertyState {
  const norm = normalizeDistribution(
    rawOptions.map((o) => ({
      state: o.state,
      probability: o.probability,
      priorProbability: o.probability,
    }))
  );
  const options = norm.valid
    ? norm.options
    : rawOptions.map((o) => ({
        state: o.state,
        probability: 1 / Math.max(1, rawOptions.length),
        priorProbability: 1 / Math.max(1, rawOptions.length),
      }));
  const finalOptions = options.map((o) => ({
    ...o,
    priorProbability: o.probability,
  }));
  return {
    name,
    possibleStates: finalOptions,
    observedState: initialObserved,
    lastObservedAt: null,
    lastCollapsedAt: null,
    observationDuration: 0,
    stability: initialObserved ? 1 : 0,
    entropy: initialObserved ? 0 : computeShannonEntropy(finalOptions),
    anchored: false,
    recorded: false,
    observers: [],
    evidenceIds: [],
    hardConstraint: initialObserved,
  };
}

/**
 * Restores a property toward its prior distribution during reality decay.
 */
export function relaxTowardPrior(
  options: readonly StateOption[],
  blendFactor: number
): StateOption[] {
  const t = Math.max(0, Math.min(1, blendFactor));
  const blended = options.map((o) => ({
    ...o,
    probability: (1 - t) * o.probability + t * (o.priorProbability ?? 1 / options.length),
  }));
  const norm = normalizeDistribution(blended);
  return norm.valid ? norm.options : options.map((o) => ({ ...o }));
}

export function collapseDistributionToState(
  options: readonly StateOption[],
  chosenState: string
): StateOption[] {
  return options.map((o) => ({
    ...o,
    probability: o.state === chosenState ? 1 : 0,
  }));
}
