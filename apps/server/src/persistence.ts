import type { SaveDataV1 } from '@observer/simulation';

export interface PersistenceAdapter {
  saveRoom(roomId: string, inviteCode: string, data: SaveDataV1): Promise<void>;
  loadRoomByCode(inviteCode: string): Promise<SaveDataV1 | null>;
}

/**
 * Zero-config in-memory persistence adapter so multiplayer runs immediately
 * without requiring external cloud databases or paid subscriptions.
 * Swap with PostgreSQL adapter when DATABASE_URL is configured.
 */
export class InMemoryPersistence implements PersistenceAdapter {
  private byCode = new Map<string, SaveDataV1>();

  async saveRoom(_roomId: string, inviteCode: string, data: SaveDataV1): Promise<void> {
    this.byCode.set(inviteCode.toUpperCase(), data);
  }

  async loadRoomByCode(inviteCode: string): Promise<SaveDataV1 | null> {
    return this.byCode.get(inviteCode.toUpperCase()) ?? null;
  }
}
