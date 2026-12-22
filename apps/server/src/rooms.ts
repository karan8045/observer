import { RealityEngine } from '@observer/simulation';
import type { WebSocket } from 'ws';
import { InMemoryPersistence, type PersistenceAdapter } from './persistence.js';

export interface ConnectedClient {
  socket: WebSocket;
  playerId: string;
  playerName: string;
  roomId: string;
}

export interface UniverseRoom {
  roomId: string;
  inviteCode: string;
  engine: RealityEngine;
  clients: Map<string, ConnectedClient>;
  createdAt: number;
  lastActiveAt: number;
}

function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export class RoomManager {
  private roomsByCode = new Map<string, UniverseRoom>();
  private persistence: PersistenceAdapter;
  private tickTimer: NodeJS.Timeout | null = null;

  constructor(persistence?: PersistenceAdapter) {
    this.persistence = persistence ?? new InMemoryPersistence();
    this.createRoom('OBSERVER-PRIME-001', 'OBS001');
  }

  start(): void {
    if (this.tickTimer) return;
    this.tickTimer = setInterval(() => {
      for (const room of this.roomsByCode.values()) {
        if (room.clients.size === 0) continue;
        room.engine.step(0.5);
        this.broadcast(room, {
          type: 'SIM_SNAPSHOT',
          snapshot: room.engine.getSnapshot(),
        });
      }
    }, 500);
  }

  stop(): void {
    if (this.tickTimer) {
      clearInterval(this.tickTimer);
      this.tickTimer = null;
    }
  }

  createRoom(seed?: string, forcedCode?: string): UniverseRoom {
    const inviteCode = (forcedCode ?? generateInviteCode()).toUpperCase();
    const roomSeed = seed ?? `UNIVERSE-${inviteCode}`;
    const engine = new RealityEngine({
      universeId: `U-${inviteCode}`,
      seed: roomSeed,
      mode: 'MULTIPLAYER',
    });
    const room: UniverseRoom = {
      roomId: `room_${inviteCode}`,
      inviteCode,
      engine,
      clients: new Map(),
      createdAt: Date.now(),
      lastActiveAt: Date.now(),
    };
    this.roomsByCode.set(inviteCode, room);
    return room;
  }

  getRoomByCode(code: string): UniverseRoom | undefined {
    return this.roomsByCode.get(code.toUpperCase());
  }

  listRooms() {
    return Array.from(this.roomsByCode.values()).map((r) => ({
      roomId: r.roomId,
      inviteCode: r.inviteCode,
      seed: r.engine.seed,
      playerCount: r.clients.size,
      timelineCount: r.engine.timelineManager.getAll().length,
      observationCount: r.engine.getSnapshot().observationCount,
    }));
  }

  broadcast(room: UniverseRoom, payload: unknown, exceptPlayerId?: string): void {
    const encoded = JSON.stringify(payload);
    for (const [id, client] of room.clients.entries()) {
      if (exceptPlayerId && id === exceptPlayerId) continue;
      if (client.socket.readyState === 1) {
        client.socket.send(encoded);
      }
    }
  }

  async persistRoom(room: UniverseRoom): Promise<void> {
    await this.persistence.saveRoom(room.roomId, room.inviteCode, room.engine.exportSave());
  }
}
