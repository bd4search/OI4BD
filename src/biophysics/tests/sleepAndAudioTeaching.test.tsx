import assert from 'node:assert/strict';
import {test} from 'node:test';
import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';
import {sleepInstruction} from '../SleepInstruction';
import {OrganicBrain} from '../OrganicBrain';import {LinguisticCortex} from '../LinguisticCortex';
import {OrganicCognitiveLanguageEngine} from '../OrganicCognitiveLanguageEngine';
import {ChatAudioTranscriptTeacher,submitConfirmedAudioText} from '../../components/ChatAudioTranscriptTeacher';
import {safeAudioDebugReport} from '../../utils/audioDebugReport';
const quote='পবিত্র কুরআনে আল্লাহ তাআলা বলেছেন—‘যারা ঈমান আনে এবং আল্লাহর স্মরণে যাদের অন্তর প্রশান্ত হয়; জেনে রেখো, আল্লাহর স্মরণেই কেবল হৃদয় শান্তি পায়।’';
test('sleep control rejects peace, topics, quotations, questions and negated commands',()=>{
 for(const s of [quote,'শান্তি','ঘুম কী?','ঘুমাও না','তুমি ঘুমাবে না','do not go to sleep','please do not sleep now',
  'he said go to sleep','"তুমি ঘুমাও"','আমি বলিনি তুমি ঘুমাও','forest','night sky','রাতের আকাশ','এটি বিশ্রাম সম্পর্কে তথ্য'])assert.equal(sleepInstruction(s),null,s);
});
test('explicit whole-message sleep/wake controls are recognized without pretending general understanding',()=>{
 for(const s of ['তুমি ঘুমাও','এখন অনেক রাত, তুমি ঘুমাও','এখন আপনি ঘুমান','ghumao','please go to sleep'])assert.equal(sleepInstruction(s),'sleep',s);
 for(const s of ['জেগে ওঠো','তুমি জাগো','please wake up now'])assert.equal(sleepInstruction(s),'wake',s);
});
test('actual quoted peace text cannot change sleep state or repeat canned sleep claims',()=>{
 const b=new OrganicBrain(),c=new OrganicCognitiveLanguageEngine(new LinguisticCortex(b));
 const reply=c.processIncomingMessage(quote);assert.equal(b.exportState().state.isSleeping,false);
 assert.doesNotMatch(reply.brainReply,/শুভ রাত্রি|নিদ্রার গভীরে|আপনার নির্দেশে.*স্লিপ/);
 c.processIncomingMessage('তুমি ঘুমাও');assert.equal(b.exportState().state.isSleeping,true);
 const whileSleeping=c.processIncomingMessage(quote);assert.doesNotMatch(whileSleeping.brainReply,/নিদ্রার গভীরে|আপনার নির্দেশে/);
 c.processIncomingMessage('জেগে ওঠো');assert.equal(b.exportState().state.isSleeping,false);
});
test('chat teacher control starts closed and promises only explicit source-bound teaching',()=>{
 const html=renderToStaticMarkup(<ChatAudioTranscriptTeacher observationId="private-observation" onConfirmed={()=>{}}/>);
 assert.match(html,/সঠিক পাঠ যুক্ত করুন/);assert.ok(!html.includes('private-observation'));assert.doesNotMatch(html,/textarea|weights|ATP/);
});
test('chat transcript confirmation checks exact current observation then persists explicit teacher text',async()=>{
 const requests:any[]=[];const request=(async function(this:unknown,url:any,init:any){
  assert.equal(this,globalThis);requests.push({url,init});return Response.json(requests.length===1?
   {review:{available:true,observationId:'current'}}:{persisted:true,reply:'আপনার নিশ্চিত করা পাঠের ভিত্তিতে',learning:{accepted:true}});
 }) as typeof fetch;
 const out=await submitConfirmedAudioText('current','PRIVATE_TEACHER_TEXT',request);
 assert.equal(out.learning.accepted,true);assert.equal(requests.length,2);
 assert.deepEqual(JSON.parse(requests[1].init.body),{observationId:'current',transcript:'PRIVATE_TEACHER_TEXT',confirmed:true});
 assert.equal(requests[0].init.cache,'no-store');
});
test('stale/private review or failed save never reports teacher success',async()=>{
 let writes=0;const stale=(async (_url:any,init:any)=>{if(init.method==='POST')writes++;return Response.json({review:{available:true,observationId:'other'}});}) as typeof fetch;
 await assert.rejects(()=>submitConfirmedAudioText('old','x',stale));assert.equal(writes,0);
 let calls=0;const failed=(async()=>Response.json(++calls===1?{review:{available:true,observationId:'old'}}:{persisted:false,error:'not saved'},{status:calls===1?200:422})) as typeof fetch;
 await assert.rejects(()=>submitConfirmedAudioText('old','x',failed));assert.equal(calls,2);
 const exported=JSON.stringify(safeAudioDebugReport({dialogue:{teachingObservationId:'PRIVATE',transcript:'PRIVATE'}}));assert.ok(!exported.includes('PRIVATE'));
});
