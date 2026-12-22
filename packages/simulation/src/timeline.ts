import type { TimelineDiffEntry, TimelineNode } from './types.js';

export interface TimelineMergeResult {
  success: boolean;
  mergedTimelineId?: string;
  conflicts: Array<{ key: string; a: string | null; b: string | null }>;
  reason: string;
}

/**
 * Copy-on-write branching timeline manager.
 * Avoids cloning the full universe by storing per-branch property diffs.
 */
export class TimelineManager {
  private timelines = new Map<string, TimelineNode>();
  private counter = 0;

  constructor(createdAt = 0) {
    this.timelines.set('T0', {
      id: 'T0',
      label: 'T0 — Origin Universe',
      parentId: null,
      createdAt,
      branchingEventId: null,
      divergenceReason: 'Initial unbranched computational state.',
      modifiedConstraints: [],
      observers: [],
      diffs: {},
      eventIds: [],
      stabilityScore: 1,
    });
  }

  reset(createdAt = 0): void {
    this.timelines.clear();
    this.counter = 0;
    this.timelines.set('T0', {
      id: 'T0',
      label: 'T0 — Origin Universe',
      parentId: null,
      createdAt,
      branchingEventId: null,
      divergenceReason: 'Initial unbranched computational state.',
      modifiedConstraints: [],
      observers: [],
      diffs: {},
      eventIds: [],
      stabilityScore: 1,
    });
  }

  getAll(): TimelineNode[] {
    return Array.from(this.timelines.values());
  }

  get(id: string): TimelineNode | undefined {
    return this.timelines.get(id);
  }

  has(id: string): boolean {
    return this.timelines.has(id);
  }

  /**
   * Resolves the effective copy-on-write diff map along the ancestor chain.
   */
  resolveEffectiveDiffs(timelineId: string): Record<string, TimelineDiffEntry> {
    const chain: TimelineNode[] = [];
    let current = this.timelines.get(timelineId);
    const guard = new Set<string>();
    while (current && !guard.has(current.id)) {
      guard.add(current.id);
      chain.unshift(current);
      current = current.parentId ? this.timelines.get(current.parentId) : undefined;
    }

    const effective: Record<string, TimelineDiffEntry> = {};
    for (const node of chain) {
      for (const [key, entry] of Object.entries(node.diffs)) {
        effective[key] = { ...entry };
      }
    }
    return effective;
  }

  createBranch(params: {
    parentId: string;
    label?: string;
    createdAt: number;
    branchingEventId: string;
    divergenceReason: string;
    initialDiff?: TimelineDiffEntry;
    modifiedConstraint?: string;
    observerId?: string;
  }): TimelineNode {
    this.counter += 1;
    const id = `T${this.counter}`;
    const node: TimelineNode = {
      id,
      label: params.label ?? `${id} — Fracture Branch`,
      parentId: this.timelines.has(params.parentId) ? params.parentId : 'T0',
      createdAt: params.createdAt,
      branchingEventId: params.branchingEventId,
      divergenceReason: params.divergenceReason,
      modifiedConstraints: params.modifiedConstraint ? [params.modifiedConstraint] : [],
      observers: params.observerId ? [params.observerId] : [],
      diffs: {},
      eventIds: [params.branchingEventId],
      stabilityScore: 0.72,
    };

    if (params.initialDiff) {
      const key = `${params.initialDiff.objectId}:${params.initialDiff.propertyName}`;
      node.diffs[key] = { ...params.initialDiff };
    }

    this.timelines.set(id, node);
    return node;
  }

  recordDiff(timelineId: string, entry: TimelineDiffEntry): void {
    const node = this.timelines.get(timelineId);
    if (!node) return;
    const key = `${entry.objectId}:${entry.propertyName}`;
    node.diffs[key] = { ...entry };
  }

  registerObserver(timelineId: string, observerId: string): void {
    const node = this.timelines.get(timelineId);
    if (!node) return;
    if (!node.observers.includes(observerId)) {
      node.observers.push(observerId);
    }
  }

  appendEventId(timelineId: string, eventId: string): void {
    const node = this.timelines.get(timelineId);
    if (!node) return;
    node.eventIds.push(eventId);
  }

  /**
   * Validates compatibility before merging two timelines.
   * Never silently discards incompatible established facts.
   */
  mergeTimelines(sourceId: string, targetId: string, now: number): TimelineMergeResult {
    const source = this.timelines.get(sourceId);
    const target = this.timelines.get(targetId);
    if (!source || !target) {
      return {
        success: false,
        conflicts: [],
        reason: `Unknown timeline identifier (${sourceId} or ${targetId}).`,
      };
    }

    const diffsA = this.resolveEffectiveDiffs(sourceId);
    const diffsB = this.resolveEffectiveDiffs(targetId);
    const keys = new Set([...Object.keys(diffsA), ...Object.keys(diffsB)]);
    const conflicts: Array<{ key: string; a: string | null; b: string | null }> = [];

    for (const key of keys) {
      const entryA = diffsA[key];
      const entryB = diffsB[key];
      if (
        entryA?.observedState &&
        entryB?.observedState &&
        entryA.observedState !== entryB.observedState
      ) {
        conflicts.push({
          key,
          a: entryA.observedState,
          b: entryB.observedState,
        });
      }
    }

    if (conflicts.length > 0) {
      return {
        success: false,
        conflicts,
        reason: `Merge blocked: ${conflicts.length} incompatible established fact(s) cannot be silently discarded.`,
      };
    }

    // Compatible merge: copy non-conflicting diffs into target
    for (const [key, entry] of Object.entries(diffsA)) {
      if (!target.diffs[key] || !target.diffs[key].observedState) {
        target.diffs[key] = { ...entry };
      }
    }
    target.modifiedConstraints.push(`MERGED_FROM_${sourceId}_AT_${now.toFixed(1)}`);
    target.stabilityScore = Math.min(1, Math.max(source.stabilityScore, target.stabilityScore) + 0.08);
    return {
      success: true,
      mergedTimelineId: targetId,
      conflicts: [],
      reason: `Successfully merged ${sourceId} into ${targetId} with zero constraint conflicts.`,
    };
  }
}
