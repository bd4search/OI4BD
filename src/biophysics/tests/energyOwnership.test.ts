import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CellMembrane } from '../CellMembrane';
import { CellularSubstrate } from '../CellularSubstrate';
import { Mitochondria } from '../Mitochondria';
import { Astrocyte } from '../Astrocyte';

function assertShared(cell: CellMembrane) {
  const s = cell.getCellularSubstrateState(), m = cell.getMitochondria().getState();
  assert.equal(m.currentAtp, s.atpUnits);
  assert.equal(m.totalAtpConsumed, s.totalAtpConsumed);
  assert.equal(m.totalAtpRegenerated, s.totalAtpRegenerated);
  assert.equal(cell.getState().mitochondria.currentAtp, s.atpUnits);
}

test('membrane pumps, direct circuit costs and mitochondrial UI have one ATP ledger', () => {
  const cell = new CellMembrane(), s = cell.getCellularSubstrate(), m = cell.getMitochondria();
  cell.injectCurrent(10); for (let i = 0; i < 40; i++) cell.step(.05);
  assert.ok(s.getState().totalAtpConsumed > 0); assertShared(cell);
  const before = s.getState().atpUnits;
  assert.equal(m.consumeDirectAtp(7), 7); assert.equal(s.getState().atpUnits, before - 7); assertShared(cell);
  m.regenerateEnergy(100); assertShared(cell);
  assert.ok(Math.abs(s.getState().atpUnits - (10000 - s.getState().totalAtpConsumed + s.getState().totalAtpRegenerated)) < 1e-8);
});

test('depletion in either API affects the same fatigue state and cannot spend phantom ATP', () => {
  const cell = new CellMembrane(), s = cell.getCellularSubstrate(), m = cell.getMitochondria();
  s.consumeAtp(9000);
  assert.equal(m.getState().isExhausted, true); assert.ok(Math.abs(m.getKineticSpeedFactor() - .6) < 1e-12);
  assert.equal(m.consumeDirectAtp(5000), 1000); assert.equal(s.getState().atpUnits, 0);
  assert.equal(m.getKineticSpeedFactor(), .2);
  m.setAtpLevel(10000); assert.equal(m.getKineticSpeedFactor(), 1); assertShared(cell);
  assert.throws(() => m.consumeEnergyForIonPumping(1, 1, .1)); // No second pump-cost ledger.
});

test('glial fuel replenishes authoritative ATP only after oxygen-dependent respiration', () => {
  const cell = new CellMembrane(), astrocyte = new Astrocyte();
  cell.getMitochondria().setAtpLevel(1000);
  const before = cell.getCellularSubstrateState().atpUnits;
  astrocyte.supplyGlucose(100, 1);
  astrocyte.shuttleLactateToNeuron(cell.getMitochondria(), 100);
  assert.equal(cell.getCellularSubstrateState().atpUnits, before);
  cell.getMitochondria().advanceMetabolism(100, { oxygenFraction: 1, glucoseFraction: 0, oxidativeCapacity: 1 });
  assert.ok(cell.getCellularSubstrateState().atpUnits > before); assertShared(cell);
});

test('actual channel-gate kinetics slow when the shared ATP pool is depleted', () => {
  const healthy = new CellMembrane(), depleted = new CellMembrane();
  const initialM = healthy.getState().gates.m;
  depleted.getCellularSubstrate().consumeAtp(10000);
  for (const cell of [healthy, depleted]) { cell.setMembranePotential(0); cell.step(.05); }
  assert.ok(Math.abs(depleted.getState().gates.m - initialM) < Math.abs(healthy.getState().gates.m - initialM));
  assertShared(depleted); assertShared(healthy);
});

test('ATP reset preserves ions; cell reset restores energy and both visible counters', () => {
  const cell = new CellMembrane(), s = cell.getCellularSubstrate();
  s.setIonConcentration('intracellular', 'Na', 15); s.consumeAtp(10);
  cell.getMitochondria().reset(); assert.equal(s.getState().intracellular.Na, 15);
  assert.equal(s.getState().atpUnits, 10000); assertShared(cell);
  s.consumeAtp(100); cell.reset(); assertShared(cell);
  assert.equal(s.getState().totalAtpConsumed, 0); assert.equal(s.getState().totalAtpRegenerated, 0);
});

test('legacy standalone ledger counts actual available consumption and rejects energy creation via negative input', () => {
  const m = new Mitochondria({ maxAtpCapacity: 10 });
  assert.equal(m.consumeDirectAtp(100), 10); assert.equal(m.getState().totalAtpConsumed, 10);
  assert.equal(m.consumeEnergyForIonPumping(1, 1, 10), 0);
  assert.equal(m.getState().totalAtpConsumed, 10);
  for (const value of [NaN, Infinity, -1]) { assert.throws(() => m.consumeDirectAtp(value)); assert.throws(() => m.regenerateEnergy(value)); }
  const s = new CellularSubstrate({ maxAtpUnits: 100, baselineAtpUnits: 80 });
  const attached = new Mitochondria(undefined, s); assert.equal(attached.getState().maxCapacity, 100);
  attached.consumeDirectAtp(30); attached.reset(); assert.equal(s.getState().atpUnits, 80);
  assert.throws(() => new CellularSubstrate({ maxAtpUnits: 0 }));
  assert.throws(() => new CellularSubstrate({ baselineAtpUnits: NaN }));
});

test('native voltage change accounts for the same channel charge that moves ions',()=>{
 const cell=new CellMembrane({sodiumPotassiumPumpEnabled:false,calciumHomeostasisEnabled:false});
 const substrate=cell.getCellularSubstrate();
 const apply=substrate.applyCurrentFlux.bind(substrate);
 let charge=0;
 substrate.applyCurrentFlux=(ion,current,dt,valence)=>{
  charge+=current*dt;
  return apply(ion,current,dt,valence);
 };
 cell.calculateLeakCurrent=()=>0;
 cell.setMembranePotential(-30);
 const dt=.02,before=cell.exportCheckpoint().runtime;
 const after=cell.step(dt);
 assert.ok(Math.abs(charge)>1e-8);
 assert.ok(Math.abs((after.membranePotential-before.Vm)*before.Cm_nF+charge)<1e-10);
});

test('sustained fuel interruption depletes ATP and stops the membrane pump',()=>{
 const normal=new CellMembrane(), starved=new CellMembrane();
 for(const cell of [normal,starved])cell.getMitochondria().setAtpLevel(.1);
 for(let i=0;i<2500;i++){
  for(const cell of [normal,starved]){
   cell.injectCurrent(i%500<50?10:0);
   cell.step(.2);
   const supplied=Number(cell===normal);
   cell.getMitochondria().advanceMetabolism(.2,{oxygenFraction:supplied,glucoseFraction:supplied,oxidativeCapacity:1});
  }
 }
 assert.equal(starved.getCellularSubstrateState().atpUnits,0);
 assert.equal(starved.getMitochondria().getMetabolicState().atpUnitsGenerated,0);
 assert.ok(normal.getMitochondria().getMetabolicState().atpUnitsGenerated>0);
 assert.equal(starved.step(.02).pumpResult.completedCycles,0);
 assert.ok(normal.step(.02).pumpResult.completedCycles>0);
});
