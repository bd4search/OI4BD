/**
 * Canonical restore boundary for OrganicBrain snapshots.
 *
 * Phase 2D-1 deliberately defines the hydration contract without pretending
 * that a snapshot has been restored. Each biological subsystem must expose a
 * real state hydration operation before OrganicBrain.importState() can claim
 * full recovery.
 */

import type { OrganicBrainSnapshot } from './OrganicBrainSnapshot';

export const ORGANIC_BRAIN_RESTORE_CONTRACT_VERSION = 1 as const;

export interface OrganicBrainRestoreResult {
  contractVersion: typeof ORGANIC_BRAIN_RESTORE_CONTRACT_VERSION;
  restored: boolean;
  stateOwner: 'OrganicBrain';
  schemaVersion: OrganicBrainSnapshot['metadata']['schemaVersion'];
  reason?: string;
}

/**
 * Phase 2D-1 marker for the future canonical restore operation.
 *
 * Keeping this contract explicit prevents callers from confusing validation
 * or cached-state replacement with actual biological subsystem hydration.
 */
export interface OrganicBrainRestoreBoundary {
  importState(snapshot: OrganicBrainSnapshot): OrganicBrainRestoreResult;
}
