import fs from 'node:fs';
import path from 'node:path';
import type { MotivationState } from './MotivationGoalEngine';
import type { PerceptionResult } from './PredictivePerceptionEngine';

export interface PlannedAction {
  id: string;
  kind: string;
  description: string;
  risk: 'none' | 'low' | 'requires-approval';
  priority: number;
}

export interface ActionPlan {
  version: 1;
  createdAt: string;
  goal: MotivationState['activeGoal'];
  confidence: number;
  actions: PlannedAction[];
  status: 'planned' | 'awaiting-approval';
}

export interface PlannerState {
  version: 1;
  plansCreated: number;
  lastPlan: ActionPlan | null;
  lastError: string | null;
}

function clamp(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export class ActionPlanningEngine {
  private readonly storagePath: string;
  private state: PlannerState;

  constructor(storagePath: string) {
    this.storagePath = storagePath;
    this.state = this.load();
  }

  plan(motivation: MotivationState, perception: PerceptionResult): ActionPlan {
    try {
      const base = Date.now().toString(36);
      const goal = motivation.activeGoal;
      let actions: PlannedAction[];
      if (goal === 'understand-signal') {
        actions = [
          { id: base + '-1', kind: 'inspect-memory', description: 'Search related local memories and patterns', risk: 'none', priority: 1 },
          { id: base + '-2', kind: 'compare-prediction', description: 'Compare the new signal with the current internal model', risk: 'none', priority: 2 },
          { id: base + '-3', kind: 'request-context', description: 'Ask for missing context only if uncertainty remains', risk: 'low', priority: 3 },
        ];
      } else if (goal === 'explore-novelty') {
        actions = [
          { id: base + '-1', kind: 'encode-observation', description: 'Store the novel observation as an episodic trace', risk: 'none', priority: 1 },
          { id: base + '-2', kind: 'seek-local-context', description: 'Search available local context for related signals', risk: 'none', priority: 2 },
        ];
      } else if (goal === 'consolidate-memory') {
        actions = [
          { id: base + '-1', kind: 'replay-memory', description: 'Replay recent traces and strengthen useful associations', risk: 'none', priority: 1 },
          { id: base + '-2', kind: 'prune-noise', description: 'Reduce duplicate or low-confidence traces', risk: 'low', priority: 2 },
        ];
      } else {
        actions = [
          { id: base + '-1', kind: 'stabilize-attention', description: 'Protect attention and preserve internal coherence', risk: 'none', priority: 1 },
          { id: base + '-2', kind: 'observe-idle', description: 'Continue bounded observation for meaningful novelty', risk: 'none', priority: 2 },
        ];
      }

      const plan: ActionPlan = {
        version: 1,
        createdAt: new Date().toISOString(),
        goal,
        confidence: clamp((motivation.coherence + motivation.learning + (1 - perception.predictionError)) / 3),
        actions,
        status: actions.some((action) => action.risk === 'requires-approval')
          ? 'awaiting-approval'
          : 'planned',
      };
      this.state.plansCreated += 1;
      this.state.lastPlan = plan;
      this.state.lastError = null;
      this.persist();
      return plan;
    } catch (error) {
      this.state.lastError = error instanceof Error ? error.message : String(error);
      this.persist();
      throw error;
    }
  }

  getState(): PlannerState {
    return JSON.parse(JSON.stringify(this.state)) as PlannerState;
  }

  private load(): PlannerState {
    try {
      const parsed = JSON.parse(fs.readFileSync(this.storagePath, 'utf8')) as Partial<PlannerState>;
      return { version: 1, plansCreated: parsed.plansCreated ?? 0, lastPlan: parsed.lastPlan ?? null, lastError: parsed.lastError ?? null };
    } catch {
      return { version: 1, plansCreated: 0, lastPlan: null, lastError: null };
    }
  }

  private persist(): void {
    try {
      fs.mkdirSync(path.dirname(this.storagePath), { recursive: true });
      const temp = this.storagePath + '.tmp';
      fs.writeFileSync(temp, JSON.stringify(this.state, null, 2), 'utf8');
      fs.renameSync(temp, this.storagePath);
    } catch {
      // Planning failure must not stop perception or the life loop.
    }
  }
}