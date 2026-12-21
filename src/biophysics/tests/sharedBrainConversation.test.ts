import assert from 'node:assert/strict';
import {test} from 'node:test';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync,readFileSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {OrganicBrain} from '../OrganicBrain';
import {LinguisticCortex} from '../LinguisticCortex';
import {OrganicCognitiveLanguageEngine} from '../OrganicCognitiveLanguageEngine';
import {SharedBrainConversationEngine} from '../SharedBrainConversationEngine';
import {accountLearningSource} from '../LearningSourceIdentity';
import {runAlignedEar} from '../runAlignedEar';

const make=()=>new SharedBrainConversationEngine('main-brain',['alice','bob'],new OrganicBrain());
const reply=async(r:SharedBrainConversationEngine,id:string,text:string)=>(await r.chat(id,text)).brainReply;
const mode=process.argv[2];
if(mode==='shared-seed-registry'){
  const {PersonBrainSessionEngine}=await import('../PersonBrainSessionEngine');const registry=new PersonBrainSessionEngine();
  const main=registry.get('founder');registry.get('bob');main.cognitive.processIncomingMessage('amar nam founder');
  main.cognitive.processIncomingMessage('amar priyo khabar holo biryani');main.cognitive.processIncomingMessage('the capital of zentara is miralon');registry.save();
}else if(mode==='shared-write'||mode==='shared-read'){
  const file=process.argv[3],r=make();
  if(mode==='shared-write'){
    await r.chat('alice','amar nam alice');await r.chat('bob','amar nam bob');
    await r.chat('alice','the capital of zentara is miralon');await r.chat('bob','the capital of quillora is moren');
    await r.chat('alice','amar nam alicia');writeFileSync(file,JSON.stringify(await r.checkpoint()));
  }else{
    const cp=JSON.parse(readFileSync(file,'utf8'));await r.restore(cp);assert.deepEqual(await r.checkpoint(),cp);
    // Alice's identity proposal intentionally cleared HER prior referent, not
    // Bob's. Check Bob's independent saved discourse and Alice's pending turn.
    assert.match(await reply(r,'bob','what is its capital?'),/^moren/);
    assert.match(await reply(r,'bob','amar nam ki?'),/“bob”/);
    await r.chat('alice','yes');
    assert.match(await reply(r,'alice','amar nam ki?'),/“alicia”/);
  }
}else{
test('one actual brain shares general facts while retaining names and self-report preferences by speaker',async()=>{
  const r=make(),brain=r.brain;
  await r.chat('alice','amar nam alice');await r.chat('bob','amar nam bob');
  await r.chat('alice','amar priyo khabar holo biryani');await r.chat('bob','amar priyo khabar holo khichuri');
  assert.match(await reply(r,'alice','amar nam ki?'),/“alice”/);assert.match(await reply(r,'bob','amar nam ki?'),/“bob”/);
  assert.match(await reply(r,'alice','amar priyo khabar ki?'),/^biryani/);assert.match(await reply(r,'bob','amar priyo khabar ki?'),/^khichuri/);
  await r.chat('alice','the capital of zentara is miralon');assert.match(await reply(r,'bob','what is the capital of zentara?'),/^miralon/);
  assert.equal(r.brain,brain);const cp=await r.checkpoint();assert.equal(cp.shared.identityEngrams.length,0);
  assert.equal(cp.shared.semanticBeliefs!.beliefs.filter(b=>b.speakerId).length,2);
});
test('pronoun context is speaker-local and an unknown speaker never inherits the previous name',async()=>{
  const r=make();await r.chat('alice','amar nam alice');await r.chat('alice','the capital of zentara is miralon');
  assert.doesNotMatch(await reply(r,'bob','amar nam ki?'),/“alice”/);
  assert.match(await reply(r,'bob','what is its capital?'),/কোন বিষয়টি/);
  await r.chat('bob','the capital of quillora is moren');
  assert.match(await reply(r,'alice','what is its capital?'),/^miralon/);assert.match(await reply(r,'bob','what is its capital?'),/^moren/);
});
test('pending confirmation survives another speaker turn; unrelated same-speaker turn cancels it',async()=>{
  const r=make();await r.chat('alice','amar nam alice');await r.chat('alice','amar nam alicia');
  await r.chat('bob','yes');await r.chat('alice','yes');assert.match(await reply(r,'alice','amar nam ki?'),/“alicia”/);
  await r.chat('alice','amar nam other');await r.chat('alice','assalamu alaikum');await r.chat('alice','yes');
  assert.match(await reply(r,'alice','amar nam ki?'),/“alicia”/);
});
test('brain name is shared; an older proposal cannot overwrite a newer confirmed name',async()=>{
  const r=make();await r.chat('alice','tumar nam abu');await r.chat('alice','tumar nam alpha');
  await r.chat('bob','tumar nam beta');await r.chat('bob','yes');
  assert.match(await reply(r,'alice','yes'),/প্রস্তাবের পরে/);
  assert.match(await reply(r,'alice','tumar nam ki?'),/“beta”/);assert.match(await reply(r,'bob','tumar nam ki?'),/“beta”/);
});
test('literal reply rules stay speaker-local instead of leaking a private template response',async()=>{
  const r=make();await r.chat('alice','when I say ping reply PRIVATE_ALICE_REPLY');
  assert.match(await reply(r,'alice','ping'),/PRIVATE_ALICE_REPLY/);
  assert.doesNotMatch(await reply(r,'bob','ping'),/PRIVATE_ALICE_REPLY/);
});
test('explicit primary staging keeps the same physical brain and input bytes unchanged, and contains legacy personal state',async()=>{
  const brain=new OrganicBrain(),c=new OrganicCognitiveLanguageEngine(new LinguisticCortex(brain));
  c.processIncomingMessage('amar nam founder');c.processIncomingMessage('amar priyo khabar holo biryani');
  c.processIncomingMessage('the capital of zentara is miralon');
  const phase1=c.exportState(),phase2=c.exportPhase2State(),bytes=JSON.stringify({phase1,phase2});
  const r=await SharedBrainConversationEngine.fromPrimary({brainId:'legacy-runtime:founder',primaryAccountId:'founder',allowedAccounts:['founder','bob'],brain,phase1,phase2});
  assert.equal(r.brain,brain);assert.equal(JSON.stringify({phase1,phase2}),bytes);
  assert.match(await reply(r,'founder','amar nam ki?'),/“founder”/);
  assert.doesNotMatch(await reply(r,'bob','amar nam ki?'),/“founder”/);
  assert.doesNotMatch(await reply(r,'bob','amar priyo khabar ki?'),/^biryani/);
  assert.match(await reply(r,'bob','what is the capital of zentara?'),/^miralon/);
  const cp=await r.checkpoint();assert.equal(cp.shared.semanticBeliefs!.beliefs.find(b=>b.subject==='zentara')!.claims[0].sources,undefined);
});
test('existing account-owned attributed preferences remain readable before explicit shared migration',()=>{
  const make=()=>new OrganicCognitiveLanguageEngine(new LinguisticCortex(new OrganicBrain()));
  const old=make(),source=accountLearningSource('founder','founder','legacy-observation','chat-text');
  old.processIncomingMessage('amar priyo khabar holo biryani',undefined,source);
  const state=old.exportState();assert.equal(state.semanticBeliefs!.beliefs[0].speakerId,undefined);
  const restored=make();restored.importState(JSON.parse(JSON.stringify(state)));
  assert.match(restored.processIncomingMessage('amar priyo khabar ki?',undefined,{...source,observationId:'new-observation'}).brainReply,/^biryani/);
});
test('unauthorized accounts and malformed restore leave every stored context unchanged',async()=>{
  const r=make();await r.chat('alice','amar nam alice');const cp=await r.checkpoint();
  await assert.rejects(r.chat('outsider','amar nam intruder'));
  for(const change of [
    (bad:typeof cp)=>{bad.allowedAccounts.push('outsider');},
    (bad:typeof cp)=>{bad.scope='full-brain' as any;},
    (bad:typeof cp)=>{bad.speakers.push(bad.speakers[0]);},
    (bad:typeof cp)=>{bad.speakers[0].context.identityEngrams[0].sources![0].speakerId='account:bob';},
  ]){const bad=structuredClone(cp);change(bad);await assert.rejects(r.restore(bad));assert.deepEqual(await r.checkpoint(),cp);}
});
test('same-brain queue preserves submission order across speakers and failed operations do not poison it',async()=>{
  const r=make();const operations=[r.chat('alice','the capital of zentara is miralon'),r.chat('bob','what is the capital of zentara?')];
  assert.match((await Promise.all(operations))[1].brainReply,/^miralon/);
  await assert.rejects(r.restore({schema:'wrong'}));assert.match(await reply(r,'bob','what is the capital of zentara?'),/^miralon/);
});
test('personal conflicts and their inquiries cannot become another speaker preference or question',async()=>{
  const r=make();await r.chat('alice','amar priyo khabar holo biryani');await r.chat('bob','amar priyo khabar holo khichuri');
  await r.chat('alice','amar priyo khabar holo pulao');
  assert.match(await reply(r,'bob','amar priyo khabar ki?'),/^khichuri/);
  const q=await r.inquiries('bob');assert.ok(q.every(q=>q.speakerId===undefined||q.speakerId==='account:bob'));
  const cp=await r.checkpoint(),copy=make();await copy.restore(cp);
  assert.match(await reply(copy,'bob','amar priyo khabar ki?'),/^khichuri/);
});
test('a failed audio processor preserves language contexts, selected membranes and queue usability',async()=>{
  const r=make();await r.chat('alice','amar nam alice');const before=await r.checkpoint(),membranes=r.brain.getNeocortex().exportMembraneCheckpoint();
  const samples=new Float32Array(16000);const hash=createHash('sha256').update(new Uint8Array(samples.buffer)).digest('hex');
  await assert.rejects(r.hearAligned('bob',samples,hash,undefined,async()=>{throw new Error('fixture worker failure');}));
  assert.deepEqual(await r.checkpoint(),before);assert.deepEqual(r.brain.getNeocortex().exportMembraneCheckpoint(),membranes);
  assert.match(await reply(r,'alice','amar nam ki?'),/“alice”/);
});
test('bounded shared-owner queue rejects excess work without dropping accepted turns',async()=>{
  const r=make(),results=await Promise.allSettled(Array.from({length:33},()=>r.chat('alice','assalamu alaikum')));
  assert.equal(results.filter(r=>r.status==='fulfilled').length,32);assert.equal(results.filter(r=>r.status==='rejected').length,1);
  assert.equal((await r.checkpoint()).revision,32);
});
test('real aligned audio holds the brain queue, but review/pending transcript belongs only to its uploader',async()=>{
  const r=make(),samples=Float32Array.from({length:16000},(_,i)=>.25*Math.sin(i*2*Math.PI*220/16000));
  const hash=createHash('sha256').update(new Uint8Array(samples.buffer)).digest('hex');
  let release!:()=>void,entered!:()=>void;const gate=new Promise<void>(resolve=>{release=resolve;}),started=new Promise<void>(resolve=>{entered=resolve;});
  const audio=r.hearAligned('alice',samples,hash,undefined,async input=>{entered();await gate;return runAlignedEar(input);});
  await started;let advanced=false;const chat=r.chat('bob','amar nam bob').then(()=>{advanced=true;});
  await Promise.resolve();assert.equal(advanced,false);release();await audio;await chat;
  assert.equal((await r.audioReview('bob')).available,false);const pending=await r.audioReview('alice');assert.equal(pending.available,true);
  await assert.rejects(r.confirmTranscript('bob',{observationId:pending.observationId,transcript:'a',confirmed:true}));
  assert.equal((await r.audioReview('alice')).observationId,pending.observationId);
});
test('a fresh process restores language contexts exactly; snapshot explicitly excludes whole-brain state',()=>{
  const dir=mkdtempSync(join(tmpdir(),'oi-shared-context-')),file=join(dir,'shared.json'),project=fileURLToPath(new URL('../../../',import.meta.url));
  const run=(mode:string)=>execFileSync(process.execPath,['--import','./node_modules/tsx/dist/loader.mjs',fileURLToPath(import.meta.url),mode,file],{cwd:project,env:{...process.env,NW_DATA_DIR:dir},windowsHide:true,timeout:30000,stdio:['ignore','pipe','pipe']});
  try{run('shared-write');run('shared-read');assert.equal(JSON.parse(readFileSync(file,'utf8')).scope,'language-and-speaker-context-not-full-brain');}
  finally{rmSync(dir,{recursive:true,force:true});}
});
test('offline CLI stages an explicit primary without changing registry bytes or overwriting a prior output',()=>{
  const dir=mkdtempSync(join(tmpdir(),'oi-shared-cli-')),project=fileURLToPath(new URL('../../../',import.meta.url));
  try{
    execFileSync(process.execPath,['--import','./node_modules/tsx/dist/loader.mjs',fileURLToPath(import.meta.url),'shared-seed-registry'],{cwd:project,env:{...process.env,NW_DATA_DIR:dir},windowsHide:true,timeout:30000,stdio:['ignore','pipe','pipe']});
    const input=join(dir,'person_brain_engrams.json'),output=join(dir,'prepared'),original=readFileSync(input);
    const args=[join(project,'scripts','prepare-shared-brain.mjs'),'--input',input,'--output',output,'--primary','founder','--allow','founder,bob','--offline-copy-confirmed'];
    const run=()=>execFileSync(process.execPath,args,{cwd:tmpdir(),env:{...process.env,NW_DATA_DIR:join(dir,'MUST_NOT_USE')},windowsHide:true,timeout:30000,stdio:['ignore','pipe','pipe']});
    run();assert.deepEqual(readFileSync(input),original);
    const ready=JSON.parse(readFileSync(join(output,'READY.json'),'utf8')),artifactBytes=readFileSync(join(output,'staged-primary.json'));
    assert.equal(ready.artifactSha256,createHash('sha256').update(artifactBytes).digest('hex'));
    assert.equal(ready.liveMigrationApplied,false);const artifact=JSON.parse(artifactBytes.toString('utf8'));
    assert.equal(artifact.primaryRecord.id,'founder');assert.equal(artifact.plan.preserveUnchanged.length,2);
    assert.equal(artifact.sharedConversation.speakers[0].accountId,'founder');
    assert.throws(run);assert.deepEqual(readFileSync(input),original);assert.deepEqual(readFileSync(join(output,'staged-primary.json')),artifactBytes);
  }finally{rmSync(dir,{recursive:true,force:true});}
});
}
