import assert from 'node:assert/strict';
import {test} from 'node:test';
import crypto from 'node:crypto';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {AudioInputPanel} from '../../components/AudioInputPanel';
import {OrganicBrain} from '../OrganicBrain';
import {LinguisticCortex} from '../LinguisticCortex';
import {OrganicCognitiveLanguageEngine} from '../OrganicCognitiveLanguageEngine';
import {describeAudioConversation,isAudioFollowup,validateAudioConversation} from '../AudioConversation';
const make=()=>new OrganicCognitiveLanguageEngine(new LinguisticCortex(new OrganicBrain()));
const signal=Float32Array.from({length:16000},(_,i)=>.3*Math.sin(2*Math.PI*280*i/16000));
const digest=crypto.createHash('sha256').update(new Uint8Array(signal.buffer)).digest('hex');
test('audio gets a text chat reply without inventing words, gender or age',()=>{
 const cog=make(),heard=cog.processAudio(signal,digest);
 assert.match(heard.dialogue.textReply,/অডিও পেয়েছি/);assert.match(heard.dialogue.textReply,/বুঝতে পারিনি/);
 assert.doesNotMatch(heard.dialogue.textReply,/ATP|sensory|কোষ|Hz|reference|debug/iu);
 assert.equal(heard.dialogue.speakerCategoryInferred,false);assert.equal(heard.dialogue.transcriptionPerformed,false);
 assert.equal(heard.dialogue.observation.count,1);assert.equal(heard.referenceCount,0);
 assert.match(cog.processIncomingMessage('কি শুনলে?').brainReply,/কী বলা হয়েছে.*পারিনি/);
 assert.doesNotMatch(cog.processIncomingMessage('is this a female voice?').brainReply,/এটি নারী|এটি শিশু|এটি পুরুষ/);
});
test('observation follows JSON restore, remains person-local and contains no invented transcript',()=>{
 const a=make(),b=make();a.processAudio(signal,digest);
 b.importState(JSON.parse(JSON.stringify(a.exportState())));
 assert.equal(b.processIncomingMessage('কি শুনলে?').brainReply,a.processIncomingMessage('কি শুনলে?').brainReply);
 assert.match(make().processIncomingMessage('কি শুনলে?').brainReply,/পর্যবেক্ষণ পাইনি/);
 assert.deepEqual(Object.keys(b.exportState().audioConversation!.latest).sort(),['connected','hasSignal','label','seconds']);
});
test('corrupt import and failed enrollment cannot replace audio conversational memory',()=>{
 const cog=make();cog.processAudio(signal,digest,'voice');const before=cog.exportState();
 const bad=structuredClone(before);bad.audioConversation!.latest.seconds=Infinity;
 assert.throws(()=>cog.importState(bad));assert.deepEqual(cog.exportState(),before);
 assert.throws(()=>cog.processAudio(signal,digest,'song'));assert.deepEqual(cog.exportState(),before);
 assert.throws(()=>validateAudioConversation({version:1,count:0,latest:{}}));
});
test('bounded audio intents do not steal normal questions, and missing or silent observations abstain',()=>{
 for(const text of ['what did you hear?','ei audio ki bolse?','এই অডিওতে কী বলেছে?'])assert.equal(isAudioFollowup(text),true,text);
 for(const text of ['amar nam ki?','মনে রাখো: শব্দ = গান','what is the capital of zentara?'])assert.equal(isAudioFollowup(text),false);
 assert.match(describeAudioConversation({version:1,count:1,latest:{seconds:1,hasSignal:false,connected:true,label:null}}),/স্পষ্ট শব্দ পাইনি/);
});
test('chat-mode audio panel keeps technical report collapsed and does not claim transcription',()=>{
 const html=renderToStaticMarkup(<AudioInputPanel onResult={()=>{}}/>);
 assert.ok(html.includes('Lyrics/transcription'));assert.ok(!/<details[^>]*\bopen\b/u.test(html));
});
