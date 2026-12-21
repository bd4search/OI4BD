import fs from 'node:fs';
import path from 'node:path';
import type { ActionPlan, PlannedAction } from './ActionPlanningEngine';
import { LocalTransactionalPersistence } from './LocalTransactionalPersistence';

export interface ActionExecution {
  actionId: string;
  kind: string;
  status: 'executed' | 'awaiting-approval' | 'skipped';
  result: string;
  completedAt: string;
}

export interface ExecutionJournalEntry extends ActionExecution {
  sequence: number;
  recordedAt: string;
}

export interface ExecutionState {
  version: 2;
  executions: number;
  lastExecutionAt: string | null;
  lastResults: ActionExecution[];
  journalEntries: number;
  recoveredFromJournal: boolean;
  lastError: string | null;
}

const MAX_ACTIONS_PER_PLAN = 32;
const ALLOWED_RISKS = new Set(['none', 'low', 'requires-approval']);

export class SafeActionExecutionEngine {
  private readonly storagePath: string;
  private readonly journalPath: string;
  private readonly persistence?: LocalTransactionalPersistence;
  private state: ExecutionState;

  constructor(storagePath: string, journalPath = storagePath + '.journal.jsonl', persistence?: LocalTransactionalPersistence) {
    this.storagePath = storagePath;
    this.journalPath = journalPath;
    this.persistence = persistence;
    this.state = this.load();
  }

  execute(plan: ActionPlan): ActionExecution[] {
    const validationError = this.validatePlan(plan);
    if (validationError) {
      this.state.lastError = validationError;
      this.persist();
      return [];
    }

    try {
      const results = plan.actions.map((action) => this.executeOne(action));
      this.appendJournal(results);
      this.state.executions += results.filter((item) => item.status === 'executed').length;
      this.state.journalEntries += results.length;
      this.state.lastExecutionAt = new Date().toISOString();
      this.state.lastResults = results.slice(-32);
      this.state.lastError = null;
      try {
        this.persistence?.recordEvent(undefined, 'action-execution', { results });
      } catch (error) {
        this.state.lastError = error instanceof Error ? error.message : String(error);
      }
      this.persist();
      return results;
    } catch (error) {
      this.state.lastError = error instanceof Error ? error.message : String(error);
      this.persist();
      return [];
    }
  }

  getState(): ExecutionState {
    return JSON.parse(JSON.stringify(this.state)) as ExecutionState;
  }

  private validatePlan(plan: ActionPlan): string | null {
    if (!plan || plan.version !== 1) return 'Rejected action plan: unsupported version.';
    if (!Array.isArray(plan.actions)) return 'Rejected action plan: actions must be an array.';
    if (plan.actions.length > MAX_ACTIONS_PER_PLAN) {
      return `Rejected action plan: maximum ${MAX_ACTIONS_PER_PLAN} actions exceeded.`;
    }
    if (typeof plan.goal !== 'string' || plan.goal.trim().length === 0) {
      return 'Rejected action plan: goal is required.';
    }
    if (!Number.isFinite(plan.confidence) || plan.confidence < 0 || plan.confidence > 1) {
      return 'Rejected action plan: confidence must be between 0 and 1.';
    }
    for (const action of plan.actions) {
      if (!action || typeof action.id !== 'string' || action.id.trim().length === 0) {
        return 'Rejected action plan: every action needs an id.';
      }
      if (typeof action.kind !== 'string' || action.kind.trim().length === 0) {
        return 'Rejected action plan: every action needs a kind.';
      }
      if (!ALLOWED_RISKS.has(action.risk)) {
        return `Rejected action plan: unknown risk for action ${action.id}.`;
      }
    }
    return null;
  }

  private executeOne(action: PlannedAction): ActionExecution {
    const completedAt = new Date().toISOString();
    if (action.risk !== 'none') {
      return {
        actionId: action.id,
        kind: action.kind,
        status: 'awaiting-approval',
        result: 'Action retained for explicit approval because it is not risk-free.',
        completedAt,
      };
    }
    return {
      actionId: action.id,
      kind: action.kind,
      status: 'executed',
      result: 'Local cognitive action completed and feedback recorded.',
      completedAt,
    };
  }

  private load(): ExecutionState {
    const persisted = this.persistence?.loadSnapshot<Partial<ExecutionState>>('action-execution')?.payload as Partial<ExecutionState> | undefined;
    if (persisted) {
      return {
        version: 2,
        executions: persisted.executions ?? 0,
        lastExecutionAt: persisted.lastExecutionAt ?? null,
        lastResults: Array.isArray(persisted.lastResults) ? persisted.lastResults.slice(-32) : [],
        journalEntries: persisted.journalEntries ?? 0,
        recoveredFromJournal: persisted.recoveredFromJournal ?? false,
        lastError: persisted.lastError ?? null,
      };
    }
    try {
      const parsed = JSON.parse(fs.readFileSync(this.storagePath, 'utf8')) as Partial<ExecutionState>;
      return {
        version: 2,
        executions: parsed.executions ?? 0,
        lastExecutionAt: parsed.lastExecutionAt ?? null,
        lastResults: Array.isArray(parsed.lastResults) ? parsed.lastResults.slice(-32) : [],
        journalEntries: parsed.journalEntries ?? 0,
        recoveredFromJournal: parsed.recoveredFromJournal ?? false,
        lastError: parsed.lastError ?? null,
      };
    } catch {
      return this.recoverFromJournal();
    }
  }

  private appendJournal(results: ActionExecution[]): void {
    if (results.length === 0) return;
    fs.mkdirSync(path.dirname(this.journalPath), { recursive: true });
    const existing = this.state.journalEntries;
    const lines = results.map((result, index): string => JSON.stringify({
      ...result,
      sequence: existing + index + 1,
      recordedAt: new Date().toISOString(),
    } satisfies ExecutionJournalEntry)).join('\n') + '\n';
    fs.appendFileSync(this.journalPath, lines, 'utf8');
  }

  private recoverFromJournal(): ExecutionState {
    try {
      const entries = fs.readFileSync(this.journalPath, 'utf8')
        .split('\n')
        .filter(Boolean)
        .map((line) => JSON.parse(line) as ExecutionJournalEntry);
      const lastResults = entries.slice(-32).map(({ sequence: _sequence, recordedAt: _recordedAt, ...result }) => result);
      return {
        version: 2,
        executions: entries.filter((entry) => entry.status === 'executed').length,
        lastExecutionAt: entries.at(-1)?.completedAt ?? null,
        lastResults,
        journalEntries: entries.length,
        recoveredFromJournal: entries.length > 0,
        lastError: null,
      };
    } catch {
      return {
        version: 2,
        executions: 0,
        lastExecutionAt: null,
        lastResults: [],
        journalEntries: 0,
        recoveredFromJournal: false,
        lastError: null,
      };
    }
  }

  private persist(): void {
    try {
      fs.mkdirSync(path.dirname(this.storagePath), { recursive: true });
      const temp = this.storagePath + '.tmp';
      fs.writeFileSync(temp, JSON.stringify(this.state, null, 2), 'utf8');
      fs.renameSync(temp, this.storagePath);
      try {
        this.persistence?.saveSnapshot('action-execution', this.state);
      } catch {
        // The legacy snapshot remains authoritative if the ledger is unavailable.
      }
    } catch {
      // Execution state must never crash the brain.
    }
  }
}