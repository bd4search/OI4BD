import {OpenRelationModel,openRelationTokens,openRelationRevision,type Role,type RoleExample} from './OpenRelationModel';

export interface ConfirmedRoleExample {text:string;roles:Role[];confirmed:true;}
export interface RoleLearningState {
 version:1;encoderRevision:typeof openRelationRevision;updates:number;
 examples:ConfirmedRoleExample[];weights:Array<[string,number[]]>;
}
export interface RoleLearningResult {
 accepted:boolean;reason:string;updates:number;examples:number;capacity:number;scope:string;
 lossBefore?:number;lossAfter?:number;weightDeltaL1?:number;retentionAccuracyBefore?:number;retentionAccuracyAfter?:number;
}
const labels:Role[]=['S','R','V','O'];
const rows=(e:ConfirmedRoleExample):RoleExample=>({words:openRelationTokens(e.text),roles:e.roles});
const key=(e:ConfirmedRoleExample)=>JSON.stringify(openRelationTokens(e.text));
export function validateConfirmedRoleExample(input:unknown):asserts input is ConfirmedRoleExample{
 const e=input as ConfirmedRoleExample;
 if(!e||e.confirmed!==true||typeof e.text!=='string'||!e.text.trim()||e.text.length>1200||!Array.isArray(e.roles))throw new Error('Explicit confirmed token labels required');
 const words=openRelationTokens(e.text);
 if(words.length<4||words.length>32||e.roles.length!==words.length||e.roles.some(r=>!labels.includes(r))||
    !e.roles.includes('S')||!e.roles.includes('R'))throw new Error('Invalid confirmed token labels');
 for(const role of ['S','R','V'] as Role[]){
  const indexes=e.roles.flatMap((r,i)=>r===role?[i]:[]);
  if(indexes.some((x,i)=>i>0&&x!==indexes[i-1]+1))throw new Error('Noncontiguous role labels');
 }
}
function measure(model:OpenRelationModel,examples:RoleExample[]){
 let loss=0,correct=0,count=0;
 for(const e of examples)model.roleScores(e.words).forEach((p,i)=>{
  const label=labels.indexOf(e.roles[i]);loss-=Math.log(Math.max(1e-15,p[label]));
  correct+=Number(p.indexOf(Math.max(...p))===label);count++;
 });
 return {loss:loss/Math.max(1,count),accuracy:correct/Math.max(1,count)};
}
/** Human-confirmed role supervision, NOT autonomous/general language learning.
 * It optimizes token roles, not the truth of the sentence or a neural cell model.
 */
export class ExperienceRoleLearner {
 private model=new OpenRelationModel();
 private examples:ConfirmedRoleExample[]=[];
 private readonly seed=this.model.seedRoleExamples();
 public predict(text:string){
  const direct=this.model.predict(text);
  if(direct||!/^[\p{L}\p{M}\p{N}_'’ -]+\?$/u.test(text.trim()))return direct;
  const words=openRelationTokens(text);
  const patterns=new Map<string,{roles:Role[];subjects:Set<string>;relations:Set<string>}>();
  for(const example of this.examples){
   if(!example.text.trim().endsWith('?')||example.roles.includes('V'))continue;
   const row=rows(example);
   if(row.words.length!==words.length||row.words.some((word,i)=>row.roles[i]==='O'&&word!==words[i]))continue;
   const id=row.roles.join('');
   const pattern=patterns.get(id)??{roles:row.roles,subjects:new Set<string>(),relations:new Set<string>()};
   pattern.subjects.add(row.words.filter((_,i)=>row.roles[i]==='S').join(' '));
   pattern.relations.add(row.words.filter((_,i)=>row.roles[i]==='R').join(' '));
   patterns.set(id,pattern);
  }
  const supported=[...patterns.values()].filter(p=>p.subjects.size>=2&&p.relations.size>=2);
  return supported.length===1?this.model.predict(text,supported[0].roles):null;
 }
 public summary(){return {updates:this.examples.length,examples:this.examples.length,capacity:32,scope:'human-confirmed-role-sgd-not-general-language-or-biological-learning'};}
 public exportState():RoleLearningState{return {version:1,encoderRevision:openRelationRevision,updates:this.examples.length,examples:structuredClone(this.examples),weights:this.model.exportRoleWeights()};}
 public importState(input:unknown):void{
  const s=input as RoleLearningState;
  if(!s||s.version!==1||s.encoderRevision!==openRelationRevision||!Array.isArray(s.examples)||s.examples.length>32||s.updates!==s.examples.length)throw new Error('Invalid role-learning checkpoint');
  s.examples.forEach(validateConfirmedRoleExample);
  if(new Set(s.examples.map(key)).size!==s.examples.length)throw new Error('Duplicate role-learning examples');
  const candidate=new OpenRelationModel();candidate.importRoleWeights(s.weights);
  const baseline=measure(new OpenRelationModel(),this.seed),actual=measure(candidate,this.seed);
  if(actual.accuracy<baseline.accuracy||actual.loss>baseline.loss+.02||
     (s.examples.length&&measure(candidate,s.examples.map(rows)).accuracy<1))throw new Error('Role-learning checkpoint fails retention gate');
  if(!s.examples.length&&JSON.stringify(candidate.exportRoleWeights())!==JSON.stringify(new OpenRelationModel().exportRoleWeights()))throw new Error('Unattributed role weights');
  this.model=candidate;this.examples=structuredClone(s.examples);
 }
 public learn(input:unknown):RoleLearningResult{
  validateConfirmedRoleExample(input);const e=structuredClone(input),old=this.examples.find(x=>key(x)===key(e));
  if(old)return {accepted:false,reason:JSON.stringify(old.roles)===JSON.stringify(e.roles)?'duplicate':'conflicting-labels',...this.summary()};
  if(this.examples.length>=32)return {accepted:false,reason:'capacity',...this.summary()};
  const candidate=new OpenRelationModel();candidate.importRoleWeights(this.model.exportRoleWeights());
  const replay=[...this.examples,e].map(rows),before=measure(this.model,[rows(e)]),retentionBefore=measure(this.model,this.seed);
  for(let epoch=0;epoch<8;epoch++){
   for(const ex of replay)candidate.fitRoles(ex,.025);
   // Rehearsal of the original grammar prevents a single example replacing it.
   for(const ex of this.seed)candidate.fitRoles(ex,.001);
  }
  const after=measure(candidate,[rows(e)]),retentionAfter=measure(candidate,this.seed);
  const previous=this.examples.map(rows),retained=!previous.length||measure(candidate,previous).accuracy>=measure(this.model,previous).accuracy;
  let weightDeltaL1=0;const original=new Map(this.model.exportRoleWeights());
  for(const [feature,row] of candidate.exportRoleWeights())row.forEach((w,i)=>{weightDeltaL1+=Math.abs(w-(original.get(feature)?.[i]??0));});
  const seedBaseline=measure(new OpenRelationModel(),this.seed);
  const accepted=after.loss<before.loss-1e-12&&after.accuracy===1&&retained&&
   retentionAfter.accuracy>=Math.max(retentionBefore.accuracy,seedBaseline.accuracy)&&
   retentionAfter.loss<=Math.min(retentionBefore.loss,seedBaseline.loss)+.02&&weightDeltaL1>0;
  if(accepted){this.model=candidate;this.examples.push(e);}
  return {accepted,reason:accepted?'updated':'retention-or-supervision-gate',lossBefore:before.loss,lossAfter:after.loss,
   weightDeltaL1:accepted?weightDeltaL1:0,retentionAccuracyBefore:retentionBefore.accuracy,retentionAccuracyAfter:retentionAfter.accuracy,...this.summary()};
 }
}
