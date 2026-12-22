import type { Vec3 } from '@observer/simulation';

export type ClientMessage =
  | { type: 'JOIN_ROOM'; inviteCode: string; playerName: string; playerId?: string; lastSeq?: number }
  | { type: 'MOVE'; position: Vec3; forward: Vec3 }
  | { type: 'EYES'; open: boolean }
  | { type: 'OBSERVE'; objectId: string; propertyName?: string; forcedValue?: string; record?: boolean }
  | { type: 'INTERACT'; objectId: string; action: string }
  | { type: 'PLACE_DRONE'; position: Vec3; forward: Vec3 }
  | { type: 'SWITCH_TIMELINE'; timelineId: string }
  | { type: 'TEST_CONTRADICTION'; objectId?: string; propertyName?: string }
  | { type: 'PING' };

export function isValidVec3(v: unknown): v is Vec3 {
  if (!v || typeof v !== 'object') return false;
  const obj = v as Record<string, unknown>;
  return (
    typeof obj.x === 'number' &&
    Number.isFinite(obj.x) &&
    Math.abs(obj.x) < 1000 &&
    typeof obj.y === 'number' &&
    Number.isFinite(obj.y) &&
    Math.abs(obj.y) < 1000 &&
    typeof obj.z === 'number' &&
    Number.isFinite(obj.z) &&
    Math.abs(obj.z) < 1000
  );
}

export function parseClientMessage(raw: string): ClientMessage | null {
  try {
    const data = JSON.parse(raw) as Record<string, unknown>;
    if (!data || typeof data.type !== 'string') return null;
    if (data.type === 'MOVE' && (!isValidVec3(data.position) || !isValidVec3(data.forward))) {
      return null;
    }
    if (data.type === 'JOIN_ROOM' && (typeof data.inviteCode !== 'string' || typeof data.playerName !== 'string')) {
      return null;
    }
    return data as unknown as ClientMessage;
  } catch {
    return null;
  }
}
