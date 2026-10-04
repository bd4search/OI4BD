import { CorticalColumnNetwork } from '../CorticalColumnNetwork';
import { OrganicBrain } from '../OrganicBrain';

const bounded=(x:number)=>Number.isFinite(x)&&x>=-1e-9&&x<=1+1e-9;
const net=new CorticalColumnNetwork(4);
for(let i=0;i<1200;i++){
 const s=net.step({dtMs:1,visual:.8,auditory:.65,somatosensory:.7,motor:.55,association:.6,limbic:.35,thalamicHigherOrder:.5,neuromodulatoryGain:1.2,developmentalPlasticity:.85,leftHemisphereDrive:.7,rightHemisphereDrive:.6});
 for(const v of [s.totalExcitatoryActivity,s.totalInhibitoryActivity,s.columnCoherence,s.corticocorticalFlow,s.callosalFlow,s.functionalIntegration,s.plasticity]) if(!bounded(v)) throw new Error('Cortical column network out of bounds');
}
const active=net.getState();
if(active.areas.V1.output<=0||active.areas.A1.output<=0||active.areas.S1.output<=0) throw new Error('Primary cortical areas did not activate');
if(active.areas.PFC.output<=0||active.areas.Parietal.output<=0) throw new Error('Association cortical areas did not activate');
if(active.plasticity<=0||active.functionalIntegration<=0) throw new Error('Cortical column integration/plasticity did not emerge');
net.reset();
const reset=net.getState();
if(reset.areas.V1.output!==0||reset.areas.PFC.output!==0||reset.plasticity!==0) throw new Error('Cortical column reset failed');

const brain=new OrganicBrain();
brain.setBiologicalAgeDays(9000);
let integrated=brain.step(1,new Map([['Visual_Afferent',8],['Auditory_Afferent',7],['Somatosensory_Afferent',6]]),.1,.75);
for(let i=0;i<600;i++) integrated=brain.step(1,new Map([['Visual_Afferent',8],['Auditory_Afferent',7],['Somatosensory_Afferent',6]]),.1,.75);
const cs=integrated.corticalColumnNetworkState;
for(const v of [cs.totalExcitatoryActivity,cs.totalInhibitoryActivity,cs.columnCoherence,cs.corticocorticalFlow,cs.callosalFlow,cs.functionalIntegration,cs.plasticity]) if(!bounded(v)) throw new Error('Integrated cortical column state out of bounds');
if(cs.areas.V1.output<=0||cs.areas.M1.output<=0||cs.areas.PFC.output<=0) throw new Error('Integrated functional cortical areas did not activate');
brain.reset();
const fresh=new OrganicBrain(); fresh.setBiologicalAgeDays(9000);
const rb=brain.step(1,new Map(),0,0), fb=fresh.step(1,new Map(),0,0);
const eq=(a:number,b:number,t=1e-9)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=t;
if(!eq(rb.corticalColumnNetworkState.functionalIntegration,fb.corticalColumnNetworkState.functionalIntegration)) throw new Error('Cortical column reset baseline mismatch');
console.log('Cortical column and functional-area verification: GREEN');
