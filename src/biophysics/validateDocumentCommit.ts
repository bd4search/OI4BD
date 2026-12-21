import type {DocumentDetail,DocumentLearningEngine} from './DocumentLearningEngine';

/** Worker-boundary validation, not biological calibration or a topology import.
 * Reject rather than silently clamp corrupt values. Return detached data so a
 * caller cannot change acknowledged memory by retaining a worker result object.
 */
export function validateDocumentCommit(documents:Array<[string,DocumentDetail]>,
  cellular:ReturnType<DocumentLearningEngine['exportCellularLearningState']>) {
  const fail=():never=>{throw new Error('Invalid document worker checkpoint');};
  let nodes=0;
  const visit=(v:unknown,depth=0):void=>{
    if(++nodes>2_000_000||depth>40)fail();
    if(v===null||typeof v==='string'||typeof v==='boolean')return;
    if(typeof v==='number'){if(!Number.isFinite(v))fail();return;}
    if(typeof v!=='object')fail();
    if(Array.isArray(v)){for(const x of v)visit(x,depth+1);return;}
    if(Object.getPrototypeOf(v)!==Object.prototype&&Object.getPrototypeOf(v)!==null)fail();
    for(const [key,x] of Object.entries(v as object)){
      if(['__proto__','constructor'].includes(key))fail();
      if(x!==undefined)visit(x,depth+1);
    }
  };
  visit({documents,cellular});
  const text=(v:unknown):v is string=>typeof v==='string'&&v.trim().length>0;
  const strings=(v:unknown):v is string[]=>Array.isArray(v)&&v.every(text);
  const vector=(v:unknown):v is number[]=>Array.isArray(v)&&v.length===8&&v.every(x=>typeof x==='number'&&Number.isFinite(x));
  const count=(v:unknown)=>Number.isSafeInteger(v)&&Number(v)>=0;
  const unique=(rows:any[],key:string)=>{
    if(!Array.isArray(rows))fail();
    const ids=new Set<string>();
    for(const row of rows){if(!row||!text(row[key])||ids.has(row[key]))fail();ids.add(row[key]);}
  };
  if(!Array.isArray(documents)||!documents.length||documents.length>2048)fail();
  const titles=new Set<string>();
  for(const entry of documents){
    if(!Array.isArray(entry)||entry.length!==2)fail();
    const [title,doc]=entry;
    if(!text(title)||titles.has(title)||!doc||doc.title!==title||!text(doc.fileType)||!text(doc.learnedAt)||
      !Array.isArray(doc.facts)||!count(doc.factCount)||doc.factCount!==doc.facts.length)fail();
    titles.add(title);
    for(const fact of doc.facts){
      if(!fact||!text(fact.conceptId)||!text(fact.topic)||!text(fact.statement)||!strings(fact.keywords)||
        !vector(fact.vector)||typeof fact.synapticWeight!=='number')fail();
    }
  }
  if(!cellular||cellular.version!==2||!Array.isArray(cellular.concepts)||!cellular.hippocampus)fail();
  unique(cellular.concepts,'conceptId');
  for(const c of cellular.concepts){
    if(!strings(c.neuronIds)||!vector(c.prototype)||!count(c.encodingCount)||
      !['activation','salience','strength','lastActivationMs'].every(k=>typeof (c as any)[k]==='number'&&(c as any)[k]>=0))fail();
  }
  const h=cellular.hippocampus;
  if(!count(h.nextDG)||h.nextDG<1||typeof h.timeMs!=='number'||h.timeMs<0)fail();
  unique(h.assemblies,'conceptId');unique(h.synapses,'id');unique(h.distributedEngrams,'conceptId');
  for(const a of h.assemblies){
    if(!count(a.dgIndex)||!strings(a.ca3Neurons)||!vector(a.pattern)||!count(a.encodingCount)||
      typeof a.separationScore!=='number'||typeof a.completionStrength!=='number')fail();
  }
  for(const s of h.synapses){
    if(!text(s.pre)||!text(s.post)||!['weight','calcium','ltp','ltd','eligibility','homeostaticScale','lastUpdateMs']
      .every(k=>typeof (s as any)[k]==='number'))fail();
  }
  for(const e of h.distributedEngrams){
    if(!strings(e.corticalNeuronIds)||!strings(e.hippocampalNeuronIds)||!strings(e.regionLabels)||
      !count(e.exposureCount)||!count(e.replayCount)||!['consolidationStrength','stability','lastReplayMs']
        .every(k=>typeof (e as any)[k]==='number'))fail();
  }
  return structuredClone({documents,cellular});
}
