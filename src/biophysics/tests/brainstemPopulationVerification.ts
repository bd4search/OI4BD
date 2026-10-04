import { BrainstemPopulationNetwork } from '../BrainstemPopulationNetwork';
import { OrganicBrain } from '../OrganicBrain';
const b=new BrainstemPopulationNetwork();
const finite=(x:number)=>Number.isFinite(x)&&x>=0&&x<=1;
for(let i=0;i<1500;i++){const s=b.step({dtMs:1,sensory:.8,threat:.35,interoception:.6,motor:.5,hypothalamic:.55,arousal:.7,respiratoryError:.05,cardiovascularError:.05,sleep:0});for(const v of [s.ascendingDrive,s.autonomicIntegration,s.sensoryOrienting,s.motorIntegration,s.homeostaticClosure])if(!finite(v))throw new Error('Brainstem population state out of bounds');}
let s=b.getState();if(s.populations.LC.activity<=0||s.populations.NTS.activity<=0||s.populations.PPT.activity<=0)throw new Error('Brainstem populations did not activate');if(s.homeostaticClosure<=0)throw new Error('Brainstem closure did not emerge');
b.reset();if(b.getState().populations.LC.activity!==0)throw new Error('Brainstem population reset failed');

const brain=new OrganicBrain();brain.setBiologicalAgeDays(9000);
let state=brain.step(1,new Map([['Visual_Afferent',8],['Auditory_Afferent',7],['Somatosensory_Afferent',6]]),.1,.7);
for(let i=0;i<600;i++)state=brain.step(1,new Map([['Visual_Afferent',8],['Auditory_Afferent',7],['Somatosensory_Afferent',6]]),.1,.7);
const x=state.brainstemPopulationNetworkState;
for(const v of [x.ascendingDrive,x.autonomicIntegration,x.sensoryOrienting,x.motorIntegration,x.homeostaticClosure])if(!finite(v))throw new Error('Integrated brainstem population state out of bounds');
if(x.populations.SC.activity<=0||x.populations.Respiratory.activity<=0||x.populations.Cardiovascular.activity<=0)throw new Error('Integrated brainstem populations did not activate');
console.log('Brainstem population verification: GREEN');
