import assert from 'node:assert/strict';
import {test} from 'node:test';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync,readFileSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {accountLearningSource,validateLearningSource,validateLearningSources,withLearningSource,validateCognitiveSourceOwner} from '../LearningSourceIdentity';
import {planBrainIdentityTransition} from '../BrainIdentityTransition';
import {SemanticBeliefEngine} from '../SemanticBeliefEngine';
import {ConversationRules} from '../ConversationRules';
import {OrganicCognitiveLanguageEngine} from '../OrganicCognitiveLanguageEngine';
import {LinguisticCortex} from '../LinguisticCortex';
import {OrganicBrain} from '../OrganicBrain';
import {AudioLanguageBridge} from '../AudioLanguageBridge';

const source=(speaker='alice',event='event-1')=>accountLearningSource('enduring',speaker,event,'chat-text');
const engine=()=>new OrganicCognitiveLanguageEngine(new LinguisticCortex(new OrganicBrain()));
const mode=process.argv[2];
if(mode==='identity-write'||mode==='identity-read'||mode==='identity-reject'){
  const {PersonBrainSessionEngine}=await import('../PersonBrainSessionEngine');
  const file=join(process.env.NW_DATA_DIR!,'person_brain_engrams.json');
  if(mode==='identity-reject'){
    const bytes=readFileSync(file,'utf8');assert.throws(()=>new PersonBrainSessionEngine(),/different brain/);assert.equal(readFileSync(file,'utf8'),bytes);
  }else{
    const registry=new PersonBrainSessionEngine();
    if(mode==='identity-write'){
      const a=registry.get('alice');registry.get('bob');
      a.cognitive.processIncomingMessage('the capital of zentara is miralon',undefined,registry.learningSource('alice','event-1','chat-text'));
      a.cognitive.processIncomingMessage('amar nam alice',undefined,registry.learningSource('alice','event-2','chat-text'));
      registry.save();
    }else{
      const saved=JSON.parse(readFileSync(file,'utf8'));
      const a=registry.get('alice').cognitive.exportState();
      assert.equal(a.semanticBeliefs!.beliefs[0].claims[0].sources![0].speakerId,'account:alice');
      assert.equal(a.identityEngrams[0].sources![0].brainId,'legacy-runtime:alice');
      assert.equal(registry.get('bob').cognitive.exportState().identityEngrams.length,0);
      assert.equal(registry.brainCount(),2);assert.notEqual(registry.getBrain('alice'),registry.getBrain('bob'));
      registry.save();assert.deepEqual(JSON.parse(readFileSync(file,'utf8')),saved);
    }
  }
}else{
test('brain, speaker and observation identities are separate, detached and strictly validated',()=>{
  const a=source();assert.notEqual(a.brainId,a.speakerId);
  const b=validateLearningSource(a);b.speakerId='changed';assert.equal(a.speakerId,'account:alice');
  for(const patch of [{brainId:''},{speakerId:'bad id'},{observationId:'../x'},{authority:'verified-fact'},{extra:'spoof'}])assert.throws(()=>validateLearningSource({...a,...patch}));
});
test('one semantic brain retains facts from two speakers and both sources of a repeated claim',()=>{
  const e=new SemanticBeliefEngine();
  e.respond('the capital of zentara is miralon',undefined,source('alice','a1'));
  e.respond('the capital of zentara is miralon',undefined,source('bob','b1'));
  e.respond('the capital of quillora is moren',undefined,source('bob','b2'));
  const s=e.exportState();assert.equal(s.beliefs.length,2);
  assert.deepEqual(s.beliefs[0].claims[0].sources!.map(s=>s.speakerId),['account:alice','account:bob']);
  assert.equal(s.beliefs[0].claims[0].repeats,2);
  assert.match(e.respond('what is the capital of zentara?')!.reply,/^miralon/);
  assert.match(e.respond('what is the capital of zentara?')!.reply,/ব্যবহারকারীর/);
  const copy=new SemanticBeliefEngine();copy.importState(JSON.parse(JSON.stringify(s)));assert.deepEqual(copy.exportState(),s);
});
test('conflicting speakers stay separate claims, not a majority-truth or overwritten source',()=>{
  const e=new SemanticBeliefEngine();e.respond('the capital of zentara is miralon',undefined,source('alice','a1'));
  assert.equal(e.respond('the capital of zentara is noren',undefined,source('bob','b1'))!.outcome,'semantic-conflict');
  const c=e.exportState().beliefs[0].claims;assert.equal(c.length,2);assert.notEqual(c[0].sources![0].speakerId,c[1].sources![0].speakerId);
});
test('legacy facts remain unattributed and corrupt attribution import is atomic',()=>{
  const e=new SemanticBeliefEngine();e.respond('the capital of zentara is miralon');const legacy=e.exportState();
  const copy=new SemanticBeliefEngine();copy.importState(legacy);assert.equal(copy.exportState().beliefs[0].claims[0].sources,undefined);
  const bad=structuredClone(legacy);bad.beliefs[0].claims[0].sources=[{...source(),authority:'verified-fact' as any}];
  assert.throws(()=>copy.importState(bad));assert.deepEqual(copy.exportState(),legacy);
});
test('bounded provenance never silently drops an old observation or accepts conflicting replay',()=>{
  const items=Array.from({length:32},(_,i)=>source('alice','event-'+i));
  assert.throws(()=>withLearningSource(items,source('bob','new')));
  assert.equal(items.length,32);
  assert.throws(()=>withLearningSource(items,source('bob','event-0')));
  assert.equal(withLearningSource(items,items[0])!.length,32);
  assert.throws(()=>validateLearningSources([items[0],{...items[1],brainId:'foreign'}]));
});
test('full claim provenance rejects new source atomically without losing historical observations',()=>{
  const e=new SemanticBeliefEngine();for(let i=0;i<32;i++)e.respond('the capital of zentara is miralon',undefined,source('alice','event-'+i));
  const before=e.exportState();assert.throws(()=>e.respond('the capital of zentara is miralon',undefined,source('bob','event-33')));
  assert.deepEqual(e.exportState(),before);
});
test('source answers retain the answering speakers and do not verify the claim',()=>{
  const e=new SemanticBeliefEngine();e.respond('the capital of zentara is miralon',undefined,source('alice','a1'));e.advanceInquiry();
  const id=e.getInquiries()[0].id;
  e.respond('book a ase',id,source('alice','a2'));e.respond('book a ase',id,source('bob','b1'));
  const answer=e.exportState().inquiries[0].answers![0];assert.equal(answer.verification,'user-asserted');
  assert.equal(answer.sources!.length,2);
});
test('rule revisions retain original speaker; import keeps attribution and invalid imports do not mutate',()=>{
  const r=new ConversationRules();r.respond('when I say ping reply pong',source('alice','a1'));
  r.respond('when I say ping reply pingback',source('bob','b1'));const state=r.exportState();
  assert.equal(state.rules[0].sources![0].speakerId,'account:bob');
  assert.equal(state.rules[0].previous[0].sources![0].speakerId,'account:alice');
  const copy=new ConversationRules();copy.importState(state);assert.deepEqual(copy.exportState(),state);
  const bad=structuredClone(state);bad.rules[0].previous[0].sources![0].speakerId='';assert.throws(()=>copy.importState(bad));assert.deepEqual(copy.exportState(),state);
});
test('full rule revision history refuses correction rather than deleting old source lineage',()=>{
  const r=new ConversationRules();for(let i=0;i<9;i++)r.respond('when I say ping reply answer'+i,source('alice','event-'+i));
  const before=r.exportState();r.respond('when I say ping reply overflow',source('bob','event-10'));assert.deepEqual(r.exportState(),before);
});
test('different speaker cannot confirm another speaker pending identity correction',()=>{
  const e=engine();e.processIncomingMessage('amar nam alice',undefined,source('alice','a1'));
  e.processIncomingMessage('amar nam alicia',undefined,source('alice','a2'));
  e.processIncomingMessage('yes',undefined,source('bob','b1'));
  assert.equal(e.exportState().identityEngrams[0].value,'alice');
  const copy=engine();copy.importState(JSON.parse(JSON.stringify(e.exportState())));
  copy.processIncomingMessage('yes',undefined,source('alice','a3'));
  const s=copy.exportState();assert.equal(s.identityEngrams[0].value,'alicia');
  assert.deepEqual(s.identityEngrams[0].sources!.map(s=>s.observationId),['a2','a3']);
  assert.equal(s.identityDialogue!.previous[0].sources![0].observationId,'a1');
});
test('source validation precedes cognitive mutation and registry owner check detects foreign origin',()=>{
  const e=engine(),before=e.exportState();assert.throws(()=>e.processIncomingMessage('amar nam alice',undefined,{...source(),brainId:''}));assert.deepEqual(e.exportState(),before);
  e.processIncomingMessage('the capital of zentara is miralon',undefined,source());
  assert.throws(()=>validateCognitiveSourceOwner(e.exportState(),'another-brain'));
  validateCognitiveSourceOwner(e.exportState(),'legacy-runtime:enduring');
});
test('audio supervision records the confirming account, not an inferred acoustic speaker',()=>{
  const a=new AudioLanguageBridge();a.observe(Array.from({length:32},(_,t)=>Array.from({length:18},(_,k)=>Math.sin(t+k)*.01)),'a'.repeat(64),1,true);
  const s={...source(),channel:'confirmed-audio-transcript' as const};
  const result=a.confirm({observationId:a.review().observationId,confirmed:true,transcript:'a'},s);assert.equal(result.accepted,true);
  const saved=a.exportState();assert.deepEqual(saved.examples[0].confirmedBy,s);
  const b=new AudioLanguageBridge();b.importState(JSON.parse(JSON.stringify(saved)));assert.deepEqual(b.exportState(),saved);
});
test('migration plan selects an explicit primary but neither merges nor mutates inventory',()=>{
  const input={brainId:'enduring-brain',primaryRuntimeKey:'alice',inventory:[{runtimeKey:'bob',sha256:'b'.repeat(64)},{runtimeKey:'alice',sha256:'a'.repeat(64)}]};
  const before=structuredClone(input),plan=planBrainIdentityTransition(input);
  assert.equal(plan.applied,false);assert.equal(plan.automaticMerge,false);assert.equal(plan.preserveUnchanged.length,2);
  assert.equal(plan.selectedPrimary.runtimeKey,'alice');assert.deepEqual(input,before);
  plan.preserveUnchanged[0].sha256='x';assert.deepEqual(input,before);
  assert.throws(()=>planBrainIdentityTransition({...input,primaryRuntimeKey:'unknown'}));
  assert.throws(()=>planBrainIdentityTransition({...input,inventory:[input.inventory[0],input.inventory[0]]}));
});
test('fresh process preserves attributed registry without merging brains; foreign provenance fails closed',()=>{
  const dir=mkdtempSync(join(tmpdir(),'oi-phase04-')),project=fileURLToPath(new URL('../../../',import.meta.url));
  const run=(mode:string)=>execFileSync(process.execPath,['--import','./node_modules/tsx/dist/loader.mjs',fileURLToPath(import.meta.url),mode],{cwd:project,env:{...process.env,NW_DATA_DIR:dir},windowsHide:true,timeout:30000,stdio:['ignore','pipe','pipe']});
  try{
    run('identity-write');run('identity-read');
    const file=join(dir,'person_brain_engrams.json'),bad=JSON.parse(readFileSync(file,'utf8'));
    bad.people[0].phase1.semanticBeliefs.beliefs[0].claims[0].sources[0].brainId='foreign';writeFileSync(file,JSON.stringify(bad));run('identity-reject');
  }finally{rmSync(dir,{recursive:true,force:true});}
});
}
