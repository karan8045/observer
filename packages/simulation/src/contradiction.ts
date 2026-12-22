import type { ContradictionEvent, PropertyState } from './types.js';

export interface ContradictionCheckInput {
  id: string;
  timestamp: number;
  timelineId: string;
  objectId: string;
  property: PropertyState;
  incomingValue: string;
  incomingObserverId: string;
  authoritative: boolean;
  signatureValid: boolean;
  physicalTransformationOccurred: boolean;
}

export interface ContradictionResolution {
  contradiction: ContradictionEvent | null;
  shouldFracture: boolean;
  shouldReject: boolean;
  reconciled: boolean;
  acceptedValue: string | null;
}

/**
 * Authoritative contradiction detection & reconciliation pipeline:
 * 1. Verify validity / signature of incoming event.
 * 2. Reject invalid or spoofed observations without creating false fractures.
 * 3. If no existing hard value conflicts, accept cleanly.
 * 4. If a legitimate physical transformation occurred, reconcile.
 * 5. Otherwise, if both observations are authoritative and incompatible,
 *    trigger a timeline fracture.
 */
export function evaluateContradiction(input: ContradictionCheckInput): ContradictionResolution {
  const {
    id,
    timestamp,
    timelineId,
    objectId,
    property,
    incomingValue,
    incomingObserverId,
    authoritative,
    signatureValid,
    physicalTransformationOccurred,
  } = input;

  // Step 1 & 2: Reject invalid / corrupted / unauthorized client reports
  if (!signatureValid || !incomingValue || !incomingObserverId) {
    return {
      contradiction: {
        id,
        timestamp,
        timelineId,
        objectId,
        propertyName: property.name,
        existingValue: property.observedState ?? 'UNOBSERVED',
        existingObserverId: property.observers[0] ?? 'UNKNOWN',
        incomingValue,
        incomingObserverId,
        outcome: 'REJECTED_INVALID',
        reason: 'Invalid observation signature or malformed payload rejected before mutating reality.',
      },
      shouldFracture: false,
      shouldReject: true,
      reconciled: false,
      acceptedValue: null,
    };
  }

  // Verify incoming value belongs to possible state domain
  const validDomain = property.possibleStates.some((opt) => opt.state === incomingValue);
  if (!validDomain) {
    return {
      contradiction: {
        id,
        timestamp,
        timelineId,
        objectId,
        propertyName: property.name,
        existingValue: property.observedState ?? 'UNOBSERVED',
        existingObserverId: property.observers[0] ?? 'UNKNOWN',
        incomingValue,
        incomingObserverId,
        outcome: 'REJECTED_INVALID',
        reason: `State "${incomingValue}" is outside the valid domain of ${objectId}.${property.name}.`,
      },
      shouldFracture: false,
      shouldReject: true,
      reconciled: false,
      acceptedValue: null,
    };
  }

  const established = property.observedState ?? property.hardConstraint;

  // Compatible or newly collapsed
  if (!established || established === incomingValue) {
    return {
      contradiction: null,
      shouldFracture: false,
      shouldReject: false,
      reconciled: false,
      acceptedValue: incomingValue,
    };
  }

  // Non-authoritative mismatch -> reconcile to existing authoritative reality
  if (!authoritative) {
    return {
      contradiction: {
        id,
        timestamp,
        timelineId,
        objectId,
        propertyName: property.name,
        existingValue: established,
        existingObserverId: property.observers[0] ?? 'SYSTEM',
        incomingValue,
        incomingObserverId,
        outcome: 'REJECTED_INVALID',
        reason: 'Non-authoritative client observation conflicted with established reality.',
      },
      shouldFracture: false,
      shouldReject: true,
      reconciled: false,
      acceptedValue: established,
    };
  }

  // Step 3 & 4: Physical transformation reconciles history
  if (physicalTransformationOccurred || (!property.anchored && !property.recorded && property.stability < 0.25)) {
    return {
      contradiction: {
        id,
        timestamp,
        timelineId,
        objectId,
        propertyName: property.name,
        existingValue: established,
        existingObserverId: property.observers[0] ?? 'SYSTEM',
        incomingValue,
        incomingObserverId,
        outcome: 'RECONCILED',
        reason: 'State transition reconciled due to low stability or verified physical transformation.',
      },
      shouldFracture: false,
      shouldReject: false,
      reconciled: true,
      acceptedValue: incomingValue,
    };
  }

  // Step 5: True incompatible authoritative contradiction -> TIMELINE FRACTURE
  return {
    contradiction: {
      id,
      timestamp,
      timelineId,
      objectId,
      propertyName: property.name,
      existingValue: established,
      existingObserverId: property.observers[0] ?? 'SYSTEM',
      incomingValue,
      incomingObserverId,
      outcome: 'TIMELINE_FRACTURE',
      reason: `Two incompatible authoritative observations recorded for ${objectId}.${property.name}: "${established}" vs "${incomingValue}".`,
    },
    shouldFracture: true,
    shouldReject: false,
    reconciled: false,
    acceptedValue: incomingValue,
  };
}
