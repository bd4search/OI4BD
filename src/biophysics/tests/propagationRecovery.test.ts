import assert from 'node:assert/strict';
import {test} from 'node:test';
import {AxonTract} from '../AxonTract';
import {DendriticArbor} from '../DendriticArbor';
import {NeuralCircuit} from '../NeuralCircuit';
const json=<T>(x:T):T=>JSON.parse(JSON.stringify(x));

for(const isMyelinated of [true,false])test(`axon JSON continuation preserves every subsequent segment/gate (${isMyelinated})`,()=>{
 const a=new AxonTract({isMyelinated}),b=new AxonTract({isMyelinated});
 a.injectHillockCurrent(.2);
 for(let i=0;i<75;i++)a.step(.01);
 const saved=json(a.exportCheckpoint());b.importCheckpoint(saved);
 for(let i=0;i<125;i++){
  if(i===25){a.driveFromSomaVoltage(25);b.driveFromSomaVoltage(25);}
  if(i===50){a.driveFromSomaVoltage(-65);b.driveFromSomaVoltage(-65);}
  a.step(.01);b.step(.01);
  assert.deepEqual(b.getState(),a.getState());
  assert.equal(b.getLastSomaTransferChargePc(),a.getLastSomaTransferChargePc());
 }
 assert.deepEqual(b.exportCheckpoint(),a.exportCheckpoint());
 saved.segments[0].voltageMv=0;assert.notEqual(b.getSegments()[0].getVoltage(),0);
});

test('soma boundary and integrated transfer charge survive restore without repeating the input command',()=>{
 const a=new AxonTract(),b=new AxonTract();
 a.driveFromSomaVoltage(-35);a.step(.02);
 b.importCheckpoint(json(a.exportCheckpoint()));
 assert.equal(b.getLastSomaTransferChargePc(),a.getLastSomaTransferChargePc());
 a.step(.02);b.step(.02);assert.deepEqual(b.exportCheckpoint(),a.exportCheckpoint());
});

test('late gate corruption, geometry mismatch and conflicting boundary modes fail atomically',()=>{
 const a=new AxonTract(),before=a.exportCheckpoint();
 const corrupt=json(before);corrupt.segments.at(-1)!.gates[0].m=1.1;
 const geometry=json(before);geometry.config.diameterMicrons*=2;
 const boundary=json(before);boundary.boundary.somaCoupled=true;boundary.boundary.currentNa=1;
 for(const cp of [corrupt,geometry,boundary]){
  assert.throws(()=>a.importCheckpoint(cp));assert.deepEqual(a.exportCheckpoint(),before);
 }
 const different=new AxonTract({numNodes:3});assert.throws(()=>different.importCheckpoint(before));
});

test('dendritic delayed bAP and calcium continue exactly after JSON restore',()=>{
 const a=new DendriticArbor(),b=new DendriticArbor();
 a.step(.02,30,5,40);b.importCheckpoint(json(a.exportCheckpoint()));
 assert.ok(a.exportCheckpoint().bapDelay.segments.some(x=>x.startValue>0));
 for(let i=0;i<80;i++)assert.deepEqual(a.step(.02,-65,10,40),b.step(.02,-65,10,40));
 assert.deepEqual(a.exportCheckpoint(),b.exportCheckpoint());
});

test('dendritic zero time freezes the pending delay queue; invalid frames/checkpoints are atomic',()=>{
 const a=new DendriticArbor();a.step(.02,30,5,40);const before=a.exportCheckpoint();
 a.step(0,50,100,100);assert.deepEqual(a.exportCheckpoint(),before);
 for(const dt of [-1,NaN,Infinity]){assert.throws(()=>a.step(dt));assert.deepEqual(a.exportCheckpoint(),before);}
 const bad=json(before);bad.bapDelay.segments[0].endValue=2;
 assert.throws(()=>a.importCheckpoint(bad));assert.deepEqual(a.exportCheckpoint(),before);
});

function circuit(){const c=new NeuralCircuit();c.addNeuron('a');c.addNeuron('b');c.connect('a','b');return c;}
test('circuit propagation checkpoint validates all owners before committing and labels its partial scope',()=>{
 const source=circuit(),target=circuit();source.step(.1,new Map([['a',.1]]));
 const cp=json(source.exportPropagationCheckpoint()),before=target.exportPropagationCheckpoint();
 const bad=json(cp);bad.axons.at(-1)!.checkpoint.segments.at(-1)!.voltageMv=NaN;
 assert.throws(()=>target.importPropagationCheckpoint(bad));assert.deepEqual(target.exportPropagationCheckpoint(),before);
 const membranes=target.exportMembraneCheckpoint(),clocks=target.getOwnedClockReadout();
 target.importPropagationCheckpoint(cp);assert.deepEqual(target.exportPropagationCheckpoint(),cp);
 assert.deepEqual(target.exportMembraneCheckpoint(),membranes);
 assert.deepEqual(target.getOwnedClockReadout(),clocks);
 assert.equal(cp.wholeCircuitContinuation,false);
 const overclaim=json(cp) as any;overclaim.wholeCircuitContinuation=true;
 assert.throws(()=>target.importPropagationCheckpoint(overclaim));
 const wrong=json(cp);wrong.axons[0].targetId='a';
 assert.throws(()=>target.importPropagationCheckpoint(wrong));
 assert.deepEqual(target.exportPropagationCheckpoint(),cp);
});
