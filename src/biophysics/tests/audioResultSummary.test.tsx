import assert from 'node:assert/strict';
import {test} from 'node:test';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {AudioResultSummary,describeAudioResult} from '../../components/AudioResultSummary';
import {AudioInputPanel} from '../../components/AudioInputPanel';
const base={persisted:true,storedRawAudio:false,referenceCount:2,referenceStatus:'duplicate',metadata:{originalDurationSeconds:166.7656875,analyzedSeconds:20,completeFileAnalyzed:false}};

test('reported exact song and voice reference matches are explained without claiming general understanding',()=>{
 for(const label of ['song','voice']){
  const r=describeAudioResult({...base,comparison:{status:'reference-similarity',label,distance:0}});
  assert.match(r.title,label==='song'?/গানের/:/voice/);assert.match(r.title,/নমুনার সঙ্গে মিলেছে/);
  assert.match(r.note,/নতুন কপি যোগ হয়নি/);assert.match(r.note,/কোনো ত্রুটি নয়/);assert.match(r.next,/অর্থ বোঝার প্রমাণ নয়/);
  assert.equal(r.references,2);
 }
});
test('training-before-comparison and insufficient labels are explained without treating stored data as lost',()=>{
 const r=describeAudioResult({...base,referenceStatus:'stored-user-label',comparison:{status:'insufficient-references'}});
 assert.match(r.title,/নমুনাটি রাখা হয়েছে/);assert.match(r.next,/তুলনা হয়েছিল এটি রাখার আগে/);
 const missing=describeAudioResult({...base,referenceStatus:'not-requested',referenceCount:1,comparison:{status:'insufficient-references'}});
 assert.match(missing.next,/একটি গান ও একটি শুধু voice/);assert.match(missing.note,/তালিকা বদলানো হয়নি/);
});
test('partial coverage, uncertainty and malformed fields never invent recognition or successful persistence',()=>{
 const r=describeAudioResult({...base,comparison:{status:'uncertain'}});assert.match(r.title,/নিশ্চিত মিল পাইনি/);assert.match(r.coverage,/বাকিটা নয়/);
 const voice=describeAudioResult({...base,metadata:{originalDurationSeconds:16.04,analyzedSeconds:16.04,completeFileAnalyzed:true}});assert.match(voice.coverage,/পুরো/);
 const unknown=describeAudioResult({comparison:{status:'reference-similarity',label:'anything'},referenceCount:999,metadata:{analyzedSeconds:Infinity}});
 assert.equal(unknown.references,null);assert.match(unknown.title,/পড়া যায়নি/);assert.match(unknown.persistence,/নিশ্চিত হয়নি/);assert.match(unknown.rawRecording,/নিশ্চিত নয়/);
});
test('simple summary has no raw feature dump and technical report stays collapsed by default',()=>{
 const html=renderToStaticMarkup(<AudioResultSummary report={{...base,comparison:{status:'reference-similarity',label:'song'},features:{vector:['PRIVATE_VECTOR']}}}/>);
 assert.ok(html.includes('অডিওর সহজ ফল'));assert.ok(!html.includes('PRIVATE_VECTOR'));assert.ok(!html.includes('humanEquivalenceValidated'));
 const panel=renderToStaticMarkup(<AudioInputPanel/>);
 assert.ok(panel.includes('বিস্তারিত রিপোর্ট'));assert.ok(panel.includes('শুধু পরীক্ষা'));assert.ok(!/<details[^>]*\bopen\b/u.test(panel));
});
