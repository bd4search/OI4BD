import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CellularRespiration } from '../CellularRespiration';

const supply = { oxygenFraction: 1, glucoseFraction: 1, oxidativeCapacity: 1 };
function populated() {
  const engine = new CellularRespiration();
  engine.receiveLactate(17);
  for (let i = 0; i < 50; i++) engine.step(.1, { ...supply, oxidativeCapacity: i % 3 / 2 }, .002);
  return engine;
}

test('JSON checkpoint restores exactly and subsequent dynamics match uninterrupted owner', () => {
  const a = populated(), b = new CellularRespiration();
  b.importCheckpoint(JSON.parse(JSON.stringify(a.exportCheckpoint())));
  assert.deepEqual(a.getState(), b.getState());
  for (let i = 0; i < 100; i++) {
    const delivery = { ...supply, oxygenFraction: i % 2, glucoseFraction: i % 3 / 2 };
    assert.deepEqual(a.step(.13, delivery, .0026), b.step(.13, delivery, .0026));
    assert.deepEqual(a.getState(), b.getState());
  }
});

test('checkpoint getter and importer do not share mutable state with caller', () => {
  const a = populated(), b = new CellularRespiration(), cp = a.exportCheckpoint();
  b.importCheckpoint(cp);
  const expected = b.getState();
  cp.state.oxygenMolecules = 999;
  cp.config.atpMoleculesPerUnit = 1;
  assert.deepEqual(b.getState(), expected);
  assert.notEqual(a.getState().oxygenMolecules, 999);
});

test('malformed, nonfinite, missing and inconsistent accounting fails without mutation', () => {
  const engine = populated(), before = engine.exportCheckpoint();
  const bad: unknown[] = [null, {}, { ...before, schema: 'future' }];
  for (const value of [-1, NaN, Infinity, undefined, '1']) {
    bad.push({ ...before, state: { ...before.state, oxygenMolecules: value } });
  }
  for (const key of Object.keys(before.state)) {
    bad.push({ ...before, state: { ...before.state, [key]: (before.state as any)[key] + 100 } });
  }
  bad.push({ ...before, config: { ...before.config, atpMoleculesPerUnit: 2 } });
  for (const input of bad) {
    assert.throws(() => engine.importCheckpoint(input), /checkpoint/);
    assert.deepEqual(engine.exportCheckpoint(), before);
  }
});

test('capacity overflow rejected even when balance identities are valid', () => {
  const engine = new CellularRespiration(), cp = engine.exportCheckpoint();
  cp.state.oxygenMolecules = cp.config.oxygenCapacityMolecules + 1;
  cp.state.deliveredOxygenMolecules = cp.state.oxygenMolecules;
  assert.throws(() => engine.importCheckpoint(cp), /checkpoint/);
  assert.equal(engine.getState().oxygenMolecules, 0);
});

test('independent owners and custom configuration preserve explicit ownership', () => {
  const a = populated(), b = new CellularRespiration();
  b.importCheckpoint(a.exportCheckpoint());
  const before = a.getState();
  b.receiveLactate(20);
  assert.deepEqual(a.getState(), before);
  const custom = new CellularRespiration({ atpMoleculesPerUnit: 20000 });
  assert.throws(() => custom.importCheckpoint(a.exportCheckpoint()), /checkpoint/);
  const copy = new CellularRespiration({ atpMoleculesPerUnit: 20000 });
  custom.step(1, supply, .02);
  copy.importCheckpoint(custom.exportCheckpoint());
  assert.deepEqual(copy.getState(), custom.getState());
});
