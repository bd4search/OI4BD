import {test} from 'node:test';import assert from 'node:assert/strict';import {LocalUtteranceTeacher} from '../../server/LocalUtteranceTeacher';
const raw='foo and bar have the same meaning. foo is Banglish and bar is English';
const proposed={englishParaphrase:'foo and bar are equivalent word forms; foo is Banglish and bar is English.',act:'equivalence',intent:'none',pairs:[{left:'foo',right:'bar',equivalent:true},{left:'foo',right:'english',equivalent:true}]};
async function fixture(proposal:unknown,review:unknown,work:(teacher:LocalUtteranceTeacher,calls:any[])=>Promise<void>){
 const original=globalThis.fetch,calls:any[]=[];globalThis.fetch=async(url:any,init:any)=>{const b=JSON.parse(init.body);calls.push({url,init,b});const p=proposal as any;
  const kind={kind:p.act==='question'?'question':p.act==='equivalence'?'statement':'other',intent:p.act==='question'?p.intent:'none',...(p.name?{name:p.name}:{})};
  return new Response(JSON.stringify({done:true,message:{role:'assistant',content:JSON.stringify(b.format.required[0]==='relation'?{relation:p.relation??(p.intent==='self_capabilities'?'continue-topic':'new-topic')}:calls.filter(c=>c.b.format.required[0]==='kind').length===1&&b.format.required[0]==='kind'?kind:b.format.required[0]==='englishMeaning'?{englishMeaning:p.englishParaphrase,pairs:p.pairs}:review)}}));};
 const teacher=new LocalUtteranceTeacher();try{await work(teacher,calls);}finally{teacher.close();globalThis.fetch=original;}
}
test('reviewed extraction learns only explicitly supported word pairs, not co-occurring language labels',async()=>fixture(proposed,{supportedIndices:[0]},async(t,calls)=>{
 assert.deepEqual(await t.analyse(raw),{act:'equivalence',intent:'none',pairs:[proposed.pairs[0]]});
 assert.deepEqual(calls.map(c=>c.b.model),['qwen3:4b','qwen3:8b','granite3.3:2b']);assert.ok(calls.every(c=>c.url==='http://127.0.0.1:11435/api/chat'&&c.init.redirect==='error'&&!c.b.tools));
 assert.equal(calls[2].b.format.properties.supportedIndices.items.maximum,1);
}));
test('ungrounded words, generated identities and malformed/duplicate reviews fail without teaching',async()=>{
 await fixture({...proposed,pairs:[{left:'invented',right:'foo',equivalent:true}]},{supportedIndices:[0]},async(t,calls)=>{assert.equal(await t.analyse(raw),undefined);assert.equal(calls.length,2);});
 await fixture({...proposed,act:'question',intent:'recall_brain_identity',pairs:[],name:'invented'},null,async(t)=>{assert.equal(await t.analyse('Who are you?'),undefined);});
 for(const supportedIndices of [[0,0],[5]])await fixture(proposed,{supportedIndices},async(t)=>{assert.equal(await t.analyse(raw),undefined);});
 await fixture(proposed,{supportedIndices:[]},async(t)=>{assert.deepEqual(await t.analyse(raw),{act:'other',intent:'none',pairs:[]});});
});
test('read-only intent interpretation has no identity value and does not require or create a lexical claim',async()=>fixture(
 {englishParaphrase:'What is your name?',act:'question',intent:'recall_brain_identity',pairs:[]},null,async(t,calls)=>{
 assert.deepEqual(await t.analyse('apnar name ki?'),{act:'question',intent:'recall_brain_identity',pairs:[]});assert.equal(calls.length,1);
}));

test('identical repeated proposals add no evidence and oversized proposal arrays are rejected',async()=>{
 const pair=proposed.pairs[0];
 await fixture({...proposed,pairs:[pair,pair]},{supportedIndices:[0]},async(t)=>{
  assert.deepEqual((await t.analyse(raw))?.pairs,[pair]);
 });
 await fixture({...proposed,pairs:Array(5).fill(pair)},{supportedIndices:[0]},async(t)=>{
  assert.equal(await t.analyse(raw),undefined);
 });
});
test('a model enum guess alone cannot swap identity roles when translated text has no supported identity question',async()=>fixture(
 {englishParaphrase:'Tell me a story.',act:'question',intent:'recall_user_identity',pairs:[]},null,async(t)=>{
 assert.deepEqual(await t.analyse('story please'),{act:'question',intent:'none',pairs:[]});
}));
test('existing deictic vocabulary grounds user versus assistant independently of the model label',async()=>fixture(
 {englishParaphrase:'What is my appellation?',act:'question',intent:'recall_brain_identity',pairs:[]},null,async(t)=>{
 assert.equal((await t.analyse('amar appellation ki?'))?.intent,'recall_user_identity');
}));

test('capability interpretation uses subject/topic grounding, with no generated response or private history',async()=>{
 await fixture({act:'question',intent:'self_capabilities',pairs:[]},null,async(t,calls)=>{
  assert.equal((await t.analyse('apnar kaj ki?'))?.intent,'self_capabilities');assert.equal(calls.length,1);
  assert.ok(!JSON.stringify(calls).includes('PRIVATE_NAME'));
 });
 await fixture({act:'question',intent:'self_capabilities',pairs:[]},null,async(t)=>{
  assert.equal((await t.analyse('elaborate please',{selfCapabilitiesFollowup:true}))?.intent,'self_capabilities');
 });
 for(const raw of ['amar kaj ki?','what does a doctor do?'])await fixture({act:'question',intent:'self_capabilities',pairs:[]},null,async(t)=>{
  assert.equal((await t.analyse(raw))?.intent,'none');
 });
 for(const relation of ['new-topic','uncertain'])await fixture({act:'question',intent:'self_capabilities',pairs:[],relation},null,async(t)=>{
  assert.equal((await t.analyse('what does a doctor do?',{selfCapabilitiesFollowup:true}))?.intent,'none');
 });
});
test('shutdown aborts in-flight interpretation and prevents new model calls',async()=>{
 const old=globalThis.fetch;let entered=false;
 globalThis.fetch=async(_url:any,init:any)=>new Promise<Response>((_r,reject)=>{entered=true;init.signal.addEventListener('abort',()=>reject(new Error('cancelled')),{once:true});});
 const teacher=new LocalUtteranceTeacher();try{const pending=teacher.analyse('new question');assert.equal(entered,true);teacher.close();assert.equal(await pending,undefined);assert.equal(await teacher.analyse('another question'),undefined);}finally{globalThis.fetch=old;}
});
