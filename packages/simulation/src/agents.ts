import type { ObserverEntity, Vec3, WorldObject } from './types.js';

const PATROL_WAYPOINTS: Record<string, Vec3[]> = {
  agent_scientist: [
    { x: -3.5, y: 1.5, z: -9.5 },
    { x: 3.5, y: 1.5, z: -9.5 },
    { x: 3.5, y: 1.5, z: -15.5 },
    { x: -3.5, y: 1.5, z: -15.5 },
  ],
  agent_blind: [
    { x: -2.5, y: 1.4, z: -12.5 },
    { x: 2.0, y: 1.4, z: -12.5 },
    { x: 2.0, y: 1.4, z: -16.5 },
    { x: -2.5, y: 1.4, z: -16.5 },
  ],
  agent_bio: [
    { x: -8.5, y: 1.5, z: -14.0 },
    { x: -13.0, y: 1.5, z: -18.0 },
    { x: -9.0, y: 1.5, z: -22.0 },
  ],
};

export function createDefaultArtificialObservers(timelineId: string): ObserverEntity[] {
  return [
    {
      id: 'agent_scientist',
      name: 'AEGIS-04 Scientist',
      kind: 'AGENT',
      archetype: 'AUTONOMOUS_SCIENTIST',
      position: { x: -3.5, y: 1.5, z: -9.5 },
      forward: { x: 0.7, y: 0, z: -0.7 },
      fovDegrees: 72,
      range: 12,
      eyesOpen: true,
      timelineId,
      accuracy: 0.96,
      canSeeColor: true,
      acousticOnly: false,
      active: true,
      memoryLimit: 64,
      memory: [],
      pathHistory: [],
      waypointIndex: 0,
      color: '#22D3EE',
    },
    {
      id: 'agent_blind',
      name: 'ECHO-09 Blind Acoustic',
      kind: 'AGENT',
      archetype: 'BLIND_ACOUSTIC',
      position: { x: 2.0, y: 1.4, z: -12.5 },
      forward: { x: -1, y: 0, z: 0 },
      fovDegrees: 360,
      range: 6.5,
      eyesOpen: false,
      timelineId,
      accuracy: 0.85,
      canSeeColor: false,
      acousticOnly: true,
      active: true,
      memoryLimit: 32,
      memory: [],
      pathHistory: [],
      waypointIndex: 0,
      color: '#F59E0B',
    },
    {
      id: 'agent_cam_lab',
      name: 'OPTIC-01 Lab Camera',
      kind: 'AGENT',
      archetype: 'MECHANICAL_CAMERA',
      position: { x: 5.5, y: 3.1, z: -10.5 },
      forward: { x: -0.7, y: -0.35, z: -0.6 },
      fovDegrees: 62,
      range: 11,
      eyesOpen: true,
      timelineId,
      accuracy: 0.99,
      canSeeColor: true,
      acousticOnly: false,
      active: true,
      memoryLimit: 128,
      memory: [],
      pathHistory: [],
      color: '#F1F5F9',
    },
  ];
}

export function stepArtificialObserver(
  agent: ObserverEntity,
  dt: number,
  objects: readonly WorldObject[],
  simTime: number
): void {
  if (!agent.active || agent.archetype === 'MECHANICAL_CAMERA') return;

  const waypoints = PATROL_WAYPOINTS[agent.id];
  if (waypoints && waypoints.length > 0) {
    const idx = (agent.waypointIndex ?? 0) % waypoints.length;
    const target = waypoints[idx];
    const dx = target.x - agent.position.x;
    const dz = target.z - agent.position.z;
    const dist = Math.hypot(dx, dz);
    const speed = agent.archetype === 'AUTONOMOUS_SCIENTIST' ? 1.5 : 1.05;

    if (dist < 0.35) {
      agent.waypointIndex = (idx + 1) % waypoints.length;
    } else {
      const nx = dx / dist;
      const nz = dz / dist;
      agent.position.x += nx * speed * dt;
      agent.position.z += nz * speed * dt;
      agent.forward = { x: nx, y: -0.05, z: nz };
    }
  }

  // Scientists gently orient toward highest-entropy nearby object
  if (agent.archetype === 'AUTONOMOUS_SCIENTIST') {
    let best: WorldObject | null = null;
    let bestScore = 0;
    for (const obj of objects) {
      const d = Math.hypot(obj.position.x - agent.position.x, obj.position.z - agent.position.z);
      if (d > 0.5 && d <= agent.range) {
        const score = obj.entropy / (1 + d * 0.1);
        if (score > bestScore) {
          bestScore = score;
          best = obj;
        }
      }
    }
    if (best) {
      const dx = best.position.x - agent.position.x;
      const dy = best.position.y - agent.position.y;
      const dz = best.position.z - agent.position.z;
      const len = Math.max(1e-5, Math.hypot(dx, dy, dz));
      agent.forward = { x: dx / len, y: dy / len, z: dz / len };
    }
  }

  // Trim memory if memory-limited
  if (agent.memoryLimit && agent.memory.length > agent.memoryLimit) {
    agent.memory.splice(0, agent.memory.length - agent.memoryLimit);
  }

  // Record bounded path history
  const last = agent.pathHistory[agent.pathHistory.length - 1];
  if (!last || simTime - last.time >= 0.6) {
    agent.pathHistory.push({
      time: simTime,
      position: { ...agent.position },
      forward: { ...agent.forward },
    });
    if (agent.pathHistory.length > 80) agent.pathHistory.shift();
  }
}
