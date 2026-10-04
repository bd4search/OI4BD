export interface BodySpatialRepresentationInput {
  dtMs:number;
  visualBodyEvidence:number;
  somatosensoryBodyEvidence:number;
  proprioception:number;
  vestibularOrientation:number;
  vestibularStability:number;
  nociceptiveBodySignal:number;
  interoceptiveBodySignal:number;
  somatotopicPrecision:number;
  multisensoryCoherence:number;
  attentionGain:number;
}
export interface BodySpatialRepresentationState {
  bodySchema:number;
  bodyOwnership:number;
  egocentricSpatialMap:number;
  allocentricSpatialMap:number;
  posturalOrientation:number;
  limbPositionEstimate:number;
  peripersonalSpace:number;
  bodyPredictionError:number;
  spatialPredictionError:number;
  sensorimotorBodyState:number;
}
const c=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
const s=(x:number,t:number,dt:number,tau=85)=>x+(t-x)*(1-Math.exp(-dt/tau));
export class BodySpatialRepresentationEngine {
  private state:BodySpatialRepresentationState={
    bodySchema:0,bodyOwnership:0,egocentricSpatialMap:0,allocentricSpatialMap:0,
    posturalOrientation:.5,limbPositionEstimate:0,peripersonalSpace:0,
    bodyPredictionError:0,spatialPredictionError:0,sensorimotorBodyState:0
  };
  public step(i:BodySpatialRepresentationInput):BodySpatialRepresentationState {
    const dt=Math.max(.1,i.dtMs), a=c(i.attentionGain,0,1.5);
    const visual=c(i.visualBodyEvidence), som=c(i.somatosensoryBodyEvidence), prop=c(i.proprioception);
    const vest=c(i.vestibularOrientation), stability=c(i.vestibularStability);
    const pain=c(i.nociceptiveBodySignal), inter=c(i.interoceptiveBodySignal);
    const precision=c(i.somatotopicPrecision), coherence=c(i.multisensoryCoherence);
    const body=c(.25*visual+.30*som+.25*prop+.10*(1-Math.abs(vest-.5)*2)+.10*inter);
    const ownership=c(.42*body+.25*coherence+.18*precision+.15*(1-pain));
    const ego=c(.38*visual+.27*prop+.20*(1-Math.abs(vest-.5)*2)+.15*coherence);
    const allo=c(.40*visual+.25*coherence+.20*stability+.15*(1-pain));
    const posture=c(.55*(1-Math.abs(vest-.5)*2)+.25*stability+.20*prop);
    const limb=c(.55*prop+.25*som+.20*precision);
    const peripersonal=c(.40*body+.25*visual+.20*som+.15*a/1.5);
    const bodyError=c(.45*Math.abs(body-this.state.bodySchema)+.30*(1-coherence)+.25*pain);
    const spatialError=c(.40*Math.abs(ego-allo)+.30*(1-stability)+.30*(1-coherence));
    const sensorimotor=c(.30*ownership+.25*limb+.20*posture+.15*coherence+.10*(1-bodyError));
    const target={bodySchema:body,bodyOwnership:ownership,egocentricSpatialMap:ego,allocentricSpatialMap:allo,posturalOrientation:posture,limbPositionEstimate:limb,peripersonalSpace:peripersonal,bodyPredictionError:bodyError,spatialPredictionError:spatialError,sensorimotorBodyState:sensorimotor};
    for(const k of Object.keys(target) as (keyof BodySpatialRepresentationState)[])
      this.state[k]=s(this.state[k],target[k],dt);
    return this.getState();
  }
  public getState():BodySpatialRepresentationState{return {...this.state};}
  public reset():void{this.state={bodySchema:0,bodyOwnership:0,egocentricSpatialMap:0,allocentricSpatialMap:0,posturalOrientation:.5,limbPositionEstimate:0,peripersonalSpace:0,bodyPredictionError:0,spatialPredictionError:0,sensorimotorBodyState:0};}
}
