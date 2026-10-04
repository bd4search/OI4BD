/** @license SPDX-License-Identifier: Apache-2.0
 * P3 — brainstem nucleus/population substrate.
 */
export type BrainstemPopulationId='LC'|'DR'|'PPT'|'PBN'|'NTS'|'MedRet'|'PontRet'|'SC'|'IC'|'Respiratory'|'Cardiovascular';
export interface BrainstemPopulationState{id:BrainstemPopulationId;activity:number;input:number;output:number;neuromodulation:number;autonomic:number;}
export interface BrainstemPopulationNetworkState{timeMs:number;populations:Record<BrainstemPopulationId,BrainstemPopulationState>;ascendingDrive:number;autonomicIntegration:number;sensoryOrienting:number;motorIntegration:number;homeostaticClosure:number;}
const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));
const s=(x:number,t:number,dt:number,tau=18)=>x+(t-x)*(1-Math.exp(-Math.max(0,dt)/tau));
const IDS:BrainstemPopulationId[]=['LC','DR','PPT','PBN','NTS','MedRet','PontRet','SC','IC','Respiratory','Cardiovascular'];
const make=(id:BrainstemPopulationId):BrainstemPopulationState=>({id,activity:0,input:0,output:0,neuromodulation:0,autonomic:0});
const edges:Record<BrainstemPopulationId,BrainstemPopulationId[]>={LC:['PontRet','PPT'],DR:['PPT','MedRet'],PPT:['PontRet','SC'],PBN:['NTS','Respiratory'],NTS:['MedRet','Cardiovascular'],MedRet:['Respiratory','Cardiovascular'],PontRet:['SC','PPT'],SC:['PPT'],IC:['PPT'],Respiratory:['NTS'],Cardiovascular:['NTS']};
export class BrainstemPopulationNetwork{
 private timeMs=0; private readonly p:Record<BrainstemPopulationId,BrainstemPopulationState>={} as Record<BrainstemPopulationId,BrainstemPopulationState>;
 constructor(){for(const id of IDS)this.p[id]=make(id);}
 public step(input:{dtMs:number;sensory:number;threat:number;interoception:number;motor:number;hypothalamic:number;arousal:number;respiratoryError:number;cardiovascularError:number;sleep:number}):BrainstemPopulationNetworkState{
  if(!Number.isFinite(input.dtMs)||input.dtMs<0)throw new Error('dtMs must be finite and non-negative');this.timeMs+=input.dtMs;
  const x=(id:BrainstemPopulationId)=>this.p[id].activity;
  const base:Record<BrainstemPopulationId,number>={
   LC:c(.42*input.threat+.28*input.sensory+.20*input.arousal+.10*(1-input.sleep)),
   DR:c(.35*input.sleep+.25*(1-input.threat)+.25*input.hypothalamic+.15*input.interoception),
   PPT:c(.35*(1-input.sleep)+.30*input.motor+.20*input.hypothalamic+.15*input.sensory),
   PBN:c(.35*input.interoception+.30*input.threat+.20*input.sensory+.15*x('NTS')),
   NTS:c(.45*input.interoception+.20*input.cardiovascularError+.20*input.respiratoryError+.15*input.sensory),
   MedRet:c(.35*x('NTS')+.25*input.threat+.20*input.respiratoryError+.20*input.hypothalamic),
   PontRet:c(.35*x('PPT')+.25*input.sensory+.20*input.motor+.20*x('LC')),
   SC:c(.60*input.sensory+.25*input.threat+.15*input.motor),
   IC:c(.60*input.sensory+.25*input.interoception+.15*input.motor),
   Respiratory:c(.45*input.respiratoryError+.30*x('MedRet')+.15*x('PBN')+.10*x('PPT')),
   Cardiovascular:c(.45*input.cardiovascularError+.30*x('NTS')+.15*x('MedRet')+.10*x('LC')),
  };
  for(const id of IDS){
   const recurrent=edges[id].reduce((z,n)=>z+x(n),0)/Math.max(1,edges[id].length);
   const target=c(.75*base[id]+.25*recurrent);
   const q=this.p[id];q.input=target;q.activity=s(q.activity,target,input.dtMs);q.output=q.activity;
   q.neuromodulation=c((id==='LC'?q.activity:0.5*q.activity)+(id==='DR'?0.3*q.activity:0));
   q.autonomic=c((id==='NTS'||id==='MedRet'||id==='Respiratory'||id==='Cardiovascular')?q.activity:0);
  }
  const asc=c(.28*x('LC')+.18*x('DR')+.18*x('PPT')+.16*x('PontRet')+.10*x('SC')+.10*x('IC'));
  const aut=c(.30*x('NTS')+.25*x('MedRet')+.25*x('Respiratory')+.20*x('Cardiovascular'));
  const orient=c(.45*x('SC')+.35*x('IC')+.20*x('PBN'));
  const motor=c(.40*x('PPT')+.30*x('PontRet')+.20*x('SC')+.10*input.motor);
  const closure=c(.35*asc+.35*aut+.15*orient+.15*motor);
  return{timeMs:this.timeMs,populations:Object.fromEntries(IDS.map(id=>[id,{...this.p[id]}])) as Record<BrainstemPopulationId,BrainstemPopulationState>,ascendingDrive:asc,autonomicIntegration:aut,sensoryOrienting:orient,motorIntegration:motor,homeostaticClosure:closure};
 }
 public getState():BrainstemPopulationNetworkState{return this.step({dtMs:0,sensory:0,threat:0,interoception:0,motor:0,hypothalamic:0,arousal:0,respiratoryError:0,cardiovascularError:0,sleep:0});}
 public reset():void{this.timeMs=0;for(const id of IDS)this.p[id]=make(id);}
}