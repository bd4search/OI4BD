/** @license SPDX-License-Identifier: Apache-2.0
 * Phase 4: organ-level organic body substrate.
 *
 * This is a reduced causal physiological model, not a claim of full human
 * anatomical fidelity. Each major organ system owns state and exchanges
 * bounded signals with the others on every step.
 */
import {checkpointTree,checkpointRange} from './checkpointValidation';

export interface OrganicOrganState {
  heartRate:number;
  strokeVolume:number;
  cardiacOutput:number;
  arterialPressure:number;
  ventilation:number;
  oxygenSaturation:number;
  carbonDioxide:number;
  renalFiltration:number;
  fluidBalance:number;
  electrolyteBalance:number;
  acidBaseBalance:number;
  hepaticMetabolicCapacity:number;
  hepaticGlucoseOutput:number;
  pancreaticInsulin:number;
  pancreaticGlucagon:number;
  gutAbsorption:number;
  gutMotility:number;
  nutrientAvailability:number;
  thyroidDrive:number;
  cortisol:number;
  vasopressin:number;
  bodyTemperature:number;
}
export interface OrganicBodySystemState {
  timeMs:number;
  organs:OrganicOrganState;
  energyReserve:number;
  glucose:number;
  hydration:number;
  autonomicDemand:number;
  metabolicDemand:number;
  inflammatoryLoad:number;
  fatigue:number;
  interoceptiveSource:number;
  homeostaticError:number;
  organCoupling:number;
}
export interface OrganicBodySystemInput {
  dtMs:number;
  activity:number;
  stress:number;
  energyIntake:number;
  fluidIntake:number;
  autonomicOutput:number;
  endocrineOutput:number;
  respiratoryDrive:number;
  temperatureDrive:number;
  sleep:number;
}
const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));
const lerp=(x:number,t:number,d:number,tau=450)=>x+(t-x)*(-Math.expm1(-d/tau));
const signed=(x:number)=>Math.max(-1,Math.min(1,Number.isFinite(x)?x:0));

export class OrganicBodySystemEngine {
  public exportCheckpoint(){return {schema:'oi.organ-body.v1' as const,state:this.getState()};}
  public validateCheckpoint(input:unknown):ReturnType<OrganicBodySystemEngine['exportCheckpoint']>{
    const cp=checkpointTree(input,this.exportCheckpoint());
    checkpointRange([cp.state.timeMs]);
    const {timeMs,organs,...signals}=cp.state;
    checkpointRange([...Object.values(signals),...Object.values(organs)],0,1);return cp;
  }
  public importCheckpoint(input:unknown):void{this.state=this.validateCheckpoint(input).state;}
  private state:OrganicBodySystemState={
    timeMs:0,
    organs:{
      heartRate:.35,strokeVolume:.55,cardiacOutput:.45,arterialPressure:.55,
      ventilation:.35,oxygenSaturation:.98,carbonDioxide:.15,
      renalFiltration:.75,fluidBalance:.8,electrolyteBalance:.9,acidBaseBalance:.9,
      hepaticMetabolicCapacity:.85,hepaticGlucoseOutput:.35,
      pancreaticInsulin:.45,pancreaticGlucagon:.35,
      gutAbsorption:.55,gutMotility:.55,nutrientAvailability:.65,
      thyroidDrive:.55,cortisol:.2,vasopressin:.2,bodyTemperature:.55,
    },
    energyReserve:.8,glucose:.75,hydration:.8,autonomicDemand:.2,metabolicDemand:.25,
    inflammatoryLoad:.05,fatigue:.1,interoceptiveSource:.15,homeostaticError:.12,organCoupling:.7,
  };

  public step(i:OrganicBodySystemInput):OrganicBodySystemState {
    if(!Number.isFinite(i.dtMs)||i.dtMs<0||!Number.isFinite(this.state.timeMs+i.dtMs))
      throw new Error('Body dtMs must be finite and non-negative without clock overflow');
    for(const key of ['activity','stress','energyIntake','fluidIntake','autonomicOutput','endocrineOutput',
      'respiratoryDrive','temperatureDrive','sleep'] as const)
      if(typeof i[key]!=='number'||!Number.isFinite(i[key]))throw new Error('Invalid organ-body input');
    if(i.dtMs===0) return this.getState();
    const d=i.dtMs,a=c(i.activity),st=c(i.stress),ei=c(i.energyIntake),fi=c(i.fluidIntake);
    const aut=signed(i.autonomicOutput),endo=signed(i.endocrineOutput),resp=c(i.respiratoryDrive),temp=c(i.temperatureDrive),sleep=c(i.sleep);
    const o=this.state.organs;
    const autonomic=c(.5+aut*.45), endocrine=c(.5+endo*.35);

    // Heart: autonomic demand and metabolic demand alter rate, stroke volume and pressure.
    const demand=c(.25*a+.25*st+.25*this.state.metabolicDemand+.25*resp);
    const heartRate=c(.28+.42*autonomic+.20*demand+.10*(1-sleep));
    const strokeVolume=c(.58+.12*hydrationDelta(this.state.hydration)-.10*demand-.06*st);
    const cardiacOutput=c(.30*heartRate+.70*strokeVolume);
    const arterialPressure=c(.45*cardiacOutput+.30*this.state.hydration+.15*o.renalFiltration+.10*autonomic);

    // Lung: respiratory drive changes ventilation and O2/CO2, while perfusion limits exchange.
    const ventilation=c(.12+.72*resp+.12*a+.04*autonomic);
    const oxygenSaturation=c(1-.32*resp-.12*a+.18*o.cardiacOutput);
    const carbonDioxide=c(.08+.58*resp+.16*a+.10*st-.24*ventilation);

    // Kidney: perfusion, hydration and vasopressin regulate filtration and fluid/electrolyte recovery.
    const renalFiltration=c(.35+.35*o.cardiacOutput+.18*this.state.hydration-.12*st+.08*o.vasopressin);
    const fluidBalance=c(this.state.hydration+.18*fi-.12*a-.10*o.vasopressin+.08*renalFiltration);
    const electrolyteBalance=c(o.electrolyteBalance+.04*fi-.06*a-.04*st+.05*renalFiltration);
    const acidBaseBalance=c(.55+.25*renalFiltration+.15*oxygenSaturation-.20*carbonDioxide-.10*st);

    // Liver + pancreas + gut: nutrient flow becomes glucose and energy, with endocrine feedback.
    const gutAbsorption=c(.45+.30*ei+.12*(1-st)+.08*(1-sleep));
    const gutMotility=c(.50+.18*a+.12*ei-.20*st);
    const nutrientAvailability=c(.45*gutAbsorption+.30*ei+.15*this.state.energyReserve+.10*(1-this.state.fatigue));
    const hepaticCapacity=c(.80-.20*st-.12*a+.10*oxygenSaturation+.08*nutrientAvailability);
    const hepaticGlucoseOutput=c(.20+.35*(1-this.state.glucose)+.15*o.pancreaticGlucagon+.10*hepaticCapacity);
    const insulin=c(.20+.55*this.state.glucose+.15*nutrientAvailability-.18*st);
    const glucagon=c(.20+.55*(1-this.state.glucose)+.12*st-.12*insulin);
    const glucose=c(this.state.glucose+.18*ei+.10*hepaticGlucoseOutput-.16*insulin-.10*a);
    const energyReserve=c(this.state.energyReserve+.14*ei+.08*nutrientAvailability-.18*demand-.05*st);

    // Endocrine axes: stress, sleep, metabolism and fluid status close the loop.
    const cortisol=c(.12+.58*st+.18*demand+.08*(1-sleep));
    const vasopressin=c(.10+.45*(1-fluidBalance)+.18*st);
    const thyroidDrive=c(.42+.18*endocrine+.15*nutrientAvailability-.12*st);
    const bodyTemperature=c(.52+.10*thyroidDrive+.08*a-.18*temp-.08*st);

    const fatigue=c(.35*this.state.fatigue+.30*demand+.15*(1-energyReserve)+.10*(1-oxygenSaturation)+.10*st);
    const inflammation=c(.55*this.state.inflammatoryLoad+.20*st+.12*(1-oxygenSaturation)+.08*(1-hepaticCapacity));
    const homeostaticError=c(
      .18*(1-oxygenSaturation)+.14*carbonDioxide+.14*(1-fluidBalance)+
      .12*(1-glucose)+.10*(1-electrolyteBalance)+.10*(1-acidBaseBalance)+
      .08*Math.abs(bodyTemperature-.55)*2+.08*fatigue+.06*inflammation
    );
    const interoceptiveSource=c(
      .24*cardiacOutput+.18*ventilation+.16*(1-energyReserve)+.12*(1-fluidBalance)+
      .10*fatigue+.10*inflammation+.10*cortisol
    );
    const coupling=c(
      .20*oxygenSaturation+.18*renalFiltration+.18*hepaticCapacity+.16*glucose+
      .12*fluidBalance+.08*acidBaseBalance+.08*arterialPressure
    );

    const next:OrganicBodySystemState={
      timeMs:this.state.timeMs+d,
      organs:{
        heartRate,strokeVolume,cardiacOutput,arterialPressure,ventilation,oxygenSaturation,
        carbonDioxide,renalFiltration,fluidBalance,electrolyteBalance,acidBaseBalance,
        hepaticMetabolicCapacity:hepaticCapacity,hepaticGlucoseOutput,pancreaticInsulin:insulin,
        pancreaticGlucagon:glucagon,gutAbsorption,gutMotility,nutrientAvailability,
        thyroidDrive,cortisol,vasopressin,bodyTemperature,
      },
      energyReserve,glucose,hydration:fluidBalance,autonomicDemand:autonomic,
      metabolicDemand:demand,inflammatoryLoad:inflammation,fatigue,
      interoceptiveSource,homeostaticError,organCoupling:coupling,
    };
    this.state.timeMs=next.timeMs;
    this.state.energyReserve=lerp(this.state.energyReserve,energyReserve,d);
    this.state.glucose=lerp(this.state.glucose,glucose,d);
    this.state.hydration=lerp(this.state.hydration,fluidBalance,d);
    this.state.autonomicDemand=lerp(this.state.autonomicDemand,autonomic,d);
    this.state.metabolicDemand=lerp(this.state.metabolicDemand,demand,d);
    this.state.inflammatoryLoad=lerp(this.state.inflammatoryLoad,inflammation,d);
    this.state.fatigue=lerp(this.state.fatigue,fatigue,d);
    this.state.interoceptiveSource=lerp(this.state.interoceptiveSource,interoceptiveSource,d);
    this.state.homeostaticError=lerp(this.state.homeostaticError,homeostaticError,d);
    this.state.organCoupling=lerp(this.state.organCoupling,coupling,d);
    for(const k of Object.keys(next.organs) as (keyof OrganicOrganState)[]) {
      this.state.organs[k]=lerp(this.state.organs[k],next.organs[k],d);
    }
    return this.getState();
  }

  public getState():OrganicBodySystemState{return structuredClone(this.state);}
  public reset():void{
    this.state={
      timeMs:0,organs:{
        heartRate:.35,strokeVolume:.55,cardiacOutput:.45,arterialPressure:.55,
        ventilation:.35,oxygenSaturation:.98,carbonDioxide:.15,
        renalFiltration:.75,fluidBalance:.8,electrolyteBalance:.9,acidBaseBalance:.9,
        hepaticMetabolicCapacity:.85,hepaticGlucoseOutput:.35,
        pancreaticInsulin:.45,pancreaticGlucagon:.35,gutAbsorption:.55,gutMotility:.55,
        nutrientAvailability:.65,thyroidDrive:.55,cortisol:.2,vasopressin:.2,bodyTemperature:.55,
      },energyReserve:.8,glucose:.75,hydration:.8,autonomicDemand:.2,metabolicDemand:.25,
      inflammatoryLoad:.05,fatigue:.1,interoceptiveSource:.15,
      homeostaticError:.12,organCoupling:.7,
    } as OrganicBodySystemState;
  }
}
function hydrationDelta(x:number):number{return Math.max(-1,Math.min(1,x-.5));}
