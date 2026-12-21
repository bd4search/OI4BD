import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { EpisodicSemanticMemoryEngine, type MemoryEncodeInput } from '../EpisodicSemanticMemoryEngine';

const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'organic-archive-verified-'));
let passed = 0;
const input = (payload: string, sourceId = payload): MemoryEncodeInput => ({
  signalType: 'observation', payload, sourceId, sourceType: 'test',
  goal: 'recall', lesson: 'remember evidence', outcome: 'observed', confidence: 0.8,
});
const check = (name: string, operation: () => void): void => {
  operation(); passed++; console.log('PASS ' + name);
};
try {
  const store = path.join(directory, 'main.json');
  let engine = new EpisodicSemanticMemoryEngine(store);
  check('260 episodes survive eviction and restart, with original Bengali content and provenance', () => {
    for (let index = 0; index < 260; index++) engine.encode(input('বাংলা স্মৃতি নম্বর ' + index, 'source-' + index));
    assert.equal(engine.getState().episodes.length, 256);
    assert.equal(fs.readFileSync(engine.getArchivePath(), 'utf8').trim().split('\n').length, 260);
    assert.equal(engine.recall('বাংলা স্মৃতি নম্বর 0', 4)[0]?.sourceId, 'source-0');
    assert.equal(engine.recall('বাংলা স্মৃতি নম্বর 0', 4)[0]?.content, 'বাংলা স্মৃতি নম্বর 0');
    engine = new EpisodicSemanticMemoryEngine(store);
    assert.equal(engine.recall('বাংলা স্মৃতি নম্বর 0')[0]?.sourceId, 'source-0');
    assert.equal(fs.readFileSync(engine.getArchivePath(), 'utf8').trim().split('\n').length, 260);
  });
  check('single Bengali and ASCII digits remain discriminating, finite recall limit enforced', () => {
    engine.encode(input('কক্ষ নম্বর ০', 'bn-zero'));
    engine.encode(input('কক্ষ নম্বর ১', 'bn-one'));
    assert.equal(engine.recall('কক্ষ নম্বর ০')[0]?.sourceId, 'bn-zero');
    assert.equal(engine.recall('কক্ষ নম্বর ১')[0]?.sourceId, 'bn-one');
    assert(engine.recall('বাংলা', Infinity).length <= 6);
    assert(engine.recall('বাংলা', 10000).length <= 32);
    assert.deepEqual(engine.recall(''), []);
  });
  check('corrections replace outdated answers even when query matches only old wording; full history retained', () => {
    const original = engine.encode(input('violet copper lantern obsolete old wording', 'original'));
    const first = engine.correctEpisode(original.id, input('updated answer azure', 'correction-one'));
    const latest = engine.correctEpisode(original.id, input('final answer emerald', 'correction-two'));
    assert.equal(first.correctionOf, original.id);
    assert.equal(latest.supersedesId, first.id);
    assert.equal(latest.revision, 2);
    assert.equal(engine.recall('violet copper lantern obsolete old wording', 1)[0]?.id, latest.id);
    assert.deepEqual(engine.history(original.id).map((entry) => entry.id), [latest.id, first.id, original.id]);
    engine = new EpisodicSemanticMemoryEngine(store);
    assert.equal(engine.recall('violet copper lantern', 1)[0]?.id, latest.id);
    assert.equal(engine.history(first.id).length, 3);
    assert.throws(() => engine.correctEpisode('unknown', input('reject')), /unknown memory/);
  });
  check('malformed tail is preserved and cannot swallow the next committed record', () => {
    fs.appendFileSync(engine.getArchivePath(), '{"interrupted":');
    const committed = engine.encode(input('after interrupted tail', 'after-tail'));
    const restarted = new EpisodicSemanticMemoryEngine(store);
    assert.equal(restarted.recall('after interrupted tail', 1)[0]?.id, committed.id);
    assert.match(fs.readFileSync(engine.getArchivePath(), 'utf8'), /"interrupted":/);
    assert.match(restarted.getState().lastError ?? '', /Malformed/);
  });
  check('corrupt snapshot restores all recent committed records from the archive', () => {
    fs.writeFileSync(store, '{broken snapshot');
    const recovered = new EpisodicSemanticMemoryEngine(store);
    assert.equal(recovered.getState().episodes.length, 256);
    assert.equal(recovered.recall('after interrupted tail', 1)[0]?.sourceId, 'after-tail');
    assert.equal(recovered.recall('বাংলা স্মৃতি নম্বর 0', 1)[0]?.sourceId, 'source-0');
    engine = recovered;
  });
  check('partial append failure truncates only new bytes, preserves state, and surfaces the error', () => {
    const before = fs.readFileSync(engine.getArchivePath());
    const beforeIds = engine.getState().episodes.map((entry) => entry.id);
    const append = fs.appendFileSync;
    (fs as any).appendFileSync = (file: any, data: any, options: any) => {
      if (String(file) === engine.getArchivePath()) {
        append(file, String(data).slice(0, 23), options);
        throw new Error('injected partial append failure');
      }
      return append(file, data, options);
    };
    try { assert.throws(() => engine.encode(input('must not commit', 'rejected')), /injected partial append/); }
    finally { (fs as any).appendFileSync = append; }
    assert.deepEqual(fs.readFileSync(engine.getArchivePath()), before);
    assert.deepEqual(engine.getState().episodes.map((entry) => entry.id), beforeIds);
    assert.match(engine.getState().lastError ?? '', /injected partial append/);
  });
  check('snapshot write failure reports cache warning while archive commit survives restart', () => {
    const rename = fs.renameSync;
    (fs as any).renameSync = (from: any, to: any) => {
      if (String(to) === store) throw new Error('injected snapshot failure');
      return rename(from, to);
    };
    let committedId = '';
    try {
      committedId = engine.encode(input('snapshot failure committed evidence', 'durable-write')).id;
      assert.match(engine.getState().lastError ?? '', /archive retained/);
    } finally { (fs as any).renameSync = rename; }
    const recovered = new EpisodicSemanticMemoryEngine(store);
    assert.equal(recovered.recall('snapshot failure committed evidence', 1)[0]?.id, committedId);
  });
  check('legacy snapshot migration is idempotent and preserves existing episode ID', () => {
    const legacyPath = path.join(directory, 'legacy.json');
    fs.writeFileSync(legacyPath, JSON.stringify({ version: 1, episodes: [{
      id: 'legacy-id', signalType: 'fact', concepts: ['legacy', 'evidence'],
      goal: 'retain', lesson: 'legacy', outcome: 'stored', createdAt: '2020-01-01T00:00:00.000Z',
    }], semanticCounts: {}, associations: {}, lastRecall: [], lastError: null }));
    const migrated = new EpisodicSemanticMemoryEngine(legacyPath);
    assert.equal(migrated.recall('legacy')[0]?.id, 'legacy-id');
    new EpisodicSemanticMemoryEngine(legacyPath);
    assert.equal(fs.readFileSync(migrated.getArchivePath(), 'utf8').trim().split('\n').length, 1);
  });
  check('UTF-8 multibyte split at 64 KiB boundary and oversized corrupt lines are handled', () => {
    const unicodePath = path.join(directory, 'unicode.json');
    const unicode = new EpisodicSemanticMemoryEngine(unicodePath);
    const episode = unicode.encode(input('বাংলা অক্ষর অক্ষত', 'unicode'));
    const line = fs.readFileSync(unicode.getArchivePath(), 'utf8').trim();
    const position = Buffer.byteLength(line.slice(0, line.indexOf('বাংলা')), 'utf8');
    const padding = (65535 - position % 65536 + 65536) % 65536;
    fs.writeFileSync(unicode.getArchivePath(), '\n'.repeat(padding) + line + '\n' + 'x'.repeat(300000) + '\n');
    const restarted = new EpisodicSemanticMemoryEngine(unicodePath);
    assert.equal(restarted.recall('বাংলা অক্ষর', 1)[0]?.id, episode.id);
    assert.equal(restarted.recall('বাংলা অক্ষর', 1)[0]?.content, 'বাংলা অক্ষর অক্ষত');
    assert.match(restarted.getState().lastError ?? '', /Oversized/);
  });
  console.log('episodic archive verification: ' + passed + '/' + passed + ' PASS');
} finally {
  fs.rmSync(directory, { recursive: true, force: true });
}
