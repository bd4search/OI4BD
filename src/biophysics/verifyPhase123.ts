import { ConceptNeuronAssemblyEngine } from './ConceptNeuronAssemblyEngine';
import { HippocampalPlasticityEngine } from './HippocampalPlasticityEngine';

export interface Phase123Verification {
  passed:boolean;
  phase1:{assemblyCreated:boolean;repeatStrengthened:boolean;sparse:boolean};
  phase2:{separation:boolean;completion:boolean};
  phase3:{ltp:boolean;ltd:boolean;homeostasis:boolean};
}

export function verifyPhase123():Phase123Verification {
  const concepts=new ConceptNeuronAssemblyEngine();
  const hippocampus=new HippocampalPlasticityEngine(concepts);

  const a=concepts.encode('A',[1,0,0,0,0,0,0,0],.8,.9);
  const b=concepts.encode('B',[0.92,.18,0,0,0,0,0,0],.7,.8);
  concepts.encode('C',[0,0,1,0,0,0,0,0],.5,.7);

  const before=concepts.get('A')!;
  concepts.encode('A',[1,.02,0,0,0,0,0,0],.9,.95);
  const after=concepts.get('A')!;

  hippocampus.encode('A',a.prototype,.9);
  hippocampus.encode('B',b.prototype,.8);
  hippocampus.encode('C',[0,0,1,0,0,0,0,0],.7);

  const strong=hippocampus.associate('A','B',.95,1);
  const ltpStart=strong.weight;
  const ltp=hippocampus.associate('A','B',.95,1);
  const ltdStart=ltp.weight;
  const ltd=hippocampus.associate('A','B',.22,.3);
  const recall=hippocampus.recall([1,0,0,0,0,0,0,0],3);

  hippocampus.advance(1000);
  const state=hippocampus.getState();

  return {
    passed:a.neuronIds.length>=5 && a.neuronIds.length<16 && after.strength>before.strength &&
      a.neuronIds.length===7 && b.neuronIds.length===7 &&
      ltp.weight>ltpStart && ltd.weight<ltdStart &&
      recall.some(x=>x.conceptId==='B') &&
      state.assemblies.every(x=>x.completionStrength>=0 && x.completionStrength<=1) && state.synapses.every(x=>x.homeostaticScale>=0.75 && x.homeostaticScale<=1.35),
    phase1:{assemblyCreated:a.neuronIds.length>=5,repeatStrengthened:after.strength>before.strength,sparse:a.neuronIds.length<16},
    phase2:{separation:a.neuronIds.join(',')!==b.neuronIds.join(','),completion:recall.some(x=>x.conceptId==='B')},
    phase3:{ltp:ltp.weight>ltpStart,ltd:ltd.weight<ltdStart,homeostasis:state.assemblies.every(x=>x.completionStrength>=0&&x.completionStrength<=1) && state.synapses.every(x=>x.homeostaticScale>=0.75&&x.homeostaticScale<=1.35)}
  };
}