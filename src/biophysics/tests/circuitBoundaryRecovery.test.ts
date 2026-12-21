import assert from 'node:assert/strict';
import {test} from 'node:test';
import {isDeepStrictEqual} from 'node:util';
import {NeuralCircuit} from '../NeuralCircuit';
import {OrganicBrain} from '../OrganicBrain';
import {VisualSensoryProcessingEngine} from '../VisualSensoryProcessingEngine';
import {AuditorySensoryProcessingEngine} from '../AuditorySensoryProcessingEngine';
import {SomatosensoryProcessingEngine} from '../SomatosensoryProcessingEngine';
const json=<T>(value:T):T=>JSON.parse(JSON.stringify(value));
const equal=(a:unknown,b:unknown)=>assert.ok(isDeepStrictEqual(a,b),'Selected circuit recovery state mismatch');
function make(){const c=new NeuralCircuit();c.addNeuron('a');c.addNeuron('b');c.connect('a','b');return c;}
const factories=[
  ()=>new VisualSensoryProcessingEngine(),()=>new AuditorySensoryProcessingEngine(),()=>new SomatosensoryProcessingEngine(),
] as const;
const drive=(dtMs:number)=>({dtMs,luminance:.7,contrast:.4,motion:.3,colorContrast:.2,spatialDetail:.6,
  soundIntensity:.8,frequency:.3,temporalModulation:.2,spatialCue:.4,touch:.8,proprioception:.2,
  temperature:.3,nociceptiveDrive:.1,bodyLocation:.6,attentionGain:.8,corticalFeedback:.3});
for(const [index,factory] of factories.entries())test(`sensory region ${index}: exact JSON continuation and strict detached validation`,()=>{
  const a=factory(),b=factory();for(let i=0;i<10;i++)a.step(drive(.1));
  const saved=json(a.exportCheckpoint());b.importCheckpoint(saved);
  for(let i=0;i<20;i++)equal(a.step(drive([.01,.2,1][i%3])),b.step(drive([.01,.2,1][i%3])));
  const before=b.exportCheckpoint();
  for(const change of [(cp:any)=>{cp.state[Object.keys(cp.state)[0]]=NaN;},cp=>{cp.state.extra=0;},
    cp=>{delete cp.state[Object.keys(cp.state)[0]];},cp=>{cp.model='future';},
    cp=>{cp.state[Object.keys(cp.state)[0]]=2;}]){
    const bad=json(before);change(bad);assert.throws(()=>b.importCheckpoint(bad));equal(b.exportCheckpoint(),before);
  }
  const detachedState=saved.state as unknown as Record<string,number>;
  detachedState[Object.keys(detachedState)[0]]=0;
  equal(b.exportCheckpoint(),before);b.reset();equal(b.exportCheckpoint(),factory().exportCheckpoint());
});

test('boundary restores histories/delivery at the same circuit time without restoring membrane owners',()=>{
  const a=make(),b=make();a.step(.1,new Map([['a',.1]]));b.step(.1,new Map([['a',.2]]));
  a.setMetabolicDelivery({oxygenFraction:.3,glucoseFraction:.4,oxidativeCapacity:.5});
  const cp=json(a.exportRuntimeBoundaryCheckpoint()),membranes=b.exportMembraneCheckpoint(),clocks=b.getOwnedClockReadout();
  assert.ok(cp.synapticCurrentTraces.length>0);
  b.importRuntimeBoundaryCheckpoint(cp);equal(b.exportRuntimeBoundaryCheckpoint(),cp);
  equal(b.exportMembraneCheckpoint(),membranes);equal(b.getOwnedClockReadout(),clocks);
  cp.previousVoltages[0][1]=123;assert.notEqual(b.exportRuntimeBoundaryCheckpoint().previousVoltages[0][1],123);
});

test('boundary rejects foreign/duplicate traces, missing voltage owners, topology changes and clock teleport atomically',()=>{
  const c=make();c.step(.1);const before=c.exportRuntimeBoundaryCheckpoint();
  for(const change of [(cp:typeof before)=>{cp.timeMs+=1;},cp=>{cp.previousVoltages.pop();},
    cp=>{cp.previousVoltages[1][0]=cp.previousVoltages[0][0];},cp=>{cp.synapticCurrentTraces.push(['missing',1]);},
    cp=>{cp.synapticCurrentTraces.push([...cp.synapticCurrentTraces[0]]);},
    cp=>{cp.metabolicDelivery.oxygenFraction=2;},cp=>{(cp.metabolicDelivery as any).extra=0;},
    cp=>{cp.topology.connections[0].targetId='a';},cp=>{(cp as any).wholeCircuitContinuation=true;}]){
    const bad=json(before);change(bad);assert.throws(()=>c.importRuntimeBoundaryCheckpoint(bad));equal(c.exportRuntimeBoundaryCheckpoint(),before);
  }
  const different=make();different.connectElectrical('a','b',.01);different.step(.1);
  assert.throws(()=>different.importRuntimeBoundaryCheckpoint(before));
  c.reset();assert.equal(c.exportRuntimeBoundaryCheckpoint().timeMs,0);
  assert.deepEqual(c.exportRuntimeBoundaryCheckpoint().synapticCurrentTraces,[]);
  assert.throws(()=>c.importRuntimeBoundaryCheckpoint(before),/matching clock/);
});

test('restored trace is used by the next actual synaptic recurrence, not merely echoed in a report',()=>{
  const a=make(),b=make();a.step(.1);b.step(.1);
  const cp=json(a.exportRuntimeBoundaryCheckpoint()),id=cp.synapticCurrentTraces[0][0];
  cp.synapticCurrentTraces[0][1]+=.4;b.importRuntimeBoundaryCheckpoint(cp);
  a.step(.01);b.step(.01);
  const trace=(c:NeuralCircuit)=>c.exportRuntimeBoundaryCheckpoint().synapticCurrentTraces.find(([key])=>key===id)![1];
  assert.ok(Math.abs((trace(b)-trace(a))-.35*.4)<1e-10);
  assert.notEqual(a.getNeuron('b')!.getState().membranePotential,b.getNeuron('b')!.getState().membranePotential);
});

test('restored fuel-delivery control reaches actual neuronal respiration',()=>{
  const a=make(),b=make();a.step(.1);b.step(.1);
  const cp=json(a.exportRuntimeBoundaryCheckpoint());cp.metabolicDelivery={oxygenFraction:0,glucoseFraction:0,oxidativeCapacity:0};
  b.importRuntimeBoundaryCheckpoint(cp);
  const before=a.getNeuron('a')!.getMitochondria().getMetabolicState();
  const deprived=b.getNeuron('a')!.getMitochondria().getMetabolicState();
  a.step(.1);b.step(.1);
  assert.ok(a.getNeuron('a')!.getMitochondria().getMetabolicState().deliveredOxygenMolecules>before.deliveredOxygenMolecules);
  assert.equal(b.getNeuron('a')!.getMitochondria().getMetabolicState().deliveredOxygenMolecules,deprived.deliveredOxygenMolecules);
});

test('base and inherited cortical fields are inventoried without calling exporter methods',()=>{
  const brain=new OrganicBrain(),c=brain.getNeocortex(),before=c.exportMembraneCheckpoint();
  const m=c.getRecoveryOwnerManifest();
  assert.ok(m.fields.some(f=>f.id==='previousVoltages'&&f.coverage==='runtime-boundary'));
  assert.ok(m.fields.some(f=>f.id==='internalSelfStateEngine'&&f.coverage==='not-in-selected-bundle'));
  assert.ok(m.uncoveredFieldIds.includes('cognitiveWorkspace'));
  assert.ok(m.fields.find(f=>f.id==='neurons')!.entries.every(e=>e.checkpointApi.validate));
  (c as any).futureRegion=new VisualSensoryProcessingEngine();
  (c as any).futureRegion.exportCheckpoint=()=>{throw new Error('Inventory must not call exporters');};
  assert.ok(c.getRecoveryOwnerManifest().uncoveredFieldIds.includes('futureRegion'));equal(c.exportMembraneCheckpoint(),before);
  assert.equal(brain.getRecoveryOwnerManifest().corticalInventory.wholeCircuitContinuation,false);
});

test('current joint transaction restores circuit/region owners; old incomplete v1 is never auto-upgraded',()=>{
  const brain=new OrganicBrain();brain.step(.1);const cp=json(brain.captureSelectedPhysicalCheckpoint());
  const c=brain.getNeocortex();c.setMetabolicDelivery({oxygenFraction:0,glucoseFraction:0,oxidativeCapacity:0});
  c.getVisualSensory().step(drive(1));c.getAuditorySensory().step(drive(1));c.getSomatosensory().step(drive(1));
  brain.restoreSelectedPhysicalCheckpoint(cp);equal(brain.captureSelectedPhysicalCheckpoint(),cp);
  const old:any=json(cp);old.schema='oi.selected-physical-owners.v1';delete old.circuitBoundary;delete old.sensoryRegions;
  assert.throws(()=>brain.restoreSelectedPhysicalCheckpoint(old),/explicit migration required/);
  equal(brain.captureSelectedPhysicalCheckpoint(),cp);
  brain.reset();assert.equal(brain.captureSelectedPhysicalCheckpoint().circuitBoundary.timeMs,0);
});

test('late region corruption and mismatched circuit history leave every earlier selected owner unchanged',()=>{
  const brain=new OrganicBrain();brain.step(.1);const before=brain.captureSelectedPhysicalCheckpoint();
  for(const change of [(cp:typeof before)=>{cp.sensoryRegions.somatosensory.state.somatotopicPrecision=2;},
    cp=>{cp.circuitBoundary.synapticCurrentTraces[0][1]=NaN;},cp=>{cp.circuitBoundary.timeMs+=.1;},
    cp=>{(cp.sensoryRegions as any).wholeCircuitContinuation=true;},cp=>{(cp as any).extra=1;}]){
    const bad=json(before);change(bad);assert.throws(()=>brain.restoreSelectedPhysicalCheckpoint(bad));
    equal(brain.captureSelectedPhysicalCheckpoint(),before);
  }
});
