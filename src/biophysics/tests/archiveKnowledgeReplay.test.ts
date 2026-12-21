import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { EpisodicSemanticMemoryEngine } from '../EpisodicSemanticMemoryEngine';
import { ArchiveKnowledgeReplayEngine, parseMemoryCommand } from '../ArchiveKnowledgeReplayEngine';

const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'oi-replay-'));
let passed = 0;
function check(name: string, test: () => void) { test(); passed++; console.log('PASS ' + name); }
function fixture(name: string) {
  const memory = new EpisodicSemanticMemoryEngine(path.join(directory, name + '.json'));
  const checkpoint = path.join(directory, name + '.replay.json');
  const replay = new ArchiveKnowledgeReplayEngine(memory.getArchivePath(), checkpoint);
  const encode = (message: string, owner = 'alice') => memory.encode({
    signalType: 'conversation_input', payload: { accountId: owner, message },
    goal: 'learn', lesson: 'user assertion', outcome: 'recorded', sourceType: 'test-observation',
  });
  const drain = () => { for (let i = 0; i < 100; i++) if (replay.replay().caughtUp) return; throw new Error('Replay did not catch up'); };
  return { memory, replay, encode, drain, checkpoint };
}
try {
  check('controlled active-recall experiment: 0/16 before, 16/16 after, unknown controls abstain', () => {
    const f = fixture('experiment');
    const corpus = Array.from({ length: 16 }, (_, i) => ({ key: `যন্ত্র ${i}`, value: crypto.randomBytes(8).toString('hex') }));
    f.drain();
    const score = () => corpus.filter(c => f.replay.recall('alice', c.key).value === c.value).length;
    const before = score(); assert.equal(before, 0);
    const sources = corpus.map(c => f.encode(`মনে রাখো: ${c.key} = ${c.value}`));
    assert.equal(f.replay.recall('alice', corpus[0].key).status, 'pending');
    const beforeArchive = fs.readFileSync(f.memory.getArchivePath());
    f.drain();
    const after = score(); assert.equal(after, 16);
    corpus.forEach((c, i) => assert.equal(f.replay.recall('alice', c.key).evidence[0].episodeId, sources[i].id));
    assert.equal(f.replay.recall('alice', 'never taught').status, 'unknown');
    assert.equal(f.replay.recall('bob', corpus[0].key).status, 'unknown');
    assert.deepEqual(fs.readFileSync(f.memory.getArchivePath()), beforeArchive);
    console.log(JSON.stringify({ experiment: 'explicit-key-value-recall', before, after, total: 16,
      unknownControlsAbstained: true, biologicalValidation: false, generalLanguageUnderstanding: false }));
  });
  check('bounded archive replay reaches memories outside active 256, checkpoints resume and replay is idempotent', () => {
    const f = fixture('bounded');
    f.encode('remember: oldest = preserved');
    for (let i = 0; i < 260; i++) f.encode('ordinary event ' + i);
    assert.equal(f.memory.getState().episodes.length, 256);
    const batch = f.replay.replay();
    assert.equal(batch.records, 32); assert(batch.bytesRead <= 1024 * 1024); assert.equal(batch.caughtUp, false);
    const restarted = new ArchiveKnowledgeReplayEngine(f.memory.getArchivePath(), f.checkpoint);
    for (let i = 0; i < 20; i++) if (restarted.replay().caughtUp) break;
    assert.equal(restarted.recall('alice', 'oldest').value, 'preserved');
    const previous = fs.readFileSync(f.checkpoint, 'utf8');
    assert.equal(restarted.replay().records, 0);
    assert.equal(fs.readFileSync(f.checkpoint, 'utf8'), previous);
  });
  check('revision changes invalidate stale facts, withdrawal removes the claim, and original history remains', () => {
    const f = fixture('correction');
    const e = f.encode('remember: colour = red'); f.drain();
    const revised = f.memory.correctEpisode(e.id, { signalType: 'correction', payload: { accountId: 'alice', message: 'remember: colour = blue' }, goal: 'correct', lesson: '', outcome: 'recorded' });
    assert.equal(f.replay.recall('alice', 'colour').status, 'pending'); f.drain();
    assert.equal(f.replay.recall('alice', 'colour').value, 'blue');
    f.memory.correctEpisode(revised.id, { signalType: 'correction', payload: 'withdraw assertion', goal: '', lesson: '', outcome: 'withdrawn' });
    f.drain(); assert.equal(f.replay.recall('alice', 'colour').status, 'unknown');
    assert.equal(f.memory.history(e.id).length, 3);
  });
  check('conflicting independent assertions abstain; account ownership and provenance retained', () => {
    const f = fixture('conflict');
    f.encode('remember: x = one'); f.encode('remember: x = two'); f.encode('remember: x = private', 'bob'); f.drain();
    const conflict = f.replay.recall('alice', 'x');
    assert.equal(conflict.status, 'conflict'); assert.equal(conflict.value, null);
    assert.equal(conflict.evidence.length, 2); assert.equal(f.replay.recall('bob', 'x').value, 'private');
    assert(conflict.evidence.every(e => e.sourceType === 'test-observation' && !('owner' in e)));
  });
  check('failed checkpoint publishes neither cursor nor new knowledge; safe retry succeeds', () => {
    const f = fixture('failure'); f.encode('remember: saved = yes');
    fs.mkdirSync(f.checkpoint + '.tmp');
    assert.throws(() => f.replay.replay()); assert.equal(f.replay.recall('alice', 'saved').status, 'pending');
    fs.rmdirSync(f.checkpoint + '.tmp'); f.drain(); assert.equal(f.replay.recall('alice', 'saved').value, 'yes');
    fs.writeFileSync(f.checkpoint, '{invalid');
    const recovered = new ArchiveKnowledgeReplayEngine(f.memory.getArchivePath(), f.checkpoint);
    assert.match(recovered.status('alice').recovery!, /rebuilding/);
    recovered.replay(); assert.equal(recovered.recall('alice', 'saved').value, 'yes');
  });
  check('malformed/oversized records and partial UTF-8 tails do not invent a successful recall', () => {
    const f = fixture('malformed');
    fs.appendFileSync(f.memory.getArchivePath(), 'x'.repeat(1100000) + '\n{bad}\n');
    f.encode('remember: বাংলা = নিরাপদ');
    f.drain(); assert.equal(f.replay.recall('alice', 'বাংলা').value, 'নিরাপদ');
    assert(f.replay.status('alice').rejectedRecords >= 2);
    fs.appendFileSync(f.memory.getArchivePath(), '{"unfinished":"বাংলা');
    assert.equal(f.replay.replay().caughtUp, false);
    assert.equal(f.replay.recall('alice', 'বাংলা').status, 'pending');
    f.encode('remember: repaired = yes'); f.drain(); assert.equal(f.replay.recall('alice', 'repaired').value, 'yes');
  });
  check('bounded retained root tier reports evictions; source archive remains intact', () => {
    const f = fixture('capacity'); const seed = f.encode('remember: first = old');
    const entries = Array.from({ length: 2050 }, (_, i) => JSON.stringify({ version: 1, kind: 'episode',
      episode: { ...seed, id: `root-${i}`, rootId: `root-${i}`, content: JSON.stringify({ accountId: 'alice', message: `remember: item-${i} = ${i}` }) } })).join('\n') + '\n';
    fs.appendFileSync(f.memory.getArchivePath(), entries); f.drain();
    assert.equal(f.replay.status('alice').retainedFacts, 2048); assert.equal(f.replay.status('alice').evictedRoots, 3);
    assert.equal(f.replay.recall('alice', 'first').status, 'unknown');
    assert.equal(f.replay.recall('alice', 'item-2049').value, '2049');
    assert.equal(fs.readFileSync(f.memory.getArchivePath(), 'utf8').trim().split('\n').length, 2051);
  });
  check('commands are explicit, normalized, bounded; ordinary text is not silently interpreted as fact', () => {
    assert.equal(parseMemoryCommand('remember: X = 0')?.kind, 'learn');
    assert.equal(parseMemoryCommand('মনে করো: বাংলা')?.kind, 'recall');
    assert.equal(parseMemoryCommand('I think x is y'), null);
    assert.equal(parseMemoryCommand('remember: x = '), null);
    assert.equal(parseMemoryCommand('remember: ' + 'a'.repeat(161) + ' = v'), null);
  });
  console.log(`archive knowledge replay: ${passed}/${passed} groups PASS`);
} finally {
  if (path.dirname(directory) !== os.tmpdir() || !path.basename(directory).startsWith('oi-replay-')) throw new Error('Unsafe cleanup');
  fs.rmSync(directory, { recursive: true, force: true });
}
