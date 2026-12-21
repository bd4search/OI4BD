/** Share-safe allowlist. No messages, document text/titles, owner IDs or credentials. */
import {safeAudioFailure} from './audioPipelineFailure';
const stages = ['perception','workspace','motivation','planning','enqueue','execution','learning','self-model','memory','heartbeat','journal'];
const paths = ['dialogue-rule-or-template','document-reconstruction','archive-memory-command','teacher-semantic-recall','self-capabilities','lexical-learning','learned-language-query','assisted-language-query','relationship-safety','learned-conversation-rule','conversation-clarification','semantic-assertion','semantic-recall','semantic-conflict','semantic-unknown','semantic-source','semantic-batch','semantic-context','semantic-reasoning'];
const number = (x: unknown): number | null => typeof x === 'number' && Number.isFinite(x) && x >= 0 ? x : null;
const id = (x: unknown): string | null => typeof x === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x) ? x : null;
const errors = ['authentication-required','forbidden','timeout','network','invalid-membrane-dt','non-finite-state','persistence-failure','unknown'];
export function diagnosticErrorCategory(input: unknown): string {
  const text = input instanceof Error ? input.message : typeof input === 'string' ? input : '';
  if (/authentication|\b401\b/i.test(text)) return 'authentication-required';
  if (/forbidden|\b403\b/i.test(text)) return 'forbidden';
  if (/timeout|abort/i.test(text)) return 'timeout';
  if (/failed to fetch|network|connection/i.test(text)) return 'network';
  if (/membrane dt/i.test(text)) return 'invalid-membrane-dt';
  if (/NaN|finite|numeric/i.test(text)) return 'non-finite-state';
  if (/persist|save|storage/i.test(text)) return 'persistence-failure';
  return 'unknown';
}
const object = (x: unknown): Record<string, any> => x && typeof x === 'object' ? x as Record<string, any> : {};
export function safeRuntimeSnapshot(input: unknown) {
  const x = object(input);
  return { available: x.available === true, source: 'latest-person-snapshot-not-a-causal-proof',
    simulationTimeMs: number(x.simulationTimeMs), neuronCount: number(x.neuronCount),
    atpPercentage: number(x.atpPercentage), generatedAtpUnits: number(x.generatedAtpUnits),
    oxygenConsumedMolecules: number(x.oxygenConsumedMolecules),
    glucoseOxidizedMolecules: number(x.glucoseOxidizedMolecules),
    modelScope: 'reduced-model-not-human-validation' };
}
export function safeChatTrace(input: unknown) {
  const x = object(input);
  return { schema: 'oi.chat-trace.v1', requestId: id(x.requestId), durationMs: number(x.durationMs),
    inputCharacters: number(x.inputCharacters), replyCharacters: number(x.replyCharacters),
    responsePath: paths.includes(x.responsePath) ? x.responsePath : 'unavailable',
    personMemorySaved: x.personMemorySaved === true,
    persistenceScope: 'person-memory-records-not-whole-brain-state',
    cognitiveStatus: ['completed','partial','not-run'].includes(x.cognitiveStatus) ? x.cognitiveStatus : 'unavailable',
    stages: (Array.isArray(x.stages) ? x.stages : []).slice(0, 11).map((raw: unknown) => {
      const s = object(raw);
      return { stage: stages.includes(s.stage) ? s.stage : 'unknown',
        status: ['completed','failed','skipped'].includes(s.status) ? s.status : 'unknown', durationMs: number(s.durationMs) };
    }), snapshot: safeRuntimeSnapshot(x.snapshot),
    languageScope: 'bounded-locally-trained-relations-rules-and-lexical-retrieval-not-general-understanding',
    reasoning:x.reasoning?safeReasoningSummary(x.reasoning):null,
    retrieval:x.retrieval?safeTeacherRetrieval(x.retrieval):null,
    mechanism:safeMechanismEvidence(x.mechanism),
    pipelineCompletionMeans: 'software-stages-finished-not-semantic-correctness',
    generalLanguageUnderstandingValidated: false, humanEquivalenceValidated: false };
}
/** Content-free observations only. Even an untrusted report cannot turn an
 * elapsed controller clock or a symbolic edit into human/neural proof. */
export function safeMechanismEvidence(input:unknown){
  const x=object(input);
  if(x.schema!=='oi.mechanism-evidence.v1')return null;
  const drivers=['symbolic-language-state','legacy-language-path','teacher-assisted-memory','explicit-archive','document-memory','relationship-policy','unavailable'];
  return {schema:'oi.mechanism-evidence.v1',answerDriver:drivers.includes(x.answerDriver)?x.answerDriver:'unavailable',
    observationBoundary:x.observationBoundary==='cognitive-language-call'?'cognitive-language-call':'unobserved',languageAnalysisProvided:x.languageAnalysisProvided===true,
    controllerDeltaMs:number(x.controllerDeltaMs),
    changedClockOwners:Number.isSafeInteger(x.changedClockOwners)&&x.changedClockOwners>=0&&x.changedClockOwners<=100000?x.changedClockOwners:null,
    reportedClocksAligned:typeof x.reportedClocksAligned==='boolean'?x.reportedClocksAligned:null,
    symbolicStoreChanged:typeof x.symbolicStoreChanged==='boolean'?x.symbolicStoreChanged:null,
    scope:'observed-operation-state-not-neural-necessity-proof',
    allOwnersAudited:false,neuralNecessityEstablished:false,humanEquivalenceValidated:false};
}
function safeTeacherRetrieval(input:unknown){
  const x=object(input),signed=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)&&v>=-1&&v<=1?v:null;
  const timing=object(x.timing),stages=object(timing.stages);
  const ms=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=300_000?Math.round(v*100)/100:null;
  return {timing:{totalMs:ms(timing.totalMs),stages:Object.fromEntries(
    ['shortlist','groundedCue','catalog','modelIdentity','cache','normalize','embed','rank','select','review','readback'].map(stage=>[stage,ms(stages[stage])]))},
    method:x.method==='grounded-cue'||x.method==='learned-cue'||x.method==='normalized-key'||x.method==='model-similarity'||x.method==='lexical-shortlist'?x.method:null,
    status:['matched','empty','pending','uncertain','not-direct','unavailable','busy','changed','invalid-query'].includes(x.status)?x.status:'unavailable',
    candidates:Number.isInteger(x.candidates)&&x.candidates>=0&&x.candidates<=2048?x.candidates:null,score:signed(x.score),margin:signed(x.margin),cacheHit:x.cacheHit===true,
    scope:'local-model-assisted-approved-memory-retrieval-not-organic-language-understanding',generatedAnswer:false};
}
export function safeReasoningSummary(input:unknown){
  const x=object(input);
  const integer=(v:unknown,max:number)=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0&&v<=max?v:null;
  return {status:['derived','unknown','conflict','limit','partial'].includes(x.status)?x.status:'unavailable',
    queries:integer(x.queries,8),hops:integer(x.hops,32),evidenceCount:integer(x.evidenceCount,256),
    maxHops:4,scope:'bounded-relation-composition-not-general-reasoning'};
}
export function safeWorkbenchSnapshot(input: unknown) {
  const x = object(input);
  const finite = (value: unknown) => typeof value === 'number' && Number.isFinite(value) ? value : null;
  return { source: 'browser-cellular-workbench-not-server-person',
    membranePotentialMv: finite(x.membranePotentialMv), restingPotentialMv: finite(x.restingPotentialMv),
    timeConstantTauMs: number(x.timeConstantTauMs), capacitancePf: number(x.capacitancePf), resistanceMohm: number(x.resistanceMohm) };
}
export function safeTestEvent(input: unknown) {
  const x = object(input);
  const count=(value:unknown)=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=0&&value<=64?value:null;
  const learning=object(x.learning);
  const a=object(x.audio);
  const speech=object(x.speechLearning);
  return { kind: ['chat-start','chat-result','chat-failed','runtime-snapshot','workbench-snapshot','client-error','inquiry-ready','language-feedback','audio-start','audio-result','audio-language-feedback'].includes(x.kind) ? x.kind : 'unknown',
    at: number(x.at) ?? Date.now(), clientRequestId: id(x.clientRequestId), serverRequestId: id(x.serverRequestId),
    httpStatus: number(x.httpStatus), durationMs: number(x.durationMs), inputCharacters: number(x.inputCharacters),
    errorCategory: errors.includes(x.errorCategory) ? x.errorCategory : null,
    audioFailure:x.audioFailure?safeAudioFailure(x.audioFailure):null,
    speechLearning:x.speechLearning?{accepted:speech.accepted===true,examples:count(speech.examples),updates:count(speech.updates),
     lossBefore:number(speech.lossBefore),lossAfter:number(speech.lossAfter),semanticApplied:speech.semanticApplied===true,
     sourceAuthority:'user-confirmed-transcript-not-independent-hearing',generalUnderstandingValidated:false}:null,
    line: number(x.line), column: number(x.column),
    trace: x.trace ? safeChatTrace(x.trace) : null, snapshot: x.snapshot ? safeRuntimeSnapshot(x.snapshot) : null,
    workbench: x.workbench ? safeWorkbenchSnapshot(x.workbench) : null,
    audio:x.audio?{seconds:typeof a.seconds==='number'&&a.seconds>=0&&a.seconds<=20?a.seconds:null,
      frames:Number.isSafeInteger(a.frames)&&a.frames>=0&&a.frames<=624?a.frames:null,
      status:['reference-similarity','uncertain','insufficient-signal','insufficient-references'].includes(a.status)?a.status:'unavailable',
      label:['song','voice'].includes(a.label)?a.label:null,referenceCount:count(a.referenceCount),
      referenceStatus:['not-requested','duplicate','stored-user-label'].includes(a.referenceStatus)?a.referenceStatus:'unavailable',
      persisted:a.persisted===true,scope:'personal-acoustic-reference-similarity-not-general-audio-understanding'}:null,
    learning:x.learning?{accepted:learning.accepted===true,updates:count(learning.updates),examples:count(learning.examples),
      reason:['updated','duplicate','conflicting-labels','capacity','retention-or-supervision-gate'].includes(learning.reason)?learning.reason:'unavailable',
      lossBefore:number(learning.lossBefore),lossAfter:number(learning.lossAfter),weightDeltaL1:number(learning.weightDeltaL1),
      retentionAccuracyBefore:number(learning.retentionAccuracyBefore),retentionAccuracyAfter:number(learning.retentionAccuracyAfter),
      scope:'human-confirmed-role-sgd-not-general-language-or-biological-learning'}:null,
    inquiry: x.inquiry ? { ready:count(object(x.inquiry).ready), newlyDisplayed:count(object(x.inquiry).newlyDisplayed),
      scope:'bounded-local-knowledge-gaps-not-human-curiosity' } : null };
}
export type SafeTestEvent = ReturnType<typeof safeTestEvent>;
