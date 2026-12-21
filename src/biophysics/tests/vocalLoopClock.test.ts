import assert from 'node:assert/strict';
import {test} from 'node:test';
import {VocalFeedbackLoop} from '../VocalFeedbackLoop';
import {OrganicBrain} from '../OrganicBrain';
import {ReducedVocalTract,neutralVocalControls} from '../ReducedVocalTract';
test('vocal loop restore checks actual sensory clocks before replacing any live owner',()=>{
 const a=new VocalFeedbackLoop();a.cycle(neutralVocalControls());
 const cp=a.exportState();assert.equal(cp.version,2);assert.equal(cp.timingMode,'aligned');
 const target=new VocalFeedbackLoop(),before=target.exportState(),bad=structuredClone(cp);
 const fresh=new OrganicBrain().getNeocortex().exportMembraneCheckpoint();
 // This is a valid single-cell checkpoint but belongs to the wrong interval.
 bad.membranes.neurons[0]=fresh.neurons[0];
 assert.throws(()=>target.importState(bad),/membrane clock mismatch/);assert.deepEqual(target.exportState(),before);
 target.importState(JSON.parse(JSON.stringify(cp)));assert.deepEqual(target.exportState(),cp);
 const oldAligned:any=structuredClone(cp);oldAligned.version=1;delete oldAligned.timingMode;
 target.importState(oldAligned);assert.deepEqual(target.exportState(),cp);
 const compressedBrain=new OrganicBrain();
 for(const id of ['Sensory_A1','Sensory_A2'])compressedBrain.getNeocortex().getNeuron(id)!.step(6.4);
 const oldCompressed:any=structuredClone(oldAligned);oldCompressed.membranes=compressedBrain.getNeocortex().exportMembraneCheckpoint();
 assert.throws(()=>target.importState(oldCompressed),/compressed checkpoints require explicit migration/);
 assert.deepEqual(target.exportState(),cp);
 const wrongMode:any=structuredClone(cp);wrongMode.timingMode='legacy-compressed';
 assert.throws(()=>target.importState(wrongMode));assert.deepEqual(target.exportState(),cp);
});
test('a reset routing epoch cannot masquerade as a continuous feedback loop',()=>{
 const source=new VocalFeedbackLoop();source.cycle(neutralVocalControls());const cp=source.exportState();
 const target=new VocalFeedbackLoop(),before=target.exportState();
 delete cp.ear!.routing;delete cp.ear!.routingStartSample;
 assert.throws(()=>target.importState(cp),/routing clock/);assert.deepEqual(target.exportState(),before);
});
test('changing vocal controls on a schedule retains sample-exact owner continuation',()=>{
 const a=new ReducedVocalTract(),b=new ReducedVocalTract();
 a.render(500,neutralVocalControls());b.importState(JSON.parse(JSON.stringify(a.exportState())));
 for(const command of [neutralVocalControls(),{...neutralVocalControls(),pressure:0},{...neutralVocalControls(),tension:2,areas:new Array(12).fill(.5)}]){
  const whole=a.render(2000,command),x=b.render(700,command),y=b.render(1300,command);
  assert.deepEqual([...whole],[...x,...y]);assert.deepEqual(a.exportState(),b.exportState());
 }
});
