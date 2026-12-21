import type { OrganicBrain } from './OrganicBrain';
import type { CognitivePipelineResult } from './CognitivePipelineEngine';
import { safeChatTrace, safeRuntimeSnapshot } from '../utils/testDiagnostics';

export function runtimeTestSnapshot(brain: OrganicBrain) {
  try {
    const state = brain.exportState().state;
    const neurons = Object.values(state.cortexState.neuronMetabolism ?? {});
    const sum = (key: 'atpUnitsGenerated' | 'oxygenConsumedMolecules' | 'glucoseOxidizedMolecules') =>
      neurons.reduce((total, n) => total + n[key], 0);
    return safeRuntimeSnapshot({ available: true, simulationTimeMs: state.timeMs,
      neuronCount: Object.keys(state.cortexState.neuronVoltages).length, atpPercentage: state.wholeBrainAtpPercentage,
      generatedAtpUnits: neurons.length ? sum('atpUnitsGenerated') : null,
      oxygenConsumedMolecules: neurons.length ? sum('oxygenConsumedMolecules') : null,
      glucoseOxidizedMolecules: neurons.length ? sum('glucoseOxidizedMolecules') : null });
  } catch { return safeRuntimeSnapshot({ available: false }); }
}
export function chatTestTrace(input: { brain?: OrganicBrain; requestId: string; durationMs: number;
  inputCharacters: number; replyCharacters: number; responsePath: string; personMemorySaved: boolean;
  reasoning?:unknown;
  retrieval?:unknown;
  mechanism?:unknown;
  cognition?: CognitivePipelineResult }) {
  return safeChatTrace({ ...input, brain: undefined, cognition: undefined,
    cognitiveStatus: input.cognition?.status ?? 'not-run', stages: input.cognition?.trace ?? [],
    snapshot: input.brain ? runtimeTestSnapshot(input.brain) : { available: false } });
}
