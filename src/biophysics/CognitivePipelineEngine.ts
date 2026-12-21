/**
 * Canonical cognitive input/output contract for Organic Brain cycles.
 *
 * This module deliberately contains no network or cloud dependency. It is the
 * single local orchestration boundary for conversation, life events, internal
 * heartbeat metadata, and future sensor inputs.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { AutonomousLifeLoop } from './AutonomousLifeLoop';
import { PredictivePerceptionEngine } from './PredictivePerceptionEngine';
import { MotivationGoalEngine } from './MotivationGoalEngine';
import { ActionPlanningEngine } from './ActionPlanningEngine';
import { SafeActionExecutionEngine, type ActionExecution } from './SafeActionExecutionEngine';
import { AdaptiveLearningEngine } from './AdaptiveLearningEngine';
import { SelfModelEngine } from './SelfModelEngine';
import { EpisodicSemanticMemoryEngine } from './EpisodicSemanticMemoryEngine';
import { LocalTransactionalPersistence } from './LocalTransactionalPersistence';
import { CognitiveWorkspaceEngine, type CognitiveWorkspaceInput } from './CognitiveWorkspaceEngine';

export type CognitiveInputKind =
  | 'conversation_input'
  | 'life_event'
  | 'heartbeat'
  | 'sensor_input';

export type CognitiveStageName =
  | 'perception'
  | 'workspace'
  | 'motivation'
  | 'planning'
  | 'enqueue'
  | 'execution'
  | 'learning'
  | 'self-model'
  | 'memory'
  | 'heartbeat'
  | 'journal';

export interface CognitiveInput {
  kind: CognitiveInputKind;
  payload: unknown;
  eventType?: string;
  accountId?: string;
  correlationId?: string;
  idempotencyKey?: string;
  source?: string;
}

export interface CognitiveStageTrace {
  stage: CognitiveStageName;
  status: 'completed' | 'failed' | 'skipped';
  startedAt: string;
  completedAt: string;
  durationMs: number;
  error?: string;
}

export interface CognitiveStageFailure {
  stage: CognitiveStageName;
  message: string;
}

export interface CognitivePipelineResult {
  status: 'completed' | 'partial';
  cycleId: string;
  correlationId: string;
  idempotencyKey: string;
  duplicate: boolean;
  event: unknown | null;
  perception: unknown | null;
  workspace: unknown | null;
  motivation: unknown | null;
  actionPlan: unknown | null;
  executions: unknown[];
  learning: unknown | null;
  self: unknown | null;
  memory: unknown | null;
  trace: CognitiveStageTrace[];
  failures: CognitiveStageFailure[];
}

interface CognitivePipelineServices {
  autonomousLifeLoop: AutonomousLifeLoop;
  perception: PredictivePerceptionEngine;
  motivation: MotivationGoalEngine;
  actionPlanner: ActionPlanningEngine;
  actionExecutor: SafeActionExecutionEngine;
  adaptiveLearning: AdaptiveLearningEngine;
  selfModel: SelfModelEngine;
  episodicMemory: EpisodicSemanticMemoryEngine;
  workspace?: CognitiveWorkspaceEngine;
}

const numericField = (value: unknown, key: string, fallback: number): number => {
  if (typeof value === 'object' && value !== null) {
    const candidate = (value as Record<string, unknown>)[key];
    if (typeof candidate === 'number' && Number.isFinite(candidate)) return candidate;
  }
  return fallback;
};

const workspaceInputFor = (input: CognitiveInput, perception: unknown): CognitiveWorkspaceInput => {
  const payload = input.payload;
  const predictionError = numericField(perception, 'predictionError', numericField(payload, 'predictionError', 0.35));
  const novelty = numericField(perception, 'novelty', numericField(payload, 'novelty', 0.25));
  const attention = numericField(perception, 'salience', numericField(payload, 'attention', 0.6));
  const information = typeof payload === 'string'
    ? Math.min(1, payload.length / 240)
    : (typeof payload === 'object' && payload !== null ? Math.min(1, Object.keys(payload).length / 12) : 0.2);
  return {
    dtMs: input.kind === 'heartbeat' ? 1000 : 100,
    visualDrive: numericField(payload, 'visualDrive', 0.2),
    auditoryDrive: input.kind === 'conversation_input' ? 0.8 : numericField(payload, 'auditoryDrive', 0.2),
    somatosensoryDrive: numericField(payload, 'somatosensoryDrive', 0.1),
    olfactoryDrive: numericField(payload, 'olfactoryDrive', 0),
    internalDrive: numericField(payload, 'internalDrive', 0.35),
    salienceDrive: novelty,
    goalStrength: numericField(payload, 'goalStrength', 0.5),
    attentionGain: Math.max(0.2, Math.min(1, attention)),
    thalamicRelay: numericField(payload, 'thalamicRelay', 0.85),
    arousal: numericField(payload, 'arousal', 0.65),
    recurrentCorticalDrive: numericField(payload, 'recurrentCorticalDrive', 0.45),
    novelty,
    predictionError,
    confidenceEstimate: numericField(payload, 'confidenceEstimate', 1 - predictionError),
    worldPredictionError: numericField(payload, 'worldPredictionError', predictionError),
    memoryAccess: numericField(payload, 'memoryAccess', 0.45),
    actionOutcome: numericField(payload, 'actionOutcome', 0.5),
    distractorLoad: numericField(payload, 'distractorLoad', 0.15),
    incomingInformation: information,
    capacityPressure: information,
    prefrontalMaintenance: numericField(payload, 'prefrontalMaintenance', 0.55),
  };
};

const heartbeatWorkspaceInput = (): CognitiveWorkspaceInput => ({
  dtMs: 1000,
  visualDrive: 0,
  auditoryDrive: 0,
  somatosensoryDrive: 0,
  olfactoryDrive: 0,
  internalDrive: 0.35,
  salienceDrive: 0.2,
  goalStrength: 0.4,
  attentionGain: 0.5,
  thalamicRelay: 0.8,
  arousal: 0.55,
  recurrentCorticalDrive: 0.4,
  novelty: 0.2,
  predictionError: 0.2,
  confidenceEstimate: 0.7,
  worldPredictionError: 0.2,
  memoryAccess: 0.5,
  actionOutcome: 0.5,
});

export class CognitivePipelineEngine {
  private readonly services: CognitivePipelineServices;
  private readonly tracePath: string;
  private readonly persistence?: LocalTransactionalPersistence;
  private readonly idempotency = new Map<string, CognitivePipelineResult>();
  private readonly maxIdempotencyEntries = 2048;
  private lastHeartbeatSecond = -1;
  private lastHeartbeat: CognitivePipelineResult | null = null;

  constructor(services: CognitivePipelineServices, tracePath: string, persistence?: LocalTransactionalPersistence) {
    this.services = services;
    this.tracePath = tracePath;
    this.persistence = persistence;
  }

  run(input: CognitiveInput): CognitivePipelineResult {
    const cycleId = crypto.randomUUID();
    const correlationId = input.correlationId ?? cycleId;
    const rawKey = input.idempotencyKey ?? `${input.kind}:${correlationId}`;
    const idempotencyKey = input.accountId ? JSON.stringify([input.accountId, rawKey]) : rawKey;
    const cached = this.idempotency.get(idempotencyKey);
    if (cached) return { ...cached, duplicate: true };
    const signalType = input.eventType ?? input.kind;

    const trace: CognitiveStageTrace[] = [];
    const failures: CognitiveStageFailure[] = [];
    const perception = this.stage('perception', trace, failures, () =>
      this.services.perception.observe(signalType, input.payload));
    const workspace = perception === undefined || this.services.workspace === undefined
      ? null
      : this.stage('workspace', trace, failures, () =>
        this.services.workspace!.step(workspaceInputFor(input, perception)));
    const motivation = perception === undefined
      ? this.skip('motivation', trace)
      : this.stage('motivation', trace, failures, () =>
        this.services.motivation.decide(perception, this.currentPhase()));
    const actionPlan = motivation === undefined || perception === undefined
      ? this.skip('planning', trace)
      : this.stage('planning', trace, failures, () =>
        this.services.actionPlanner.plan(motivation, perception));
    const event = actionPlan === undefined || perception === undefined || motivation === undefined
      ? this.skip('enqueue', trace)
      : this.stage('enqueue', trace, failures, () =>
        this.services.autonomousLifeLoop.enqueue(signalType, {
          payload: input.payload,
          perception,
          motivation,
          actionPlan,
          cycleId,
          correlationId,
        }));
    const executions: ActionExecution[] = actionPlan === undefined
      ? (this.skip('execution', trace), [])
      : (this.stage('execution', trace, failures, () =>
        this.services.actionExecutor.execute(actionPlan)) ?? []);
    const learning = perception === undefined
      ? this.skip('learning', trace)
      : this.stage('learning', trace, failures, () =>
        this.services.adaptiveLearning.learn(signalType, perception, executions));
    const self = motivation === undefined || perception === undefined || learning === undefined
      ? this.skip('self-model', trace)
      : this.stage('self-model', trace, failures, () =>
        this.services.selfModel.reflect({
          signalType,
          predictionError: perception.predictionError,
          goal: motivation.activeGoal,
          lesson: learning.lastLesson,
          successfulActions: learning.successfulActions,
          blockedActions: learning.blockedActions,
        }));
    const memory = motivation === undefined || learning === undefined
      ? this.skip('memory', trace)
      : this.stage('memory', trace, failures, () =>
        this.services.episodicMemory.encode({
          signalType,
          sourceId: input.correlationId ?? input.idempotencyKey ?? cycleId,
          sourceType: input.source ?? signalType,
          sourceFingerprint: input.kind + ':' + signalType,
          confidence: typeof (learning as any)?.modelConfidence === 'number' ? (learning as any).modelConfidence : 0.5,
          payload: input.payload,
          goal: motivation.activeGoal,
          lesson: learning.lastLesson,
          outcome: executions.some((item: any) => item.status === 'executed')
            ? 'local-action-completed'
            : 'awaiting-approval',
        }));

    const result: CognitivePipelineResult = {
      status: failures.length === 0 ? 'completed' : 'partial',
      cycleId,
      correlationId,
      idempotencyKey,
      duplicate: false,
      event: event ?? null,
      perception: perception ?? null,
      workspace: workspace ?? null,
      motivation: motivation ?? null,
      actionPlan: actionPlan ?? null,
      executions,
      learning: learning ?? null,
      self: self ?? null,
      memory: memory ?? null,
      trace,
      failures,
    };
    this.remember(result);
    this.journal(result);
    return result;
  }

  runHeartbeat(correlationId?: string): CognitivePipelineResult {
    const second = Math.floor(Date.now() / 1000);
    if (second === this.lastHeartbeatSecond && this.lastHeartbeat) {
      return { ...this.lastHeartbeat, duplicate: true };
    }
    const cycleId = crypto.randomUUID();
    const result: CognitivePipelineResult = {
      status: 'completed',
      cycleId,
      correlationId: correlationId ?? cycleId,
      idempotencyKey: `heartbeat:${second}`,
      duplicate: false,
      event: null,
      perception: null,
      workspace: this.services.workspace?.step(heartbeatWorkspaceInput()) ?? null,
      motivation: null,
      actionPlan: null,
      executions: [],
      learning: null,
      self: null,
      memory: null,
      trace: [{
        stage: 'heartbeat',
        status: 'completed',
        startedAt: new Date().toISOString(),
        completedAt: new Date().toISOString(),
        durationMs: 0,
      }],
      failures: [],
    };
    this.lastHeartbeatSecond = second;
    this.lastHeartbeat = result;
    this.remember(result);
    this.journal(result);
    return result;
  }

  private currentPhase(): 'sleep' | 'focus' | 'rest' | 'wake' {
    const hour = new Date().getHours();
    return hour >= 1 && hour < 6 ? 'sleep' :
      hour >= 9 && hour < 18 ? 'focus' :
      hour >= 22 || hour < 1 ? 'rest' : 'wake';
  }

  private stage<T>(
    name: CognitiveStageName,
    trace: CognitiveStageTrace[],
    failures: CognitiveStageFailure[],
    operation: () => T,
  ): T | undefined {
    const startedAt = new Date();
    const started = performance.now();
    try {
      const value = operation();
      trace.push({
        stage: name,
        status: 'completed',
        startedAt: startedAt.toISOString(),
        completedAt: new Date().toISOString(),
        durationMs: performance.now() - started,
      });
      return value;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      trace.push({
        stage: name,
        status: 'failed',
        startedAt: startedAt.toISOString(),
        completedAt: new Date().toISOString(),
        durationMs: performance.now() - started,
        error: message,
      });
      failures.push({ stage: name, message });
      return undefined;
    }
  }

  private skip(name: CognitiveStageName, trace: CognitiveStageTrace[]): undefined {
    const now = new Date().toISOString();
    trace.push({ stage: name, status: 'skipped', startedAt: now, completedAt: now, durationMs: 0 });
    return undefined;
  }

  private remember(result: CognitivePipelineResult): void {
    this.idempotency.set(result.idempotencyKey, result);
    while (this.idempotency.size > this.maxIdempotencyEntries) {
      const oldest = this.idempotency.keys().next().value;
      if (oldest === undefined) break;
      this.idempotency.delete(oldest);
    }
  }

  private journal(result: CognitivePipelineResult): void {
    try {
      fs.mkdirSync(path.dirname(this.tracePath), { recursive: true });
      const metadata = {
        cycleId: result.cycleId,
        correlationId: result.correlationId,
        idempotencyKey: result.idempotencyKey,
        status: result.status,
        duplicate: result.duplicate,
        stages: result.trace,
        failures: result.failures,
        recordedAt: new Date().toISOString(),
      };
      fs.appendFileSync(this.tracePath, `${JSON.stringify(metadata)}\n`, { encoding: 'utf8', mode: 0o600 });
      this.persistence?.recordEvent('pipeline:' + result.idempotencyKey, 'cognitive-cycle', metadata);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      result.status = 'partial';
      result.failures.push({ stage: 'journal', message });
    }
  }
}
