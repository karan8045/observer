# OBSERVER — Reality Is a Consequence of Observation

A fully playable, experimental 3D computational universe where space, matter, and history materialize, constrain, decay, and fracture through observation.

> **Disclaimer**: *OBSERVER* is a fictional computational universe inspired by quantum mechanics, Shannon information theory, Bayesian inference, mathematical logic, and philosophy. Its mechanics are artistic and mathematical rules inside a simulation—not scientific claims about consciousness or physical quantum mechanics.

## Highlights

- **Opening Sequence**: Begins in absolute darkness (`#020204`). Clicking `[ OBSERVE ]` drops you into a void where moving your camera materializes particles, floor geometry, brutalist laboratory walls, light, and an illuminated doorway behind you.
- **Headless Deterministic Reality Engine (`@observer/simulation`)**:
  - Seeded PRNG (Mulberry32 + FNV-1a) and append-only event sourcing for deterministic replay.
  - Shannon entropy `H(X) = -Σ p(x) log₂ p(x)` and Bayesian updates `P(A|B) = P(B|A)P(A)/P(B)`.
  - Partial property collapse (silhouette vs. material vs. color vs. interior).
  - Hard & soft constraints, causal dependencies, and configurable reality decay when unobserved (hold `B` to close your eyes).
  - Authoritative Contradiction Engine that attempts reconciliation before creating a copy-on-write Timeline Fracture (`T0` → `T1`, `T2`, …).
  - Safe mathematical expression parser for proposing formulas against recorded experimental data.
- **11 Functional Scientific Instruments**: Probability Scanner, Reality Anchor, Entropy Meter, Observation Camera, Causality Tracker, Timeline Compass, Reality Eraser, Dimensional Lens, Observer Drone, Temporal Recorder, and Law Analyzer.
- **8 Built-in Observation Experiments** + **The Complete Observation Problem** endgame tracker with multiple simulation-dependent endings.
- **5 Autonomous Artificial Observer Archetypes**: Biological, Mechanical Camera, Blind Acoustic, Autonomous Scientist, and Memory-Limited.
- **Authoritative Multiplayer Server (`apps/server`)**: Fastify + WebSockets with rooms, invite codes, server-side validation, shared observation locking, cross-client contradiction detection, and optional PostgreSQL persistence.
- **Procedural Web Audio & Custom GLSL Shaders**: State-reactive ambience, spatial audio cues, animated probability clouds, materializing void grids, and dimensional fracture distortion.
- **6 Game Modes**: Discovery, Sandbox, Multiplayer, Paradox, Research, and Creator.
- **Zero External AI APIs or Paid Services Required**.

## Quick Start

```bash
# Install dependencies
pnpm install

# Run all 20+ headless acceptance tests
pnpm test

# Run the production build
pnpm build

# Start both the web app (http://localhost:3000) and multiplayer server (ws://localhost:4000)
pnpm dev
```

Or run the web app completely offline by itself:

```bash
pnpm dev:web
```

## Controls

| Key | Action |
|-----|--------|
| `WASD` | Move |
| `Mouse` | Look around (drag fallback if Pointer Lock is unavailable) |
| `Space` / `Shift` / `Ctrl` | Jump / Sprint / Crouch |
| `E` | Interact with object / experiment / terminal |
| `F` | Toggle Flashlight |
| `Q` | Cycle Scientific Instrument |
| `R` | Record / Anchor Observation |
| `C` | Take Observation Camera Evidence Snapshot |
| `V` | Toggle Dimensional Lens (view overlapping timeline ghosts) |
| `N` | Scientific Notebook & Formula Analyzer |
| `M` | 3D Universe Map & Diagnostics |
| `T` | Interactive Timeline Viewer |
| `B` (hold) | Close / Open simulated eyes (triggers real decay) |
| `Tab` | Instrument Inventory |
| `Esc` | Pause / Menu |

## Documentation

- [PLAN.md](PLAN.md)
- [ARCHITECTURE.md](ARCHITECTURE.md)
- [TASKS.md](TASKS.md)
- [docs/MATHEMATICS.md](docs/MATHEMATICS.md)
- [docs/SIMULATION_RULES.md](docs/SIMULATION_RULES.md)
- [docs/MULTIPLAYER.md](docs/MULTIPLAYER.md)
- [docs/EXPERIMENTS.md](docs/EXPERIMENTS.md)

## Known Limitations

- The default server uses in-memory storage (with an optional `DATABASE_URL` PostgreSQL adapter hook) so it runs immediately without external database setup.
- Rendering uses WebGL2 with adaptive quality presets (`Low`, `Medium`, `High`, `Cinematic`) for broad browser compatibility.
- Client-side physics uses lightweight analytical AABB collision and kinematic stepping inside the simulation engine for deterministic replay parity across browser and headless Node tests.

## License

MIT
