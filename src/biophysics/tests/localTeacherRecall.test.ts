import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {EpisodicSemanticMemoryEngine} from '../EpisodicSemanticMemoryEngine';import {ArchiveKnowledgeReplayEngine} from '../ArchiveKnowledgeReplayEngine';
import {LocalTeacherRecall,LocalSemanticCueProvider,maySearchTeacherMemory,cosine,preservesNumericTokens,type SemanticCueProvider} from '../../server/LocalTeacherRecall';import {safeChatTrace} from '../../utils/testDiagnostics';
const eye={key:'What does the eye do?',value:'The eye detects light.'};
test('paged teacher snapshots validate each owned root once, invalidate on replay and cannot promote a private assertion through an invalid teacher root',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'oi-teacher-view-')),memory=new EpisodicSemanticMemoryEngine(path.join(root,'memory.json'));let checks=0;
 // Explicit policy fixture measures complexity/privacy plumbing, not factual truth.
 const archive=new ArchiveKnowledgeReplayEngine(memory.getArchivePath(),path.join(root,'index.json'),{next:()=>undefined,verify:lesson=>{checks++;return {verified:lesson.key!=='bad-root',kind:lesson.key==='bad-root'?'unverified':'curated-source',reason:'Complexity fixture only'};}});
 const add=(owner:string,key:string,value:string,sourceType='ai-teacher-source-backed')=>memory.encode({signalType:'fixture',sourceId:owner,sourceType,goal:'Fixture',lesson:'Fixture',outcome:'Fixture',payload:{accountId:owner,message:`মনে রাখো: ${key} = ${value}`}});
 try{for(let i=0;i<128;i++)add('founder','q'+i,'v'+i);for(let i=0;i<64;i++)add('guest','private'+i,'private-value');while(!archive.replay().caughtUp){}
 checks=0;assert.equal(archive.teacherFacts('founder').totalFacts,128);assert.equal(archive.teacherFacts('founder',64,64).facts.length,64);assert.equal(checks,128);
 assert.equal(archive.recall('founder','q0').status,'known');assert.ok(checks<=130);
 add('founder','q0','owner conflict','user-assertion');add('founder','bad-root','unsupported');add('founder','bad-root','private owner assertion','user-assertion');while(!archive.replay().caughtUp){}
 const result=archive.teacherFacts('founder');assert.equal(result.totalFacts,127);assert.ok(!JSON.stringify(result).includes('private owner assertion'));assert.equal(archive.recall('founder','bad-root').value,'private owner assertion');
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
async function fixture(work:(archive:ArchiveKnowledgeReplayEngine,add:(owner:string,key:string,value:string,source?:string,replay?:boolean)=>void)=>Promise<void>){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'oi-teacher-recall-'));
 const memory=new EpisodicSemanticMemoryEngine(path.join(root,'memory.json')),archive=new ArchiveKnowledgeReplayEngine(memory.getArchivePath(),path.join(root,'cursor.json'));
 const add=(owner:string,key:string,value:string,source='ai-teacher-reviewed',replay=true)=>{memory.encode({signalType:'fixture',sourceId:owner,sourceType:source,goal:'Fixture',lesson:'Fixture',outcome:'Fixture',payload:{accountId:owner,message:`মনে রাখো: ${key} = ${value}`}});if(replay)archive.replay();};
 try{await work(archive,add);}finally{fs.rmSync(root,{recursive:true,force:true});}
}
function provider(judge=true):SemanticCueProvider{return {embed:async texts=>texts.map((_,i)=>i<2?[1,0]:[0,1]),directlyAnswers:async()=>judge};}
test('older facts beyond 64 remain searchable; bounded cache invalidates when the embedding model changes',async()=>fixture(async(archive,add)=>{
 add('founder','oldest needle question','oldest needle answer');for(let i=0;i<66;i++)add('founder','distractor '+i,'different fact '+i);
 let identity='fixture-model-one';const batches:number[]=[];
 const recall=new LocalTeacherRecall({embeddingIdentity:async()=>identity,embed:async texts=>{batches.push(texts.length);return texts.map((t,i)=>i===0||t.includes('oldest needle')?[1,0]:[0,1]);},directlyAnswers:async()=>true});
 try{const first=await recall.search(archive,'founder','find the oldest stored fact');assert.equal(first.recall?.value,'oldest needle answer');assert.equal(first.summary.candidates,67);assert.ok(batches.every(n=>n<=65));assert.equal(batches.length,2);
 const page=archive.teacherFacts('founder');assert.equal(page.nextOffset,64);assert.equal(archive.teacherFacts('founder',64,64).facts.length,3);
 batches.length=0;assert.equal((await recall.search(archive,'founder','find it again')).summary.status,'matched');assert.deepEqual(batches,[1]);identity='fixture-model-two';batches.length=0;await recall.search(archive,'founder','after model replacement');assert.equal(batches.length,2);
 assert.throws(()=>archive.teacherFacts('founder',64,-1));assert.throws(()=>archive.teacherFacts('founder',64,2049));
 }finally{recall.close();}
}));
test('close candidates require bounded disambiguation AND direct-answer review, not a lower similarity threshold',async()=>fixture(async(archive,add)=>{
 add('founder',eye.key,eye.value);add('founder','Related organ question','A different answer.');add('guest','private question','private answer');
 let approved=false,selections=0;
 const recall=new LocalTeacherRecall({embed:async texts=>texts.map(()=>[1,0]),selectAnswer:async(_q,_p,facts)=>{selections++;assert.equal(facts.length,2);assert.ok(!JSON.stringify(facts).includes('private'));return 0;},directlyAnswers:async()=>approved});
 try{assert.equal((await recall.search(archive,'founder','fixture query')).summary.status,'not-direct');approved=true;const result=await recall.search(archive,'founder','fixture query');assert.equal(result.summary.status,'matched');assert.equal(result.summary.disambiguated,true);assert.equal(selections,2);}finally{recall.close();}
}));
test('ambiguous groups above three remain abstentions and cannot become unbounded model calls',async()=>fixture(async(archive,add)=>{
 for(let i=0;i<4;i++)add('founder','fixture question '+i,'fixture answer '+i);let called=false;
 const recall=new LocalTeacherRecall({embed:async texts=>texts.map(()=>[1,0]),selectAnswer:async()=>{called=true;return 0;},directlyAnswers:async()=>true});
 try{assert.equal((await recall.search(archive,'founder','fixture query')).summary.status,'uncertain');assert.equal(called,false);}finally{recall.close();}
}));
test('translation cannot erase, invent or fold Bengali and ASCII numeric identities',()=>{
 assert.equal(preservesNumericTokens('১২ নম্বর','number 12'),false);assert.equal(preservesNumericTokens('item 12','item'),false);
 assert.equal(preservesNumericTokens('item','item 1'),false);assert.equal(preservesNumericTokens('১২ নম্বর','number ১২'),true);
});
test('real bounded-choice transport accepts only an index of a supplied answer and never generated text',async()=>{
 const old=globalThis.fetch;let reply:any={index:1};const calls:any[]=[];
 globalThis.fetch=async(url:any,init:any)=>{calls.push({url,body:JSON.parse(init.body)});return new Response(JSON.stringify({done:true,message:{role:'assistant',content:JSON.stringify(reply)}}));};
 try{const p=new LocalSemanticCueProvider(),signal=new AbortController().signal,facts=[eye,{key:'another fixture',value:'another answer'}];
 assert.equal(await p.selectAnswer('original','normalized',facts,signal),1);reply={index:-1};assert.equal(await p.selectAnswer('original','normalized',facts,signal),null);
 for(const bad of [{index:2},{index:0,answer:'invented'},{index:0.5}]){reply=bad;await assert.rejects(()=>p.selectAnswer('original','normalized',facts,signal),/INVALID_CUE_CHOICE/);}
 assert.ok(calls.every(c=>c.body.model==='granite3.3:2b'&&c.url==='http://127.0.0.1:11435/api/chat'));assert.deepEqual(calls[0].body.format.required,['index']);
 }finally{globalThis.fetch=old;}
});

test('whole-query normalization happens before similarity, without adding lexical aliases or generating an answer',async()=>fixture(async(archive,add)=>{
 add('founder',eye.key,eye.value);const raw='a different-language fixture request',translated='What does the eye do?';let prepared=false;
 const recall=new LocalTeacherRecall({prepareQuery:async(q)=>{assert.equal(q,raw);prepared=true;return translated;},
  embed:async(texts)=>{assert.equal(prepared,true);assert.equal(texts[0],translated);return texts.map(()=>[1,0]);},
  directlyAnswers:async(q,_f,_s,p)=>{assert.equal(q,raw);assert.equal(p,translated);return true;}});
 try{const result=await recall.search(archive,'founder',raw);assert.equal(result.summary.status,'matched');assert.equal(result.recall?.value,eye.value);}finally{recall.close();}
}));
test('semantic cue returns the original owned teacher value/evidence, not a generated answer',async()=>fixture(async(archive,add)=>{
 add('founder',eye.key,eye.value);add('guest','private sentinel','private value');
 const seen:string[][]=[];const p=provider();const embed=p.embed;p.embed=async(t,s)=>{seen.push(t);return embed(t,s);};
 const result=await new LocalTeacherRecall(p).search(archive,'founder','বাংলায় ভিন্ন প্রশ্ন');
 assert.equal(result.summary.status,'matched');assert.equal(result.recall?.value,eye.value);assert.equal(result.summary.generatedAnswer,false);
 assert.equal(seen[0].length,2);assert.ok(!JSON.stringify(seen).includes('private sentinel'));
 assert.equal((await new LocalTeacherRecall(p).search(archive,'other','question')).summary.status,'empty');
}));
test('conflicting keys, historical non-answer lessons and non-teacher personal memory are excluded',async()=>fixture(async(archive,add)=>{
 add('a','conflict','one');add('a','conflict','two');
 add('a','old syllabus','Understanding how to learn about vision.');add('a','private name','A person','chat-text');
 let called=false;const p=provider();p.embed=async()=>{called=true;throw new Error('must not run');};
 assert.equal((await new LocalTeacherRecall(p).search(archive,'a','question')).summary.status,'empty');assert.equal(called,false);
 assert.throws(()=>archive.teacherFacts('a',65));
}));
test('close or weak candidates abstain before judgment; invalid vectors and transport fail closed',async()=>fixture(async(archive,add)=>{
 add('a',eye.key,eye.value);add('a','What does a wheel do?','A wheel rotates.');
 for(const vectors of [[[1,0],[1,0],[1,0]],[[1,0],[0,1],[0,-1]],[[1,0],[NaN,0],[0,1]]]){
  let judged=false;const p=provider();p.embed=async()=>vectors;p.directlyAnswers=async()=>{judged=true;return true;};
  const result=await new LocalTeacherRecall(p).search(archive,'a','question');assert.equal(result.recall,null);assert.equal(judged,false);
 }
 const broken=provider();broken.embed=async()=>{throw new Error('private transport message');};
 const result=await new LocalTeacherRecall(broken).search(archive,'a','question');assert.equal(result.summary.status,'unavailable');assert.ok(!JSON.stringify(result).includes('private transport'));
}));
test('direct-answer rejection and a conflicting revision arriving during inference cannot leak a stale answer',async()=>fixture(async(archive,add)=>{
 add('a',eye.key,eye.value);
 assert.equal((await new LocalTeacherRecall(provider(false)).search(archive,'a','question')).summary.status,'not-direct');
 const p=provider();p.directlyAnswers=async()=>{add('a',eye.key,'Different answer');return true;};
 assert.equal((await new LocalTeacherRecall(p).search(archive,'a','question')).summary.status,'changed');
}));
test('two paraphrased keys with the exact same owned answer are not treated as competing answers',async()=>fixture(async(archive,add)=>{
 add('a',eye.key,eye.value);add('a','What is the function of an eye?',eye.value);
 const p=provider();p.embed=async texts=>texts.map(()=>[1,0]);
 const result=await new LocalTeacherRecall(p).search(archive,'a','question');assert.equal(result.summary.status,'matched');assert.equal(result.recall?.value,eye.value);
}));
test('pending replay, invalid query, busy and shutdown cancellation never force an answer',async()=>fixture(async(archive,add)=>{
 add('a',eye.key,eye.value,undefined,false);assert.equal((await new LocalTeacherRecall(provider()).search(archive,'a','question')).summary.status,'pending');archive.replay();let entered=false;
 const p=provider();p.embed=async(_t,signal)=>{entered=true;return new Promise((_r,reject)=>signal.addEventListener('abort',()=>reject(new Error('abort')),{once:true}));};
 const engine=new LocalTeacherRecall(p);assert.equal((await engine.search(archive,'a','')).summary.status,'invalid-query');
 const first=engine.search(archive,'a','question');assert.equal(entered,true);
 assert.equal((await engine.search(archive,'a','other question')).summary.status,'busy');engine.close();assert.equal((await first).summary.status,'unavailable');
 assert.equal((await engine.search(archive,'a','after shutdown')).summary.status,'unavailable');
}));
test('cosine validates dimensions/numbers and share-safe diagnostics do not export a question or memory',()=>{
 assert.equal(maySearchTeacherMemory('unrecognized-input'),true);assert.equal(maySearchTeacherMemory('conversation:semantic-unknown'),true);
 for(const path of ['conversation:semantic-recall','conversation:semantic-conflict','conversation:conversation-clarification','conversation:audio-observation-not-transcription','relationship-safety'])assert.equal(maySearchTeacherMemory(path),false);
 assert.equal(cosine([1,0],[1,0]),1);for(const pair of [[[],[]],[[0],[0]],[[1],[1,2]],[[Infinity],[1]]])assert.throws(()=>cosine(pair[0],pair[1]));
 const safe=safeChatTrace({responsePath:'teacher-semantic-recall',retrieval:{status:'matched',candidates:3,score:.8,margin:.2,query:'PRIVATE_QUERY',value:'PRIVATE_VALUE'}});
 assert.equal(safe.responsePath,'teacher-semantic-recall');assert.equal(safe.retrieval?.status,'matched');assert.ok(!JSON.stringify(safe).includes('PRIVATE_'));
});
test('real cue transport fixes local model/schema, translates only current input, and asks reviewer without generating answers',async()=>{
 const old=globalThis.fetch,calls:any[]=[];
 globalThis.fetch=async(url:any,init:any)=>{const body=JSON.parse(init.body);calls.push({url,init,body});
  const reply=String(url).endsWith('/embed')?{embeddings:body.input.map(()=>[1,0])}:
   {done:true,message:{role:'assistant',content:JSON.stringify(body.model==='qwen3:8b'?{englishQuestion:'How does seeing work?',isDirectQuestion:true}:{decision:'approve',reason:'Passage answers this question.'})}};
  return new Response(JSON.stringify(reply));};
 try{
  const p=new LocalSemanticCueProvider(),signal=new AbortController().signal;assert.equal((await p.embed(['public current question','public approved fact'],signal)).length,2);
  assert.equal(await p.directlyAnswers('বাংলা প্রশ্ন',eye,signal),true);
  assert.ok(calls.every(c=>c.url.startsWith('http://127.0.0.1:11435/api/')&&c.init.redirect==='error'));
  assert.equal(calls[0].body.truncate,false);assert.equal(calls[0].body.model,'bge-m3:567m');
  assert.deepEqual(calls[1].body.format.required,['englishQuestion','isDirectQuestion']);assert.equal(calls[2].body.model,'granite3.3:2b');
  assert.ok(!JSON.stringify(calls[1].body).includes(eye.value));assert.ok(JSON.stringify(calls[2].body).includes(eye.value));
  assert.ok(calls.every(c=>!Object.hasOwn(c.body,'tools')));
 }finally{globalThis.fetch=old;}
});


test('repeat verified questions skip inference but owner, fact and model changes invalidate answers',async()=>fixture(async(archive,add)=>{
 add('founder',eye.key,eye.value);let calls=0,identity='one';
 const p:SemanticCueProvider={embeddingIdentity:async()=>identity,prepareQuery:async q=>{calls++;return q;},embed:async texts=>texts.map(()=>[1,0]),directlyAnswers:async()=>true};
 const recall=new LocalTeacherRecall(p);
 try{
  assert.equal((await recall.search(archive,'founder','same question')).summary.status,'matched');
  const cached=await recall.search(archive,'founder','same question');assert.equal(cached.summary.status,'matched');assert.equal(calls,1);
  identity='two';await recall.search(archive,'founder','same question');assert.equal(calls,2);
  assert.equal((await recall.search(archive,'guest','same question')).recall,null);
  add('founder',eye.key,'Conflicting correction.');assert.equal((await recall.search(archive,'founder','same question')).recall,null);
 }finally{recall.close();}
}));

test('repeat weak matches skip inference and report only stages run on this request',async()=>fixture(async(archive,add)=>{
 add('founder',eye.key,eye.value);
 let calls=0,identity='one';
 const provider:SemanticCueProvider={
  embeddingIdentity:async()=>identity,
  prepareQuery:async query=>{calls++;return query;},
  embed:async texts=>texts.map((_,index)=>index===0?[1,0]:[0,1]),
  directlyAnswers:async()=>{throw Error('Weak match must not be reviewed');},
 };
 const recall=new LocalTeacherRecall(provider);
 try{
  const first=await recall.search(archive,'founder','unrelated question');
  assert.equal(first.summary.status,'uncertain');
  assert.ok(first.summary.timing.stages.embed!==undefined);
  const repeated=await recall.search(archive,'founder','unrelated question');
  assert.equal(repeated.summary.status,'uncertain');
  assert.equal(repeated.summary.cacheHit,true);
  assert.equal(repeated.recall,null);
  assert.equal(repeated.summary.timing.stages.embed,undefined);
  assert.equal(repeated.summary.timing.stages.normalize,undefined);
  assert.equal(calls,1);
  identity='two';
  assert.equal((await recall.search(archive,'founder','unrelated question')).summary.cacheHit,false);
  assert.equal(calls,2);
 }finally{recall.close();}
}));

test('cancel settles retrieval even when the provider does not settle',async()=>fixture(async(archive,add)=>{
 add('founder',eye.key,eye.value);
 const provider:SemanticCueProvider={
  prepareQuery:()=>new Promise(()=>{}),
  embed:async()=>{throw Error('Cancelled query must not be embedded');},
  directlyAnswers:async()=>false,
 };
 const recall=new LocalTeacherRecall(provider);
 try{
  const pending=recall.search(archive,'founder','cancel this question');
  recall.cancel();
  const result=await pending;
  assert.equal(result.summary.status,'unavailable');
  assert.equal(result.recall,null);
  assert.ok(result.summary.timing.stages.normalize!==undefined);
 }finally{recall.close();}
}));

test('retry after a transient embedding failure reuses validated query preparation',async()=>fixture(async(archive,add)=>{
 add('founder',eye.key,eye.value);
 let preparations=0,embeddings=0;
 const provider:SemanticCueProvider={
  embeddingIdentity:async()=> 'fixture-model',
  prepareQuery:async()=>{preparations++;return 'What is the purpose of the eye?';},
  embed:async texts=>{
   if(++embeddings===1)throw Error('Transient fixture error');
   return texts.map(()=>[1,0]);
  },
  directlyAnswers:async()=>true,
 };
 const recall=new LocalTeacherRecall(provider);
 try{
  assert.equal((await recall.search(archive,'founder','paraphrased question')).summary.status,'unavailable');
  const retry=await recall.search(archive,'founder','paraphrased question');
  assert.equal(retry.recall?.value,eye.value);
  assert.equal(retry.summary.cacheHit,false);
  assert.equal(retry.summary.timing.stages.normalize,undefined);
  assert.equal(preparations,1);
 }finally{recall.close();}
}));

test('reviewed multilingual cues recover only the owned lesson without inference, and reject conflicts',async()=>fixture(async(archive,add)=>{
 const {localTeacherEvidence}=await import('../../server/TeacherEvidence');
 const card=localTeacherEvidence.cards.find(c=>c.id==='heart-function')!;
 const fallbackQueries:string[]=[];
 const recall=new LocalTeacherRecall({
  prepareQuery:async query=>{fallbackQueries.push(query);return null;},
  embed:async()=>{throw Error('unexpected embedding');},
  directlyAnswers:async()=>false,
 });
 try{
  add('founder',card.key,card.value);
  add('guest','another question','another answer');
  for(const query of [card.key,...card.aliases]){
   const result=await recall.search(archive,'founder',query);
   assert.equal(result.recall?.value,card.value);
   assert.equal(result.summary.method,'grounded-cue');
   assert.equal(result.summary.cacheHit,false);
   assert.equal(result.summary.timing.stages.normalize,undefined);
  }
  assert.equal((await recall.search(archive,'founder','“'+card.aliases[0]+'”')).recall,null);
  assert.equal((await recall.search(archive,'guest',card.aliases[0])).recall,null);
  const unseen='manusher heart ki oxygen pump kore?';
  assert.equal((await recall.search(archive,'founder',unseen)).recall,null);
  assert.deepEqual(fallbackQueries,[card.aliases[0],unseen]);
  add('founder',card.aliases[0],'Conflicting owner assertion.','user-assertion');
  assert.equal((await recall.search(archive,'founder',card.key)).summary.status,'changed');
 }finally{recall.close();}
}));

test('normalization nominates a unique owned key but original-query review can veto it',async()=>fixture(async(archive,add)=>{
 add('founder',eye.key,eye.value);
 const approved='চোখের কাজটা কী বলবেন?';
 const rejected='chokher rog thik korbo kivabe?';
 const reviewed:string[]=[];
 const recall=new LocalTeacherRecall({
  prepareQuery:async()=>eye.key,
  embed:async()=>{throw Error('Exact normalized key needs no embedding');},
  directlyAnswers:async(query,fact)=>{
   assert.equal(fact.value,eye.value);
   reviewed.push(query);
   return query===approved;
  },
 });
 try{
  const result=await recall.search(archive,'founder',approved);
  assert.equal(result.summary.method,'normalized-key');
  assert.equal(result.summary.cacheHit,false);
  assert.equal(result.recall?.value,eye.value);
  assert.equal(result.summary.timing.stages.embed,undefined);
  assert.equal((await recall.search(archive,'founder',rejected)).summary.status,'not-direct');
  assert.deepEqual(reviewed,[approved,rejected]);
 }finally{recall.close();}
}));

test('reviewed question variants help a new wording nominate the owned answer once',async()=>fixture(async(archive,add)=>{
 const {localTeacherEvidence}=await import('../../server/TeacherEvidence');
 const card=localTeacherEvidence.cards.find(c=>c.id==='heart-function')!;
 add('founder',card.key,card.value);
 add('founder','What does a bicycle chain do?','It transfers power to the rear wheel.');
 const original='heart ta body te ki pump kore?';
 const prepared='What does the heart pump through the body?';
 let reviewed=0;
 const recall=new LocalTeacherRecall({
  prepareQuery:async()=>prepared,
  embed:async texts=>texts.map(text=>text===prepared?[1,0,0]:
   text===original||card.aliases.some(alias=>text.startsWith(alias+'\n'))?[0,1,0]:[0,0,1]),
  directlyAnswers:async(query,fact)=>{
   reviewed++;
   assert.equal(query,original);
   assert.equal(fact.value,card.value);
   return true;
  },
 });
 try{
  const r=await recall.search(archive,'founder',original);
  assert.equal(r.recall?.value,card.value);
  assert.equal(r.summary.candidates,2);
  assert.equal(r.summary.indexedCandidates,2);
  assert.equal(r.summary.disambiguated,false);
  assert.equal(reviewed,1);
 }finally{recall.close();}
}));

test('lexical shortlist asks about the original utterance and skips slow stages only on approval',async()=>fixture(async(archive,add)=>{
 const {localTeacherEvidence}=await import('../../server/TeacherEvidence');
 const card=localTeacherEvidence.cards.find(c=>c.id==='heart-function')!;
 add('founder',card.key,card.value);
 const approved='manusher heart ta ki pump kore?';
 const rejected='manusher heart ki pump kore na?';
 let choices=0,normalizations=0;
 const recall=new LocalTeacherRecall({
  chooseFromOriginal:async(query,facts)=>{
   choices++;
   assert.equal(facts.length,1);
   assert.equal(facts[0].value,card.value);
   return query===approved?0:null;
  },
  prepareQuery:async()=>{normalizations++;return null;},
  embed:async()=>{throw Error('Unexpected embedding');},
  directlyAnswers:async()=>false,
 });
 try{
  const result=await recall.search(archive,'founder',approved);
  assert.equal(result.summary.method,'lexical-shortlist');
  assert.equal(result.recall?.value,card.value);
  assert.equal(result.summary.timing.stages.normalize,undefined);
  assert.equal(result.summary.timing.stages.embed,undefined);
  assert.equal((await recall.search(archive,'founder',rejected)).summary.status,'not-direct');
  const compound='manusher heart ki pump kore, ar heart er rog kivabe thik korbo?';
  assert.equal((await recall.search(archive,'founder',compound)).summary.status,'not-direct');
  assert.equal(choices,2);
  assert.equal(normalizations,2);
 }finally{recall.close();}
}));

test('the production provider keeps the experimental original-query selector disabled',()=>{
 assert.equal(new LocalSemanticCueProvider().chooseFromOriginal,undefined);
 assert.equal(typeof new LocalSemanticCueProvider(true).chooseFromOriginal,'function');
});

test('one interior emphasis word can recover a reviewed cue without rewriting other requests',async()=>fixture(async(archive,add)=>{
 const {localTeacherEvidence}=await import('../../server/TeacherEvidence');
 const card=localTeacherEvidence.cards.find(c=>c.id==='heart-function')!;
 add('founder',card.key,card.value);
 const fallback:string[]=[];
 const recall=new LocalTeacherRecall({
  prepareQuery:async query=>{fallback.push(query);return null;},
  embed:async()=>{throw Error('Unexpected embedding');},
  directlyAnswers:async()=>false,
 });
 try{
  for(const query of ['manusher heart asole ki pump kore?','মানুষের হৃদপিণ্ড আসলে কী পাম্প করে?','What does the human heart actually pump?']){
   const r=await recall.search(archive,'founder',query);
   assert.equal(r.summary.method,'grounded-cue');
   assert.equal(r.recall?.value,card.value);
  }
  const different=['manusher heart asole ki pump kore na?','manusher heart asole ki pump kore, ar heart er rog kivabe thik korbo?','manusher heart asole asole ki pump kore?'];
  for(const query of different)assert.equal((await recall.search(archive,'founder',query)).recall,null);
  assert.deepEqual(fallback,different);
 }finally{recall.close();}
}));

test('new words learned in experience can cue a full reviewed question without inference',async()=>fixture(async(archive,add)=>{
 const {LearnedLexicon}=await import('../LearnedLexicon');
 const {localTeacherEvidence}=await import('../../server/TeacherEvidence');
 const card=localTeacherEvidence.cards.find(c=>c.id==='heart-function')!;
 add('founder',card.key,card.value);
 const lexicon=new LearnedLexicon();
 const question='manusher hridoy ki pump kore?';
 const recall=new LocalTeacherRecall({
  prepareQuery:async()=>null,
  embed:async()=>{throw Error('Unexpected embedding');},
  directlyAnswers:async()=>false,
 });
 const ask=(q:string)=>recall.search(archive,'founder',q,()=>lexicon.variants(q).texts);
 try{
  assert.equal((await ask(question)).recall,null);
  lexicon.learn('hridoy and heart mean the same thing',{act:'equivalence',intent:'none',pairs:[{left:'hridoy',right:'heart',equivalent:true}]});
  const learned=await ask(question);
  assert.equal(learned.summary.method,'learned-cue');
  assert.equal(learned.recall?.value,card.value);
  assert.equal((await ask('manusher hridoy keno pump kore?')).recall,null);
  assert.equal((await ask('manusher hridoy ki pump kore na?')).recall,null);
  assert.equal((await recall.search(archive,'founder',question)).recall,null);
 }finally{recall.close();}
}));
