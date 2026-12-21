import assert from 'node:assert/strict';
import {test,after} from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {validateDocumentCommit} from '../validateDocumentCommit';
import type {DocumentDetail} from '../DocumentLearningEngine';

const root=fs.mkdtempSync(path.join(os.tmpdir(),'oi-document-commit-'));
process.env.NW_DATA_DIR=root;
const {PersonBrainSessionEngine}=await import('../PersonBrainSessionEngine');
const registry=path.join(root,'person_brain_engrams.json');
after(()=>{if(path.dirname(root)!==os.tmpdir()||!path.basename(root).startsWith('oi-document-commit-'))throw new Error('Unsafe cleanup');fs.rmSync(root,{recursive:true,force:true});});
function fixture(){
  const document:[string,DocumentDetail]=['boundary fixture',{title:'boundary fixture',fileType:'text/plain',learnedAt:'2026-10-25T00:00:00Z',factCount:1,
    facts:[{conceptId:'doc_fixture',topic:'fixture',statement:'Amber is the marker.',keywords:['amber'],vector:[1,0,0,0,0,0,0,0],synapticWeight:1}]}];
  const cellular={version:2,concepts:[{conceptId:'doc_fixture',neuronIds:['ASSEMBLY_fixture'],prototype:[1,0,0,0,0,0,0,0],activation:.5,salience:.5,strength:.5,encodingCount:1,lastActivationMs:0}],
    hippocampus:{timeMs:0,nextDG:1,assemblies:[],synapses:[],distributedEngrams:[]}};
  return {document,cellular};
}
test('invalid version, nonfinite values, duplicate IDs and malformed vectors fail closed',()=>{
  const f=fixture();
  for(const change of [(x:any)=>{x.cellular.version=999;},(x:any)=>{x.document[1].facts[0].synapticWeight=NaN;},
    (x:any)=>{x.cellular.concepts.push(x.cellular.concepts[0]);},(x:any)=>{x.cellular.concepts[0].prototype=[1];},
    (x:any)=>{x.document[1].factCount=2;},(x:any)=>{x.cellular.hippocampus.synapses=[{id:'s',pre:'a',post:'b'}];}]){
    const bad=structuredClone(f);change(bad);assert.throws(()=>validateDocumentCommit([bad.document],bad.cellular),/Invalid document worker checkpoint/);
  }
});
test('unknown owner and late malformed checkpoint do not create or replace any runtime',()=>{
  const p=new PersonBrainSessionEngine(),f=fixture(),before=p.brainCount();
  assert.throws(()=>p.commitDocument('not-authorized',f.document,f.cellular),/existing authenticated owner/);
  assert.equal(p.brainCount(),before);
  const a=p.get('alice');const cells=a.brain.getNeocortex().exportMembraneCheckpoint();
  const bad=structuredClone(f);bad.cellular.hippocampus.nextDG=-1;
  assert.throws(()=>p.commitDocument('alice',bad.document,bad.cellular));
  assert.equal(p.get('alice'),a);assert.deepEqual(a.brain.getNeocortex().exportMembraneCheckpoint(),cells);
});
test('successful commit detaches retained worker objects and preserves the SAME biological owner',()=>{
  const p=new PersonBrainSessionEngine(),f=fixture(),before=p.get('alice');
  const membranes=before.brain.getNeocortex().exportMembraneCheckpoint();
  p.commitDocument('alice',f.document,f.cellular);
  const committed=p.get('alice');assert.equal(committed.brain,before.brain);
  assert.deepEqual(committed.brain.getNeocortex().exportMembraneCheckpoint(),membranes);
  f.document[1].facts[0].statement='Mutated outside commit';f.document[1].facts[0].keywords[0]='changed';f.cellular.concepts[0].prototype[0]=99;
  assert.equal(committed.docs.exportEngramState()[0][1].facts[0].statement,'Amber is the marker.');
  assert.deepEqual(committed.docs.exportCellularLearningState().concepts[0].prototype,[1,0,0,0,0,0,0,0]);
  assert.equal(before.docs.exportEngramState().length,0);
  const restored=new PersonBrainSessionEngine().get('alice');
  assert.deepEqual(restored.docs.exportEngramState(),committed.docs.exportEngramState());
  assert.deepEqual(restored.docs.exportCellularLearningState(),committed.docs.exportCellularLearningState());
});
test('actual disk failure retains all previous document/cognitive/cell state without partial multi-document commit',()=>{
  const p=new PersonBrainSessionEngine(),a=p.get('alice'),f=fixture();
  const before=structuredClone({docs:a.docs.exportEngramState(),cellular:a.docs.exportCellularLearningState(),
    phase1:a.cognitive.exportState(),phase2:a.cognitive.exportPhase2State(),membranes:a.brain.getNeocortex().exportMembraneCheckpoint()});
  fs.renameSync(registry,registry+'.preserved');fs.mkdirSync(registry);
  try{
    assert.throws(()=>p.commitDocuments('alice',[f.document,['second',{...f.document[1],title:'second'}]],f.cellular));
    assert.equal(p.get('alice'),a);
    assert.deepEqual({docs:a.docs.exportEngramState(),cellular:a.docs.exportCellularLearningState(),phase1:a.cognitive.exportState(),
      phase2:a.cognitive.exportPhase2State(),membranes:a.brain.getNeocortex().exportMembraneCheckpoint()},before);
  }finally{fs.rmdirSync(registry);fs.renameSync(registry+'.preserved',registry);}
});
