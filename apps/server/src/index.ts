import cors from '@fastify/cors';
import websocket from '@fastify/websocket';
import Fastify from 'fastify';
import { parseClientMessage } from './protocol.js';
import { RoomManager, type UniverseRoom } from './rooms.js';

const PORT = Number(process.env.PORT ?? 4000);
const HOST = process.env.HOST ?? '0.0.0.0';

async function main() {
  const fastify = Fastify({ logger: true });
  await fastify.register(cors, { origin: true });
  await fastify.register(websocket);

  const roomManager = new RoomManager();
  roomManager.start();

  fastify.get('/health', async () => ({
    status: 'ok',
    service: 'observer-authoritative-server',
    uptime: process.uptime(),
    rooms: roomManager.listRooms(),
  }));

  fastify.get('/rooms', async () => ({
    rooms: roomManager.listRooms(),
  }));

  fastify.post<{ Body: { seed?: string } }>('/rooms', async (req) => {
    const room = roomManager.createRoom(req.body?.seed);
    return {
      roomId: room.roomId,
      inviteCode: room.inviteCode,
      seed: room.engine.seed,
    };
  });

  fastify.get<{ Params: { code: string } }>('/rooms/:code', async (req, reply) => {
    const room = roomManager.getRoomByCode(req.params.code);
    if (!room) {
      return reply.code(404).send({ error: 'Room not found' });
    }
    return {
      roomId: room.roomId,
      inviteCode: room.inviteCode,
      seed: room.engine.seed,
      playerCount: room.clients.size,
      snapshot: room.engine.getSnapshot(),
    };
  });

  fastify.get('/ws', { websocket: true }, (socket) => {
    let activeRoom: UniverseRoom | null = null;
    let playerId: string | null = null;

    socket.on('message', async (buffer: Buffer) => {
      const msg = parseClientMessage(buffer.toString());
      if (!msg) {
        socket.send(JSON.stringify({ type: 'ERROR', error: 'Malformed message rejected.' }));
        return;
      }

      if (msg.type === 'PING') {
        socket.send(JSON.stringify({ type: 'PONG', timestamp: Date.now() }));
        return;
      }

      if (msg.type === 'JOIN_ROOM') {
        const room =
          roomManager.getRoomByCode(msg.inviteCode) ??
          roomManager.createRoom(`UNIVERSE-${msg.inviteCode.toUpperCase()}`, msg.inviteCode);
        activeRoom = room;
        playerId = msg.playerId ?? `p_${Math.random().toString(36).slice(2, 8)}`;

        room.clients.set(playerId, {
          socket,
          playerId,
          playerName: msg.playerName.slice(0, 24),
          roomId: room.roomId,
        });

        // Register observer in the authoritative simulation engine
        if (!room.engine.observers.has(playerId)) {
          room.engine.addObserver({
            id: playerId,
            name: msg.playerName.slice(0, 24),
            kind: 'REMOTE_PLAYER',
            position: { x: 0, y: 1.65, z: -2 },
            forward: { x: 0, y: 0, z: -1 },
            fovDegrees: 78,
            range: 20,
            eyesOpen: true,
            timelineId: room.engine.activeTimelineId,
            accuracy: 1,
            canSeeColor: true,
            acousticOnly: false,
            active: true,
            memory: [],
            pathHistory: [],
            color: '#8B5CF6',
          });
        }

        socket.send(
          JSON.stringify({
            type: 'ROOM_STATE',
            inviteCode: room.inviteCode,
            roomId: room.roomId,
            playerId,
            snapshot: room.engine.getSnapshot(),
          })
        );

        roomManager.broadcast(
          room,
          {
            type: 'PLAYER_JOINED',
            playerId,
            playerName: msg.playerName.slice(0, 24),
          },
          playerId
        );
        return;
      }

      if (!activeRoom || !playerId) {
        socket.send(JSON.stringify({ type: 'ERROR', error: 'Join a room first.' }));
        return;
      }

      activeRoom.lastActiveAt = Date.now();

      if (msg.type === 'MOVE') {
        activeRoom.engine.updateObserverPose(playerId, msg.position, msg.forward);
        roomManager.broadcast(
          activeRoom,
          {
            type: 'PLAYER_MOVED',
            playerId,
            position: msg.position,
            forward: msg.forward,
          },
          playerId
        );
      } else if (msg.type === 'EYES') {
        activeRoom.engine.setEyesOpen(playerId, msg.open);
      } else if (msg.type === 'OBSERVE') {
        const res = activeRoom.engine.observe({
          observerId: playerId,
          objectId: msg.objectId,
          type: msg.record ? 'RECORDED' : 'DIRECT',
          properties: msg.propertyName ? [msg.propertyName] : undefined,
          forcedState:
            msg.propertyName && msg.forcedValue
              ? { [msg.propertyName]: msg.forcedValue }
              : undefined,
          distance: 3,
          inFov: true,
          occluded: false,
          illuminated: true,
          duration: 0.6,
          authoritative: true,
        });
        if (res.contradiction && res.contradiction.outcome === 'TIMELINE_FRACTURE') {
          roomManager.broadcast(activeRoom, {
            type: 'CONTRADICTION_ALERT',
            contradiction: res.contradiction,
          });
        }
        if (msg.record) {
          activeRoom.engine.recordEvidence(msg.objectId, playerId, 'PHOTOGRAPH');
          await roomManager.persistRoom(activeRoom);
        }
        roomManager.broadcast(activeRoom, {
          type: 'SIM_SNAPSHOT',
          snapshot: activeRoom.engine.getSnapshot(),
        });
      } else if (msg.type === 'INTERACT') {
        activeRoom.engine.interact(msg.objectId, msg.action);
        roomManager.broadcast(activeRoom, {
          type: 'SIM_SNAPSHOT',
          snapshot: activeRoom.engine.getSnapshot(),
        });
      } else if (msg.type === 'PLACE_DRONE') {
        activeRoom.engine.deployDrone(msg.position, msg.forward);
        roomManager.broadcast(activeRoom, {
          type: 'SIM_SNAPSHOT',
          snapshot: activeRoom.engine.getSnapshot(),
        });
      } else if (msg.type === 'SWITCH_TIMELINE') {
        activeRoom.engine.switchTimeline(msg.timelineId);
        roomManager.broadcast(activeRoom, {
          type: 'SIM_SNAPSHOT',
          snapshot: activeRoom.engine.getSnapshot(),
        });
      } else if (msg.type === 'TEST_CONTRADICTION') {
        const ctr = activeRoom.engine.triggerContradictionScenario(msg.objectId, msg.propertyName);
        if (ctr) {
          roomManager.broadcast(activeRoom, {
            type: 'CONTRADICTION_ALERT',
            contradiction: ctr,
          });
        }
        roomManager.broadcast(activeRoom, {
          type: 'SIM_SNAPSHOT',
          snapshot: activeRoom.engine.getSnapshot(),
        });
      }
    });

    socket.on('close', () => {
      if (activeRoom && playerId) {
        activeRoom.clients.delete(playerId);
        activeRoom.engine.removeObserver(playerId);
        roomManager.broadcast(activeRoom, {
          type: 'PLAYER_LEFT',
          playerId,
        });
      }
    });
  });

  fastify.addHook('onClose', async () => {
    roomManager.stop();
  });

  await fastify.listen({ port: PORT, host: HOST });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
