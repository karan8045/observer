import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeShannonEntropy,
  evaluateSafeFormula,
  normalizeDistribution,
  RealityEngine,
} from './index.js';

test('1. Unobserved objects retain unresolved properties', () => {
  const engine = new RealityEngine({ seed: 'TEST-1' });
  const door = engine.objects.get('door_origin')!;
  assert.equal(door.properties.state.observedState, null);
  assert.ok(door.properties.state.entropy > 1.0);
});

test('2. Direct observation collapses eligible properties', () => {
  const engine = new RealityEngine({ seed: 'TEST-2' });
  const res = engine.observe({
    observerId: 'player_local',
    objectId: 'sphere_first',
    type: 'DIRECT',
    distance: 3,
    inFov: true,
    occluded: false,
    illuminated: true,
    duration: 0.5,
  });
  assert.equal(res.accepted, true);
  assert.ok(engine.objects.get('sphere_first')!.properties.color.observedState !== null);
  assert.equal(engine.objects.get('sphere_first')!.properties.color.entropy, 0);
});

test('3. Occluded objects are not directly observed', () => {
  const engine = new RealityEngine({ seed: 'TEST-3' });
  const res = engine.observe({
    observerId: 'player_local',
    objectId: 'monolith_echo',
    type: 'DIRECT',
    distance: 3,
    inFov: true,
    occluded: true,
    illuminated: true,
    duration: 1.0,
  });
  assert.equal(res.accepted, false);
  assert.equal(engine.objects.get('monolith_echo')!.properties.color.observedState, null);
});

test('4. Partial observation preserves unrelated uncertainty', () => {
  const engine = new RealityEngine({ seed: 'TEST-4' });
  engine.observe({
    observerId: 'player_local',
    objectId: 'building_silhouette_01',
    type: 'PARTIAL',
    properties: ['shape'],
    distance: 10,
    inFov: true,
    occluded: false,
    illuminated: false,
    duration: 0.5,
  });
  const b = engine.objects.get('building_silhouette_01')!;
  assert.ok(b.properties.shape.observedState !== null);
  assert.equal(b.properties.color.observedState, null);
  assert.equal(b.properties.inhabitants.observedState, null);
});

test('5. Probability distributions remain normalized', () => {
  const res = normalizeDistribution([
    { state: 'a', probability: 2 },
    { state: 'b', probability: 3 },
    { state: 'c', probability: 5 },
  ]);
  assert.equal(res.valid, true);
  const sum = res.options.reduce((a, b) => a + b.probability, 0);
  assert.ok(Math.abs(sum - 1) < 1e-9);
});

test('6. Entropy calculations are correct (Shannon bits)', () => {
  const hUniform4 = computeShannonEntropy([
    { state: '1', probability: 0.25 },
    { state: '2', probability: 0.25 },
    { state: '3', probability: 0.25 },
    { state: '4', probability: 0.25 },
  ]);
  assert.ok(Math.abs(hUniform4 - 2.0) < 1e-9);
  const hDet = computeShannonEntropy([{ state: '1', probability: 1 }]);
  assert.equal(hDet, 0);
});

test('7. Recorded evidence prevents unauthorized decay', () => {
  const engine = new RealityEngine({ seed: 'TEST-7', decayConfig: { stableSeconds: 1, driftSeconds: 2, regenerateSeconds: 3, baseRate: 1 } });
  engine.recordEvidence('monolith_echo', 'player_local', 'PHOTOGRAPH');
  const recordedState = engine.objects.get('monolith_echo')!.properties.color.observedState;
  engine.setEyesOpen('player_local', false);
  for (let i = 0; i < 10; i++) engine.step(2, { runAutoObservation: false });
  assert.equal(engine.objects.get('monolith_echo')!.properties.color.observedState, recordedState);
});

test('8. Physical dependencies remain consistent (Empty Chair supporting weight)', () => {
  const engine = new RealityEngine({ seed: 'TEST-8', decayConfig: { stableSeconds: 1, driftSeconds: 2, regenerateSeconds: 3, baseRate: 1 } });
  engine.observe({
    observerId: 'player_local',
    objectId: 'chair_empty_01',
    type: 'INSTRUMENTAL',
    distance: 2,
    inFov: true,
    occluded: false,
    illuminated: true,
    duration: 1,
  });
  engine.interact('chair_empty_01', 'place_weight');
  const initialChair = engine.objects.get('chair_empty_01')!.properties.count.observedState;
  for (let i = 0; i < 10; i++) engine.step(2, { runAutoObservation: false });
  assert.equal(engine.objects.get('chair_empty_01')!.properties.count.observedState, initialChair);
});

test('9. Two observers see compatible shared properties', () => {
  const engine = new RealityEngine({ seed: 'TEST-9' });
  engine.observe({
    observerId: 'player_local',
    objectId: 'sphere_dual_state',
    type: 'DIRECT',
    properties: ['color'],
    forcedState: { color: 'red' },
    distance: 2,
    inFov: true,
    occluded: false,
    illuminated: true,
    duration: 0.5,
  });
  const second = engine.observe({
    observerId: 'agent_scientist',
    objectId: 'sphere_dual_state',
    type: 'DIRECT',
    properties: ['color'],
    forcedState: { color: 'red' },
    distance: 2,
    inFov: true,
    occluded: false,
    illuminated: true,
    duration: 0.5,
  });
  assert.equal(second.accepted, true);
  assert.equal(second.contradiction, undefined);
  assert.equal(engine.timelineManager.getAll().length, 1);
});

test('10. Incompatible authoritative constraints create timeline branches', () => {
  const engine = new RealityEngine({ seed: 'TEST-10' });
  const ctr = engine.triggerContradictionScenario('sphere_dual_state', 'color');
  assert.ok(ctr !== null);
  assert.equal(ctr.outcome, 'TIMELINE_FRACTURE');
  assert.ok(ctr.spawnedTimelineId);
  assert.equal(engine.timelineManager.getAll().length, 2);
});

test('11. Invalid client events cannot create false contradictions', () => {
  const engine = new RealityEngine({ seed: 'TEST-11' });
  engine.observe({
    observerId: 'player_local',
    objectId: 'sphere_dual_state',
    type: 'RECORDED',
    properties: ['color'],
    forcedState: { color: 'red' },
    distance: 1,
    inFov: true,
    occluded: false,
    illuminated: true,
    duration: 0.5,
  });
  const spoof = engine.observe({
    observerId: 'agent_scientist',
    objectId: 'sphere_dual_state',
    type: 'RECORDED',
    properties: ['color'],
    forcedState: { color: 'blue' },
    distance: 1,
    inFov: true,
    occluded: false,
    illuminated: true,
    duration: 0.5,
    signatureValid: false,
  });
  assert.equal(spoof.accepted, false);
  assert.equal(engine.timelineManager.getAll().length, 1);
});

test('12. Timeline branches preserve independent histories', () => {
  const engine = new RealityEngine({ seed: 'TEST-12' });
  const ctr = engine.triggerContradictionScenario('sphere_dual_state', 'color')!;
  const t0Color = engine.objects.get('sphere_dual_state')!.properties.color.observedState;
  engine.switchTimeline(ctr.spawnedTimelineId!);
  const t1Color = engine.objects.get('sphere_dual_state')!.properties.color.observedState;
  assert.notEqual(t0Color, t1Color);
  engine.switchTimeline('T0');
  assert.equal(engine.objects.get('sphere_dual_state')!.properties.color.observedState, t0Color);
});

test('13. Compatible histories merge safely; incompatible merges are blocked', () => {
  const engine = new RealityEngine({ seed: 'TEST-13' });
  const ctr = engine.triggerContradictionScenario('sphere_dual_state', 'color')!;
  const blocked = engine.mergeTimelines(ctr.spawnedTimelineId!, 'T0');
  assert.equal(blocked.success, false);
  assert.ok(blocked.conflicts.length > 0);

  const compatibleBranch = engine.timelineManager.createBranch({
    parentId: 'T0',
    createdAt: 1,
    branchingEventId: 'compat_1',
    divergenceReason: 'Additional non-conflicting measurement',
    initialDiff: {
      objectId: 'door_corridor_01',
      propertyName: 'destination',
      observedState: 'white_lab',
      anchored: false,
      stability: 0.8,
      hardConstraint: 'white_lab',
    },
  });
  const ok = engine.mergeTimelines(compatibleBranch.id, 'T0');
  assert.equal(ok.success, true);
});

test('14. Universe states survive save and reload', () => {
  const engine = new RealityEngine({ seed: 'TEST-14' });
  engine.recordEvidence('door_origin', 'player_local', 'PHOTOGRAPH');
  const expected = engine.objects.get('door_origin')!.properties.state.observedState;
  const save = engine.exportSave();
  const reloaded = RealityEngine.fromSave(save);
  assert.equal(reloaded.objects.get('door_origin')!.properties.state.observedState, expected);
});

test('15. Identical seeds and event histories reproduce identical results', () => {
  const a = new RealityEngine({ seed: 'REPRODUCIBLE-99' });
  const b = new RealityEngine({ seed: 'REPRODUCIBLE-99' });
  a.observe({
    observerId: 'player_local',
    objectId: 'door_origin',
    type: 'DIRECT',
    distance: 4,
    inFov: true,
    occluded: false,
    illuminated: true,
    duration: 1,
  });
  b.observe({
    observerId: 'player_local',
    objectId: 'door_origin',
    type: 'DIRECT',
    distance: 4,
    inFov: true,
    occluded: false,
    illuminated: true,
    duration: 1,
  });
  assert.equal(
    a.objects.get('door_origin')!.properties.state.observedState,
    b.objects.get('door_origin')!.properties.state.observedState
  );
  assert.deepEqual(
    a.laws.map((l) => l.numericValue),
    b.laws.map((l) => l.numericValue)
  );
});

test('16. Artificial observers affect reality correctly', () => {
  const engine = new RealityEngine({ seed: 'TEST-16' });
  engine.setEyesOpen('player_local', false);
  for (let i = 0; i < 8; i++) engine.step(0.5);
  const snap = engine.getSnapshot();
  assert.ok(snap.observationCount >= 1);
});

test('17. Closing player eyes activates appropriate decay on unanchored objects', () => {
  const engine = new RealityEngine({
    seed: 'TEST-17',
    decayConfig: { stableSeconds: 1, driftSeconds: 2, regenerateSeconds: 4, baseRate: 0.6 },
  });
  engine.observe({
    observerId: 'player_local',
    objectId: 'monolith_echo',
    type: 'INSTRUMENTAL',
    distance: 2,
    inFov: true,
    occluded: false,
    illuminated: true,
    duration: 1,
  });
  assert.ok(engine.objects.get('monolith_echo')!.properties.color.observedState !== null);
  engine.setEyesOpen('player_local', false);
  for (let i = 0; i < 12; i++) engine.step(1, { runAutoObservation: false });
  assert.equal(engine.objects.get('monolith_echo')!.properties.color.observedState, null);
});

test('18. Drone deployment persists coverage even when player closes eyes', () => {
  const engine = new RealityEngine({ seed: 'TEST-18' });
  engine.deployDrone({ x: 0, y: 1.6, z: 2.0 }, { x: 0, y: 0, z: 1 });
  engine.setEyesOpen('player_local', false);
  for (let i = 0; i < 6; i++) engine.step(0.4);
  assert.ok(engine.objects.get('door_origin')!.observers.some((id) => id.startsWith('drone_')));
});

test('19. Experiments generate measurable Bayesian & observational results', () => {
  const engine = new RealityEngine({ seed: 'TEST-19' });
  const hBefore = engine.objects.get('box_closed_01')!.properties.contents.entropy;
  engine.interact('box_closed_01', 'weigh');
  const hAfter = engine.objects.get('box_closed_01')!.properties.contents.entropy;
  assert.ok(hAfter < hBefore);
  engine.interact('box_closed_01', 'open');
  const exp = engine.experiments.find((e) => e.id === 'exp_closed_box')!;
  assert.equal(exp.status, 'COMPLETED');
});

test('20. Hidden laws can be discovered and safe formula parser rejects unsafe code', () => {
  const engine = new RealityEngine({ seed: 'TEST-20' });
  engine.recordEvidence('door_origin', 'player_local', 'PHOTOGRAPH');
  engine.recordEvidence('monolith_echo', 'player_local', 'PHOTOGRAPH');
  engine.recordEvidence('sphere_first', 'player_local', 'PHOTOGRAPH');
  assert.ok(engine.laws.some((l) => l.discovered));

  const valid = evaluateSafeFormula('log2(4) + sqrt(9) * 2', {});
  assert.equal(valid.valid, true);
  assert.equal(valid.value, 8);

  const unsafe = evaluateSafeFormula('process.exit(1)', {});
  assert.equal(unsafe.valid, false);
});
