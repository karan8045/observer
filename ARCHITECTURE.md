# OBSERVER — Architecture Overview

## Monorepo Structure

```text
Observer/
├── apps/
│   ├── web/                  # Next.js 15 + React 19 + R3F/Three.js + Tailwind + Zustand + Framer Motion
│   │   └── src/
│   │       ├── app/          # App Router entry & global visual identity styles
│   │       ├── components/   # Opening screen, HUD, Notebook, Universe Map, Timeline Viewer, Multiplayer modal, Creator panel
│   │       ├── scene/        # Three.js world, shaders, procedural zones, first-person controller, instruments, agents
│   │       ├── audio/        # Procedural Web Audio synthesizer & spatial sound cues
│   │       ├── store/        # Zustand bridge between headless SimulationEngine and React/R3F
│   │       └── storage/      # IndexedDB save/load, export/import, autosave
│   └── server/               # Fastify + WebSocket authoritative multiplayer server
│       └── src/
│           ├── rooms.ts      # Timeline-aware multiplayer room state & invite codes
│           ├── protocol.ts   # Typed WebSocket messages & validation
│           ├── persistence.ts# In-memory store + optional PostgreSQL adapter
│           └── index.ts      # Server entry & HTTP health/room endpoints
├── packages/
│   └── simulation/           # Pure TypeScript headless simulation kernel (zero DOM/Three.js dependencies)
│       └── src/
│           ├── types.ts          # All core data contracts (chunks, objects, properties, timelines, laws, events)
│           ├── prng.ts           # Deterministic Mulberry32 + FNV-1a seeding
│           ├── probability.ts    # Normalization, Shannon entropy, Bayesian update, weighted collapse
│           ├── constraints.ts    # Hard/soft constraints & causal dependency graph
│           ├── contradiction.ts  # Authoritative contradiction detection & reconciliation
│           ├── timeline.ts       # Copy-on-write branching timeline graph & validated merging
│           ├── laws.ts           # Seeded hidden physical law generator & compatibility checker
│           ├── mathParser.ts     # Safe recursive-descent formula parser (no eval/Function)
│           ├── agents.ts         # Autonomous artificial observers (5 archetypes)
│           ├── worldGen.ts       # Procedural chunk & environment blueprints (10 named realms)
│           ├── experiments.ts    # Experiments 01–08 + Complete Observation Problem
│           ├── engine.ts         # RealityEngine orchestrator, observation ray logic, decay, event sourcing, save/load
│           └── index.ts          # Public barrel export
├── docs/
│   ├── MATHEMATICS.md
│   ├── SIMULATION_RULES.md
│   ├── MULTIPLAYER.md
│   └── EXPERIMENTS.md
├── PLAN.md
├── TASKS.md
├── ARCHITECTURE.md
└── README.md
```

## Core Data Flow

```text
Player Camera / Drone / Artificial Agent / Recorded Camera
                     │
                     ▼  ObservationCandidate { observerId, objectId, type, properties, occluded, illuminated, distance, duration }
             RealityEngine (headless, deterministic)
       ┌─────────────┼─────────────┬──────────────┐
       ▼             ▼             ▼              ▼
  Probability   Constraint   Contradiction    Timeline
    Engine        Engine        Engine         Engine
  (H(X), Bayes)  (Hard/Soft)  (Reconcile /   (CoW diffs,
                               Fracture)      merge check)
       └─────────────┼─────────────┴──────────────┘
                     ▼
        Event Log (append-only, deterministic replay)
                     │
        ┌────────────┴────────────┐
        ▼                         ▼
   apps/web (R3F)           apps/server (WS)
 Shaders, Particles,     Authoritative broadcast,
 Audio, HUD, Map         cross-client contradictions
```

## State Space

Every spatial chunk transitions across:
- `UNDEFINED`: Compact seed only; no active geometry simulated.
- `PROBABILISTIC`: Potential states exist with normalized distributions and high Shannon entropy.
- `OBSERVED`: Selected properties collapsed via direct/indirect/instrumental observation.
- `ANCHORED`: Protected by recorded evidence, physical dependencies, or Reality Anchor.
- `UNSTABLE`: Active decay or soft-constraint tension.
- `FRACTURED`: Incompatible authoritative observations spawned an alternative timeline branch.
