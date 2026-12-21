import { NeuralCircuit64to66, type Circuit64to66State, type Sensory64to66Input } from './NeuralCircuit64to66';
import { NeurovascularCouplingEngine, type NeurovascularCouplingInput, type NeurovascularCouplingState } from './NeurovascularCouplingEngine';
import { OxygenGlucoseDynamicsEngine, type OxygenGlucoseDynamicsInput, type OxygenGlucoseDynamicsState } from './OxygenGlucoseDynamicsEngine';
import { MetabolicStressRecoveryEngine, type MetabolicStressRecoveryInput, type MetabolicStressRecoveryState } from './MetabolicStressRecoveryEngine';
import {checkpointTree} from './checkpointValidation';

export interface Metabolic67to69Input extends Sensory64to66Input {
  /** Upstream NVU flow/baseline ratio; engineering gain, not a molecule stock. */
  vascularFlowGain?:number;
  neurovascular?:Partial<Omit<NeurovascularCouplingInput,'dtMs'>>;
  oxygenGlucose?:Partial<Omit<OxygenGlucoseDynamicsInput,'dtMs'>>;
  metabolicStress?:Partial<Omit<MetabolicStressRecoveryInput,'dtMs'>>;
}

export interface Circuit67to69State extends Circuit64to66State {
  neurovascular:NeurovascularCouplingState;
  oxygenGlucose:OxygenGlucoseDynamicsState;
  metabolicStress:MetabolicStressRecoveryState;
}

export class NeuralCircuit67to69 extends NeuralCircuit64to66 {
  private neurovascular=new NeurovascularCouplingEngine();
  private oxygenGlucose=new OxygenGlucoseDynamicsEngine();
  private metabolicStress=new MetabolicStressRecoveryEngine();

  public step(dt:number, externalInjections:Map<string,number>=new Map(), input:Metabolic67to69Input={}):Circuit67to69State {
    const gain = input.vascularFlowGain ?? 1;
    if (!Number.isFinite(gain) || gain < 0 || gain > 2.5) throw new Error('Vascular flow gain must be within [0, 2.5]');
    // Vessel response is lagged by one controller frame; arterial deprivation is immediate.
    // Delivery fields from oxygenGlucose are already delivered fractions, not multiplied twice.
    const previousVascular = this.neurovascular.getState();
    const flow = input.oxygenGlucose?.cerebralBloodFlow ?? Math.min(1, previousVascular.cerebralBloodFlow * gain);
    this.setMetabolicDelivery({
      oxygenFraction: input.oxygenGlucose?.oxygenDelivery ?? flow * (input.neurovascular?.oxygenAvailability ?? 1),
      glucoseFraction: input.oxygenGlucose?.glucoseDelivery ?? flow * (input.neurovascular?.glucoseAvailability ?? 1),
      oxidativeCapacity: input.oxygenGlucose?.mitochondrialCapacity ?? 1,
    });
    const base=super.step(dt,externalInjections,input);
    const energy=base.cellularEnergy;
    const glial=base.glialMetabolism;
    const failure=base.metabolicFailureRecovery;
    const vascular=this.neurovascular.step({
      dtMs:dt,
      neuronalActivity:energy.neuronalActivity,
      synapticDemand:energy.synapticDemand,
      calciumDemand:energy.calciumDemand,
      astrocyteSupport:glial.astrocyteSupport,
      metabolicDemand:energy.metabolicDemand,
      oxygenAvailability:failure.hypoxicStress>0.8?0.2:1-failure.hypoxicStress,
      glucoseAvailability:energy.substrateSupply,
      inflammation:base.amygdala.uncertaintyDrive,
      carbonDioxideSignal:energy.metabolicDemand,
      attentionGain:base.brainStateControl.attention,
      ...input.neurovascular
    });
    const oxygen=this.oxygenGlucose.step({
      dtMs:dt,
      cerebralBloodFlow:vascular.cerebralBloodFlow,
      oxygenDelivery:vascular.oxygenDelivery,
      glucoseDelivery:vascular.glucoseDelivery,
      neuronalActivity:energy.neuronalActivity,
      synapticDemand:energy.synapticDemand,
      calciumDemand:energy.calciumDemand,
      astrocyteSupport:glial.astrocyteSupport,
      mitochondrialCapacity:base.mitochondrialQualityControl.functionalCapacity,
      metabolicReserve:failure.metabolicReserve,
      ...input.oxygenGlucose
    });
    const stress=this.metabolicStress.step({
      dtMs:dt,
      energeticSufficiency:oxygen.energeticSufficiency,
      metabolicDebt:oxygen.metabolicDebt,
      hypoxicStress:failure.hypoxicStress,
      calciumStress:failure.calciumStress,
      vascularStress:vascular.vascularStress,
      oxygenAvailability:oxygen.oxygenPool,
      glucoseAvailability:oxygen.glucosePool,
      mitochondrialCapacity:base.mitochondrialQualityControl.functionalCapacity,
      inflammatoryLeak:base.bloodBrainBarrier.inflammatoryLeak,
      neuronalActivity:energy.neuronalActivity,
      ...input.metabolicStress
    });
    return {...base,neurovascular:vascular,oxygenGlucose:oxygen,metabolicStress:stress};
  }

  public exportMetabolicRoutingCheckpoint(){return {schema:'oi.circuit-metabolic-routing.v1' as const,
    scope:'same-anchor-lagged-flow-and-normalized-regulators-not-molecule-stocks' as const,wholeCircuitContinuation:false as const,
    anchorTimeMs:this.getOwnedClockReadout().circuitTimeMs,vascular:this.neurovascular.exportCheckpoint(),oxygenGlucose:this.oxygenGlucose.exportCheckpoint(),
    stress:this.metabolicStress.exportCheckpoint()};}
  public validateMetabolicRoutingCheckpoint(input:unknown):ReturnType<NeuralCircuit67to69['exportMetabolicRoutingCheckpoint']>{
    const raw=input as ReturnType<NeuralCircuit67to69['exportMetabolicRoutingCheckpoint']>;
    if(!raw||raw.wholeCircuitContinuation!==false||!Number.isFinite(raw.anchorTimeMs)||raw.anchorTimeMs<0||
      Math.abs(raw.anchorTimeMs-this.getOwnedClockReadout().circuitTimeMs)>1e-6)throw new Error('Invalid metabolic routing anchor/scope');
    return checkpointTree(raw,{...this.exportMetabolicRoutingCheckpoint(),vascular:this.neurovascular.validateCheckpoint(raw.vascular),
      oxygenGlucose:this.oxygenGlucose.validateCheckpoint(raw.oxygenGlucose),stress:this.metabolicStress.validateCheckpoint(raw.stress)});
  }
  public importMetabolicRoutingCheckpoint(input:unknown):void{
    const cp=this.validateMetabolicRoutingCheckpoint(input);
    this.neurovascular.importCheckpoint(cp.vascular);this.oxygenGlucose.importCheckpoint(cp.oxygenGlucose);
    this.metabolicStress.importCheckpoint(cp.stress);
  }

  public reset():void {
    super.reset();
    this.neurovascular.reset();
    this.oxygenGlucose.reset();
    this.metabolicStress.reset();
  }
  public getNeurovascular():NeurovascularCouplingEngine{return this.neurovascular;}
  public getOxygenGlucose():OxygenGlucoseDynamicsEngine{return this.oxygenGlucose;}
  public getMetabolicStress():MetabolicStressRecoveryEngine{return this.metabolicStress;}
}
