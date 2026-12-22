import { bayesianUpdate, computeShannonEntropy } from './probability.js';
import type { CausalDependency, Constraint, PropertyState, WorldObject } from './types.js';

export interface ConstraintEvaluationResult {
  satisfied: boolean;
  violatedConstraintIds: string[];
  entropyAfter: number;
}

/**
 * Applies a hard or soft constraint to a single property.
 * Hard constraints eliminate disallowed states and trigger contradiction if mass reaches 0.
 */
export function applyConstraintToProperty(
  property: PropertyState,
  constraint: Constraint
): ConstraintEvaluationResult {
  if (!constraint.active) {
    return {
      satisfied: true,
      violatedConstraintIds: [],
      entropyAfter: property.entropy,
    };
  }

  if (constraint.kind === 'HARD' && constraint.allowedStates) {
    const allowedSet = new Set(constraint.allowedStates);
    if (property.observedState && !allowedSet.has(property.observedState)) {
      return {
        satisfied: false,
        violatedConstraintIds: [constraint.id],
        entropyAfter: property.entropy,
      };
    }

    const likelihoods: Record<string, number> = {};
    for (const opt of property.possibleStates) {
      likelihoods[opt.state] = allowedSet.has(opt.state) ? 1 : 0;
    }

    const updated = bayesianUpdate(property.possibleStates, likelihoods, true);
    if (!updated.valid) {
      return {
        satisfied: false,
        violatedConstraintIds: [constraint.id],
        entropyAfter: property.entropy,
      };
    }

    property.possibleStates = updated.options;
    property.entropy = property.observedState ? 0 : computeShannonEntropy(property.possibleStates);
    if (constraint.allowedStates.length === 1) {
      property.hardConstraint = constraint.allowedStates[0];
    }
    return {
      satisfied: true,
      violatedConstraintIds: [],
      entropyAfter: property.entropy,
    };
  }

  if (constraint.kind === 'SOFT' && constraint.likelihoods) {
    const updated = bayesianUpdate(property.possibleStates, constraint.likelihoods, false);
    if (updated.valid) {
      property.possibleStates = updated.options;
      property.entropy = property.observedState ? 0 : computeShannonEntropy(property.possibleStates);
    }
    return {
      satisfied: true,
      violatedConstraintIds: [],
      entropyAfter: property.entropy,
    };
  }

  return {
    satisfied: true,
    violatedConstraintIds: [],
    entropyAfter: property.entropy,
  };
}

/**
 * Checks whether an object is physically locked by causal dependencies
 * (for example, a chair supporting an object placed on it).
 */
export function hasSupportingDependency(
  objectId: string,
  dependencies: readonly CausalDependency[],
  objects: ReadonlyMap<string, WorldObject>
): boolean {
  for (const dep of dependencies) {
    if (dep.sourceObjectId === objectId && dep.kind === 'SUPPORTS') {
      const supported = objects.get(dep.targetObjectId);
      if (supported && supported.stability > 0.25) {
        return true;
      }
    }
    if (dep.targetObjectId === objectId && dep.kind === 'RECORDS') {
      return true;
    }
  }
  return false;
}

export function getLinkedObjectIds(
  objectId: string,
  dependencies: readonly CausalDependency[]
): string[] {
  const result = new Set<string>();
  for (const dep of dependencies) {
    if (dep.sourceObjectId === objectId) result.add(dep.targetObjectId);
    if (dep.targetObjectId === objectId) result.add(dep.sourceObjectId);
  }
  return Array.from(result);
}
