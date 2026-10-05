/** @license SPDX-License-Identifier: Apache-2.0
 * B2 validation: repeated document exposure -> hippocampal assembly ->
 * distributed engram consolidation -> cellular persistence recovery.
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
  'Airway inflammation, bronchial hyperresponsiveness and environmental or genetic factors can contribute to asthma symptoms.',
].join('\n\n');

const first=await engine.learnDocument('B2 Validation Document',source,'text/plain');
const firstCellular=first.cellularConsolidation;
const firstConcepts=engine.getConceptAssemblyState();
const firstHippocampus=engine.getHippocampalLearningState();

assert(first.newConceptsLearned>=2,'B2: first exposure did not create document concepts');
assert((firstCellular?.distributedEngramCount??0)>=2,'B2: distributed engrams were not created');
assert((firstCellular?.meanConsolidation??0)>0,'B2: initial distributed consolidation is inactive');

const second=await engine.learnDocument('B2 Validation Document',source,'text/plain');
const secondCellular=second.cellularConsolidation;
const secondConcepts=engine.getConceptAssemblyState();
const secondHippocampus=engine.getHippocampalLearningState();

assert(secondConcepts.length===firstConcepts.length,'B2: repeated exposure created duplicate concept assemblies');
assert(secondHippocampus.assemblies.length===firstHippocampus.assemblies.length,'B2: repeated exposure created duplicate hippocampal assemblies');
assert(secondConcepts.every(x=>x.encodingCount>=2),'B2: concept assembly encodingCount did not strengthen');
assert(secondHippocampus.assemblies.every(x=>x.encodingCount>=2),'B2: hippocampal encodingCount did not strengthen');
assert(secondHippocampus.distributedEngrams.every(x=>x.exposureCount>=2),'B2: distributed exposureCount did not strengthen');
assert((secondCellular?.meanConsolidation??0)>(firstCellular?.meanConsolidation??0),'B2: repeated exposure did not increase consolidation');
assert((secondCellular?.meanStability??0)>=(firstCellular?.meanStability??0),'B2: distributed engram stability regressed');
assert((secondCellular?.totalReplayCount??0)>=(firstCellular?.totalReplayCount??0),'B2: replay state did not persist');

const exported=engine.exportCellularLearningState();
const restoredBrain=new OrganicBrain();
const restoredCortex=new LinguisticCortex(restoredBrain);
const restoredEngine=new DocumentLearningEngine(restoredBrain,restoredCortex);
restoredEngine.importCellularLearningState(exported);
const restored=restoredEngine.getHippocampalLearningState();

assert(restored.assemblies.length===secondHippocampus.assemblies.length,'B2: hippocampal state recovery lost assemblies');
assert(restored.distributedEngrams.length===secondHippocampus.distributedEngrams.length,'B2: persistence recovery lost distributed engrams');
assert(restored.distributedEngrams.every(x=>x.exposureCount>=2),'B2: persistence recovery lost repeated-exposure strengthening');

console.log('B2 repeated exposure: GREEN');
console.log('B2 distributed engram consolidation: GREEN');
console.log('B2 cellular persistence recovery: GREEN');
console.log('OI4BD B2 validation: GREEN');
