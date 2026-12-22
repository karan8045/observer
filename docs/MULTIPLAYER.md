# Multiplayer Protocol & Authority

`apps/server` runs an authoritative Fastify + WebSocket server.

## HTTP Endpoints
- `GET /health` — Server status, active rooms, uptime.
- `POST /rooms` — Create a universe room (returns `roomId`, `inviteCode`, `seed`).
- `GET /rooms/:code` — Fetch room metadata by invite code.

## WebSocket Messages (`/ws`)
- Client → Server: `JOIN_ROOM`, `MOVE`, `OBSERVE`, `RECORD_EVIDENCE`, `INTERACT`, `PLACE_DRONE`, `SWITCH_TIMELINE`, `PING`, `TEST_CONTRADICTION`.
- Server → Client: `ROOM_STATE`, `PLAYER_JOINED`, `PLAYER_LEFT`, `PLAYER_MOVED`, `SIM_EVENTS`, `SIM_SNAPSHOT`, `CONTRADICTION_ALERT`, `ERROR`, `PONG`.

## Authoritative Validation
- Every `OBSERVE` and `RECORD_EVIDENCE` message is validated for range, finite coordinates, timestamp monotonicity, and active timeline match.
- Spoofed observations claiming impossible states or invalid observer IDs are rejected with `EVENT_REJECTED` and logged without mutating timelines.
- When two authorized observers submit incompatible hard observations of the same object property at the same simulation window, the server spawns a real timeline fracture and broadcasts `CONTRADICTION_ALERT`.
- Reconnecting clients send their last known `eventSeq` and receive missing deltas or a fresh state snapshot.
