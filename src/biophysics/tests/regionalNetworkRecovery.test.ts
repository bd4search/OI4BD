import assert from 'node:assert/strict';
import {test} from 'node:test';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {OrganicBrain} from '../OrganicBrain';
import {DistributedConnectomeArchitecture} from '../DistributedConnectomeArchitecture';
const json=<T>(x:T):T=>JSON.parse(JSON.stringify(x));

test('regional owner and every delayed projection are in the actual selected physical transaction',()=>{
 const brain=new OrganicBrain();brain.step(.1);
 const saved=brain.captureSelectedPhysicalCheckpoint();assert.equal(saved.schema,'oi.selected-physical-owners.v10');
 assert.deepEqual(saved.regionalNetwork,brain.getDistributedConnectome().exportCheckpoint());
 assert.equal(saved.regionalNetwork.histories.length,18);
 assert.equal(brain.getRecoveryOwnerManifest().owners.find(o=>o.id==='distributedConnectome')!.selectedCoverage,'declared-owner');
 assert.equal(saved.wholeBrainContinuation,false);
 assert.ok(brain.getRecoveryOwnerManifest().uncoveredOrPartialOwnerIds.includes('cognitiveMemory'));
});

test('regional clock drift is repaired at the existing controller anchor without rewinding cognition/body',()=>{
 const brain=new OrganicBrain();brain.step(.1);const saved=json(brain.captureSelectedPhysicalCheckpoint());
 const cognition=brain.getCognitiveMemory().snapshot(),body=brain.getOrganicBody().getState();
 brain.getDistributedConnectome().step(.1,{Cortex:1});
 assert.ok(brain.getOwnedClockReport().mismatchedOwners.includes('region:connectome'));
 assert.throws(()=>brain.captureSelectedPhysicalCheckpoint(),/aligned/);
 brain.restoreSelectedPhysicalCheckpoint(saved);
 assert.deepEqual(brain.captureSelectedPhysicalCheckpoint(),saved);
 assert.deepEqual(brain.getCognitiveMemory().snapshot(),cognition);assert.deepEqual(brain.getOrganicBody().getState(),body);
 assert.equal(brain.getOwnedClockReport().aligned,true);
});

test('sparse late regional history is rejected before any native region or weight changes',()=>{
 const network=new DistributedConnectomeArchitecture();network.step(10,{Cortex:1});
 const before=network.exportCheckpoint(),bad=json(before);
 bad.state.regions.Cortex.activity=.9;bad.state.projections[bad.histories[0].id].weight=.9;
 delete bad.histories[bad.histories.length-1];
 assert.throws(()=>network.importCheckpoint(bad),/ownership/);
 assert.deepEqual(network.exportCheckpoint(),before);
});

test('late malformed network payload cannot partially change preceding selected cells, organs or oscillators',()=>{
 const brain=new OrganicBrain();brain.step(.1);const before=brain.captureSelectedPhysicalCheckpoint();
 for(const mutate of [(s:typeof before)=>{delete s.regionalNetwork.histories[17];},
  s=>{s.regionalNetwork.histories[17].checkpoint.timeMs+=1;},
  s=>{s.regionalNetwork.state.timeMs+=1;},
  s=>{s.regionalNetwork.state.projections[s.regionalNetwork.histories[0].id].delayMs+=1;},
  s=>{(s.regionalNetwork as any).extra=1;}]){
  const bad=json(before);bad.sensory.retina.state.adaptation=.99;mutate(bad);
  assert.throws(()=>brain.restoreSelectedPhysicalCheckpoint(bad));
  assert.deepEqual(brain.captureSelectedPhysicalCheckpoint(),before);
 }
});

test('previous selected format lacks regional history and cannot be silently upgraded or used to teleport controller time',()=>{
 const brain=new OrganicBrain();brain.step(.1);const before=brain.captureSelectedPhysicalCheckpoint(),old:any=json(before);
 old.schema='oi.selected-physical-owners.v9';delete old.regionalNetwork;
 assert.throws(()=>brain.restoreSelectedPhysicalCheckpoint(old),/explicit migration/);
 assert.deepEqual(brain.captureSelectedPhysicalCheckpoint(),before);
 const fresh=new OrganicBrain(),initial=fresh.captureSelectedPhysicalCheckpoint();
 assert.throws(()=>fresh.restoreSelectedPhysicalCheckpoint(before),/anchor/);
 assert.deepEqual(fresh.captureSelectedPhysicalCheckpoint(),initial);
});

test('selected regional repair restores the next network response on the same input, not merely a displayed activity',()=>{
 const a=new OrganicBrain(),b=new OrganicBrain();a.step(.1);b.step(.1);
 const saved=json(a.captureSelectedPhysicalCheckpoint());
 b.getDistributedConnectome().step(.1,{Cortex:1});b.restoreSelectedPhysicalCheckpoint(saved);
 for(const [dt,drive] of [[.1,1],[.25,.3],[.05,0]]){
  assert.deepEqual(a.getDistributedConnectome().step(dt,{Cortex:drive,Thalamus:1-drive}),
   b.getDistributedConnectome().step(dt,{Cortex:drive,Thalamus:1-drive}));
 }
 // These explicit native-owner calls now drift from controller time. They do
 // not prove next-frame equality of all the other, uncheckpointed owners.
 assert.equal(a.getOwnedClockReport().aligned,false);
});

test('regional delays and plastic weights give the same next responses in a fresh independent process',()=>{
 const network=new DistributedConnectomeArchitecture();
 network.step(30,{Cortex:1,Hippocampus:.5});network.step(10,{Brainstem:.8});
 const cp=json(network.exportCheckpoint()),schedule=[[.1,1],[.25,.2],[.05,0]];
 const expected=schedule.map(([dt,drive])=>network.step(dt,{Cortex:drive}));
 const digest=(x:unknown)=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
 const code=`import {DistributedConnectomeArchitecture} from ${JSON.stringify(new URL('../DistributedConnectomeArchitecture.ts',import.meta.url).href)};
 import {createHash} from 'node:crypto';let text='';for await(const part of process.stdin)text+=part;
 const {cp,schedule}=JSON.parse(text),n=new DistributedConnectomeArchitecture();n.importCheckpoint(cp);
 const output=schedule.map(([dt,drive])=>n.step(dt,{Cortex:drive}));
 process.stdout.write(createHash('sha256').update(JSON.stringify(output)).digest('hex'));`;
 const child=spawnSync(process.execPath,['--import','tsx','--input-type=module','-e',code],
  {input:JSON.stringify({cp,schedule}),encoding:'utf8',windowsHide:true,timeout:30000});
 assert.equal(child.status,0,child.stderr);assert.equal(child.stdout,digest(expected));
});

test('joint selected reset returns the original network history and all previously supported owners to baseline',()=>{
 const brain=new OrganicBrain(),initial=brain.captureSelectedPhysicalCheckpoint();brain.step(.1);brain.reset();
 assert.deepEqual(brain.captureSelectedPhysicalCheckpoint(),initial);
});
