import {test} from 'node:test';
import assert from 'node:assert/strict';
import {isDeepStrictEqual} from 'node:util';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {HippocampusCircuit} from '../HippocampusCircuit';
import {AdaptiveAssemblyMemory} from '../AdaptiveAssemblyMemory';
import {OrganicBrain} from '../OrganicBrain';
import {AnatomicalLearningBridge,type AnatomicalLearningConfig} from '../AnatomicalLearningBridge';
import {parseMorphologySwc} from '../MorphologyCable';
const f=(id:string,activation=1)=>({id,activation});
const observation=(id:string)=>({id,sourceId:'test-observation',features:[f('shared-a'),f('shared-b'),f('context-'+id)]});
const json=<T>(v:T):T=>JSON.parse(JSON.stringify(v));
const equal=(a:unknown,b:unknown)=>assert.ok(isDeepStrictEqual(a,b),'Anatomy/assembly state mismatch');
const anatomy=():AnatomicalLearningConfig=>({profile:{schema:'oi.morphology-cable.v1',source:{dataset:'synthetic fixture',specimenId:'123',morphologySha256:'a'.repeat(64)},
  coordinateUnit:'um',unitEvidence:{source:'synthetic um',independentlyVerified:false},parameters:{specificCapacitanceUfPerCm2:1,specificLeakMsPerCm2:.1,axialResistivityOhmCm:150,restingPotentialMv:-65},
  parameterEvidence:{kind:'model-assumption',source:'analytic fixture',conditions:'passive, not human calibrated'},
  nodes:parseMorphologySwc('1 1 0 0 0 2 -1\n2 3 10 0 0 1 1\n3 3 100 0 0 1 -1')},readoutNodes:['1','2','3'],activationScaleMv:10,minimumActivation:.00001});

test('unlabelled observations allocate assemblies, reuse similar patterns, and transfer to unseen context via weights',()=>{
  const m=new AdaptiveAssemblyMemory();assert.deepEqual(m.recall([f('shared-a')]),[]);
  const first=m.observe(observation('one')),second=m.observe(observation('two'));assert.ok(first.createdAssembly);assert.equal(second.createdAssembly,false);assert.equal(first.assemblyId,second.assemblyId);
  const predicted=m.recall([f('shared-a'),f('shared-b'),f('never-seen-context')]);assert.equal(predicted[0].id,first.assemblyId);
  const other=m.observe({id:'other',sourceId:'s',features:[f('unrelated')]});assert.notEqual(other.assemblyId,first.assemblyId);
  const cp=m.exportCheckpoint();for(const c of cp.learner.connections)c.weight=0;
  const cut=new AdaptiveAssemblyMemory();cut.importCheckpoint(cp);assert.deepEqual(cut.recall([f('shared-a'),f('shared-b')]),[]);
  assert.equal(cut.getState().assemblyCount,2);
});
test('over 256 observations and eight features remain distinct without any supplied category label',()=>{
  const m=new AdaptiveAssemblyMemory();for(let i=0;i<300;i++)m.observe({id:'e'+i,sourceId:'s',features:[f('feature-'+i)]});
  assert.equal(m.getState().assemblyCount,300);assert.equal(m.getState().featureCount,600);
  assert.equal(m.recall([f('feature-0')])[0].id,'@assembly:1');assert.equal(m.recall([f('feature-299')])[0].id,'@assembly:300');
});
test('duplicate/reordered observations do not reinforce; source conflicts, reserved IDs and budgets reject before mutation',()=>{
  const m=new AdaptiveAssemblyMemory({maxExperiences:1}),o=observation('one');m.observe(o);const before=m.exportCheckpoint();
  assert.equal(m.observe({...o,features:[...o.features].reverse()}).learned,false);equal(m.exportCheckpoint(),before);
  for(const bad of [{...o,sourceId:'other'},{...observation('new')},{...observation('bad'),features:[f('@assembly:1')]},
    {...observation('bad'),features:[f('x',NaN)]},{...observation('bad'),extra:1}]){
    assert.throws(()=>m.observe(bad));equal(m.exportCheckpoint(),before);
  }
});
test('prototype eligibility prevents an unrelated context from producing cortical recall drive',()=>{
  const m=new AdaptiveAssemblyMemory();m.observe(observation('one'));
  assert.deepEqual(m.recall([f('shared-a'),f('unrelated-1'),f('unrelated-2')]),[]);assert.equal(m.getState().recallDrive,0);
  assert.deepEqual(m.recall([f('১২.৫')]),[]);
});
test('checkpoint rebuilds prototypes and continues exact next allocations/weights; late evidence mismatch is atomic',()=>{
  const a=new AdaptiveAssemblyMemory(),b=new AdaptiveAssemblyMemory();a.observe(observation('one'));a.step(.1);
  b.importCheckpoint(json(a.exportCheckpoint()));equal(a.observe(observation('two')),b.observe(observation('two')));
  equal(a.recall([f('shared-a'),f('shared-b')]),b.recall([f('shared-a'),f('shared-b')]));equal(a.exportCheckpoint(),b.exportCheckpoint());
  const before=b.exportCheckpoint();for(const mutate of [(cp:any)=>{cp.observations[1].sourceId='wrong';},(cp:any)=>{cp.observations[0].assemblyId='@assembly:8';},
    (cp:any)=>{cp.observations.push(cp.observations[0]);},(cp:any)=>{cp.learner.experiences.pop();}]){
    const cp=json(before);mutate(cp);assert.throws(()=>b.importCheckpoint(cp));equal(b.exportCheckpoint(),before);
  }
  b.reset();equal(b.exportCheckpoint(),new AdaptiveAssemblyMemory().exportCheckpoint());
});
test('new anatomy bridge stages without mutation and rejects unknown/malformed ports atomically',()=>{
  const bridge=new AnatomicalLearningBridge(anatomy()),memory=new AdaptiveAssemblyMemory();bridge.queue(new Map([['2',.001]]),true);
  const before=bridge.exportCheckpoint(),frame=bridge.prepare(.1,memory);equal(bridge.exportCheckpoint(),before);assert.equal(memory.getState().assemblyCount,0);
  assert.ok(frame.assemblies.observations.length>0);assert.equal(frame.cable.timeMs,.1);
  assert.throws(()=>bridge.queue(new Map([['bad',1]]),true));equal(bridge.exportCheckpoint(),before);
  const bad=json(before);bad.pending.push(bad.pending[0]);assert.throws(()=>bridge.importCheckpoint(bad));equal(bridge.exportCheckpoint(),before);
});
test('actual OrganicBrain clocks and passive anatomy drive automatic learning and real cortical feedback',()=>{
  const b=new OrganicBrain({anatomicalLearning:anatomy()});b.queueAnatomicalInput(new Map([['2',.001]]),true);
  const first=b.step(.1);assert.equal(first.hippocampusState.assemblies.assemblyCount,1);assert.equal(first.hippocampusState.assemblies.recallDrive,0);
  b.queueAnatomicalInput(new Map([['2',.001]]),false);const next=b.step(.1);
  assert.ok(next.hippocampusState.assemblies.recallDrive>0);
  const a=b.getHippocampus().getAnatomicalState()!;assert.equal(a.timeMs,next.timeMs);assert.equal(a.roots.length,2);assert.equal(a.featureCount,2);
  assert.equal(a.energyLoopIntegrated,false);assert.equal(a.projectionHumanCalibrated,false);
  const saved=json(b.captureSelectedPhysicalCheckpoint()),cut=json(saved);
  for(const edge of cut.memorySupport.hippocampus.children.assemblies.learner.connections)edge.weight=0;
  cut.memorySupport.hippocampus.children.assemblies.learner.recallDrive=0;
  const high=new OrganicBrain({anatomicalLearning:anatomy()}),low=new OrganicBrain({anatomicalLearning:anatomy()});high.step(.2);low.step(.2);
  high.restoreSelectedPhysicalCheckpoint(saved);low.restoreSelectedPhysicalCheckpoint(cut);high.step(.1);low.step(.1);
  assert.ok(high.getCorticalRoleNeuron('Associative_B1')!.getState().injectedCurrent>low.getCorticalRoleNeuron('Associative_B1')!.getState().injectedCurrent);
});
test('anatomy learning budget failure rejects before controller, membrane, body or cable advancement',()=>{
  const b=new OrganicBrain({anatomicalLearning:anatomy(),experienceCapacity:{maxExperiences:1}});
  b.queueAnatomicalInput(new Map([['2',.001]]),true);b.step(.1);
  b.queueAnatomicalInput(new Map([['2',.001]]),true);const before=json(b.captureSelectedPhysicalCheckpoint());
  assert.throws(()=>b.step(.1),/budget/);equal(json(b.captureSelectedPhysicalCheckpoint()),before);
});
test('joint selected recovery preserves pending electrodes and exact next learning; invalid late anatomy cannot partially restore',()=>{
  const a=new OrganicBrain({anatomicalLearning:anatomy()}),b=new OrganicBrain({anatomicalLearning:anatomy()});a.step(.1);b.step(.1);
  a.queueAnatomicalInput(new Map([['2',.001]]),true);const saved=json(a.captureSelectedPhysicalCheckpoint());b.restoreSelectedPhysicalCheckpoint(saved);
  a.step(.1);b.step(.1);equal(json(a.captureSelectedPhysicalCheckpoint()),json(b.captureSelectedPhysicalCheckpoint()));
  const before=json(b.captureSelectedPhysicalCheckpoint()),bad=json(before);bad.memorySupport.hippocampus.children.anatomy.state.cable.voltageMv[2]=NaN;
  assert.throws(()=>b.restoreSelectedPhysicalCheckpoint(bad));equal(json(b.captureSelectedPhysicalCheckpoint()),before);
  const plain=new OrganicBrain();plain.step(.2);assert.throws(()=>plain.restoreSelectedPhysicalCheckpoint(before),/Anatomical/);
  b.reset();assert.equal(b.getHippocampus().getAnatomicalState()!.timeMs,0);assert.equal(b.getHippocampus().getAssemblies().getState().assemblyCount,0);
});

test('selected repair includes assembly and anatomical clocks without rewriting the controller clock',()=>{
  const b=new OrganicBrain({anatomicalLearning:anatomy()});b.queueAnatomicalInput(new Map([['2',.001]]),true);b.step(.1);
  const before=json(b.captureSelectedPhysicalCheckpoint());b.getHippocampus().step(.03);
  const clocks=b.getOwnedClockReport();assert.ok(clocks.mismatchedOwners.includes('anatomy:cable'));assert.ok(clocks.mismatchedOwners.includes('learning:assemblies'));
  assert.throws(()=>b.captureSelectedPhysicalCheckpoint(),/aligned/);b.restoreSelectedPhysicalCheckpoint(before);
  assert.equal(b.getOwnedClockReport().clocksMs.controller,.1);equal(json(b.captureSelectedPhysicalCheckpoint()),before);
});

test('fresh process resumes the owned anatomy, pending electrodes, prototypes and exact next response/learning',()=>{
  const h=new HippocampusCircuit({},anatomy());h.queueAnatomicalInput(new Map([['2',.001]]),true);h.step(.1);
  h.queueAnatomicalInput(new Map([['2',.001]]),true);const checkpoint=json(h.exportCheckpoint());h.step(.1);
  const code=`import fs from 'node:fs';import {HippocampusCircuit} from ${JSON.stringify(new URL('../HippocampusCircuit.ts',import.meta.url).href)};
    const data=JSON.parse(fs.readFileSync(0,'utf8'));const h=new HippocampusCircuit({},data.anatomy);h.importCheckpoint(data.checkpoint);h.step(.1);process.stdout.write(JSON.stringify(h.exportCheckpoint()));`;
  const child=spawnSync(process.execPath,['--import','tsx','--input-type=module','-e',code],{cwd:fileURLToPath(new URL('../../../',import.meta.url)),
    input:JSON.stringify({anatomy:anatomy(),checkpoint}),encoding:'utf8',timeout:20000,maxBuffer:4*1024*1024});
  assert.equal(child.status,0,child.stderr||String(child.error));equal(JSON.parse(child.stdout),json(h.exportCheckpoint()));
});
