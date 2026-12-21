/** @license SPDX-License-Identifier: Apache-2.0
 * Phase 24: neuron-glia metabolic interaction.
 *
 * Lactate is modeled as one available substrate, not the exclusive neuronal fuel.
 * Glucose/mitochondrial ATP remains authoritative; glial support modulates recovery.
 */
export interface GlialMetabolicState{
  neuronalActivity:number; astrocyteSupport:number; oligodendrocyteSupport:number;
  metabolicDemand:number; supportFraction:number; extracellularGlutamate:number;
  extracellularPotassium:number;
}
import {checkpointTree,checkpointRange} from './checkpointValidation';
export class GlialMetabolicInteractionEngine{
  private state:GlialMetabolicState={neuronalActivity:0,astrocyteSupport:0,oligodendrocyteSupport:0,metabolicDemand:0,supportFraction:0,extracellularGlutamate:0,extracellularPotassium:3.5};
  public step(input:{dtMs:number;spikeRateHz:number;atpPercentage:number;astrocyteLactateSupport?:number;oligodendrocyteSupport?:number;glutamateMm?:number;extracellularKMm?:number}):GlialMetabolicState{
    if(!Number.isFinite(input.dtMs)||input.dtMs<0||!Number.isFinite(input.spikeRateHz)||!Number.isFinite(input.atpPercentage)) throw new Error('metabolic interaction inputs must be finite');
    for (const value of [input.astrocyteLactateSupport,input.oligodendrocyteSupport,input.glutamateMm,input.extracellularKMm]) {
      if (value !== undefined && (!Number.isFinite(value) || value < 0)) throw new Error('Glial signals must be finite and non-negative');
    }
    if(input.dtMs===0)return this.getState();
    const activity=Math.max(0,Math.min(1,input.spikeRateHz/100));
    const energyNeed=Math.max(0,Math.min(1,(100-input.atpPercentage)/100));
    const astro=Math.max(0,Math.min(1,input.astrocyteLactateSupport??0));
    const oligo=Math.max(0,Math.min(1,input.oligodendrocyteSupport??0));
    const support=Math.min(1,0.45*astro+0.35*oligo+0.2*(1-energyNeed));
    this.state={neuronalActivity:activity,astrocyteSupport:astro,oligodendrocyteSupport:oligo,
      metabolicDemand:activity*(0.5+0.5*energyNeed),supportFraction:support,
      extracellularGlutamate:Math.max(0,input.glutamateMm??0),
      extracellularPotassium:Math.max(0,input.extracellularKMm??3.5)};
    return {...this.state};
  }
  public getState():GlialMetabolicState{return {...this.state};}
  public exportCheckpoint(){return {schema:'oi.glial-metabolic-interaction.v1' as const,state:this.getState()};}
  public validateCheckpoint(input:unknown):ReturnType<GlialMetabolicInteractionEngine['exportCheckpoint']>{
    const cp=checkpointTree(input,this.exportCheckpoint());
    const {extracellularGlutamate,extracellularPotassium,...fractions}=cp.state;
    checkpointRange([extracellularGlutamate,extracellularPotassium]);checkpointRange(Object.values(fractions),0,1);return cp;
  }
  public importCheckpoint(input:unknown):void{this.state=this.validateCheckpoint(input).state;}
  public reset():void{this.state={neuronalActivity:0,astrocyteSupport:0,oligodendrocyteSupport:0,metabolicDemand:0,supportFraction:0,extracellularGlutamate:0,extracellularPotassium:3.5};}
}
