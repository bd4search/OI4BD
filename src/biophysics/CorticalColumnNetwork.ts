/** @license SPDX-License-Identifier: Apache-2.0
 * P1/P2 — cortical column and functional-area architecture.
 */
export type CorticalAreaId='V1'|'A1'|'S1'|'M1'|'PFC'|'Parietal'|'Temporal'|'Insula'|'Cingulate';
export interface CorticalColumnState{ id:string; area:CorticalAreaId; l2_3:number;l4:number;l5:number;l6:number;pv:number;sst:number;vip:number;apicalContext:number;output:number;plasticityTrace:number; }
export interface CorticalAreaState{ id:CorticalAreaId;columns:CorticalColumnState[];thalamicDrive:number;corticocorticalInput:number;recurrentActivity:number;inhibitoryBalance:number;output:number;learningState:number; }
export interface CorticalColumnInput{dtMs:number;visual:number;auditory:number;somatosensory:number;motor:number;association:number;limbic:number;thalamicHigherOrder:number;neuromodulatoryGain:number;developmentalPlasticity:number;leftHemisphereDrive:number;rightHemisphereDrive:number;}
export interface CorticalColumnNetworkState{timeMs:number;areas:Record<CorticalAreaId,CorticalAreaState>;totalExcitatoryActivity:number;totalInhibitoryActivity:number;columnCoherence:number;corticocorticalFlow:number;callosalFlow:number;functionalIntegration:number;plasticity:number;}
const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));
const s=(x:number,t:number,dt:number,tau=20)=>x+(t-x)*(1-Math.exp(-Math.max(0,dt)/tau));
const IDS:CorticalAreaId[]=['V1','A1','S1','M1','PFC','Parietal','Temporal','Insula','Cingulate'];
const TW:Record<CorticalAreaId,number>={V1:1,A1:1,S1:1,M1:.72,PFC:.35,Parietal:.55,Temporal:.5,Insula:.45,Cingulate:.4};
const N:Record<CorticalAreaId,CorticalAreaId[]>={V1:['Parietal','Temporal'],A1:['Temporal','Parietal'],S1:['Parietal','Insula'],M1:['Parietal','Cingulate'],PFC:['Parietal','Temporal','Cingulate'],Parietal:['V1','S1','M1','PFC'],Temporal:['A1','V1','PFC'],Insula:['S1','Cingulate','PFC'],Cingulate:['PFC','Insula','M1']};
const col=(area:CorticalAreaId,i:number):CorticalColumnState=>({id:area+'_column_'+i,area,l2_3:0,l4:0,l5:0,l6:0,pv:0,sst:0,vip:0,apicalContext:0,output:0,plasticityTrace:0});
export class CorticalColumnNetwork{
 private timeMs=0;
 private leftHemisphereDrive=0;
 private rightHemisphereDrive=0;
 private readonly areas:Record<CorticalAreaId,CorticalAreaState>={} as Record<CorticalAreaId,CorticalAreaState>;
 constructor(columnsPerArea=4){const n=Math.max(1,Math.floor(columnsPerArea));for(const id of IDS)this.areas[id]={id,columns:Array.from({length:n},(_,i)=>col(id,i)),thalamicDrive:0,corticocorticalInput:0,recurrentActivity:0,inhibitoryBalance:.5,output:0,learningState:0};}
 public step(i:CorticalColumnInput):CorticalColumnNetworkState{
  if(!Number.isFinite(i.dtMs)||i.dtMs<0)throw new Error('dtMs must be finite and non-negative');
  if(i.dtMs===0)return this.getState();
  this.timeMs+=i.dtMs;
  this.leftHemisphereDrive=i.leftHemisphereDrive;this.rightHemisphereDrive=i.rightHemisphereDrive;
  const x:Record<CorticalAreaId,number>={V1:c(i.visual),A1:c(i.auditory),S1:c(i.somatosensory),M1:c(i.motor),PFC:c(.75*i.association+.25*i.limbic),Parietal:c(.55*i.somatosensory+.45*i.association),Temporal:c(.55*i.auditory+.45*i.association),Insula:c(.65*i.somatosensory+.35*i.limbic),Cingulate:c(.55*i.association+.45*i.limbic)};
  const prev={} as Record<CorticalAreaId,number>;for(const id of IDS)prev[id]=this.areas[id].output;
  const proj=(id:CorticalAreaId)=>c(N[id].reduce((z,n)=>z+prev[n],0)/N[id].length);
  const ctx=c(.45*i.thalamicHigherOrder+.35*i.association+.20*i.limbic), hemi=c(.5*i.leftHemisphereDrive+.5*i.rightHemisphereDrive);
  for(const id of IDS){
   const a=this.areas[id], th=c(x[id]*TW[id]), cc=proj(id), recurrent=a.output;
   const target=c(.42*th+.24*cc+.16*recurrent+.10*ctx+.08*hemi);a.thalamicDrive=th;a.corticocorticalInput=cc;a.recurrentActivity=recurrent;
   for(const q of a.columns){
    q.l4=s(q.l4,c(.82*th+.10*cc+.08*ctx),i.dtMs);
    q.l2_3=s(q.l2_3,c(.52*q.l4+.25*target+.10*q.l6+.08*q.vip),i.dtMs);
    q.l5=s(q.l5,c(.40*q.l2_3+.25*target+.20*q.apicalContext+.05*q.pv),i.dtMs);
    q.l6=s(q.l6,c(.34*q.l5+.30*cc+.20*ctx+.06*q.sst),i.dtMs);
    q.pv=s(q.pv,c(.62*q.l2_3+.20*q.l5-.10*q.vip),i.dtMs,12);
    q.sst=s(q.sst,c(.48*q.l5+.25*q.l6-.08*q.vip),i.dtMs,16);
    q.vip=s(q.vip,c(.34*target+.18*i.neuromodulatoryGain-.10*q.sst),i.dtMs,14);
    q.apicalContext=s(q.apicalContext,c(.55*q.l6+.30*ctx+.15*i.limbic),i.dtMs);
    const inh=c(.48*q.pv+.34*q.sst-.18*q.vip),exc=c(.34*q.l2_3+.24*q.l4+.26*q.l5+.16*q.l6);
    q.output=c(exc*(.75+.25*i.developmentalPlasticity)*(1-.42*inh));
    q.plasticityTrace=s(q.plasticityTrace,c(q.output*i.developmentalPlasticity*(.55+.45*i.neuromodulatoryGain/2)),i.dtMs,80);
   }
   const mean=(k:keyof CorticalColumnState)=>c(a.columns.reduce((z,q)=>z+Number(q[k]),0)/a.columns.length);
   a.output=s(a.output,mean('output'),i.dtMs);a.inhibitoryBalance=c(1-.5*(mean('pv')+mean('sst'))+.2*mean('vip'));a.learningState=mean('plasticityTrace');
  }
  return this.getState();
 }
 public getState():CorticalColumnNetworkState{
  const exc=c(IDS.reduce((z,id)=>z+this.areas[id].output,0)/IDS.length),inh=c(IDS.reduce((z,id)=>z+.5*this.areas[id].inhibitoryBalance,0)/IDS.length);
  const variance=IDS.reduce((z,id)=>z+Math.abs(this.areas[id].output-exc),0)/IDS.length;
  const coherence=c(1-variance),flow=c(IDS.reduce((z,id)=>z+this.areas[id].corticocorticalInput,0)/IDS.length);
  const callosal=c(Math.abs(this.leftHemisphereDrive-this.rightHemisphereDrive)<.35?.5*(this.leftHemisphereDrive+this.rightHemisphereDrive):.35*(this.leftHemisphereDrive+this.rightHemisphereDrive));
  const plasticity=c(IDS.reduce((z,id)=>z+this.areas[id].learningState,0)/IDS.length);
  return{timeMs:this.timeMs,areas:Object.fromEntries(IDS.map(id=>[id,{...this.areas[id],columns:this.areas[id].columns.map(q=>({...q}))}])) as Record<CorticalAreaId,CorticalAreaState>,totalExcitatoryActivity:exc,totalInhibitoryActivity:inh,columnCoherence:coherence,corticocorticalFlow:flow,callosalFlow:callosal,functionalIntegration:c(.30*exc+.20*coherence+.20*flow+.15*callosal+.15*plasticity),plasticity};
 }
 public reset():void{this.timeMs=0;this.leftHemisphereDrive=0;this.rightHemisphereDrive=0;for(const id of IDS){const a=this.areas[id];a.thalamicDrive=0;a.corticocorticalInput=0;a.recurrentActivity=0;a.inhibitoryBalance=.5;a.output=0;a.learningState=0;for(const q of a.columns){q.l2_3=0;q.l4=0;q.l5=0;q.l6=0;q.pv=0;q.sst=0;q.vip=0;q.apicalContext=0;q.output=0;q.plasticityTrace=0;}}}
}
