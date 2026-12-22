import { createProperty } from './probability.js';
import { deriveSeed } from './prng.js';
import type { CausalDependency, SpatialChunk, WorldObject } from './types.js';

export interface GeneratedWorld {
  chunks: SpatialChunk[];
  objects: WorldObject[];
  dependencies: CausalDependency[];
}

function makeObject(
  partial: Omit<
    WorldObject,
    | 'observationHistory'
    | 'observers'
    | 'entropy'
    | 'stability'
    | 'anchored'
    | 'evidenceIds'
    | 'dependencies'
    | 'physicalInteractionCount'
  > & { dependencies?: string[] }
): WorldObject {
  const props = Object.values(partial.properties);
  const avgEntropy = props.length
    ? props.reduce((acc, p) => acc + p.entropy, 0) / props.length
    : 0;
  const avgStability = props.length
    ? props.reduce((acc, p) => acc + p.stability, 0) / props.length
    : 0;

  return {
    ...partial,
    observationHistory: [],
    observers: [],
    entropy: avgEntropy,
    stability: avgStability,
    anchored: false,
    evidenceIds: [],
    dependencies: partial.dependencies ?? [],
    physicalInteractionCount: 0,
  };
}

export function generateUniverseWorld(seed: string, timelineId = 'T0'): GeneratedWorld {
  const chunks: SpatialChunk[] = [
    {
      id: 'chunk_void_threshold',
      coords: { x: 0, y: 0, z: 0 },
      environment: 'VOID',
      label: '01 · THE VOID THRESHOLD',
      state: 'UNDEFINED',
      entropy: 2.0,
      stability: 0.0,
      objectIds: ['door_origin', 'monolith_echo', 'sphere_first'],
      seed: deriveSeed(seed, 'chunk_void_threshold'),
      lastObservedAt: null,
      observationCount: 0,
    },
    {
      id: 'chunk_white_lab',
      coords: { x: 0, y: 0, z: -14 },
      environment: 'WHITE_LAB',
      label: '02 · THE WHITE LABORATORY',
      state: 'PROBABILISTIC',
      entropy: 1.8,
      stability: 0.1,
      objectIds: [
        'box_closed_01',
        'chair_empty_01',
        'sphere_on_chair',
        'clock_unwatched_01',
        'mirror_a',
        'mirror_b',
        'sphere_mirror_target',
        'wall_water_01',
        'terminal_paradox_01',
        'monolith_lab_color',
      ],
      seed: deriveSeed(seed, 'chunk_white_lab'),
      lastObservedAt: null,
      observationCount: 0,
    },
    {
      id: 'chunk_corridor',
      coords: { x: 14, y: 0, z: -14 },
      environment: 'INFINITE_CORRIDOR',
      label: '03 · THE INFINITE CORRIDOR',
      state: 'PROBABILISTIC',
      entropy: 1.65,
      stability: 0.05,
      objectIds: ['door_corridor_01', 'bridge_observation_01', 'building_silhouette_01'],
      seed: deriveSeed(seed, 'chunk_corridor'),
      lastObservedAt: null,
      observationCount: 0,
    },
    {
      id: 'chunk_fracture',
      coords: { x: -14, y: 0, z: -14 },
      environment: 'FRACTURE',
      label: '04 · THE FRACTURE CHAMBER',
      state: 'UNSTABLE',
      entropy: 2.1,
      stability: 0.15,
      objectIds: ['fracture_core_01', 'sphere_dual_state', 'portal_timeline_01'],
      seed: deriveSeed(seed, 'chunk_fracture'),
      lastObservedAt: null,
      observationCount: 0,
    },
    {
      id: 'chunk_archive',
      coords: { x: 0, y: 0, z: -28 },
      environment: 'ARCHIVE',
      label: '05 · THE ARCHIVE & FINAL ROOM',
      state: 'UNDEFINED',
      entropy: 1.9,
      stability: 0.0,
      objectIds: ['book_archive_01', 'island_ocean_01', 'portal_final_room'],
      seed: deriveSeed(seed, 'chunk_archive'),
      lastObservedAt: null,
      observationCount: 0,
    },
  ];

  const objects: WorldObject[] = [
    // --- CHUNK 1: THE VOID THRESHOLD ---
    makeObject({
      id: 'door_origin',
      label: 'Threshold Doorway',
      kind: 'DOOR',
      chunkId: 'chunk_void_threshold',
      position: { x: 0, y: 1.7, z: 4.5 },
      dimensions: { x: 2.1, y: 3.4, z: 0.4 },
      timelineId,
      seed: deriveSeed(seed, 'door_origin'),
      decayEligible: true,
      minObservationDuration: 0.25,
      illuminated: true,
      properties: {
        state: createProperty('state', [
          { state: 'red_door', probability: 0.35 },
          { state: 'blue_door', probability: 0.3 },
          { state: 'empty_wall', probability: 0.2 },
          { state: 'portal', probability: 0.15 },
        ]),
        material: createProperty('material', [
          { state: 'obsidian_glass', probability: 0.45 },
          { state: 'brushed_concrete', probability: 0.35 },
          { state: 'luminous_void', probability: 0.2 },
        ]),
      },
    }),
    makeObject({
      id: 'monolith_echo',
      label: 'Echo Monolith',
      kind: 'MONOLITH',
      chunkId: 'chunk_void_threshold',
      position: { x: -3.2, y: 1.8, z: -3.2 },
      dimensions: { x: 1.1, y: 3.6, z: 1.1 },
      timelineId,
      seed: deriveSeed(seed, 'monolith_echo'),
      decayEligible: true,
      minObservationDuration: 0.2,
      illuminated: true,
      properties: {
        existence: createProperty('existence', [
          { state: 'present', probability: 0.85 },
          { state: 'absent', probability: 0.15 },
        ]),
        color: createProperty('color', [
          { state: 'white', probability: 0.45 },
          { state: 'cyan', probability: 0.35 },
          { state: 'violet', probability: 0.2 },
        ]),
        phase: createProperty('phase', [
          { state: 'solid', probability: 0.6 },
          { state: 'translucent', probability: 0.4 },
        ]),
      },
    }),
    makeObject({
      id: 'sphere_first',
      label: 'First Witness Sphere',
      kind: 'SPHERE',
      chunkId: 'chunk_void_threshold',
      position: { x: 2.8, y: 1.35, z: -3.6 },
      dimensions: { x: 1.2, y: 1.2, z: 1.2 },
      timelineId,
      seed: deriveSeed(seed, 'sphere_first'),
      decayEligible: true,
      minObservationDuration: 0.18,
      illuminated: true,
      properties: {
        color: createProperty('color', [
          { state: 'red', probability: 0.5 },
          { state: 'blue', probability: 0.5 },
        ]),
        spin: createProperty('spin', [
          { state: 'clockwise', probability: 0.5 },
          { state: 'counterclockwise', probability: 0.5 },
        ]),
      },
    }),

    // --- CHUNK 2: THE WHITE LABORATORY ---
    makeObject({
      id: 'box_closed_01',
      label: 'Experiment 01 · Closed Box',
      kind: 'BOX',
      chunkId: 'chunk_white_lab',
      position: { x: -3.0, y: 0.85, z: -11.0 },
      dimensions: { x: 1.2, y: 1.1, z: 1.2 },
      timelineId,
      seed: deriveSeed(seed, 'box_closed_01'),
      decayEligible: false,
      minObservationDuration: 0.3,
      illuminated: true,
      experimentId: 'exp_closed_box',
      soundSignature: 'metallic_hum',
      properties: {
        contents: createProperty('contents', [
          { state: 'heavy_metallic_core', probability: 0.3 },
          { state: 'hollow_glass_prism', probability: 0.25 },
          { state: 'flowing_water_vessel', probability: 0.25 },
          { state: 'empty_vacuum', probability: 0.2 },
        ]),
        seal: createProperty('seal', [
          { state: 'closed', probability: 0.99 },
          { state: 'open', probability: 0.01 },
        ], 'closed'),
      },
    }),
    makeObject({
      id: 'chair_empty_01',
      label: 'Experiment 06 · Empty Chair',
      kind: 'CHAIR',
      chunkId: 'chunk_white_lab',
      position: { x: 0.0, y: 0.65, z: -13.5 },
      dimensions: { x: 0.95, y: 1.3, z: 0.95 },
      timelineId,
      seed: deriveSeed(seed, 'chair_empty_01'),
      decayEligible: true,
      minObservationDuration: 0.2,
      illuminated: true,
      experimentId: 'exp_empty_chair',
      dependencies: ['sphere_on_chair'],
      properties: {
        existence: createProperty('existence', [
          { state: 'present', probability: 0.7 },
          { state: 'absent', probability: 0.3 },
        ]),
        count: createProperty('count', [
          { state: 'four_chairs', probability: 0.55 },
          { state: 'five_chairs', probability: 0.3 },
          { state: 'one_chair', probability: 0.15 },
        ]),
        color: createProperty('color', [
          { state: 'white', probability: 0.6 },
          { state: 'amber', probability: 0.25 },
          { state: 'slate', probability: 0.15 },
        ]),
      },
    }),
    makeObject({
      id: 'sphere_on_chair',
      label: 'Dependent Weight Sphere',
      kind: 'SPHERE',
      chunkId: 'chunk_white_lab',
      position: { x: 0.0, y: 1.48, z: -13.5 },
      dimensions: { x: 0.48, y: 0.48, z: 0.48 },
      timelineId,
      seed: deriveSeed(seed, 'sphere_on_chair'),
      decayEligible: true,
      minObservationDuration: 0.15,
      illuminated: true,
      experimentId: 'exp_empty_chair',
      properties: {
        existence: createProperty('existence', [
          { state: 'present', probability: 0.9 },
          { state: 'absent', probability: 0.1 },
        ]),
        mass: createProperty('mass', [
          { state: 'heavy', probability: 0.7 },
          { state: 'weightless', probability: 0.3 },
        ]),
      },
    }),
    makeObject({
      id: 'clock_unwatched_01',
      label: 'Experiment 04 · Unwatched Clock',
      kind: 'CLOCK',
      chunkId: 'chunk_white_lab',
      position: { x: 3.6, y: 2.0, z: -12.0 },
      dimensions: { x: 1.4, y: 1.4, z: 0.35 },
      timelineId,
      seed: deriveSeed(seed, 'clock_unwatched_01'),
      decayEligible: true,
      minObservationDuration: 0.25,
      illuminated: true,
      experimentId: 'exp_unwatched_clock',
      soundSignature: 'irregular_tick',
      properties: {
        rate: createProperty('rate', [
          { state: 'normal', probability: 0.4 },
          { state: 'accelerated', probability: 0.35 },
          { state: 'reversed', probability: 0.25 },
        ]),
        glow: createProperty('glow', [
          { state: 'cyan', probability: 0.5 },
          { state: 'amber', probability: 0.5 },
        ]),
      },
    }),
    makeObject({
      id: 'mirror_a',
      label: 'Experiment 03 · Mirror Alpha',
      kind: 'MIRROR',
      chunkId: 'chunk_white_lab',
      position: { x: -4.2, y: 1.65, z: -16.5 },
      dimensions: { x: 2.2, y: 3.0, z: 0.18 },
      timelineId,
      seed: deriveSeed(seed, 'mirror_a'),
      decayEligible: false,
      minObservationDuration: 0.2,
      illuminated: true,
      experimentId: 'exp_mirror',
      dependencies: ['sphere_mirror_target'],
      properties: {
        reflection: createProperty('reflection', [
          { state: 'active', probability: 0.85 },
          { state: 'delayed', probability: 0.15 },
        ]),
      },
    }),
    makeObject({
      id: 'mirror_b',
      label: 'Experiment 03 · Mirror Beta',
      kind: 'MIRROR',
      chunkId: 'chunk_white_lab',
      position: { x: -0.4, y: 1.65, z: -16.5 },
      dimensions: { x: 2.2, y: 3.0, z: 0.18 },
      timelineId,
      seed: deriveSeed(seed, 'mirror_b'),
      decayEligible: false,
      minObservationDuration: 0.2,
      illuminated: true,
      experimentId: 'exp_mirror',
      dependencies: ['sphere_mirror_target'],
      properties: {
        reflection: createProperty('reflection', [
          { state: 'active', probability: 0.85 },
          { state: 'inverted', probability: 0.15 },
        ]),
      },
    }),
    makeObject({
      id: 'sphere_mirror_target',
      label: 'Reflected Specimen',
      kind: 'SPHERE',
      chunkId: 'chunk_white_lab',
      position: { x: -2.3, y: 1.4, z: -16.5 },
      dimensions: { x: 0.72, y: 0.72, z: 0.72 },
      timelineId,
      seed: deriveSeed(seed, 'sphere_mirror_target'),
      decayEligible: true,
      minObservationDuration: 0.2,
      illuminated: true,
      experimentId: 'exp_mirror',
      properties: {
        existence: createProperty('existence', [
          { state: 'present', probability: 0.6 },
          { state: 'absent', probability: 0.4 },
        ]),
        color: createProperty('color', [
          { state: 'violet', probability: 0.4 },
          { state: 'cyan', probability: 0.4 },
          { state: 'white', probability: 0.2 },
        ]),
      },
    }),
    makeObject({
      id: 'wall_water_01',
      label: 'Acoustic Chamber Wall',
      kind: 'WALL_ACOUSTIC',
      chunkId: 'chunk_white_lab',
      position: { x: 5.5, y: 1.75, z: -16.0 },
      dimensions: { x: 0.6, y: 3.5, z: 3.8 },
      timelineId,
      seed: deriveSeed(seed, 'wall_water_01'),
      decayEligible: true,
      minObservationDuration: 0.3,
      illuminated: true,
      soundSignature: 'flowing_water',
      properties: {
        hiddenSource: createProperty('hiddenSource', [
          { state: 'dry_machinery', probability: 0.3 },
          { state: 'underground_stream', probability: 0.3 },
          { state: 'cooling_conduit', probability: 0.25 },
          { state: 'void_cavity', probability: 0.15 },
        ]),
        smokeSource: createProperty('smokeSource', [
          { state: 'thermal_vent', probability: 0.35 },
          { state: 'industrial_forge', probability: 0.3 },
          { state: 'cold_mist', probability: 0.35 },
        ]),
      },
    }),
    makeObject({
      id: 'terminal_paradox_01',
      label: 'Experiment 08 · Observer Paradox Terminal',
      kind: 'TERMINAL',
      chunkId: 'chunk_white_lab',
      position: { x: 2.2, y: 1.35, z: -17.5 },
      dimensions: { x: 1.4, y: 2.1, z: 0.6 },
      timelineId,
      seed: deriveSeed(seed, 'terminal_paradox_01'),
      decayEligible: false,
      minObservationDuration: 0.25,
      illuminated: true,
      experimentId: 'exp_observer_paradox',
      properties: {
        recursionState: createProperty('recursionState', [
          { state: 'observing_player', probability: 0.45 },
          { state: 'observing_self', probability: 0.35 },
          { state: 'infinite_loop', probability: 0.2 },
        ]),
      },
    }),
    makeObject({
      id: 'monolith_lab_color',
      label: 'Experiment 02 · Disappearing Room Core',
      kind: 'MONOLITH',
      chunkId: 'chunk_white_lab',
      position: { x: 0.0, y: 1.9, z: -19.5 },
      dimensions: { x: 1.5, y: 3.2, z: 1.5 },
      timelineId,
      seed: deriveSeed(seed, 'monolith_lab_color'),
      decayEligible: true,
      minObservationDuration: 0.25,
      illuminated: true,
      experimentId: 'exp_disappearing_room',
      properties: {
        configuration: createProperty('configuration', [
          { state: 'symmetric_archive', probability: 0.35 },
          { state: 'empty_gallery', probability: 0.35 },
          { state: 'inverted_columns', probability: 0.3 },
        ]),
        color: createProperty('color', [
          { state: 'white', probability: 0.5 },
          { state: 'cyan', probability: 0.25 },
          { state: 'red', probability: 0.25 },
        ]),
      },
    }),

    // --- CHUNK 3: THE INFINITE CORRIDOR ---
    makeObject({
      id: 'door_corridor_01',
      label: 'Corridor Shift Door',
      kind: 'DOOR',
      chunkId: 'chunk_corridor',
      position: { x: 12.0, y: 1.7, z: -14.0 },
      dimensions: { x: 2.0, y: 3.4, z: 0.4 },
      timelineId,
      seed: deriveSeed(seed, 'door_corridor_01'),
      decayEligible: true,
      minObservationDuration: 0.2,
      illuminated: true,
      properties: {
        destination: createProperty('destination', [
          { state: 'white_lab', probability: 0.4 },
          { state: 'mirror_dimension', probability: 0.3 },
          { state: 'witnessless_city', probability: 0.3 },
        ]),
      },
    }),
    makeObject({
      id: 'bridge_observation_01',
      label: 'Collective Observation Bridge',
      kind: 'BRIDGE',
      chunkId: 'chunk_corridor',
      position: { x: 16.0, y: 0.2, z: -14.0 },
      dimensions: { x: 6.5, y: 0.4, z: 2.4 },
      timelineId,
      seed: deriveSeed(seed, 'bridge_observation_01'),
      decayEligible: true,
      minObservationDuration: 0.2,
      illuminated: true,
      properties: {
        existence: createProperty('existence', [
          { state: 'solid_bridge', probability: 0.5 },
          { state: 'dissolved_gap', probability: 0.5 },
        ]),
      },
    }),
    makeObject({
      id: 'building_silhouette_01',
      label: 'Witnessless City Tower',
      kind: 'BUILDING',
      chunkId: 'chunk_corridor',
      position: { x: 20.0, y: 3.5, z: -20.5 },
      dimensions: { x: 3.4, y: 7.0, z: 3.4 },
      timelineId,
      seed: deriveSeed(seed, 'building_silhouette_01'),
      decayEligible: true,
      minObservationDuration: 0.25,
      illuminated: false,
      properties: {
        shape: createProperty('shape', [
          { state: 'brutalist_monolith', probability: 0.5 },
          { state: 'stepped_pyramid', probability: 0.3 },
          { state: 'hollow_frame', probability: 0.2 },
        ]),
        material: createProperty('material', [
          { state: 'concrete', probability: 0.5 },
          { state: 'basalt', probability: 0.3 },
          { state: 'glass', probability: 0.2 },
        ]),
        color: createProperty('color', [
          { state: 'slate', probability: 0.5 },
          { state: 'white', probability: 0.3 },
          { state: 'amber', probability: 0.2 },
        ]),
        inhabitants: createProperty('inhabitants', [
          { state: 'empty', probability: 0.6 },
          { state: 'echoes', probability: 0.4 },
        ]),
      },
    }),

    // --- CHUNK 4: THE FRACTURE CHAMBER ---
    makeObject({
      id: 'fracture_core_01',
      label: 'Contradiction Fracture Core',
      kind: 'FRACTURE_NODE',
      chunkId: 'chunk_fracture',
      position: { x: -14.0, y: 2.0, z: -14.0 },
      dimensions: { x: 2.2, y: 3.2, z: 2.2 },
      timelineId,
      seed: deriveSeed(seed, 'fracture_core_01'),
      decayEligible: true,
      minObservationDuration: 0.2,
      illuminated: true,
      properties: {
        harmonic: createProperty('harmonic', [
          { state: 'coherent', probability: 0.34 },
          { state: 'divergent', probability: 0.33 },
          { state: 'overlapping', probability: 0.33 },
        ]),
      },
    }),
    makeObject({
      id: 'sphere_dual_state',
      label: 'Sealed Room Sphere (Red/Blue)',
      kind: 'SPHERE',
      chunkId: 'chunk_fracture',
      position: { x: -11.5, y: 1.5, z: -12.0 },
      dimensions: { x: 1.15, y: 1.15, z: 1.15 },
      timelineId,
      seed: deriveSeed(seed, 'sphere_dual_state'),
      decayEligible: false,
      minObservationDuration: 0.15,
      illuminated: true,
      properties: {
        color: createProperty('color', [
          { state: 'red', probability: 0.5 },
          { state: 'blue', probability: 0.5 },
        ]),
      },
    }),
    makeObject({
      id: 'portal_timeline_01',
      label: 'Timeline Rift Gate',
      kind: 'PORTAL',
      chunkId: 'chunk_fracture',
      position: { x: -17.0, y: 1.9, z: -16.0 },
      dimensions: { x: 2.4, y: 3.8, z: 0.5 },
      timelineId,
      seed: deriveSeed(seed, 'portal_timeline_01'),
      decayEligible: false,
      minObservationDuration: 0.2,
      illuminated: true,
      properties: {
        destinationTimeline: createProperty('destinationTimeline', [
          { state: 'T0', probability: 0.5 },
          { state: 'T1', probability: 0.5 },
        ]),
      },
    }),

    // --- CHUNK 5: THE ARCHIVE & FINAL ROOM ---
    makeObject({
      id: 'book_archive_01',
      label: 'Archive Index Pillar',
      kind: 'BOOK_STACK',
      chunkId: 'chunk_archive',
      position: { x: -3.2, y: 1.8, z: -26.5 },
      dimensions: { x: 1.8, y: 3.6, z: 1.2 },
      timelineId,
      seed: deriveSeed(seed, 'book_archive_01'),
      decayEligible: true,
      minObservationDuration: 0.25,
      illuminated: true,
      properties: {
        edition: createProperty('edition', [
          { state: 'origin_record', probability: 0.4 },
          { state: 'branch_index', probability: 0.35 },
          { state: 'blank_pages', probability: 0.25 },
        ]),
      },
    }),
    makeObject({
      id: 'island_ocean_01',
      label: 'Ocean Possibility Beacon',
      kind: 'ISLAND',
      chunkId: 'chunk_archive',
      position: { x: 3.5, y: 1.1, z: -27.0 },
      dimensions: { x: 2.6, y: 1.8, z: 2.6 },
      timelineId,
      seed: deriveSeed(seed, 'island_ocean_01'),
      decayEligible: true,
      minObservationDuration: 0.2,
      illuminated: true,
      properties: {
        terrain: createProperty('terrain', [
          { state: 'obsidian_atoll', probability: 0.4 },
          { state: 'glass_spire', probability: 0.35 },
          { state: 'submerged_void', probability: 0.25 },
        ]),
      },
    }),
    makeObject({
      id: 'portal_final_room',
      label: 'The Final Room Threshold',
      kind: 'PORTAL',
      chunkId: 'chunk_archive',
      position: { x: 0.0, y: 2.0, z: -31.0 },
      dimensions: { x: 2.8, y: 4.0, z: 0.6 },
      timelineId,
      seed: deriveSeed(seed, 'portal_final_room'),
      decayEligible: false,
      minObservationDuration: 0.35,
      illuminated: true,
      properties: {
        threshold: createProperty('threshold', [
          { state: 'sealed', probability: 0.7 },
          { state: 'awakened', probability: 0.3 },
        ]),
      },
    }),
  ];

  const dependencies: CausalDependency[] = [
    {
      id: 'dep_chair_supports_sphere',
      sourceObjectId: 'chair_empty_01',
      targetObjectId: 'sphere_on_chair',
      kind: 'SUPPORTS',
      strength: 1,
    },
    {
      id: 'dep_mirror_a_reflects',
      sourceObjectId: 'mirror_a',
      targetObjectId: 'sphere_mirror_target',
      kind: 'MIRRORS',
      strength: 0.85,
    },
    {
      id: 'dep_mirror_b_reflects',
      sourceObjectId: 'mirror_b',
      targetObjectId: 'sphere_mirror_target',
      kind: 'MIRRORS',
      strength: 0.85,
    },
    {
      id: 'dep_archive_entangles_door',
      sourceObjectId: 'book_archive_01',
      targetObjectId: 'door_origin',
      kind: 'RECORDS',
      strength: 0.6,
    },
    {
      id: 'dep_fracture_entangles_dual',
      sourceObjectId: 'fracture_core_01',
      targetObjectId: 'sphere_dual_state',
      kind: 'ENTANGLES',
      strength: 0.95,
    },
  ];

  return { chunks, objects, dependencies };
}
