/** @license SPDX-License-Identifier: Apache-2.0
 * Phase 18: reduced-order active dendritic computation.
 */
export type DendriticBranch = 'basal' | 'tuft';
import {checkpointTree,checkpointRange,compatibleConfig} from './checkpointValidation';
export interface DendriticInput {
  branch: DendriticBranch; amplitudePa: number; dtMs: number;
  glutamateFraction?: number; inhibitoryFraction?: number; bAPFraction?: number;
}
export interface DendriticComputationState {
  basalDrivePa: number; tuftDrivePa: number; spatialCoincidence: number;
  temporalIntegration: number; nmdaCoincidence: number; calciumPlateau: number;
  bapFacilitation: number; nonlinearOutput: number; branchOutput: number;
  basalVoltageProxyMv: number; tuftVoltageProxyMv: number;
}
const c01=(x:number)=>Math.max(0,Math.min(1,x));
export class DendriticComputationEngine {
  private readonly tauMs:number; private readonly nmdaThresholdPa:number;
  private readonly plateauThreshold:number; private readonly maxPlateau:number;
  private basalDrivePa=0; private tuftDrivePa=0; private temporalIntegration=0;
  private spatialCoincidence=0; private nmdaCoincidence=0; private calciumPlateau=0;
  private bapFacilitation=0; private nonlinearOutput=0; private branchOutput=0;
  constructor(config:{tauMs?:number;nmdaThresholdPa?:number;plateauThreshold?:number;maxPlateau?:number}={}) {
    this.tauMs=config.tauMs??20; this.nmdaThresholdPa=config.nmdaThresholdPa??20;
    this.plateauThreshold=config.plateauThreshold??0.65; this.maxPlateau=config.maxPlateau??1;
  }
  public step(inputs:DendriticInput[]):DendriticComputationState {
    if(!Array.isArray(inputs)) throw new Error('inputs must be an array');
    let basal=0,tuft=0,glu=0,inh=0,bap=0;
    for(const input of inputs){
      if(!Number.isFinite(input.amplitudePa)||!Number.isFinite(input.dtMs)||input.dtMs<0) throw new Error('dendritic input amplitude and dt must be finite; dt must be non-negative');
      const exc=Math.max(0,input.amplitudePa), f=c01(input.inhibitoryFraction??0);
      if(input.branch==='basal') basal+=exc*(1-f); else if(input.branch==='tuft') tuft+=exc*(1-f); else throw new Error('unknown dendritic branch');
      glu+=c01(input.glutamateFraction??0)*exc; inh+=f*exc; bap=Math.max(bap,c01(input.bAPFraction??0));
    }
    const dt=inputs.length?Math.max(...inputs.map(i=>i.dtMs)):0, a=dt?1-Math.exp(-dt/this.tauMs):0;
    const total=Math.max(0,basal+tuft);
    this.basalDrivePa=basal; this.tuftDrivePa=tuft;
    this.spatialCoincidence=total>0?c01(2*Math.min(basal,tuft)/Math.max(total,1)):0;
    this.temporalIntegration=c01(this.temporalIntegration*(1-a)+a*c01(total/100));
    const gluDrive=c01(glu/Math.max(total,1));
    this.nmdaCoincidence=c01((total/Math.max(this.nmdaThresholdPa,1))*gluDrive*(0.5+0.5*this.spatialCoincidence));
    this.bapFacilitation=bap*(0.4+0.6*this.nmdaCoincidence);
    const net=c01(0.45*c01(total/80)+0.25*this.temporalIntegration+0.2*this.spatialCoincidence+0.1*this.bapFacilitation-0.25*c01(inh/Math.max(total,1)));
    if(this.nmdaCoincidence>=this.plateauThreshold) this.calciumPlateau=Math.min(this.maxPlateau,this.calciumPlateau+Math.max(0.05,a));
    else this.calciumPlateau=Math.max(0,this.calciumPlateau-Math.max(0.02,a*0.5));
    this.nonlinearOutput=c01(net+0.45*this.calciumPlateau+0.2*this.bapFacilitation);
    this.branchOutput=c01(0.55*c01(basal/80)+0.45*c01(tuft/60)+0.35*this.spatialCoincidence+0.25*this.calciumPlateau-0.2*c01(inh/Math.max(total,1)));
    return this.getState();
  }
  public getState():DendriticComputationState{return {
    basalDrivePa:this.basalDrivePa,tuftDrivePa:this.tuftDrivePa,spatialCoincidence:this.spatialCoincidence,
    temporalIntegration:this.temporalIntegration,nmdaCoincidence:this.nmdaCoincidence,calciumPlateau:this.calciumPlateau,
    bapFacilitation:this.bapFacilitation,nonlinearOutput:this.nonlinearOutput,branchOutput:this.branchOutput,
    basalVoltageProxyMv:-65+this.basalDrivePa*0.08,tuftVoltageProxyMv:-65+this.tuftDrivePa*0.12+this.calciumPlateau*40
  };}
  public exportCheckpoint(){return {schema:'oi.dendritic-computation.v1' as const,
    config:{tauMs:this.tauMs,nmdaThresholdPa:this.nmdaThresholdPa,plateauThreshold:this.plateauThreshold,maxPlateau:this.maxPlateau},
    runtime:{basalDrivePa:this.basalDrivePa,tuftDrivePa:this.tuftDrivePa,temporalIntegration:this.temporalIntegration,
      spatialCoincidence:this.spatialCoincidence,nmdaCoincidence:this.nmdaCoincidence,calciumPlateau:this.calciumPlateau,
      bapFacilitation:this.bapFacilitation,nonlinearOutput:this.nonlinearOutput,branchOutput:this.branchOutput}};}
  public validateCheckpoint(input:unknown):ReturnType<DendriticComputationEngine['exportCheckpoint']>{
    const template=this.exportCheckpoint(),cp=checkpointTree(input,template);compatibleConfig(cp.config,template.config);
    if(cp.config.tauMs<=0||cp.config.nmdaThresholdPa<0||cp.config.maxPlateau<0)throw new Error('Unsupported dendritic checkpoint configuration');
    checkpointRange([cp.config.plateauThreshold],0,1);
    const {basalDrivePa,tuftDrivePa,calciumPlateau,...fractions}=cp.runtime;
    checkpointRange([basalDrivePa,tuftDrivePa]);checkpointRange([calciumPlateau],0,this.maxPlateau);
    checkpointRange(Object.values(fractions),0,1);
    if(!Number.isFinite(-65+tuftDrivePa*.12+calciumPlateau*40))throw new Error('Dendritic checkpoint derived voltage overflow');
    return cp;
  }
  public importCheckpoint(input:unknown):void{
    const s=this.validateCheckpoint(input).runtime;
    this.basalDrivePa=s.basalDrivePa;this.tuftDrivePa=s.tuftDrivePa;this.temporalIntegration=s.temporalIntegration;
    this.spatialCoincidence=s.spatialCoincidence;this.nmdaCoincidence=s.nmdaCoincidence;this.calciumPlateau=s.calciumPlateau;
    this.bapFacilitation=s.bapFacilitation;this.nonlinearOutput=s.nonlinearOutput;this.branchOutput=s.branchOutput;
  }
  public reset():void{this.basalDrivePa=0;this.tuftDrivePa=0;this.temporalIntegration=0;this.spatialCoincidence=0;this.nmdaCoincidence=0;this.calciumPlateau=0;this.bapFacilitation=0;this.nonlinearOutput=0;this.branchOutput=0;}
}
