/**
 * Local-first autonomous life cycle.
 *
 * This loop intentionally has no network, provider, or model dependency.
 * It keeps a durable internal state and produces bounded intents that other
 * brain subsystems can consume later.
 */
import fs from 'node:fs';
import path from 'node:path';

export type LifePhase = 'wake' | 'focus' | 'rest' | 'sleep';

export interface LifeEvent {
  id: string;
  type: string;
  payload?: unknown;
  createdAt: string;
}

export interface LifeIntent {
  id: string;
  kind: 'observe' | 'reflect' | 'consolidate' | 'rest';
  reason: string;
  createdAt: string;
}

export interface AutonomousLifeState {
  version: 1;
  startedAt: string;
  lastTickAt: string | null;
  tickCount: number;
  phase: LifePhase;
  pendingEvents: LifeEvent[];
  pendingIntents: LifeIntent[];
  lastIntentAt: string | null;
  lastError: string | null;
}

export interface AutonomousLifeLoopOptions {
  storagePath: string;
  tickMs?: number;
  onIntent?: (intent: LifeIntent) => void;
}

const MAX_EVENTS = 256;
const MAX_INTENTS = 64;

function nowIso(): string {
  return new Date().toISOString();
}

function initialState(): AutonomousLifeState {
  const now = nowIso();
  return {
    version: 1,
    startedAt: now,
    lastTickAt: null,
    tickCount: 0,
    phase: 'wake',
    pendingEvents: [],
    pendingIntents: [],
    lastIntentAt: null,
    lastError: null,
  };
}

export class AutonomousLifeLoop {
  private readonly storagePath: string;
  private readonly tickMs: number;
  private readonly onIntent?: (intent: LifeIntent) => void;
  private timer: NodeJS.Timeout | null = null;
  private state: AutonomousLifeState;

  constructor(options: AutonomousLifeLoopOptions) {
    this.storagePath = options.storagePath;
    this.tickMs = Math.max(250, Math.floor(options.tickMs ?? 1000));
    this.onIntent = options.onIntent;
    this.state = this.load();
  }

  start(): void {
    if (this.timer) return;
    this.tick();
    this.timer = setInterval(() => this.tick(), this.tickMs);
    this.timer.unref?.();
  }

  stop(): void {
    if (!this.timer) return;
    clearInterval(this.timer);
    this.timer = null;
    this.persist();
  }

  enqueue(type: string, payload?: unknown): LifeEvent {
    const event: LifeEvent = {
      id: String(Date.now()) + '-' + Math.random().toString(36).slice(2, 10),
      type: String(type).slice(0, 120),
      payload,
      createdAt: nowIso(),
    };
    this.state.pendingEvents.push(event);
    this.state.pendingEvents = this.state.pendingEvents.slice(-MAX_EVENTS);
    this.persist();
    return event;
  }

  getState(): AutonomousLifeState {
    return JSON.parse(JSON.stringify(this.state)) as AutonomousLifeState;
  }

  private tick(): void {
    try {
      const now = new Date();
      const hour = now.getHours();
      const phase: LifePhase =
        hour >= 1 && hour < 6 ? 'sleep' :
        hour >= 9 && hour < 18 ? 'focus' :
        hour >= 22 || hour < 1 ? 'rest' : 'wake';

      this.state.phase = phase;
      this.state.lastTickAt = now.toISOString();
      this.state.tickCount += 1;

      const hasEvents = this.state.pendingEvents.length > 0;
      const interval = phase === 'sleep' ? 60 : phase === 'focus' ? 15 : 30;

      if (this.state.tickCount % interval === 0 || hasEvents) {
        const kind: LifeIntent['kind'] = hasEvents
          ? 'observe'
          : phase === 'sleep'
            ? 'consolidate'
            : phase === 'rest'
              ? 'reflect'
              : 'observe';
        const reason = hasEvents
          ? 'internal event queue has ' + this.state.pendingEvents.length + ' event(s)'
          : 'scheduled ' + phase + ' cycle';
        const intent: LifeIntent = {
          id: String(Date.now()) + '-' + Math.random().toString(36).slice(2, 10),
          kind,
          reason,
          createdAt: nowIso(),
        };
        this.state.pendingIntents.push(intent);
        this.state.pendingIntents = this.state.pendingIntents.slice(-MAX_INTENTS);
        this.state.pendingEvents = hasEvents ? [] : this.state.pendingEvents;
        this.state.lastIntentAt = intent.createdAt;
        this.onIntent?.(intent);
      }

      if (this.state.tickCount % 10 === 0) this.persist();
    } catch (error) {
      this.state.lastError = error instanceof Error ? error.message : String(error);
      this.persist();
    }
  }

  private load(): AutonomousLifeState {
    try {
      const raw = fs.readFileSync(this.storagePath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<AutonomousLifeState>;
      return {
        ...initialState(),
        ...parsed,
        pendingEvents: Array.isArray(parsed.pendingEvents) ? parsed.pendingEvents.slice(-MAX_EVENTS) : [],
        pendingIntents: Array.isArray(parsed.pendingIntents) ? parsed.pendingIntents.slice(-MAX_INTENTS) : [],
      };
    } catch {
      return initialState();
    }
  }

  private persist(): void {
    try {
      fs.mkdirSync(path.dirname(this.storagePath), { recursive: true });
      const tempPath = this.storagePath + '.tmp';
      fs.writeFileSync(tempPath, JSON.stringify(this.state, null, 2), 'utf8');
      fs.renameSync(tempPath, this.storagePath);
    } catch (error) {
      this.state.lastError = error instanceof Error ? error.message : String(error);
    }
  }
}