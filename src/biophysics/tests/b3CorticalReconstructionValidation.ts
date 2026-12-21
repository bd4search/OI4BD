/** @license SPDX-License-Identifier: Apache-2.0
 * B3 validation: cue -> DG/CA3 completion -> distributed cortical
 * reconstruction -> language-ready articulated recall.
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
  'Airway inflammation and bronchial hyperresponsiveness contribute to asthma symptoms, while environmental and genetic factors can influence disease expression.',
  'Asthma management commonly combines trigger control, inhaled medicines and monitoring of symptom and airflow patterns.',
].join('\n\n');

await engine.learnDocument('B3 Reconstruction Document',source,'text/plain');
await engine.learnDocument('B3 Reconstruction Document',source,'text/plain');

const result=engine.reconstructKnowledge('Why does asthma happen?',4);

assert(Boolean(result),'B3: biological reconstruction returned no result');
assert((result?.conceptIds.length??0)>=1,'B3: no engram concept reached reconstruction');
assert((result?.reconstructedText.length??0)>=40,'B3: articulated reconstruction is empty or too short');
assert((result?.pathway||[]).includes('CA3 pattern completion'),'B3: CA3 completion is missing from recall pathway');
assert((result?.pathway||[]).includes('distributed cortical engram spreading'),'B3: cortical engram spreading is missing from recall pathway');
assert((result?.pathway||[]).includes('Broca-style language articulation'),'B3: language articulation stage is missing');
assert((result?.activations||[]).every(x=>x.consolidationStrength>0),'B3: reconstructed trace has no consolidation strength');
assert((result?.activations||[]).some(x=>x.corticalCoverage>0),'B3: cortical reconstruction has zero regional coverage');
assert((result?.activations||[]).some(x=>Object.values(x.regionActivations).some(v=>v>0)),'B3: no association-cortex activation was reconstructed');

const unrelated = engine.reconstructKnowledge('NewWorld integration connectivity check', 4);
assert(unrelated === null, 'B3: unrelated query incorrectly recalled asthma facts');

const exported=engine.exportCellularLearningState();
const restoredBrain=new OrganicBrain();
const restoredCortex=new LinguisticCortex(restoredBrain);
const restoredEngine=new DocumentLearningEngine(restoredBrain,restoredCortex);
await restoredEngine.learnDocument('B3 Reconstruction Document',source,'text/plain');
restoredEngine.importCellularLearningState(exported);
const restored=restoredEngine.reconstructKnowledge('Why does asthma happen?',4);

assert(Boolean(restored),'B3: reconstruction failed after cellular state restoration');
assert(Boolean(restored && restored.conceptIds.some(id=>result!.conceptIds.includes(id))),'B3: restored state did not recover original engram concepts');

console.log('B3 CA3 pattern completion: GREEN');
console.log('B3 distributed cortical reconstruction: GREEN');
console.log('B3 language articulation pathway: GREEN');
console.log('B3 cellular recovery: GREEN');
console.log('OI4BD B3 validation: GREEN');
