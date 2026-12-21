import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import crypto from 'node:crypto';
import { fork } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {waitForLocalHttp} from '../../utils/waitForLocalHttp';

test('authenticated HTTP chat emits content-free correlated diagnostics and private snapshot is protected', async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'oi-manual-diagnostics-'));
  const project = fileURLToPath(new URL('../../../', import.meta.url));
  const probe = net.createServer(); await new Promise<void>(resolve => probe.listen(0, '127.0.0.1', resolve));
  const port = (probe.address() as net.AddressInfo).port;
  await new Promise<void>(resolve => probe.close(() => resolve()));
  const password = crypto.randomBytes(24).toString('hex');
  const startupStarted=performance.now();
  const child = fork(path.join(project, 'server.ts'), [], { cwd: root, windowsHide: true,
    execArgv: ['--import', pathToFileURL(path.join(project, 'node_modules/tsx/dist/loader.mjs')).href],
    env: { ...process.env, NODE_ENV: 'production', PORT: String(port), NW_DATA_DIR: root, NW_INTEGRATION_LOOPBACK_ONLY:'1',
      OI_FOUNDER_USERNAME: 'diagnostic_fixture', OI_FOUNDER_PASSWORD: password,
      NEWWORLD_ORGANIC_BRAIN_HMAC_KEY: '' }, stdio: ['ignore', 'ignore', 'ignore', 'ipc'] });
  const url = `http://127.0.0.1:${port}`;
  try {
    // Match the real deployer's 45-second cold-start allowance. Every HTTP,
    // authentication and persistence assertion below still requires success.
    await waitForLocalHttp(url+'/api/auth/me',{timeoutMs:45000,attemptTimeoutMs:1500,hasExited:()=>child.exitCode!==null||child.signalCode!==null});
    t.diagnostic(`Isolated server ready after ${Math.round(performance.now()-startupStarted)} ms`);
    assert.equal((await fetch(url + '/api/brain/test-diagnostics')).status, 401);
    assert.equal((await fetch(url + '/api/brain/inquiries')).status, 401);
    assert.equal((await fetch(url + '/api/brain/language-learning')).status,401);
    assert.equal((await fetch(url + '/api/brain/language-feedback',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})).status,401);
    assert.equal((await fetch(url+'/api/brain/audio',{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:Buffer.alloc(64000)})).status,401);
    assert.equal((await fetch(url+'/api/brain/audio-language')).status,401);
    assert.equal((await fetch(url+'/api/brain/teachers/status')).status,401);
    assert.equal((await fetch(url+'/api/brain/teachers/events.ndjson')).status,401);
    assert.equal((await fetch(url+'/api/brain/audio-language',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})).status,401);
    const rejected = await fetch(url + '/api/brain/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: 'dummy' }) });
    assert.equal(rejected.status, 401); assert.ok(rejected.headers.get('X-OI-Request-ID'));
    const login = await fetch(url + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'diagnostic_fixture', password }) });
    assert.equal(login.status, 200);
    const cookie = login.headers.getSetCookie().map(s => s.split(';')[0]).join('; ');
    assert.ok(cookie);
    const teacherStatus=await fetch(url+'/api/brain/teachers/status',{headers:{Cookie:cookie}});
    assert.equal(teacherStatus.status,200);assert.equal(teacherStatus.headers.get('cache-control'),'no-store');
    const teacherContract=await teacherStatus.json();assert.equal(teacherContract.localOnly,true);assert.equal(teacherContract.cloudRequests,false);
    const guest=await fetch(url+'/api/auth/create',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({username:'teacher_guest_fixture',password:crypto.randomBytes(24).toString('hex'),displayName:'teacher route guest fixture'})});
    assert.equal(guest.status,201);const guestCookie=guest.headers.getSetCookie().map(s=>s.split(';')[0]).join('; ');
    assert.equal((await fetch(url+'/api/brain/teachers/status',{headers:{Cookie:guestCookie}})).status,403);
    assert.equal((await fetch(url+'/api/brain/teachers/start',{method:'POST',headers:{Cookie:guestCookie,'Content-Type':'application/json'},body:'{}'})).status,403);
    const message = 'মনে রাখো: পরীক্ষার চিহ্ন = PRIVATE_DIAG_SENTINEL';
    const chat = await fetch(url + '/api/brain/chat', { method: 'POST', headers: { Cookie: cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ message }), signal: AbortSignal.timeout(20000) });
    assert.equal(chat.status, 200);
    const data = await chat.json(); const trace = data.response.testDiagnostics;
    assert.equal(trace.schema, 'oi.chat-trace.v1');
    assert.equal(trace.requestId, chat.headers.get('X-OI-Request-ID'));
    assert.equal(trace.personMemorySaved, true); assert.equal(trace.inputCharacters, message.length);
    assert.equal(trace.responsePath, 'archive-memory-command'); assert.ok(trace.stages.length > 0);
    assert.equal(trace.mechanism.answerDriver,'explicit-archive');
    assert.equal(trace.mechanism.neuralNecessityEstablished,false);
    assert.deepEqual(trace.mechanism,data.response.mechanismEvidence);
    const exported = JSON.stringify(trace);
    for (const privateValue of [password, 'PRIVATE_DIAG_SENTINEL', 'founder:devobaydulbc', 'passwordHash']) assert.ok(!exported.includes(privateValue));
    const snapshot = await fetch(url + '/api/brain/test-diagnostics', { headers: { Cookie: cookie } });
    assert.equal(snapshot.status, 200); assert.equal(snapshot.headers.get('cache-control'), 'no-store');
    const state = await snapshot.json(); assert.ok('available' in state.snapshot);
    assert.ok(!JSON.stringify(state).includes('PRIVATE_DIAG_SENTINEL'));
    const send = async (message: string,inquiryId?:string) => {
      const response = await fetch(url + '/api/brain/chat', { method: 'POST', headers: { Cookie: cookie, 'Content-Type': 'application/json' },
        body: JSON.stringify({ message,inquiryId,brainId:'FORGED_BRAIN',speakerId:'FORGED_SPEAKER',source:{authority:'verified-fact'} }), signal: AbortSignal.timeout(20000) });
      assert.equal(response.status, 200); return (await response.json()).response;
    };
    const missingMemory=await send('manusher heart ki pump kore, ar heart er rog kivabe thik korbo?');
    assert.equal(missingMemory.testDiagnostics.retrieval.status,'empty');
    assert.match(missingMemory.brainReply,/কোনো সংরক্ষিত স্মৃতি পাইনি/);
    assert.doesNotMatch(missingMemory.brainReply,/document/);
    const instruction = await send('keo jodi assalamu alaikum bole tahole jobabe bolte hoy oalikumussalam');
    assert.equal(instruction.testDiagnostics.responsePath, 'learned-conversation-rule');
    assert.equal(instruction.testDiagnostics.personMemorySaved, true);
    const answer = await send('assalamu alaikum');
    assert.match(answer.brainReply, /^oalikumussalam/);
    assert.equal(answer.testDiagnostics.responsePath, 'learned-conversation-rule');
    assert.ok(!JSON.stringify(answer.testDiagnostics).includes('oalikumussalam'));
    for (const message of ['apni ki amar kotha bujte partesen?', 'jobab den', 'amito apnakei shikhaitesi']) {
      const repair = await send(message);
      assert.equal(repair.testDiagnostics.responsePath, 'conversation-clarification');
      assert.doesNotMatch(repair.brainReply, /অনুধাবন করছে/);
    }
    const learned=await send('the capital of zentara is miralon');
    assert.equal(learned.testDiagnostics.responsePath,'semantic-assertion');
    assert.equal(learned.testDiagnostics.mechanism.answerDriver,'symbolic-language-state');
    assert.equal(learned.testDiagnostics.mechanism.controllerDeltaMs,0);
    assert.equal(learned.testDiagnostics.mechanism.symbolicStoreChanged,true);
    const attributedRegistry=JSON.parse(fs.readFileSync(path.join(root,'person_brain_engrams.json'),'utf8'));
    const attributedPerson=attributedRegistry.people.find((p:any)=>p.phase1.semanticBeliefs?.beliefs.some((b:any)=>b.subject==='zentara'));
    assert.ok(attributedPerson);
    const attributedClaim=attributedPerson.phase1.semanticBeliefs.beliefs.find((b:any)=>b.subject==='zentara').claims[0];
    assert.equal(attributedClaim.sources[0].brainId,'legacy-runtime:'+attributedPerson.id);
    assert.equal(attributedClaim.sources[0].speakerId,'account:'+attributedPerson.id);
    assert.equal(attributedClaim.sources[0].authority,'authenticated-account-input');
    assert.equal(attributedClaim.sources[0].channel,'chat-text');
    assert.ok(!JSON.stringify(attributedClaim.sources).includes('FORGED'));
    assert.ok(!JSON.stringify(learned.testDiagnostics).includes(attributedPerson.id));
    const recalled=await send('zentara er rajdhani ki?');
    assert.match(recalled.brainReply,/^miralon/);
    assert.equal(recalled.testDiagnostics.responsePath,'semantic-recall');
    assert.equal(recalled.testDiagnostics.mechanism.symbolicStoreChanged,false);
    assert.equal(recalled.testDiagnostics.mechanism.neuralNecessityEstablished,false);
    assert.ok(!JSON.stringify(recalled.testDiagnostics).includes('miralon'));
    const contextual=await send('what is its capital?');
    assert.match(contextual.brainReply,/^miralon/);
    assert.equal(contextual.testDiagnostics.responsePath,'semantic-context');
    const batch=await send('the capital of quillora is moren. the capital of norvanna is vella.');
    assert.equal(batch.testDiagnostics.responsePath,'semantic-batch');
    assert.match((await send('what is the capital of norvanna?')).brainReply,/^vella/);
    let inquiryFound=false,inquiryId:string|undefined;
    // No further input is sent: real server's idle callback must publish a local inquiry.
    for(let i=0;i<80;i++){
      const response=await fetch(url+'/api/brain/inquiries',{headers:{Cookie:cookie}});
      assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'no-store');
      const body=await response.json();
      const q=body.questions.find((q:any)=>q.question.includes('zentara'));
      if(q){inquiryFound=true;inquiryId=q.id;break;}
      await new Promise(resolve=>setTimeout(resolve,100));
    }
    assert.ok(inquiryFound,'idle inquiry should not require another chat message');
    const source=await send('book a ase. sokol book a ase.',inquiryId);
    assert.equal(source.testDiagnostics.responsePath,'semantic-source');
    assert.equal(source.testDiagnostics.personMemorySaved,true);
    assert.match(source.brainReply,/নির্দিষ্ট উৎস নয়/);
    assert.ok(!JSON.stringify(source.testDiagnostics).includes('book a ase'));
    assert.equal((await send('amar priyo khabar holo biryani')).testDiagnostics.responsePath,'semantic-assertion');
    const preference=await send('amar priyo khabar ki?');
    assert.match(preference.brainReply,/^biryani/);assert.equal(preference.testDiagnostics.personMemorySaved,true);
    assert.ok(!JSON.stringify(preference.testDiagnostics).includes('biryani'));
    const getLearning=async()=>{
      const r=await fetch(url+'/api/brain/language-learning',{headers:{Cookie:cookie}});
      assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'no-store');return r.json();
    };
    const learningBefore=await getLearning();assert.equal(learningBefore.learning.updates,0);
    const proposal=learningBefore.proposals.find((p:any)=>p.text==='amar priyo khabar holo biryani');assert.ok(proposal);
    const invalidFeedback=await fetch(url+'/api/brain/language-feedback',{method:'POST',headers:{Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify({...proposal,confirmed:false})});
    assert.equal(invalidFeedback.status,400);assert.equal((await getLearning()).learning.updates,0);
    const feedback=await fetch(url+'/api/brain/language-feedback',{method:'POST',headers:{Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify({...proposal,confirmed:true})});
    assert.equal(feedback.status,200);const trained=await feedback.json();
    assert.equal(trained.learning.accepted,true);assert.ok(trained.learning.weightDeltaL1>0);
    assert.ok(trained.learning.lossAfter<trained.learning.lossBefore);assert.ok(!JSON.stringify(trained).includes('biryani'));
    const learningAfter=await getLearning();assert.equal(learningAfter.learning.updates,1);
    assert.ok(!learningAfter.proposals.some((p:any)=>p.text===proposal.text));
    assert.match((await send('amar priyo khabar ki?')).brainReply,/^biryani/);
    await send('the home country of zephyra is zentara');
    const composed=await send('what is the capital of the home country of zephyra?');
    assert.match(composed.brainReply,/ফল: miralon/);assert.match(composed.brainReply,/ব্যবহৃত ধাপ/);
    assert.equal(composed.testDiagnostics.responsePath,'semantic-reasoning');
    assert.equal(composed.testDiagnostics.reasoning.status,'derived');assert.equal(composed.testDiagnostics.reasoning.hops,2);
    assert.equal(composed.testDiagnostics.reasoning.evidenceCount,2);assert.equal(composed.testDiagnostics.personMemorySaved,true);
    assert.match((await send('zephyra er home country er capital ki?')).brainReply,/ফল: miralon/);
    for(const secret of ['zephyra','zentara','miralon','claim-'])assert.ok(!JSON.stringify(composed.testDiagnostics).includes(secret));
    await send('the home country of zephyra is quillora');
    const blocked=await send('what is the capital of the home country of zephyra?');
    assert.equal(blocked.testDiagnostics.reasoning.status,'conflict');assert.doesNotMatch(blocked.brainReply,/ফল: miralon/);
    const registry=JSON.parse(fs.readFileSync(path.join(root,'person_brain_engrams.json'),'utf8'));
    assert.equal(registry.people[0].phase1.semanticBeliefs.roleLearning.updates,1);
    assert.equal(registry.people[0].phase1.semanticBeliefs.inquiries.find((q:any)=>q.id===inquiryId).answers[0].text,'book a ase. sokol book a ase.');
    await send('amar nam alice');await send('amar nam bob');
    assert.match((await send('yes')).brainReply,/নিশ্চিতকরণ/);
    assert.match((await send('amar nam ki')).brainReply,/bob/);
    const invalid=await fetch(url+'/api/brain/chat',{method:'POST',headers:{Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify({message:'book page 3',inquiryId:{id:1}})});
    assert.equal(invalid.status,400);
    const signal=Buffer.alloc(64000);for(let i=0;i<16000;i++)signal.writeFloatLE(.4*Math.sin(2*Math.PI*220*i/16000),i*4);
    const audio=await fetch(url+'/api/brain/audio',{method:'POST',headers:{Cookie:cookie,'Content-Type':'application/octet-stream','X-OI-Audio-Label':'song'},body:signal});
    assert.equal(audio.status,200);assert.equal(audio.headers.get('cache-control'),'no-store');
    const heard=await audio.json();assert.equal(heard.persisted,true);assert.equal(heard.report.referenceStatus,'stored-user-label');
    assert.match(heard.report.dialogue.teachingObservationId,/^[a-f0-9-]{36}$/);
    assert.equal(heard.report.earBrainConnection.connected,true);
    assert.equal(heard.report.earBrainConnection.selectedClockAligned,true);
    assert.equal(heard.report.earBrainConnection.cellSimulationMs,1000);
    for(const cell of heard.report.earBrainConnection.cells)assert.ok(Math.abs(cell.afterTimeMs-cell.beforeTimeMs-1000)<1e-5);
    assert.ok(!Object.hasOwn(heard.report.earBrainConnection,'semanticFrames'));
    assert.equal(heard.report.dialogue.schema,'oi.audio-dialogue.v1');
    assert.equal(heard.report.dialogue.speakerCategoryInferred,false);
    assert.match(heard.report.dialogue.textReply,/বুঝতে পারিনি/);
    assert.doesNotMatch(heard.report.dialogue.textReply,/ATP|sensory|কোষ/);
    assert.ok(heard.report.earBrainConnection.summedInjectedCurrentNa>0);
    assert.equal(heard.report.comparison.status,'insufficient-references');assert.equal(heard.report.transcriptionPerformed,false);
    const audioRegistry=JSON.parse(fs.readFileSync(path.join(root,'person_brain_engrams.json'),'utf8'));
    assert.equal(audioRegistry.people[0].phase1.audioPerception.references.length,1);
    assert.equal(audioRegistry.people[0].phase1.organicEar.sampleCount,16000);
    assert.equal(audioRegistry.people[0].phase1.audioConversation.count,1);
    assert.ok(!JSON.stringify(heard).includes(password));
    const corrupted=Buffer.from(signal);corrupted.writeFloatLE(NaN,0);
    const badAudio=await fetch(url+'/api/brain/audio',{method:'POST',headers:{Cookie:cookie,'Content-Type':'application/octet-stream'},body:corrupted});
    assert.equal(badAudio.status,400);
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(root,'person_brain_engrams.json'),'utf8')).people[0].phase1.audioPerception,audioRegistry.people[0].phase1.audioPerception);
    // Isolated fixture only: make the atomic-write destination a directory to
    // force save failure AFTER hearing, then restore the exact saved file.
    const registryFile=path.join(root,'person_brain_engrams.json'),heldFile=path.join(root,'held-person-registry.json');
    fs.renameSync(registryFile,heldFile);fs.mkdirSync(registryFile);
    try{
      const failed=await fetch(url+'/api/brain/audio',{method:'POST',headers:{Cookie:cookie,'Content-Type':'application/octet-stream'},body:signal});
      assert.equal(failed.status,422);
    }finally{fs.rmdirSync(registryFile);fs.renameSync(heldFile,registryFile);}
    const retried=await fetch(url+'/api/brain/audio',{method:'POST',headers:{Cookie:cookie,'Content-Type':'application/octet-stream'},body:signal});
    assert.equal(retried.status,200);const retryReport=(await retried.json()).report;
    for(let i=0;i<2;i++){
      const prior=heard.report.earBrainConnection.cells[i],next=retryReport.earBrainConnection.cells[i];
      assert.equal(next.beforeMv,prior.afterMv);assert.equal(next.beforeAtp,prior.afterAtp);
    }
    const retriedRegistry=JSON.parse(fs.readFileSync(registryFile,'utf8'));
    assert.equal(retriedRegistry.people[0].phase1.organicEar.sampleCount,32000);
    assert.equal(retriedRegistry.people[0].phase1.audioConversation.count,2);
    const followup=await send('কি শুনলে?');
    assert.match(followup.brainReply,/কী বলা হয়েছে.*পারিনি/);
    assert.equal(retriedRegistry.people[0].phase1.audioPerception.references.length,1);
    const getAudioLearning=async()=>{
      const r=await fetch(url+'/api/brain/audio-language',{headers:{Cookie:cookie}});
      assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'no-store');return (await r.json()).review;
    };
    const pending=await getAudioLearning();assert.equal(pending.available,true);assert.equal(pending.updates,0);
    assert.notEqual(pending.observationId,heard.report.dialogue.teachingObservationId); // Latest retry owns the current teaching target.
    const paired={observationId:pending.observationId,transcript:'the capital of z is q',confirmed:true};
    const pairRequest=(body:unknown)=>fetch(url+'/api/brain/audio-language',{method:'POST',headers:{Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify(body)});
    assert.equal((await pairRequest({...paired,confirmed:false})).status,400);
    assert.equal((await pairRequest({...paired,observationId:crypto.randomUUID()})).status,422);
    fs.renameSync(registryFile,heldFile);fs.mkdirSync(registryFile);
    try{assert.equal((await pairRequest(paired)).status,422);}
    finally{fs.rmdirSync(registryFile);fs.renameSync(heldFile,registryFile);}
    const afterFailedPair=await getAudioLearning();assert.equal(afterFailedPair.observationId,pending.observationId);assert.equal(afterFailedPair.updates,0);
    assert.deepEqual(JSON.parse(fs.readFileSync(registryFile,'utf8')).people[0].phase1.audioLanguage,retriedRegistry.people[0].phase1.audioLanguage);
    const committed=await pairRequest(paired);assert.equal(committed.status,200);const supervision=await committed.json();
    assert.equal(supervision.persisted,true);assert.equal(supervision.learning.accepted,true);
    assert.equal(supervision.learning.semanticApplied,true);assert.ok(supervision.learning.lossAfter<supervision.learning.lossBefore);
    assert.equal(supervision.transcriptionPerformed,false);assert.equal(supervision.meaningSource,'user-confirmed-transcript');
    const readback=await send('what did you hear?');
    assert.match(readback.brainReply,/the capital of z is q/);
    assert.match(readback.brainReply,/স্বাধীনভাবে শুনে লেখা নয়/);
    assert.match((await send('what is the capital of z?')).brainReply,/^q/);
    const taught=JSON.parse(fs.readFileSync(registryFile,'utf8')).people[0].phase1.audioLanguage;
    assert.equal(taught.examples.length,1);assert.ok(taught.updates>0);assert.ok(taught.model.weights.length>0);
    assert.equal(taught.examples[0].confirmedBy.speakerId,'account:'+attributedPerson.id);
    assert.equal(taught.examples[0].confirmedBy.channel,'confirmed-audio-transcript');
    assert.equal((await getAudioLearning()).available,false);
  } finally {
    if (child.exitCode === null) {
      const exited = new Promise<void>(resolve => child.once('exit', () => resolve()));
      if (child.connected) child.send('oi:shutdown');
      const killTimer = setTimeout(() => child.kill(), 10000);
      await exited; clearTimeout(killTimer);
    }
    fs.rmSync(root, { recursive: true, force: true });
  }
});
