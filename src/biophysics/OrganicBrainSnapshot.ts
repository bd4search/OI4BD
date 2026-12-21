/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Canonical OrganicBrain snapshot contract.
 *
 * Phase 2A intentionally defines the persistence boundary without adding
 * serialization or restore behavior. OrganicBrainState remains the single
 * authoritative biological state shape; this wrapper adds only snapshot
 * metadata needed for versioning, validation, and future recovery.
 */

import type { OrganicBrainState } from './OrganicBrain';

export const ORGANIC_BRAIN_SNAPSHOT_SCHEMA_VERSION = 1 as const;
export const ORGANIC_BRAIN_SNAPSHOT_KIND = 'OrganicBrainSnapshot' as const;

export interface OrganicBrainSnapshotMetadata {
  /** Monotonic schema version for the persisted snapshot contract. */
  schemaVersion: typeof ORGANIC_BRAIN_SNAPSHOT_SCHEMA_VERSION;
  /** Stable discriminator for snapshot consumers. */
  kind: typeof ORGANIC_BRAIN_SNAPSHOT_KIND;
  /** ISO-8601 timestamp describing when the snapshot was created. */
  capturedAt: string;
  /** The component that owns the biological state in this snapshot. */
  stateOwner: 'OrganicBrain';
}

export interface OrganicBrainSnapshot {
  metadata: OrganicBrainSnapshotMetadata;
  /** Canonical biological brain state returned by OrganicBrain.step(). */
  state: OrganicBrainState;
}

/**
 * Narrow runtime guard for the snapshot envelope.
 *
 * This validates only the Phase 2A envelope. Deep biological-state
 * validation belongs to the snapshot validation/recovery work in later
 * Phase 2 sub-phases.
 */
const REQUIRED_STATE_FIELDS: readonly (keyof OrganicBrainState)[] = [
  'timeMs','isSleeping','cortexState','hippocampusState','amygdalaState',
  'basalGangliaState','cerebellumState','hypothalamusState','neurovascularState',
  'gapJunctionState','neuromodulators','csf','glymphatic','oscillator',
  'thalamocorticalGating','corticoHippocampalFeedback','wholeBrainAtpPercentage',
  'thalamusState','corticalLaminarState','corticalColumnNetworkState',
  'brainstemPopulationNetworkState','populationConnectomeState','brainstemState',
  'distributedConnectomeState','developmentalPlasticityState','structuralRemodelingState',
  'molecularRegulationState','retinaState','cochleaState','spinalCordState',
  'neuromuscularJunctionState','muscleState','corpusCallosumState','cognitiveMemoryState',
  'learningState','reasoningState','wholeBrainIntegrationState','organicBodyState',
  'interoceptiveState','brainBodyClosedLoopState','brainBodyHomeostasisState',
  'wholeOrganismHomeostasisState',
];

function hasRequiredOrganicBrainStateFields(state: unknown): state is OrganicBrainState {
  if (!state || typeof state !== 'object') return false;
  const candidate = state as Record<string, unknown>;
  return (
    typeof candidate.timeMs === 'number' &&
    Number.isFinite(candidate.timeMs) &&
    typeof candidate.isSleeping === 'boolean' &&
    REQUIRED_STATE_FIELDS.every((field) => Object.prototype.hasOwnProperty.call(candidate, field))
  );
}

export function isOrganicBrainSnapshot(value: unknown): value is OrganicBrainSnapshot {
  if (!value || typeof value !== 'object') return false;

  const candidate = value as Partial<OrganicBrainSnapshot>;
  const metadata = candidate.metadata;

  return Boolean(
    metadata &&
    metadata.schemaVersion === ORGANIC_BRAIN_SNAPSHOT_SCHEMA_VERSION &&
    metadata.kind === ORGANIC_BRAIN_SNAPSHOT_KIND &&
    metadata.stateOwner === 'OrganicBrain' &&
    typeof metadata.capturedAt === 'string' &&
    Number.isFinite(Date.parse(metadata.capturedAt)) &&
    candidate.state &&
    typeof candidate.state === 'object' &&
    hasRequiredOrganicBrainStateFields(candidate.state)
  );
}
