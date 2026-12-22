# Simulation Rules

## Chunk States
- `UNDEFINED`: No active geometry generated beyond seed metadata.
- `PROBABILISTIC`: Multiple states coexist with normalized probabilities.
- `OBSERVED`: Properties collapsed via direct, indirect, instrumental, or collective observation.
- `ANCHORED`: Protected by recorded evidence, Reality Anchor, or supporting physical dependency.
- `UNSTABLE`: Under active decay or soft-constraint tension.
- `FRACTURED`: Split across multiple timelines after an unresolvable contradiction.

## Observation Types
1. `DIRECT`: In camera FOV, within range, illuminated, unoccluded, held for minimum duration.
2. `INDIRECT`: Seen via mirror, reflection, or secondary camera.
3. `INSTRUMENTAL`: Measured by scanner, entropy meter, scale, or acoustic sensor.
4. `RECORDED`: Persisted via Observation Camera or `R` record action (creates immutable evidence).
5. `COLLECTIVE`: Simultaneously observed by multiple observers.
6. `PARTIAL`: Collapses only a subset of properties (e.g., silhouette `shape` without `color`).

## Contradiction Resolution Pipeline
1. Verify event signature, observer authorization, timeline membership, and simulation timestamp.
2. Reject invalid, malformed, or spoofed client events.
3. Check whether an intervening physical transformation explains the difference.
4. Attempt constraint reconciliation against soft constraints.
5. If two authoritative hard constraints remain incompatible, create a new timeline branch via copy-on-write state diff and emit `CONTRADICTION_DETECTED`.
