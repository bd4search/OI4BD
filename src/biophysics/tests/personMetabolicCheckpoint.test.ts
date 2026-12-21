import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { CellularSubstrate } from '../CellularSubstrate';
import { Mitochondria } from '../Mitochondria';
import { OrganicBrain } from '../OrganicBrain';
import { CellMembrane } from '../CellMembrane';
import { runAlignedEar } from '../runAlignedEar';

const supply = { oxygenFraction: 1, glucoseFraction: 1, oxidativeCapacity: 1 };
const childMode = process.argv[2];
if (['write', 'read', 'legacy-read', 'legacy-six-read'].includes(childMode)) {
  // Parent configures NW_DATA_DIR before this process imports the person registry.
  const { PersonBrainSessionEngine } = await import('../PersonBrainSessionEngine');
  const registry = new PersonBrainSessionEngine();
  if (childMode === 'write') {
    const a = registry.get('checkpoint-a'), b = registry.get('checkpoint-b');
    const cp = a.brain.getNeocortex().exportMetabolicCheckpoint();
    for (const entry of cp.neurons) {
      const mito = a.brain.getNeocortex().getNeuron(entry.id)!.getMitochondria();
      mito.consumeDirectAtp(123);
      mito.receiveLactateMolecules(7);
      mito.advanceMetabolism(3, supply);
    }
    // Use actual cognitive memory command, retain provenance across process restart.
    a.cognitive.processIncomingMessage('মনে রাখো: পরীক্ষার ফুল = শাপলা');
    a.cognitive.processIncomingMessage('when I say lunar beacon reply amber signal');
    a.cognitive.processIncomingMessage('the capital of zentara is miralon');
    a.cognitive.advanceSemanticInquiry();
    a.cognitive.processIncomingMessage('book a ase',a.cognitive.getSemanticInquiries()[0].id);
    a.cognitive.processIncomingMessage('amar nam alice');
    a.cognitive.processIncomingMessage('amar nam bob');
    a.cognitive.processIncomingMessage('yes');
    a.cognitive.processIncomingMessage('what is the capital of zentara?');
    a.cognitive.processIncomingMessage('amar priyo khabar holo biryani');
    a.cognitive.processIncomingMessage('the home country of zephyra is zentara');
    assert.equal(a.cognitive.learnConfirmedLanguageRoles({text:'amar priyo khabar holo biryani',roles:['S','O','R','R','O','V'],confirmed:true}).accepted,true);
    a.cognitive.processIncomingMessage('what is the capital of zentara?');
    const audio=Float32Array.from({length:16000},(_,i)=>.4*Math.sin(2*Math.PI*220*i/16000));
    await a.cognitive.processAudioAligned(audio,crypto.createHash('sha256').update(new Uint8Array(audio.buffer)).digest('hex'),'song',runAlignedEar);
    assert.equal(a.cognitive.confirmAudioTranscript({observationId:a.cognitive.getAudioLanguageReview().observationId,
      transcript:'the capital of z is q',confirmed:true}).learning.accepted,true);
    a.cognitive.processIncomingMessage('what is the capital of zentara?');
    registry.save();
    fs.writeFileSync(path.join(process.env.NW_DATA_DIR!, 'expected.json'), JSON.stringify({
      a: a.brain.getNeocortex().exportMetabolicCheckpoint(),
      b: b.brain.getNeocortex().exportMetabolicCheckpoint(),
      memory: a.cognitive.exportPhase2State(),
      roleLearning:a.cognitive.exportState().semanticBeliefs?.roleLearning,
      audioPerception:a.cognitive.exportState().audioPerception,
      organicEar:a.cognitive.exportState().organicEar,
      audioConversation:a.cognitive.exportState().audioConversation,
      audioLanguage:a.cognitive.exportState().audioLanguage,
      membranes: a.brain.getNeocortex().exportMembraneCheckpoint(),
      continued: a.brain.getNeocortex().exportMembraneCheckpoint().neurons.map(entry => {
        const cell = new CellMembrane(entry.checkpoint.config); cell.importCheckpoint(entry.checkpoint);
        for (let i = 0; i < 12; i++) { cell.injectCurrent(i / 10); cell.step(.02); }
        return { id: entry.id, checkpoint: cell.exportCheckpoint() };
      }),
    }));
  } else if (childMode === 'legacy-read') {
    const expected = JSON.parse(fs.readFileSync(path.join(process.env.NW_DATA_DIR!, 'expected.json'), 'utf8'));
    assert.deepEqual(registry.get('checkpoint-a').cognitive.exportPhase2State(), expected.memory);
    assert.ok(registry.get('checkpoint-a').brain.getNeocortex().exportMetabolicCheckpoint().neurons
      .every(entry => entry.checkpoint.respiration.state.atpUnitsGenerated === 0));
    registry.save();
    const migrated = JSON.parse(fs.readFileSync(path.join(process.env.NW_DATA_DIR!, 'person_brain_engrams.json'), 'utf8'));
    assert.equal(migrated.version, 7);
    assert.ok(migrated.people.every((person: any) => person.membranes));
  } else if (childMode === 'legacy-six-read') {
    const expected = JSON.parse(fs.readFileSync(path.join(process.env.NW_DATA_DIR!, 'expected.json'), 'utf8'));
    assert.deepEqual(registry.get('checkpoint-a').brain.getNeocortex().exportMetabolicCheckpoint(), expected.a);
    assert.deepEqual(registry.get('checkpoint-a').cognitive.exportPhase2State(), expected.memory);
    registry.save();
  } else {
    const expected = JSON.parse(fs.readFileSync(path.join(process.env.NW_DATA_DIR!, 'expected.json'), 'utf8'));
    assert.deepEqual(registry.get('checkpoint-a').brain.getNeocortex().exportMetabolicCheckpoint(), expected.a);
    assert.deepEqual(registry.get('checkpoint-b').brain.getNeocortex().exportMetabolicCheckpoint(), expected.b);
    assert.deepEqual(registry.get('checkpoint-a').cognitive.exportPhase2State(), expected.memory);
    assert.deepEqual(registry.get('checkpoint-a').brain.getNeocortex().exportMembraneCheckpoint(), expected.membranes);
    assert.notDeepEqual(expected.a, expected.b);
    const restoredLanguage=registry.get('checkpoint-a').cognitive.exportState();
    assert.deepEqual(restoredLanguage.semanticBeliefs?.roleLearning,expected.roleLearning);
    assert.deepEqual(restoredLanguage.audioPerception,expected.audioPerception);
    assert.deepEqual(restoredLanguage.organicEar,expected.organicEar);
    assert.deepEqual(restoredLanguage.audioConversation,expected.audioConversation);
    assert.deepEqual(restoredLanguage.audioLanguage,expected.audioLanguage);
    assert.equal(registry.get('checkpoint-b').cognitive.exportState().audioLanguage,undefined);
    assert.equal(registry.get('checkpoint-b').cognitive.exportState().audioConversation,undefined);
    assert.equal(registry.get('checkpoint-b').cognitive.exportState().organicEar,undefined);
    assert.equal(registry.get('checkpoint-b').cognitive.exportState().audioPerception,undefined);
    assert.equal(registry.get('checkpoint-a').cognitive.getLanguageLearningSummary().updates,1);
    assert.equal(registry.get('checkpoint-b').cognitive.getLanguageLearningSummary().updates,0);
    assert.equal(restoredLanguage.identityEngrams[0].value,'bob');
    assert.equal(restoredLanguage.identityDialogue?.previous[0].value,'alice');
    assert.equal(restoredLanguage.semanticBeliefs?.inquiries[0].answers?.[0].text,'book a ase');
    assert.equal(restoredLanguage.semanticBeliefs?.inquiries[0].answers?.[0].verification,'user-asserted');
    assert.equal(registry.get('checkpoint-b').cognitive.exportState().identityEngrams.length,0);
    registry.save();
    assert.deepEqual(new PersonBrainSessionEngine().get('checkpoint-a').brain.getNeocortex().exportMetabolicCheckpoint(), expected.a);
    assert.match(registry.get('checkpoint-a').cognitive.processIncomingMessage('what is its capital?').brainReply,/^miralon/);
    const composed=registry.get('checkpoint-a').cognitive.processIncomingMessage('what is the capital of the home country of zephyra?');
    assert.match(composed.brainReply,/ফল: miralon/);assert.equal(composed.reasoning?.hops,2);
    assert.equal(registry.get('checkpoint-b').cognitive.processIncomingMessage('what is the capital of the home country of zephyra?').reasoning?.status,'unknown');
    assert.match(registry.get('checkpoint-a').cognitive.processIncomingMessage('amar priyo khabar ki?').brainReply,/^biryani/);
    assert.doesNotMatch(registry.get('checkpoint-b').cognitive.processIncomingMessage('amar priyo khabar ki?').brainReply,/biryani/);
    assert.match(registry.get('checkpoint-a').cognitive.processIncomingMessage('lunar beacon').brainReply, /^amber signal/);
    assert.match(registry.get('checkpoint-a').cognitive.processIncomingMessage('zentara er rajdhani ki?').brainReply, /^miralon/);
    assert.doesNotMatch(registry.get('checkpoint-b').cognitive.processIncomingMessage('zentara er rajdhani ki?').brainReply, /miralon/);
    for (const entry of expected.continued) {
      const cell = registry.get('checkpoint-a').brain.getNeocortex().getNeuron(entry.id)!;
      for (let i = 0; i < 12; i++) { cell.injectCurrent(i / 10); cell.step(.02); }
      assert.deepEqual(cell.exportCheckpoint(), entry.checkpoint);
    }
  }
} else {
  test('attached mitochondrial checkpoint replaces authoritative ATP exactly once and preserves ions', () => {
    const source = new Mitochondria({}, new CellularSubstrate());
    source.consumeDirectAtp(200); source.receiveLactateMolecules(7); source.advanceMetabolism(2, supply);
    const substrate = new CellularSubstrate(), target = new Mitochondria({}, substrate);
    const ions = substrate.getState().intracellular;
    const cp = JSON.parse(JSON.stringify(source.exportCheckpoint()));
    target.importCheckpoint(cp); target.importCheckpoint(cp);
    assert.deepEqual(target.getState(), source.getState());
    assert.deepEqual(target.getMetabolicState(), source.getMetabolicState());
    assert.deepEqual(substrate.getState().intracellular, ions);
    assert.deepEqual(target.advanceMetabolism(1, supply), source.advanceMetabolism(1, supply));
    assert.deepEqual(target.exportCheckpoint(), source.exportCheckpoint());
  });

  test('standalone restart and owner/config rejection do not alter existing state', () => {
    const a = new Mitochondria(), b = new Mitochondria();
    a.consumeDirectAtp(300); a.advanceMetabolism(3, supply);
    b.importCheckpoint(a.exportCheckpoint());
    assert.deepEqual(b.exportCheckpoint(), a.exportCheckpoint());
    const before = b.exportCheckpoint(), bad = structuredClone(before);
    bad.energy.atpUnits = -1;
    assert.throws(() => b.importCheckpoint(bad));
    bad.energy.atpUnits = 100;
    bad.respiration.state.oxygenConsumedMolecules += 9;
    assert.throws(() => b.importCheckpoint(bad));
    assert.throws(() => b.importCheckpoint(new Mitochondria({}, new CellularSubstrate()).exportCheckpoint()));
    assert.deepEqual(b.exportCheckpoint(), before);
  });

  test('circuit validates every neuron before mutating the first; rejects duplicate topology', () => {
    const brain = new OrganicBrain(), circuit = brain.getNeocortex();
    const before = circuit.exportMetabolicCheckpoint(), bad = structuredClone(before);
    bad.neurons[0].checkpoint.energy.atpUnits = 500;
    bad.neurons[bad.neurons.length - 1].checkpoint.energy.atpUnits = -1;
    assert.throws(() => circuit.importMetabolicCheckpoint(bad));
    assert.deepEqual(circuit.exportMetabolicCheckpoint(), before);
    bad.neurons[bad.neurons.length - 1] = bad.neurons[0];
    assert.throws(() => circuit.importMetabolicCheckpoint(bad));
    assert.deepEqual(circuit.exportMetabolicCheckpoint(), before);
  });

  test('person registry restores metabolic owners and memory in a fresh independent process', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'oi-person-metabolic-'));
    const filename = fileURLToPath(import.meta.url);
    const run = (mode: string) => execFileSync(process.execPath, ['--import', 'tsx', filename, mode],
      { env: { ...process.env, NW_DATA_DIR: dir }, timeout: 60000, stdio: 'pipe' });
    try {
      run('write'); run('read');
      const registryFile = path.join(dir, 'person_brain_engrams.json');
      const saved = JSON.parse(fs.readFileSync(registryFile, 'utf8'));
      assert.equal(saved.version, 7);
      const original = fs.readFileSync(registryFile, 'utf8');
      delete saved.people[0].membranes;
      fs.writeFileSync(registryFile, JSON.stringify(saved));
      const corrupt = fs.readFileSync(registryFile, 'utf8');
      assert.throws(() => run('read'));
      assert.equal(fs.readFileSync(registryFile, 'utf8'), corrupt);
      // v5 compatibility does not fabricate pre-existing fuel state or erase documents.
      const legacy = JSON.parse(original); legacy.version = 5;
      legacy.people.forEach((person: any) => { delete person.metabolism; delete person.membranes; });
      fs.writeFileSync(registryFile, JSON.stringify(legacy));
      run('legacy-read');
      const six = JSON.parse(original); six.version = 6;
      six.people.forEach((person: any) => {
        person.metabolism = { schema: 'oi.circuit-metabolism.v1', scope: 'neuron-energy-and-fuel-only',
          neurons: person.membranes.neurons.map((entry: any) => ({ id: entry.id, checkpoint: entry.checkpoint.children.mitochondria })) };
        delete person.membranes;
      });
      fs.writeFileSync(registryFile, JSON.stringify(six));
      run('legacy-six-read');
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  });
}
