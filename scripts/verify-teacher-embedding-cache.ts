import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
import {LocalTeacherRecall,LocalSemanticCueProvider} from '../src/server/LocalTeacherRecall';
import {localTeacherEvidence} from '../src/server/TeacherEvidence';import {storeTeacherLesson} from '../src/server/storeTeacherLesson';
import {EpisodicSemanticMemoryEngine} from '../src/biophysics/EpisodicSemanticMemoryEngine';import {ArchiveKnowledgeReplayEngine} from '../src/biophysics/ArchiveKnowledgeReplayEngine';
const root=fs.mkdtempSync(path.resolve('outputs/teacher-cache-real-')),memory=new EpisodicSemanticMemoryEngine(path.join(root,'memory.json')),archive=new ArchiveKnowledgeReplayEngine(memory.getArchivePath(),path.join(root,'index.json'));
const c=localTeacherEvidence.cards.find(c=>c.id==='bit-definition')!;
assert.equal(storeTeacherLesson(memory,archive,'isolated-cache',{key:c.key,value:c.value},{lessonId:'public-cache-fixture',fingerprint:'public-cache-fixture',models:[],approval:'source-backed'}).exactRecall,true);
const provider=new LocalSemanticCueProvider(),batchSizes:number[]=[];
// The canonical input is already English. Isolate real model identity, embedding
// and answer-review transport/cache; this check does NOT validate translation.
provider.prepareQuery=async q=>q;const embed=provider.embed.bind(provider);provider.embed=async(texts,signal)=>{batchSizes.push(texts.length);return embed(texts,signal);};
const recall=new LocalTeacherRecall(provider),before=JSON.stringify(memory.getState());
try{const start=performance.now(),first=await recall.search(archive,'isolated-cache',c.key),firstMs=performance.now()-start,repeatStart=performance.now(),second=await recall.search(archive,'isolated-cache',c.key),repeatMs=performance.now()-repeatStart;
 assert.equal(first.recall?.value,c.value);assert.equal(second.recall?.value,c.value);assert.deepEqual(batchSizes,[2]);assert.equal(second.summary.cacheHit,true);assert.equal(JSON.stringify(memory.getState()),before);
 const result={passed:true,batchSizes,firstMs,repeatMs,memoryUnchanged:true,productionAccountChanged:false,scope:'real-local-embedding-identity-and-cache-canonical-key-not-language-understanding'};
 fs.writeFileSync(path.join(root,'verification.json'),JSON.stringify(result,null,2));console.log(JSON.stringify({root,...result}));
}finally{recall.close();}
