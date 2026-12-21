import fs from 'node:fs';
import path from 'node:path';

export interface PerceptionResult {
  type: string;
  novelty: number;
  salience: number;
  confidence: number;
  predictionError: number;
  firstSeen: boolean;
  observedAt: string;
}

export interface PerceptionState {
  version: 1;
  totalObservations: number;
  predictionError: number;
  lastObservation: PerceptionResult | null;
  knownPatterns: Record<string, number>;
  recentObservations: PerceptionResult[];
}

function clamp(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export class PredictivePerceptionEngine {
  private readonly storagePath: string;
  private state: PerceptionState;

  constructor(storagePath: string) {
    this.storagePath = storagePath;
    this.state = this.load();
  }

  observe(type: string, payload?: unknown): PerceptionResult {
    const key = String(type).trim().toLowerCase().slice(0, 120);
    const previous = this.state.knownPatterns[key] ?? 0;
    const firstSeen = previous === 0;
    const novelty = firstSeen ? 1 : clamp(1 / Math.sqrt(previous + 1));
    const payloadSignal = payload === undefined ? 0 : 0.15;
    const salience = clamp(novelty * 0.7 + payloadSignal + (key.includes('urgent') ? 0.15 : 0));
    const confidence = firstSeen ? 0.25 : clamp(0.35 + Math.log1p(previous) * 0.12);
    const predictionError = clamp(novelty * (1 - confidence * 0.5));
    const result: PerceptionResult = {
      type: key,
      novelty,
      salience,
      confidence,
      predictionError,
      firstSeen,
      observedAt: new Date().toISOString(),
    };

    this.state.totalObservations += 1;
    this.state.predictionError = clamp(
      this.state.predictionError * 0.8 + predictionError * 0.2,
    );
    this.state.knownPatterns[key] = previous + 1;
    this.state.lastObservation = result;
    this.state.recentObservations.push(result);
    this.state.recentObservations = this.state.recentObservations.slice(-64);
    this.persist();
    return result;
  }

  getState(): PerceptionState {
    return JSON.parse(JSON.stringify(this.state)) as PerceptionState;
  }

  private load(): PerceptionState {
    try {
      const parsed = JSON.parse(fs.readFileSync(this.storagePath, 'utf8')) as Partial<PerceptionState>;
      return {
        version: 1,
        totalObservations: parsed.totalObservations ?? 0,
        predictionError: parsed.predictionError ?? 0,
        lastObservation: parsed.lastObservation ?? null,
        knownPatterns: parsed.knownPatterns ?? {},
        recentObservations: Array.isArray(parsed.recentObservations)
          ? parsed.recentObservations.slice(-64)
          : [],
      };
    } catch {
      return {
        version: 1,
        totalObservations: 0,
        predictionError: 0,
        lastObservation: null,
        knownPatterns: {},
        recentObservations: [],
      };
    }
  }

  private persist(): void {
    try {
      fs.mkdirSync(path.dirname(this.storagePath), { recursive: true });
      const temp = this.storagePath + '.tmp';
      fs.writeFileSync(temp, JSON.stringify(this.state, null, 2), 'utf8');
      fs.renameSync(temp, this.storagePath);
    } catch {
      // Perception must never crash the main life loop.
    }
  }
}