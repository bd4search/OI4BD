import assert from 'node:assert/strict';
import { test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { safeChatTrace, safeTestEvent, diagnosticErrorCategory } from '../../utils/testDiagnostics';
import { DevLoggerService } from '../../utils/devLogger';
import { runtimeTestSnapshot, chatTestTrace } from '../ChatDiagnostics';
import { OrganicBrain } from '../OrganicBrain';
import { MobileDevTools } from '../../components/MobileDevTools';

const requestId = '12345678-1234-4234-8234-123456789abc';
test('language feedback report contains numeric learning evidence but never supervision text or weights',()=>{
 const logger=new DevLoggerService(false);
 logger.recordTestEvent({kind:'language-feedback',learning:{accepted:true,updates:1,examples:1,reason:'updated',
   lossBefore:.05,lossAfter:.04,weightDeltaL1:.1,text:'PRIVATE_SUPERVISION',roles:['PRIVATE_ROLES'],weights:'PRIVATE_WEIGHTS'}});
 const report=JSON.parse(logger.exportShareReport());
 assert.equal(report.events[0].kind,'language-feedback');assert.equal(report.events[0].learning.weightDeltaL1,.1);
 for(const privateValue of ['PRIVATE_SUPERVISION','PRIVATE_ROLES','PRIVATE_WEIGHTS'])assert.ok(!JSON.stringify(report).includes(privateValue));
});
test('trace allowlist excludes nested personal text, secrets, arbitrary fields and invalid IDs', () => {
  const trace = safeChatTrace({ requestId, durationMs: 0, inputCharacters: 0, replyCharacters: 10,
    responsePath: 'document-reconstruction', personMemorySaved: true, cognitiveStatus: 'completed',
    password: 'SECRET_PASSWORD', reply: 'PRIVATE_REPLY', document: 'PRIVATE_DOCUMENT',
    stages: [{ stage: 'memory', status: 'failed', durationMs: 1, error: 'PRIVATE_ERROR' }],
    snapshot: { available: true, atpPercentage: NaN, token: 'SECRET_TOKEN' } });
  const text = JSON.stringify(trace);
  for (const privateValue of ['SECRET_PASSWORD','PRIVATE_REPLY','PRIVATE_DOCUMENT','PRIVATE_ERROR','SECRET_TOKEN']) assert.ok(!text.includes(privateValue));
  assert.equal(trace.durationMs, 0); assert.equal(trace.snapshot.atpPercentage, null);
  assert.equal(trace.humanEquivalenceValidated, false); assert.equal(trace.requestId, requestId);
  assert.equal(safeTestEvent({ serverRequestId: 'Bearer SECRET' }).serverRequestId, null);
});
test('share report omits all legacy free text even when console captures sensitive strings', () => {
  const logger = new DevLoggerService(false);
  logger.addLog('error', 'PRIVATE_PERSON', 'PRIVATE_MESSAGE', { authorization: 'SECRET_BEARER', text: 'PRIVATE_PDF' });
  logger.recordTestEvent({ kind: 'chat-result', clientRequestId: requestId, httpStatus: 200,
    trace: { requestId, responsePath: 'archive-memory-command', personMemorySaved: true, userInput: 'PRIVATE_INPUT' } });
  const text = logger.exportShareReport();
  for (const value of ['PRIVATE_PERSON','PRIVATE_MESSAGE','SECRET_BEARER','PRIVATE_PDF','PRIVATE_INPUT']) assert.ok(!text.includes(value));
  const report = JSON.parse(text); assert.equal(report.logSummary.errors, 1);
  assert.equal(report.events[0].trace.personMemorySaved, true);
});
test('event buffers are bounded, overflow is explicit and clear removes prior test records', () => {
  const logger = new DevLoggerService(false);
  for (let i = 0; i < 120; i++) logger.recordTestEvent({ kind: 'chat-start', at: i });
  let report = JSON.parse(logger.exportShareReport());
  assert.equal(report.testBuffer.retained, 100); assert.equal(report.testBuffer.dropped, 20);
  assert.equal(report.events[0].at, 20);
  for (let i = 0; i < 400; i++) logger.addLog('info', 'test', 'test');
  report = JSON.parse(logger.exportShareReport()); assert.equal(report.logSummary.retained, 300);
  assert.ok(report.logSummary.dropped > 0);
  logger.clearLogs(); report = JSON.parse(logger.exportShareReport());
  assert.equal(report.events.length, 0); assert.equal(report.testBuffer.dropped, 0);
});
test('inquiry report records bounded counts without exposing question text or sources', () => {
  const event=safeTestEvent({kind:'inquiry-ready',inquiry:{ready:4,newlyDisplayed:3,question:'PRIVATE_QUESTION',source:'SECRET_SOURCE'}});
  assert.equal(event.kind,'inquiry-ready');
  assert.equal(event.inquiry?.ready,4);
  assert.ok(!JSON.stringify(event).includes('PRIVATE_QUESTION'));
  assert.ok(!JSON.stringify(event).includes('SECRET_SOURCE'));
});
test('unready person snapshot is unavailable, never an invented ATP=100 success', () => {
  const result = runtimeTestSnapshot(new OrganicBrain());
  assert.equal(result.available, false); assert.equal(result.atpPercentage, null);
});
test('runtime snapshots are read-only and distinguish measured model counters from causal proof', () => {
  const brain = new OrganicBrain(); brain.step(.1);
  const before = brain.exportState().state;
  const result = runtimeTestSnapshot(brain);
  assert.equal(result.available, true); assert.equal(result.neuronCount, 6);
  assert.equal(result.simulationTimeMs, .1);
  assert.deepEqual(brain.exportState().state, before);
  const trace = chatTestTrace({ brain, requestId, durationMs: 1, inputCharacters: 2, replyCharacters: 3,
    responsePath: 'dialogue-rule-or-template', personMemorySaved: true });
  assert.equal(trace.snapshot.source, 'latest-person-snapshot-not-a-causal-proof');
  assert.equal(trace.persistenceScope, 'person-memory-records-not-whole-brain-state');
});
test('error categories preserve useful failure classes without exporting raw errors', () => {
  assert.equal(diagnosticErrorCategory(new Error('Membrane dt must be finite and non-negative')), 'invalid-membrane-dt');
  assert.equal(diagnosticErrorCategory('Authentication required with SECRET'), 'authentication-required');
  const text = JSON.stringify(safeTestEvent({ kind: 'client-error', line: 5, errorCategory: 'network', stack: 'SECRET_STACK' }));
  assert.ok(!text.includes('SECRET_STACK')); assert.ok(text.includes('network'));
});
test('browser workbench metrics remain separate, retain negative voltage and omit arbitrary data', () => {
  const event = safeTestEvent({ kind: 'workbench-snapshot', workbench: {
    membranePotentialMv: -65, timeConstantTauMs: 3.33, authorization: 'SECRET_WORKBENCH' } });
  assert.equal(event.workbench?.membranePotentialMv, -65);
  assert.equal(event.workbench?.source, 'browser-cellular-workbench-not-server-person');
  assert.ok(!JSON.stringify(event).includes('SECRET_WORKBENCH'));
});
test('mobile console renders copy, JSON and manual report options with truthful privacy/scope', () => {
  const html = renderToStaticMarkup(<MobileDevTools isEmbeddedTab />);
  assert.ok(html.includes('নিরাপদ report কপি')); assert.ok(html.includes('Report দেখুন'));
  assert.ok(html.includes('JSON')); assert.ok(html.includes('Refresh-এর আগে কপি করুন'));
  assert.ok(html.includes('মানব মস্তিষ্ক হওয়ার প্রমাণ নয়'));
});
