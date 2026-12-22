import type { ExperimentState } from './types.js';

export function createInitialExperiments(): ExperimentState[] {
  return [
    {
      id: 'exp_closed_box',
      number: '01',
      title: 'The Closed Box',
      description:
        'A sealed box holds an unresolved object. Shake, weigh, listen, photograph, or open it to observe Bayesian probability collapse.',
      status: 'PENDING',
      objectIds: ['box_closed_01'],
      actionsPerformed: [],
      measurements: [],
      findings: null,
    },
    {
      id: 'exp_disappearing_room',
      number: '02',
      title: 'The Disappearing Room',
      description:
        'The core configuration shifts when unobserved. Discover whether anchoring or recording evidence preserves its state.',
      status: 'PENDING',
      objectIds: ['monolith_lab_color'],
      actionsPerformed: [],
      measurements: [],
      findings: null,
    },
    {
      id: 'exp_mirror',
      number: '03',
      title: 'The Mirror',
      description:
        'Two facing mirrors observe a specimen via bounded indirect reflection recursion. Test if reflections prevent decay.',
      status: 'PENDING',
      objectIds: ['mirror_a', 'mirror_b', 'sphere_mirror_target'],
      actionsPerformed: [],
      measurements: [],
      findings: null,
    },
    {
      id: 'exp_unwatched_clock',
      number: '04',
      title: 'The Unwatched Clock',
      description:
        'Compare observed clock progression against elapsed simulation time while your eyes are closed (hold B).',
      status: 'PENDING',
      objectIds: ['clock_unwatched_01'],
      actionsPerformed: [],
      measurements: [],
      findings: null,
    },
    {
      id: 'exp_blind_observer',
      number: '05',
      title: 'The Blind Observer',
      description:
        'ECHO-09 navigates solely via sound. Verify that acoustic observation collapses existence while leaving color uncertain.',
      status: 'PENDING',
      objectIds: ['wall_water_01', 'monolith_lab_color'],
      actionsPerformed: [],
      measurements: [],
      findings: null,
    },
    {
      id: 'exp_empty_chair',
      number: '06',
      title: 'The Empty Chair',
      description:
        'The chair decays when unwatched unless it is physically supporting an observed dependent weight sphere.',
      status: 'PENDING',
      objectIds: ['chair_empty_01', 'sphere_on_chair'],
      actionsPerformed: [],
      measurements: [],
      findings: null,
    },
    {
      id: 'exp_last_observer',
      number: '07',
      title: 'The Last Observer',
      description:
        'Deploy an automated Observer Drone, then close your eyes (B) and confirm what remained stable without human sight.',
      status: 'PENDING',
      objectIds: ['door_origin', 'monolith_echo'],
      actionsPerformed: [],
      measurements: [],
      findings: null,
    },
    {
      id: 'exp_observer_paradox',
      number: '08',
      title: 'The Observer Paradox',
      description:
        'Inspect the terminal reflecting your own recorded history and evaluate whether the self-observation chain terminates.',
      status: 'PENDING',
      objectIds: ['terminal_paradox_01'],
      actionsPerformed: [],
      measurements: [],
      findings: null,
    },
  ];
}
