/** Pure migration PLANNER: never reads, merges, deletes or rewrites a registry.
 * A shared enduring brain must be selected explicitly, not inferred from which
 * authenticated speaker happens to send the next message. Hashes are supplied
 * by a separate offline inventory; this is not file/hash verification itself. */
export interface ExistingBrainInventory {runtimeKey:string;sha256:string;}
export function planBrainIdentityTransition(input:{brainId:string;primaryRuntimeKey:string;inventory:ExistingBrainInventory[]}) {
  const key=(x:unknown):x is string=>typeof x==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,159}$/.test(x);
  if(!input||!key(input.brainId)||!key(input.primaryRuntimeKey)||!Array.isArray(input.inventory)||!input.inventory.length||input.inventory.length>1024)
    throw new Error('Invalid explicit brain transition plan');
  const seen=new Set<string>();
  for(const row of input.inventory){
    if(!row||!key(row.runtimeKey)||!(/^[a-f0-9]{64}$/).test(row.sha256)||seen.has(row.runtimeKey))throw new Error('Invalid or duplicate brain inventory');
    seen.add(row.runtimeKey);
  }
  if(!seen.has(input.primaryRuntimeKey))throw new Error('Primary brain is absent from inventory');
  return {schema:'oi.brain-identity-transition-plan.v1' as const,brainId:input.brainId,
    selectedPrimary:{...input.inventory.find(row=>row.runtimeKey===input.primaryRuntimeKey)!},
    preserveUnchanged:input.inventory.map(row=>({...row})).sort((a,b)=>a.runtimeKey.localeCompare(b.runtimeKey)),
    automaticMerge:false as const,applied:false as const,
    requiredBeforeActivation:['verified-quiescent-backup-and-hash-recheck','explicit-primary-and-access-policy-approval',
      'speaker-specific-dialogue-self-report-and-pronoun-context','source-attributed-conflict-preserving-memory-replay',
      'same-brain-worker-locking-and-owner-routing','restart-and-rollback-validation'],
    warning:'Selecting a primary does not import other memories, grant access, or claim full-brain recovery.'};
}
