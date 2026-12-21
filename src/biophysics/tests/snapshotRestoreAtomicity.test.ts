import assert from 'node:assert/strict';
import {test} from 'node:test';
import {isDeepStrictEqual} from 'node:util';
import {OrganicBrain} from '../OrganicBrain';
function observe(b:OrganicBrain){return {state:b.exportState().state,membranes:b.exportCorticalMembraneCheckpoint(),
 body:b.exportBodyLoopCheckpoint(),synapses:b.getNeocortex().exportSynapticCheckpoint(),
 oscillators:[b.getOscillator().exportCheckpoint(),b.getNeocortex().getOscillator().exportCheckpoint(),b.getHippocampus().getOscillator().exportCheckpoint()]};}
test('late snapshot validation errors cannot partially rewind core, sleep modes or preceding owners',()=>{
 const source=new OrganicBrain();source.setSleepState(true);source.triggerDopamineReward(.7);source.step(.2);
 const target=new OrganicBrain();target.step(.1);const before=observe(target),snapshot=source.exportState();
 for(const mutate of [
  (s:typeof snapshot)=>{s.state.neuromodulators.dopamineUm=NaN;},
  (s:typeof snapshot)=>{s.state.neurovascularState.cerebralBloodFlowMlPerMin=-1;},
  (s:typeof snapshot)=>{s.state.hippocampusState.ca3RecurrentWeights=undefined as any;},
  (s:typeof snapshot)=>{s.state.thalamocorticalGating=2;},
 ]){const bad=structuredClone(snapshot);mutate(bad);assert.throws(()=>target.restoreHydratableSnapshot(bad));assert.ok(isDeepStrictEqual(observe(target),before),'Rejected snapshot changed live owners');}
});
test('valid supported layers restore without advancing or replacing unrelated membrane/body owners',()=>{
 const source=new OrganicBrain();source.setSleepState(true);source.triggerDopamineReward(.5);source.step(.2);
 const target=new OrganicBrain();target.step(.2);const membranes=target.exportCorticalMembraneCheckpoint(),body=target.exportBodyLoopCheckpoint();
 const cp=source.exportState();target.restoreHydratableSnapshot(cp);
 assert.deepEqual(target.exportState().state.neuromodulators,cp.state.neuromodulators);
 assert.deepEqual(target.exportState().state.hippocampusState,cp.state.hippocampusState);
 assert.equal(target.exportState().state.isSleeping,true);
 assert.equal(target.getOscillator().exportCheckpoint().mode,'slowWaveSleep');
 assert.deepEqual(target.exportCorticalMembraneCheckpoint(),membranes);assert.deepEqual(target.exportBodyLoopCheckpoint(),body);
});
