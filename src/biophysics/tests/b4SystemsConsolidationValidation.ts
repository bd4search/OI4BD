/** @license SPDX-License-Identifier: Apache-2.0
 * B4 validation: live wake/sleep runtime -> replay -> systems consolidation
 * -> stability preservation -> persistence recovery.
 */
import { OrganicBrain } from '../OrganicBrain';
import { LinguisticCortex } from '../LinguisticCortex';
import { DocumentLearningEngine } from '../DocumentLearningEngine';

const assert=(ok:boolean,msg:string)=>{if(!ok)throw new Error(msg);};

const brain=new OrganicBrain();
const cortex=new LinguisticCortex(brain);
const engine=new DocumentLearningEngine(brain,cortex);

const source=[
  'Asthma is a chronic inflammatory airway disorder with variable respiratory symptoms and reversible airflow limitation.',
  'Airway inflammation and bronchial hyperresponsiveness contribute to asthma symptoms, while environmental and genetic factors influence disease expression.',
].join('\n\n');

await engine.learnDocument('B4 Consolidation Document',source,'text/plain');
await engine.learnDocument('B4 Consolidation Document',source,'text/plain');

const before=engine.getHippocampalLearningState();
const beforeConsolidation=engine.getSystemsConsolidationState();
assert(before.distributedEngrams.length>=2,'B4: no distributed engrams available');
assert(beforeConsolidation.replayEvents===0,'B4: replay started before sleep cycle');

const wake=engine.advanceSystemsConsolidationRuntime(5000,false);
console.log('B4 runtime timing (wake):', wake.runtimeTiming);
const afterWake=engine.getSystemsConsolidationState();
assert(afterWake.wakeTimeMs>beforeConsolidation.wakeTimeMs,'B4: wake runtime did not advance');

const sleep=engine.advanceSystemsConsolidationRuntime(60000,true);
console.log('B4 runtime timing (sleep):', sleep.runtimeTiming);
const afterSleep=engine.getHippocampalLearningState();
const afterSleepConsolidation=engine.getSystemsConsolidationState();
assert(afterSleepConsolidation.sleepTimeMs>=60000,'B4: sleep runtime did not advance');
assert(afterSleepConsolidation.replayEvents>afterWake.replayEvents,'B4: sleep replay did not occur');
assert(afterSleepConsolidation.meanConsolidation>beforeConsolidation.meanConsolidation,'B4: systems consolidation did not strengthen');
assert(afterSleepConsolidation.meanStability>=beforeConsolidation.meanStability,'B4: sleep reduced engram stability');
assert(afterSleep.distributedEngrams.length===before.distributedEngrams.length,'B4: healthy consolidated engrams were lost during sleep');

const wakeAgain=engine.advanceSystemsConsolidationRuntime(120000,false);
console.log('B4 runtime timing (wake-again):', wakeAgain.runtimeTiming);
const finalState=engine.getHippocampalLearningState();
assert(wakeAgain.consolidationEvents>afterSleepConsolidation.consolidationEvents,'B4: live wake heartbeat did not advance consolidation clock');
assert(finalState.distributedEngrams.length<=afterSleep.distributedEngrams.length,'B4: controlled forgetting invariant violated');

const exported=engine.exportCellularLearningState();
const restoredBrain=new OrganicBrain();
const restoredCortex=new LinguisticCortex(restoredBrain);
const restoredEngine=new DocumentLearningEngine(restoredBrain,restoredCortex);
restoredEngine.importCellularLearningState(exported);
const restored=restoredEngine.getSystemsConsolidationState();
assert(restored.sleepTimeMs===finalState.systemsConsolidation?.sleepTimeMs,'B4: sleep time was not persisted');
assert(restored.replayEvents===finalState.systemsConsolidation?.replayEvents,'B4: replay count was not persisted');
assert(restored.meanStability>=0 && restored.meanStability<=1,'B4: restored stability is invalid');

console.log('B4 wake maintenance: GREEN');
console.log('B4 sleep replay: GREEN');
console.log('B4 systems consolidation: GREEN');
console.log('B4 controlled forgetting invariant: GREEN');
console.log('B4 persistence recovery: GREEN');
console.log('OI4BD B4 validation: GREEN');
