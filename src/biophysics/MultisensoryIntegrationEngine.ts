export interface MultisensoryIntegrationInput {
  dtMs:number;
  visual:number;
  auditory:number;
  somatosensory:number;
  vestibular:number;
  olfactory:number;
  gustatory:number;
  nociceptive:number;
  attentionGain:number;
  visualPredictionError:number;
  auditoryTemporalDrive:number;
  vestibularPredictionError:number;
  interoceptiveSalience:number;
}
export interface MultisensoryIntegrationState {
  visualWeight:number;
  auditoryWeight:number;
  somatosensoryWeight:number;
  vestibularWeight:number;
  chemosensoryWeight:number;
  nociceptiveWeight:number;
  integratedPercept:number;
  crossmodalCongruence:number;
  spatialCoherence:number;
  temporalCoherence:number;
  multisensoryPredictionError:number;
  salienceWeightedIntegration:number;
}
const c=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
const s=(x:number,t:number,dt:number,tau=70)=>x+(t-x)*(1-Math.exp(-dt/tau));
export class MultisensoryIntegrationEngine {
  private state:MultisensoryIntegrationState={
    visualWeight:0,auditoryWeight:0,somatosensoryWeight:0,vestibularWeight:0,chemosensoryWeight:0,
    nociceptiveWeight:0,integratedPercept:0,crossmodalCongruence:0,spatialCoherence:0,
    temporalCoherence:0,multisensoryPredictionError:0,salienceWeightedIntegration:0
  };
  public step(i:MultisensoryIntegrationInput):MultisensoryIntegrationState {
    const dt=Math.max(.1,i.dtMs), a=c(i.attentionGain,0,1.5);
    const v=c(i.visual), au=c(i.auditory), so=c(i.somatosensory), ve=c(i.vestibular);
    const ch=c((i.olfactory+i.gustatory)/2), no=c(i.nociceptive);
    const sal=c(i.interoceptiveSalience);
    const raw=[v,au,so,ve,ch,no];
    const total=raw.reduce((x,y)=>x+y,0)+1e-6;
    const dispersion=raw.reduce((x,y)=>x+Math.abs(y-(raw.reduce((p,q)=>p+q,0)/raw.length)),0)/raw.length;
    const congruence=c(1-dispersion);
    const weights=[
      c((v/total)*(0.75+0.25*a)),
      c((au/total)*(0.75+0.25*a)),
      c((so/total)*(0.75+0.25*a)),
      c((ve/total)*(0.75+0.25*a)),
      c((ch/total)*(0.7+0.3*sal)),
      c((no/total)*(0.65+0.35*sal))
    ];
    const integrated=c(v*weights[0]+au*weights[1]+so*weights[2]+ve*weights[3]+ch*weights[4]+no*weights[5]);
    const spatial=c(.45*v+.25*so+.20*ve+.10*au);
    const temporal=c(.45*i.auditoryTemporalDrive+.25*(1-c(i.visualPredictionError))+.20*(1-c(i.vestibularPredictionError))+.10*au);
    const predictionError=c(.45*Math.abs(integrated-this.state.integratedPercept)+.20*i.visualPredictionError+.15*i.vestibularPredictionError+.20*(1-congruence));
    const salient=c(integrated*(0.7+0.3*sal)*(0.75+0.25*a));
    const target={
      visualWeight:weights[0],auditoryWeight:weights[1],somatosensoryWeight:weights[2],
      vestibularWeight:weights[3],chemosensoryWeight:weights[4],nociceptiveWeight:weights[5],
      integratedPercept:integrated,crossmodalCongruence:congruence,spatialCoherence:spatial,
      temporalCoherence:temporal,multisensoryPredictionError:predictionError,
      salienceWeightedIntegration:salient
    };
    for(const k of Object.keys(target) as (keyof MultisensoryIntegrationState)[])
      this.state[k]=s(this.state[k],target[k],dt);
    return this.getState();
  }
  public getState():MultisensoryIntegrationState{return {...this.state};}
  public reset():void{this.state={visualWeight:0,auditoryWeight:0,somatosensoryWeight:0,vestibularWeight:0,chemosensoryWeight:0,nociceptiveWeight:0,integratedPercept:0,crossmodalCongruence:0,spatialCoherence:0,temporalCoherence:0,multisensoryPredictionError:0,salienceWeightedIntegration:0};}
}
