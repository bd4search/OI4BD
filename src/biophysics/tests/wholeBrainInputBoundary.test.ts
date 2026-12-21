import assert from 'node:assert/strict';
import {test} from 'node:test';
import {isDeepStrictEqual} from 'node:util';
import {OrganicBrain} from '../OrganicBrain';

function observe(brain:OrganicBrain){
  const cortex=brain.getNeocortex();
  // Wall-clock capture metadata is not a biological owner.
  return structuredClone({state:brain.exportState().state,clocks:brain.getOwnedClockReport(),
    membranes:brain.exportCorticalMembraneCheckpoint(),body:brain.exportBodyLoopCheckpoint(),
    metabolism:cortex.exportMetabolicCheckpoint(),synapses:cortex.exportSynapticCheckpoint(),
    propagation:cortex.exportPropagationCheckpoint(),oscillators:[brain.getOscillator().exportCheckpoint(),
      cortex.getOscillator().exportCheckpoint(),brain.getHippocampus().getOscillator().exportCheckpoint()]});
}

test('default controller rejects unresolved sensory owners before clocks, energy or reports change',()=>{
  const brain=new OrganicBrain();brain.step(.01);
  const before=observe(brain);
  assert.throws(()=>brain.step(.01,new Map([['unresolved-soma',5]])),/Unresolved cortical input owner/);
  assert.ok(isDeepStrictEqual(observe(brain),before),'Rejected input changed observed biological owners');
  brain.step(.01,new Map([['Sensory_A1',.01]]));
  assert.equal(brain.getOwnedClockReport().aligned,true);
});

test('finite currents whose aggregate overflows reject before advancing any observed owner',()=>{
  const brain=new OrganicBrain();brain.step(.01);
  const before=observe(brain);
  assert.throws(()=>brain.step(.01,new Map([
    ['Sensory_A1',Number.MAX_VALUE],['Sensory_A2',-Number.MAX_VALUE],
  ])),/Sensory magnitude overflow/);
  assert.ok(isDeepStrictEqual(observe(brain),before),'Overflow changed observed biological owners');
});

test('declared modality ports and actual soma owners remain accepted and clock-aligned',()=>{
  const brain=new OrganicBrain();
  brain.step(.01,new Map([['Sensory_A1',.01],['Visual_Afferent',1],
    ['Auditory_Afferent',1],['Somatosensory_Afferent',1]]));
  assert.equal(brain.getOwnedClockReport().aligned,true);
  assert.equal(brain.getOwnedClockReport().clocksMs.controller,.01);
  brain.reset();
  assert.equal(brain.getOwnedClockReport().aligned,true);
  assert.throws(()=>brain.step(.01,new Map([['unresolved-after-reset',1]])),/Unresolved cortical input owner/);
  assert.equal(brain.getOwnedClockReport().clocksMs.controller,0);
});

test('mixed controller intervals preserve reported clocks and each cortical ATP ledger',()=>{
  const brain=new OrganicBrain(),cortex=brain.getNeocortex();
  const ids=cortex.exportMembraneCheckpoint().neurons.map(n=>n.id);
  const energy=()=>ids.map(id=>cortex.getNeuron(id)!.getMitochondria().getState());
  let elapsed=0;
  for(let i=0;i<40;i++){
    const before=energy(),dt=[.01,.02,.05,.1][i%4];
    if(i===10)brain.setSleepState(true);
    if(i===20)brain.setSleepState(false);
    brain.step(dt,new Map([['Auditory_Afferent',i%3],['Sensory_A1',i%2*.02]]),i%5*.02);
    elapsed+=dt;
    const after=energy(),clocks=brain.getOwnedClockReport();
    assert.equal(clocks.aligned,true);
    assert.ok(Math.abs(clocks.clocksMs.controller-elapsed)<1e-12);
    for(let n=0;n<ids.length;n++){
      const a=before[n],b=after[n];
      const consumed=b.totalAtpConsumed-a.totalAtpConsumed;
      const regenerated=b.totalAtpRegenerated-a.totalAtpRegenerated;
      assert.ok(consumed>=0&&regenerated>=0);
      const residual=(b.currentAtp-a.currentAtp)-(regenerated-consumed);
      assert.ok(Math.abs(residual)<1e-7,`Cortical ATP ledger residual for ${ids[n]}`);
    }
  }
  // This tests existing reduced cortical ledgers, not whole-body blood chemistry.
  assert.equal(brain.getOwnedClockReport().allOwnersAudited,false);
});

test('existing document exposure port is explicit abstract input, not an unresolved soma or retinal/audio signal',()=>{
  const b=new OrganicBrain(),rest=new OrganicBrain();
  const state=b.step(.1,new Map([['Document_Afferent',8]])),baseline=rest.step(.1);
  assert.equal(b.getOwnedClockReport().aligned,true);assert.equal(b.getNeocortex().getNeuron('Document_Afferent'),undefined);
  assert.deepEqual(state.retinaState,baseline.retinaState);assert.deepEqual(state.cochleaState,baseline.cochleaState);
  const before=observe(b);assert.throws(()=>b.step(.1,new Map([['Document_Afferent_typo',8]])),/Unresolved/);
  assert.ok(isDeepStrictEqual(observe(b),before));
});
