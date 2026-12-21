/** Node-only, isolated research session. Not a live-account snapshot importer.
 * Reconstructs supported inputs from genesis; replay is deliberately NOT fast hydration.
 */
import {createHash} from 'node:crypto';
import {readdirSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {OrganicBrain,type OrganicBrainState} from './OrganicBrain';
import {NeuralOscillator} from './NeuralOscillator';

type Frame={kind:'frame';dtMs:number;currents:[string,number][];threat:number;motorGoal:number};
type Event=Frame|{kind:'sleep';sleeping:boolean}|{kind:'reward'|'attention';amount:number};
const SCOPE='isolated-default-controller-input-replay-not-live-account-checkpoint' as const;
const MAX_EVENTS=20000,MAX_TIME_MS=2000;
let fingerprint:string|undefined;
function runtimeFingerprint():string{
 if(fingerprint)return fingerprint;
 const dir=fileURLToPath(new URL('.',import.meta.url)),hash=createHash('sha256');
 hash.update(JSON.stringify({node:process.versions.node,v8:process.versions.v8,arch:process.arch,platform:process.platform}));
 // Bind replay to the actual flat source graph, not a manually trusted version label.
 for(const name of readdirSync(dir).filter(n=>/\.(ts|mjs)$/.test(n)).sort()){
  hash.update(name+'\0');hash.update(readFileSync(join(dir,name)));
 }
 return fingerprint=hash.digest('hex');
}
function keys(value:unknown,expected:string[]):void{
 if(!value||typeof value!=='object'||Array.isArray(value)||
  Object.keys(value).sort().join('|')!==[...expected].sort().join('|'))throw new Error('Invalid replay shape');
}
function seedValid(seed:number):void{if(!Number.isInteger(seed)||seed<0||seed>0xffffffff)throw new Error('Replay seed must be uint32');}
function digest(value:unknown):string{return createHash('sha256').update(JSON.stringify(value)).digest('hex');}
function validateEvent(value:unknown):Event{
 const e=value as Event;
 if(e?.kind==='frame'){
  keys(e,['kind','dtMs','currents','threat','motorGoal']);
  if(!Number.isFinite(e.dtMs)||e.dtMs<=0||e.dtMs>1||!Number.isFinite(e.threat)||!Number.isFinite(e.motorGoal)||
   !Array.isArray(e.currents)||e.currents.length>16)throw new Error('Invalid replay frame');
  const ids=new Set<string>();
  for(const pair of e.currents){
   if(!Array.isArray(pair)||pair.length!==2||typeof pair[0]!=='string'||pair[0].length>80||
    ids.has(pair[0])||!Number.isFinite(pair[1])||Math.abs(pair[1])>100)throw new Error('Invalid replay current');
   ids.add(pair[0]);
  }
 }else if(e?.kind==='sleep'){
  keys(e,['kind','sleeping']);if(typeof e.sleeping!=='boolean')throw new Error('Invalid replay sleep');
 }else if(e?.kind==='reward'||e?.kind==='attention'){
  keys(e,['kind','amount']);if(!Number.isFinite(e.amount)||e.amount<0||e.amount>1)throw new Error('Invalid replay modulation');
 }else throw new Error('Unsupported replay event');
 return structuredClone(e);
}

export class ReplayableBrainSession {
 private readonly brain=new OrganicBrain();
 private events:Event[]=[];
 private elapsedMs=0;
 private failed=false;
 private latest:OrganicBrainState|null=null;
 constructor(private readonly seed:number){
  seedValid(seed);
  // All three owned stochastic oscillators are explicitly initialized before any event.
  const owners=[this.brain.getOscillator(),this.brain.getNeocortex().getOscillator(),this.brain.getHippocampus().getOscillator()];
  owners.forEach((owner,i)=>owner.importCheckpoint(new NeuralOscillator((seed+i)>>>0).exportCheckpoint()));
  this.brain.getNeocortex().getCognitiveWorkspace().setTimestampProvider(()=>
   new Date(this.elapsedMs).toISOString());
 }
 private apply(input:Event):void{
  if(this.failed)throw new Error('Replay session failed; discard and reconstruct');
  const e=validateEvent(input);
  if(this.events.length>=MAX_EVENTS||(e.kind==='frame'&&this.elapsedMs+e.dtMs>MAX_TIME_MS))throw new Error('Replay budget exceeded');
  if(e.kind==='frame'&&e.currents.some(([id])=>!this.brain.getNeocortex().getNeuron(id)&&
   !['Visual_Afferent','Auditory_Afferent','Somatosensory_Afferent'].includes(id)))throw new Error('Unknown replay input owner');
  try{
   if(e.kind==='frame'){
    this.latest=this.brain.step(e.dtMs,new Map(e.currents),e.threat,e.motorGoal);
    this.elapsedMs+=e.dtMs;
   }else if(e.kind==='sleep')this.brain.setSleepState(e.sleeping);
   else if(e.kind==='reward')this.brain.triggerDopamineReward(e.amount);
   else this.brain.triggerAcetylcholineAttention(e.amount);
   this.events.push(e);
  }catch(error){this.failed=true;throw error;}
 }
 step(dtMs:number,currents:ReadonlyArray<readonly [string,number]>=[],threat=0,motorGoal=.8):void{
  this.apply({kind:'frame',dtMs,currents:currents.map(([id,current])=>[id,current]),threat,motorGoal});
 }
 setSleepState(sleeping:boolean):void{this.apply({kind:'sleep',sleeping});}
 reward(amount:number):void{this.apply({kind:'reward',amount});}
 attention(amount:number):void{this.apply({kind:'attention',amount});}
 observe(){
  if(this.failed)throw new Error('Failed replay session has no valid observation');
  const cortex=this.brain.getNeocortex();
  return structuredClone({latest:this.latest,clocks:this.brain.getOwnedClockReport(),
   membranes:this.brain.exportCorticalMembraneCheckpoint(),metabolism:cortex.exportMetabolicCheckpoint(),
   synapses:cortex.exportSynapticCheckpoint(),propagation:cortex.exportPropagationCheckpoint(),
   body:this.brain.exportBodyLoopCheckpoint(),oscillators:[this.brain.getOscillator().exportCheckpoint(),
    cortex.getOscillator().exportCheckpoint(),this.brain.getHippocampus().getOscillator().exportCheckpoint()]});
 }
 exportJournal(){
  return {schema:'oi.controller-replay-journal.v1' as const,scope:SCOPE,runtimeFingerprint:runtimeFingerprint(),
   seed:this.seed,events:structuredClone(this.events),elapsedMs:this.elapsedMs,expectedDigest:digest(this.observe()),
   restoration:'recompute-from-genesis' as const,instantStateRestore:false as const,liveAccountModified:false as const};
 }
 static async restore(input:unknown,options:{signal?:AbortSignal;onProgress?:(done:number,total:number)=>void}={}):Promise<ReplayableBrainSession>{
  const aborted=()=>{if(options.signal?.aborted)throw new Error('Controller replay aborted');};aborted();
  keys(input,['schema','scope','runtimeFingerprint','seed','events','elapsedMs','expectedDigest','restoration','instantStateRestore','liveAccountModified']);
  const cp=input as ReturnType<ReplayableBrainSession['exportJournal']>;
  if(cp.schema!=='oi.controller-replay-journal.v1'||cp.scope!==SCOPE||cp.runtimeFingerprint!==runtimeFingerprint()||
   cp.restoration!=='recompute-from-genesis'||cp.instantStateRestore!==false||cp.liveAccountModified!==false||
   !Array.isArray(cp.events)||cp.events.length>MAX_EVENTS||typeof cp.expectedDigest!=='string'||!/^[0-9a-f]{64}$/.test(cp.expectedDigest))throw new Error('Incompatible replay journal');
  seedValid(cp.seed);
  const events=cp.events.map(validateEvent),elapsed=events.reduce((sum,e)=>sum+(e.kind==='frame'?e.dtMs:0),0);
  if(elapsed!==cp.elapsedMs||elapsed>MAX_TIME_MS)throw new Error('Invalid replay clock/budget');
  // Stage on wholly new owners. Caller never receives a partially restored brain.
  const restored=new ReplayableBrainSession(cp.seed);
  for(let i=0;i<events.length;i++){
   aborted();restored.apply(events[i]);
   if((i+1)%32===0||i===events.length-1){
    options.onProgress?.(i+1,events.length);await new Promise<void>(resolve=>setTimeout(resolve,0));
   }
  }
  aborted();
  if(digest(restored.observe())!==cp.expectedDigest)throw new Error('Replay verification mismatch');
  return restored;
 }
}
