import { OrganicBrain } from './OrganicBrain';
import { LocalTransactionalPersistence } from './LocalTransactionalPersistence';

export type SupervisorRecoveryReason = 'automatic-heartbeat-failure' | 'manual';

export interface OrganicBrainSupervisorOptions {
  failureThreshold?: number;
  cooldownMs?: number;
  windowMs?: number;
  maxRecoveriesPerWindow?: number;
}

export interface SupervisorRecoveryResult {
  attempted: boolean;
  recovered: boolean;
  reason: SupervisorRecoveryReason;
  outcome: 'recovered' | 'cooldown' | 'rate-limited' | 'no-snapshot' | 'failed';
  message: string;
  at: string;
}

export class OrganicBrainSupervisor {
  private readonly failureThreshold: number;
  private readonly cooldownMs: number;
  private readonly windowMs: number;
  private readonly maxRecoveriesPerWindow: number;

  private consecutiveFailures = 0;
  private totalRecoveryAttempts = 0;
  private totalRecoveries = 0;
  private lastFailureAt: string | null = null;
  private lastFailureMessage: string | null = null;
  private lastRecoveryAt: string | null = null;
  private lastRecoveryOutcome: SupervisorRecoveryResult['outcome'] | null = null;
  private recoveryTimes: number[] = [];
  private recoveryInFlight = false;

  constructor(
    private readonly brain: OrganicBrain,
    private readonly persistence: LocalTransactionalPersistence,
    options: OrganicBrainSupervisorOptions = {},
  ) {
    this.failureThreshold = Math.max(1, Math.floor(options.failureThreshold ?? 3));
    this.cooldownMs = Math.max(0, Math.floor(options.cooldownMs ?? 10_000));
    this.windowMs = Math.max(this.cooldownMs, Math.floor(options.windowMs ?? 60_000));
    this.maxRecoveriesPerWindow = Math.max(
      1,
      Math.floor(options.maxRecoveriesPerWindow ?? 3),
    );
  }

  recordHeartbeatSuccess(): void {
    this.consecutiveFailures = 0;
  }

  recordHeartbeatFailure(error: unknown): boolean {
    this.consecutiveFailures += 1;
    this.lastFailureAt = new Date().toISOString();
    this.lastFailureMessage = error instanceof Error ? error.message : String(error);
    return this.shouldAttemptAutomaticRecovery();
  }

  shouldAttemptAutomaticRecovery(): boolean {
    return (
      this.consecutiveFailures >= this.failureThreshold &&
      this.canAttemptRecovery(Date.now())
    );
  }

  recover(reason: SupervisorRecoveryReason): SupervisorRecoveryResult {
    const nowMs = Date.now();
    const at = new Date(nowMs).toISOString();

    if (this.recoveryInFlight) {
      return this.result(false, false, reason, 'rate-limited', at, 'Recovery already in progress.');
    }

    if (!this.canAttemptRecovery(nowMs)) {
      const outcome = this.recoveryTimes.some((time) => nowMs - time < this.cooldownMs)
        ? 'cooldown'
        : 'rate-limited';
      return this.result(false, false, reason, outcome, at, 'Bounded recovery policy deferred this attempt.');
    }

    this.recoveryInFlight = true;
    this.totalRecoveryAttempts += 1;
    this.recoveryTimes.push(nowMs);
    this.pruneRecoveryTimes(nowMs);

    try {
      const snapshot = this.persistence.loadSnapshot('organic-brain');
      if (!snapshot?.payload) {
        return this.finish(
          reason,
          'no-snapshot',
          at,
          'No local OrganicBrain snapshot is available; live state was left unchanged.',
        );
      }

      this.brain.restoreHydratableSnapshot(
        snapshot.payload as ReturnType<OrganicBrain['exportState']>,
      );
      this.totalRecoveries += 1;
      this.consecutiveFailures = 0;
      this.lastRecoveryAt = at;
      this.lastRecoveryOutcome = 'recovered';
      this.recordRecoveryEvent(reason, 'recovered', at);
      return {
        attempted: true,
        recovered: true,
        reason,
        outcome: 'recovered',
        message: 'Supported OrganicBrain snapshot layers restored; whole-brain continuation is not validated.',
        at,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.lastRecoveryAt = at;
      this.lastRecoveryOutcome = 'failed';
      this.recordRecoveryEvent(reason, 'failed', at, message);
      return this.result(true, false, reason, 'failed', at, message);
    } finally {
      this.recoveryInFlight = false;
    }
  }

  getStatus() {
    const nowMs = Date.now();
    this.pruneRecoveryTimes(nowMs);
    return {
      status: this.recoveryInFlight
        ? 'recovering'
        : this.shouldAttemptAutomaticRecovery()
          ? 'recovery-due'
          : this.consecutiveFailures > 0
            ? 'degraded'
            : 'healthy',
      mode: 'bounded-local-snapshot',
      failureThreshold: this.failureThreshold,
      cooldownMs: this.cooldownMs,
      windowMs: this.windowMs,
      maxRecoveriesPerWindow: this.maxRecoveriesPerWindow,
      consecutiveFailures: this.consecutiveFailures,
      totalRecoveryAttempts: this.totalRecoveryAttempts,
      totalRecoveries: this.totalRecoveries,
      recoveriesInCurrentWindow: this.recoveryTimes.length,
      recoveryInFlight: this.recoveryInFlight,
      lastFailureAt: this.lastFailureAt,
      lastFailureMessage: this.lastFailureMessage,
      lastRecoveryAt: this.lastRecoveryAt,
      lastRecoveryOutcome: this.lastRecoveryOutcome,
      automaticRecoveryEligible: this.shouldAttemptAutomaticRecovery(),
      safety: {
        externalServices: false,
        processRestart: false,
        destructiveReset: false,
      },
    };
  }

  private canAttemptRecovery(nowMs: number): boolean {
    this.pruneRecoveryTimes(nowMs);
    if (this.recoveryTimes.length >= this.maxRecoveriesPerWindow) return false;
    const lastAttempt = this.recoveryTimes[this.recoveryTimes.length - 1];
    return lastAttempt === undefined || nowMs - lastAttempt >= this.cooldownMs;
  }

  private pruneRecoveryTimes(nowMs: number): void {
    this.recoveryTimes = this.recoveryTimes.filter((time) => nowMs - time < this.windowMs);
  }

  private finish(
    reason: SupervisorRecoveryReason,
    outcome: 'no-snapshot',
    at: string,
    message: string,
  ): SupervisorRecoveryResult {
    this.lastRecoveryAt = at;
    this.lastRecoveryOutcome = outcome;
    this.recordRecoveryEvent(reason, outcome, at);
    return this.result(true, false, reason, outcome, at, message);
  }

  private result(
    attempted: boolean,
    recovered: boolean,
    reason: SupervisorRecoveryReason,
    outcome: SupervisorRecoveryResult['outcome'],
    at: string,
    message: string,
  ): SupervisorRecoveryResult {
    return { attempted, recovered, reason, outcome, message, at };
  }

  private recordRecoveryEvent(
    reason: SupervisorRecoveryReason,
    outcome: SupervisorRecoveryResult['outcome'],
    at: string,
    error?: string,
  ): void {
    try {
      this.persistence.recordEvent(undefined, 'supervisor-recovery', {
        reason,
        outcome,
        at,
        error: error ?? null,
      });
    } catch {
      // Observability must never turn a safe recovery into a second failure.
    }
  }
}
