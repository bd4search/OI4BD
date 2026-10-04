import { DevelopmentalStructuralRemodeling } from '../DevelopmentalStructuralRemodeling';
import { MolecularRegulationEngine } from '../MolecularRegulationEngine';
import { OrganicBrain } from '../OrganicBrain';
const b=(x:number)=>Number.isFinite(x)&&x>=0&&x<=1;
const d=new DevelopmentalStructuralRemodeling();
for(let i=0;i<1800;i++){const s=d.step({dtMs:1,developmentalIntegration:.85,structuralPlasticity:.8,synaptogenesisDrive:.65,pruningDrive:.45,myelinationMaturity:.9,activity:.7,sensoryExperience:.75,connectomeMaturation:.9});for(const v of Object.entries(s).filter(([k,v])=>k!=='timeMs'&&typeof v==='number').map(([,v])=>v) as number[])if(!b(v))throw new Error('Structural remodeling out of bounds');}
let ds=d.getState();if(ds.synapseDensity<=0||ds.dendriticComplexity<=0||ds.myelinIntegrity<=0||ds.tractStability<=0||ds.closure<=0)throw new Error('Structural remodeling did not emerge');d.reset();if(d.getState().closure!==0)throw new Error('Structural remodeling reset failed');

const m=new MolecularRegulationEngine();
for(let i=0;i<1800;i++){const s=m.step({dtMs:1,activity:.75,calcium:.65,dopamine:.8,serotonin:.5,acetylcholine:.7,norepinephrine:.6,glutamate:.7,gaba:.4,plasticitySignal:.8,metabolicEnergy:.9,stress:.2,sleep:0});for(const v of Object.entries(s).filter(([k,v])=>k!=='timeMs'&&typeof v==='number').map(([,v])=>v) as number[])if(!b(v))throw new Error('Molecular regulation out of bounds');}
const ms=m.getState();if(ms.transcription<=0||ms.mrna<=0||ms.translation<=0||ms.proteinPool<=0||ms.gpcrSignal<=0||ms.secondMessenger<=0||ms.genePlasticity<=0||ms.molecularClosure<=0)throw new Error('Molecular substrate did not emerge');m.reset();if(m.getState().molecularClosure!==0)throw new Error('Molecular regulation reset failed');

const brain=new OrganicBrain();brain.setBiologicalAgeDays(9000);let state=brain.step(1,new Map([['Visual_Afferent',8],['Auditory_Afferent',7],['Somatosensory_Afferent',6]]),.15,.7);
for(let i=0;i<900;i++)state=brain.step(1,new Map([['Visual_Afferent',8],['Auditory_Afferent',7],['Somatosensory_Afferent',6]]),.15,.7);
for(const v of [state.structuralRemodelingState.synapseDensity,state.structuralRemodelingState.myelinIntegrity,state.structuralRemodelingState.tractStability,state.structuralRemodelingState.closure,state.molecularRegulationState.transcription,state.molecularRegulationState.proteinPool,state.molecularRegulationState.gpcrSignal,state.molecularRegulationState.molecularClosure])if(!b(v))throw new Error('Integrated P5/P6 state out of bounds');
if(state.structuralRemodelingState.closure<=0||state.molecularRegulationState.molecularClosure<=0)throw new Error('Integrated P5/P6 substrate did not close');
console.log('Developmental structural remodeling and molecular regulation verification: GREEN');
