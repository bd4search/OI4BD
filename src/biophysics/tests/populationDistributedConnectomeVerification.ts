import { PopulationDistributedConnectome } from '../PopulationDistributedConnectome';
import { OrganicBrain } from '../OrganicBrain';
const bounded=(x:number)=>Number.isFinite(x)&&x>=0&&x<=1;
const net=new PopulationDistributedConnectome();
for(let i=0;i<1600;i++){
 const s=net.step(1,{V1:.8,A1:.7,S1:.65,M1:.55,PFC:.6,Parietal:.58,Temporal:.62,Insula:.45,Cingulate:.5,Thalamus:.7,Hippocampus:.5,Amygdala:.35,BasalGanglia:.45,Cerebellum:.4,Brainstem:.65,Hypothalamus:.5,SpinalCord:.5},1.2,.85);
 for(const v of [s.corticalFlow,s.thalamocorticalFlow,s.limbicFlow,s.motorFlow,s.brainstemFlow,s.sensorimotorClosure,s.populationIntegration,s.structuralPlasticity])if(!bounded(v))throw new Error('Population connectome state out of bounds');
}
const s=net.getState();
if(Object.keys(s.nodes).length<17||Object.keys(s.projections).length<40)throw new Error('Population connectome topology incomplete');
if(s.nodes.V1.activity<=0||s.nodes.Thalamus.activity<=0||s.nodes.SpinalCord.activity<=0)throw new Error('Population nodes did not activate');
if(s.populationIntegration<=0||s.sensorimotorClosure<=0)throw new Error('Population integration/closure did not emerge');
net.reset();if(net.getState().nodes.V1.activity!==0||net.getState().nodes.Thalamus.activity!==0)throw new Error('Population connectome reset failed');

const brain=new OrganicBrain();brain.setBiologicalAgeDays(9000);
let state=brain.step(1,new Map([['Visual_Afferent',8],['Auditory_Afferent',7],['Somatosensory_Afferent',6]]),.1,.7);
for(let i=0;i<800;i++)state=brain.step(1,new Map([['Visual_Afferent',8],['Auditory_Afferent',7],['Somatosensory_Afferent',6]]),.1,.7);
const p=state.populationConnectomeState;
for(const v of [p.corticalFlow,p.thalamocorticalFlow,p.limbicFlow,p.motorFlow,p.brainstemFlow,p.sensorimotorClosure,p.populationIntegration,p.structuralPlasticity])if(!bounded(v))throw new Error('Integrated population connectome out of bounds');
if(p.nodes.V1.activity<=0||p.nodes.PFC.activity<=0||p.nodes.M1.activity<=0||p.nodes.Brainstem.activity<=0)throw new Error('Integrated population pathway did not activate');
if(p.populationIntegration<=0)throw new Error('Integrated population network did not close');
console.log('Population distributed connectome verification: GREEN');
