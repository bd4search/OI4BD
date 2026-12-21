/**
 * Deterministic local serializer for all shared OrganicBrain mutations.
 *
 * Heartbeat work is coalesced so a slow request cannot create an unbounded
 * queue of biological ticks.
 */
export interface BrainMutationSchedulerState {
  nextSequence: number;
  queued: number;
  activeLabel: string | null;
  pendingLabels: string[];
}

export class BrainMutationScheduler {
  private tail: Promise<void> = Promise.resolve();
  private nextSequence = 0;
  private activeLabel: string | null = null;
  private readonly pendingByKey = new Set<string>();
  private readonly queuedLabels = new Map<number, string>();

  run<T>(label: string, operation: () => T | Promise<T>, coalesceKey?: string): Promise<T | undefined> {
    if (coalesceKey && this.pendingByKey.has(coalesceKey)) return Promise.resolve(undefined);
    if (coalesceKey) this.pendingByKey.add(coalesceKey);
    const sequence = ++this.nextSequence;
    this.queuedLabels.set(sequence, label);
    const task = this.tail.then(async () => {
      this.queuedLabels.delete(sequence);
      this.activeLabel = label;
      try {
        return await operation();
      } finally {
        this.activeLabel = null;
        if (coalesceKey) this.pendingByKey.delete(coalesceKey);
      }
    });
    this.tail = task.then(() => undefined, () => undefined);
    return task;
  }

  getState(): BrainMutationSchedulerState {
    return {
      nextSequence: this.nextSequence,
      queued: this.queuedLabels.size,
      activeLabel: this.activeLabel,
      pendingLabels: Array.from(this.queuedLabels.values()),
    };
  }
}