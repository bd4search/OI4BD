import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CellularSubstrate } from '../CellularSubstrate';
import { CalciumHomeostasis } from '../CalciumHomeostasis';
import { Serca } from '../Serca';
import { CalciumBuffering } from '../CalciumBuffering';
import { CellMembrane } from '../CellMembrane';
import { hillOccupancy } from '../kinetics';
import { PhospholipaseC } from '../PhospholipaseC';
import { ProteinKinaseC } from '../ProteinKinaseC';
import { Ip3Receptor } from '../Ip3Receptor';
import { GqProtein } from '../GqProtein';
import { GpcrReceptor } from '../GpcrReceptor';
import { CorticalColumnNetwork, type CorticalColumnInput } from '../CorticalColumnNetwork';

const charge = 96485.33212 / 6.02214076e23 * 1e12;
function close(a: number, b: number, relative = 1e-10, absolute = 1e-12) {
  assert.ok(Number.isFinite(a) && Math.abs(a - b) <= absolute + relative * Math.abs(b), `${a} != ${b}`);
}
function amount(s: CellularSubstrate, ion: 'Na' | 'Ca') {
  const state = s.getState(), c = s.getConfig();
  return (state.intracellular[ion] + (ion === 'Ca' ? state.cytosolicCalciumBufferBoundMm : 0)) * c.intracellularVolumeFemtoliters +
    state.extracellular[ion] * c.extracellularVolumeFemtoliters +
    (ion === 'Ca' ? state.endoplasmicReticulumCalciumMm * c.endoplasmicReticulumVolumeFemtoliters : 0);
}

test('forward NCX requires extracellular sodium, not intracellular sodium', () => {
  const p = new CalciumHomeostasis({ pmcaMaxCyclesPerMs: 0 });
  const noOutside = new CellularSubstrate(); noOutside.setIonConcentration('extracellular', 'Na', 0);
  const before = noOutside.getState();
  assert.equal(p.step(noOutside, -65, 1).ncxCompletedCycles, 0);
  assert.deepEqual(noOutside.getState(), before);
  const noInside = new CellularSubstrate(); noInside.setIonConcentration('intracellular', 'Na', 0);
  const result = p.step(noInside, -65, 1);
  assert.ok(result.ncxCompletedCycles > 0);
  assert.ok(noInside.getState().intracellular.Na > 0);
});
test('NCX imports three sodium per calcium, conserves both elements and has inward net charge', () => {
  const s = new CellularSubstrate({ baselineAtpUnits: 0 });
  const beforeNa = amount(s, 'Na'), beforeCa = amount(s, 'Ca');
  const r = new CalciumHomeostasis({ pmcaMaxCyclesPerMs: 0 }).step(s, -65, 2);
  assert.ok(r.ncxCompletedCycles > 0);
  close(r.ncxSodiumImportedMolecules, 3 * r.ncxCalciumExtrudedMolecules);
  close(r.ncxCurrentNa * 2, -charge * r.ncxCompletedCycles);
  close(amount(s, 'Na'), beforeNa); close(amount(s, 'Ca'), beforeCa);
  assert.equal(s.getState().totalAtpConsumed, 0);
});
test('NCX cannot withdraw more extracellular sodium than exists', () => {
  const s = new CellularSubstrate(); s.setIonConcentration('extracellular', 'Na', 1e-15);
  const initial = s.getState().extracellular.Na * s.getConfig().extracellularVolumeFemtoliters * 1e-18 * 6.02214076e23;
  const r = new CalciumHomeostasis({ pmcaMaxCyclesPerMs: 0, ncxNaHalfActivationMm: 1e-30, ncxMaxCyclesPerMs: 1e6 }).step(s, -65, 1);
  close(r.ncxSodiumImportedMolecules, initial);
  assert.ok(s.getState().extracellular.Na >= 0);
  close(s.getState().extracellular.Na, 0);
});
test('PMCA is ATP limited and its preview is pure and matches actual transport', () => {
  const s = new CellularSubstrate({ baselineAtpUnits: .000001 });
  const p = new CalciumHomeostasis({ ncxMaxCyclesPerMs: 0, pmcaMaxCyclesPerMs: 100 });
  const before = s.getState(), predicted = p.previewStep(s, -65, 1);
  assert.deepEqual(s.getState(), before);
  assert.deepEqual(p.step(s, -65, 1), predicted);
  close(predicted.pmcaCompletedCycles, .01);
  close(predicted.pmcaCurrentNa, charge * .01 * 2);
  close(s.getState().totalAtpConsumed, .000001);
  assert.equal(p.step(s, -65, 1).pmcaCompletedCycles, 0);
  assert.equal(p.estimateCurrents(s, -65).pmcaCurrentNa, 0);
});
test('combined extrusion conserves ions across compartment geometries', () => {
  for (const [inside, outside] of [[1000, 100000], [250, 500], [5000, 100]]) {
    const s = new CellularSubstrate({ intracellularVolumeFemtoliters: inside, extracellularVolumeFemtoliters: outside });
    const ca = amount(s, 'Ca'), na = amount(s, 'Na');
    for (let i = 0; i < 100; i++) new CalciumHomeostasis().step(s, -65, .02);
    close(amount(s, 'Ca'), ca); close(amount(s, 'Na'), na);
  }
});
test('zero calcium/zero time do not invent transport; invalid calls do not mutate', () => {
  const s = new CellularSubstrate(), p = new CalciumHomeostasis();
  const before = s.getState(); p.step(s, -65, 0); assert.deepEqual(s.getState(), before);
  for (const [v, dt] of [[NaN, 1], [-65, -1], [-65, Infinity]]) {
    assert.throws(() => p.step(s, v, dt)); assert.deepEqual(s.getState(), before);
  }
  s.setIonConcentration('intracellular', 'Ca', 0);
  const empty = s.getState(), r = p.step(s, -65, 1);
  assert.equal(r.pmcaCompletedCycles + r.ncxCompletedCycles, 0);
  assert.deepEqual(s.getState(), empty);
});
test('SERCA transports two calcium per ATP and conserves cytosol+ER amount', () => {
  const s = new CellularSubstrate({ baselineAtpUnits: .000001 });
  const before = amount(s, 'Ca'), r = new Serca({ maxCyclesPerMs: 100 }).step(s, 1);
  close(r.completedCycles, .01); close(r.calciumSequesteredMolecules, .02);
  close(r.atpUnitsConsumed, .000001); close(amount(s, 'Ca'), before);
  assert.equal(new Serca().step(s, 1).completedCycles, 0);
});
test('ER ATP failure is atomic and passive release conserves calcium without crossing equilibrium', () => {
  const s = new CellularSubstrate(), before = s.getState(), ca = amount(s, 'Ca');
  assert.throws(() => s.sequesterCalciumToEndoplasmicReticulum(1, 10001));
  assert.deepEqual(s.getState(), before);
  s.sequesterCalciumToEndoplasmicReticulum(1e12);
  assert.ok(s.getState().intracellular.Ca >= 0); close(amount(s, 'Ca'), ca);
  s.releaseCalciumFromEndoplasmicReticulum(1e12);
  const after = s.getState();
  close(after.endoplasmicReticulumCalciumMm, after.intracellular.Ca);
  close(amount(s, 'Ca'), ca);
});
test('IP3R release scales with the positive calcium gradient even at identical gating', () => {
  const results = [0.5, 0.25, 0.0001, 0].map(endoplasmicReticulumCalciumMm => {
    const s = new CellularSubstrate({
      restingEndoplasmicReticulumCalciumMm: endoplasmicReticulumCalciumMm,
      initialIp3ConcentrationUm: 1,
    });
    s.setIonConcentration('intracellular', 'Ca', .0001);
    const ca = amount(s, 'Ca');
    const result = new Ip3Receptor().step(s, .02);
    close(amount(s, 'Ca'), ca);
    return result;
  });
  const [full, half, equal, reversed] = results;
  assert.ok(full.openProbability > 0 && full.releasedCalciumMolecules > 0);
  close(full.openProbability, half.openProbability);
  close(half.releasedCalciumMolecules / full.releasedCalciumMolecules, .2499 / .4999);
  for (const result of [equal, reversed]) {
    assert.equal(result.requestedReleaseMolecules, 0);
    assert.equal(result.releasedCalciumMolecules, 0);
  }
});
test('blocked ER release survives JSON storage without a signed-zero discrepancy', () => {
  const substrate = new CellularSubstrate({ initialIp3ConcentrationUm: 1 });
  substrate.setIonConcentration('intracellular', 'Ca', 1);
  const result = new Ip3Receptor().step(substrate, 1);
  assert.equal(result.releasedCalciumMolecules, 0);
  assert.deepEqual(result, JSON.parse(JSON.stringify(result)));
});
test('calcium buffering conserves free+bound calcium during repeated binding and release', () => {
  const s = new CellularSubstrate(), b = new CalciumBuffering(), before = amount(s, 'Ca');
  for (let i = 0; i < 1000; i++) b.step(s, .02);
  close(amount(s, 'Ca'), before);
  assert.ok(s.getState().cytosolicCalciumBufferBoundMm >= 0 && s.getState().intracellular.Ca >= 0);
});
test('isolated calcium buffering agrees across timestep partitions and preserves equilibrium', () => {
  for (const initiallyBound of [0, .009]) {
    const whole = new CellularSubstrate();
    const split = new CellularSubstrate();
    const buffer = new CalciumBuffering();
    for (const s of [whole, split]) {
      s.setIonConcentration('intracellular', 'Ca', .01);
      s.bindCytosolicCalciumToBuffer(initiallyBound);
    }
    const total = amount(whole, 'Ca');
    buffer.step(whole, 1000);
    for (let i = 0; i < 100; i++) buffer.step(split, 10);
    const { intracellular, cytosolicCalciumBufferBoundMm: bound } = whole.getState();
    close(bound, split.getState().cytosolicCalciumBufferBoundMm);
    close(100 * intracellular.Ca * (.02 - bound), .05 * bound);
    close(amount(whole, 'Ca'), total);
    close(buffer.step(whole, 1000).netBoundCalciumDeltaMm, 0);
  }
});
test('membrane integrates completed PMCA/NCX charge exactly once, independent of channels', () => {
  for (const atp of [0, 10000]) {
    const on = new CellMembrane({ activeChannelsEnabled: false, sodiumPotassiumPumpEnabled: false });
    const off = new CellMembrane({ activeChannelsEnabled: false, sodiumPotassiumPumpEnabled: false, calciumHomeostasisEnabled: false });
    on.getMitochondria().setAtpLevel(atp); off.getMitochondria().setAtpLevel(atp);
    const r = on.step(.02); off.step(.02);
    const chargeOut = (2 * r.calciumHomeostasis.pmcaCompletedCycles - r.calciumHomeostasis.ncxCompletedCycles) * charge;
    close(on.getState().membranePotentialMv - off.getState().membranePotentialMv,
      -chargeOut / on.getState().capacitance, 1e-4, 2e-14);
    if (atp === 0) assert.equal(r.calciumHomeostasis.pmcaCompletedCycles, 0);
  }
});
test('stable Hill kinetics retain analytic values and extreme valid bounds', () => {
  close(hillOccupancy(.3, .5, 2), .09 / .34);
  assert.equal(hillOccupancy(0, .5, 2), 0);
  assert.equal(hillOccupancy(1e300, 1e-300, 10), 1);
  assert.equal(hillOccupancy(1e-300, 1e300, 10), 0);
  assert.equal(hillOccupancy(1e300, 1e300, 10), .5);
  for (const bad of [NaN, Infinity, -1]) assert.throws(() => hillOccupancy(bad, 1));
});
test('calcium leak supplies matching voltage and conserved calcium transport without active channels', () => {
  const config = { activeChannelsEnabled: false, sodiumPotassiumPumpEnabled: false,
    calciumHomeostasisEnabled: false, gpcrKinetics: { basalActivityFraction: 0 },
    sercaKinetics: { maxCyclesPerMs: 0 }, initialCalciumBufferBoundMm: .02 / 6 };
  const cell = new CellMembrane({ ...config, ionicLeakConductanceUs: { Na: 0, K: 0, Cl: 0, Ca: 1e-5 } });
  const baseline = cell.getCellularSubstrateState();
  const total = amount(cell.getCellularSubstrate(), 'Ca');
  cell.step(.02);
  const state = cell.getCellularSubstrateState();
  const imported = (baseline.extracellular.Ca - state.extracellular.Ca) *
    cell.getCellularSubstrate().getConfig().extracellularVolumeFemtoliters * 6.02214076e5;
  assert.ok(imported > 0);
  close(state.membranePotentialMv - baseline.membranePotentialMv,
    imported * 2 * charge / cell.getState().capacitance, 1e-4);
  close(amount(cell.getCellularSubstrate(), 'Ca'), total);
});
test('PLC hydrolysis balances PIP2 to IP3+DAG and accounts for explicit IP3 decay', () => {
  const s = new CellularSubstrate(), plc = new PhospholipaseC();
  plc.setReceptorActivationSignal(1);
  const before = s.getState(), r = plc.step(s, 10), after = s.getState();
  close(before.pip2ConcentrationUm - after.pip2ConcentrationUm, r.ip3ProducedUm);
  close(after.ip3ConcentrationUm - before.ip3ConcentrationUm + r.ip3DecayedUm, r.ip3ProducedUm);
  close(after.dagConcentrationUm - before.dagConcentrationUm, r.ip3ProducedUm);
});
test('Gq activation and both reaction totals agree across timestep partitions and washout', () => {
  const whole = new GqProtein(), split = new GqProtein();
  const a = new CellularSubstrate(), b = new CellularSubstrate();
  for (const signal of [.01, 1, 0]) {
    whole.setReceptorActivationSignal(signal);
    split.setReceptorActivationSignal(signal);
    const before = whole.getActiveFraction();
    const result = whole.step(a, 100);
    let loading = 0, hydrolysis = 0;
    for (let i = 0; i < 1000; i++) {
      const step = split.step(b, .1);
      loading += step.gtpLoadingFraction;
      hydrolysis += step.gtpHydrolysisFraction;
    }
    close(result.activeFractionAfter, split.getActiveFraction());
    close(result.activeFractionAfter - before, result.gtpLoadingFraction - result.gtpHydrolysisFraction);
    close(result.gtpLoadingFraction, loading);
    close(result.gtpHydrolysisFraction, hydrolysis);
    if (signal === 1) assert.ok(result.activeFractionAfter > .98);
    if (signal === 0) close(result.activeFractionAfter, before * Math.exp(-8));
  }
});
test('PLC production and simultaneous IP3 decay agree across steps through PIP2 depletion', () => {
  for (const duration of [1, 100, 1000]) {
    const whole = new CellularSubstrate(), split = new CellularSubstrate();
    const plc = new PhospholipaseC();
    plc.setReceptorActivationSignal(1);
    const result = plc.step(whole, duration);
    let produced = 0, decayed = 0;
    for (let i = 0; i < 1000; i++) {
      const step = plc.step(split, duration / 1000);
      produced += step.ip3ProducedUm;
      decayed += step.ip3DecayedUm;
    }
    close(whole.getState().ip3ConcentrationUm, split.getState().ip3ConcentrationUm);
    close(result.ip3ProducedUm, produced);
    close(result.ip3DecayedUm, decayed);
    close(whole.getState().pip2ConcentrationUm, split.getState().pip2ConcentrationUm);
  }
});
test('membrane retains cell signaling parameters and initial bound reservoir through reset and checkpoint', () => {
  const config = {
    sercaKinetics: { maxCyclesPerMs: 12 },
    ip3ReceptorKinetics: { maxReleaseMoleculesPerMs: 100 },
    gpcrKinetics: { basalActivityFraction: 0 },
    initialCalciumBufferBoundMm: .02 * .0001 / (.0001 + .0005),
  };
  const cell = new CellMembrane(config);
  close(cell.getCellularSubstrateState().intracellular.Ca, .0001);
  close(cell.getCellularSubstrateState().cytosolicCalciumBufferBoundMm, config.initialCalciumBufferBoundMm);
  assert.equal(cell.getSerca().getConfig().maxCyclesPerMs, 12);
  assert.equal(cell.getIp3Receptor().getConfig().maxReleaseMoleculesPerMs, 100);
  close(cell.getCalciumBuffering().step(cell.getCellularSubstrate(), 100).netBoundCalciumDeltaMm, 0);
  cell.step(.2);
  const restored = new CellMembrane(cell.getConfig());
  restored.importCheckpoint(cell.exportCheckpoint());
  assert.deepEqual(cell.step(.2), restored.step(.2));
  cell.reset();
  close(cell.getCellularSubstrateState().cytosolicCalciumBufferBoundMm, config.initialCalciumBufferBoundMm);
  close(cell.getCellularSubstrateState().intracellular.Ca, .0001);
  assert.throws(() => new CellMembrane({ initialCalciumBufferBoundMm: .021 }));
});
test('GPCR telemetry reports the actual pre-step activation', () => {
  const receptor = new GpcrReceptor();
  const s = new CellularSubstrate();
  receptor.setLigandConcentrationUm(10);
  const before = receptor.getActiveFraction();
  const result = receptor.step(s, 20);
  assert.equal(result.activeFractionBefore, before);
  assert.ok(result.activeFractionAfter > before);
});
test('an initially equilibrated buffer preserves resting calcium and permits ligand-driven ER release', () => {
  const cell = new CellMembrane({
    activeChannelsEnabled: false, sodiumPotassiumPumpEnabled: false,
    gpcrKinetics: { basalActivityFraction: 0 },
    initialCalciumBufferBoundMm: .02 * .0001 / (.0001 + .0005),
  });
  for (let i = 0; i < 1000; i++) cell.step(.2);
  const resting = cell.getCellularSubstrateState();
  assert.ok(Math.abs(resting.intracellular.Ca / .0001 - 1) < .01);
  cell.setGpcrLigandConcentrationUm(1);
  let released = 0;
  for (let i = 0; i < 1000; i++) released += cell.step(.02).ip3Receptor.releasedCalciumMolecules;
  const stimulated = cell.getCellularSubstrateState();
  assert.ok(released > 0);
  assert.ok(stimulated.intracellular.Ca > resting.intracellular.Ca);
  assert.ok(stimulated.endoplasmicReticulumCalciumMm < resting.endoplasmicReticulumCalciumMm);
});
test('Gq/PLC/PKC/IP3R/SERCA stay finite with extreme valid binding parameters', () => {
  const gq = new GqProtein({ activationHalfSignal: 1e-300, activationHillCoefficient: 1000 });
  const plc = new PhospholipaseC({ activationHalfSignal: 1e-300, activationHillCoefficient: 1000 });
  assert.equal(gq.estimateActivationFraction(1), 1); assert.equal(plc.estimateActivationFraction(1), 1);
  const activation = new ProteinKinaseC().estimateActivation(1e300, 1e300);
  assert.equal(activation.activeFraction, 1);
  const receptor = new Ip3Receptor(); receptor.setIp3ConcentrationUm(1e300);
  const opened = receptor.estimateOpenProbability(1e300);
  assert.ok(Object.values(opened).every(Number.isFinite));
  const s = new CellularSubstrate(); s.setIonConcentration('intracellular', 'Ca', 1e200);
  assert.ok(Number.isFinite(new Serca().step(s, .02).completedCycles));
});
test('PKC needs both calcium/DAG and available ATP, not a fixed success score', () => {
  const p = new ProteinKinaseC();
  assert.equal(p.estimateActivation(0, 1).activeFraction, 0);
  assert.equal(p.estimateActivation(1, 0).activeFraction, 0);
  const s = new CellularSubstrate({ baselineAtpUnits: 0, initialDagConcentrationUm: 2 });
  s.setIonConcentration('intracellular', 'Ca', .01);
  assert.equal(p.step(s, 1).phosphorylationEvents, 0);
  s.regenerateAtp(1);
  const r = p.step(s, 1); assert.ok(r.phosphorylationEvents > 0);
  close(r.phosphorylationEvents, r.atpUnitsConsumed * p.getConfig().atpMoleculesPerUnit);
});
test('GPCR binding matches the analytic solution and is invariant to timestep partitioning', () => {
  const config = { ligandKonPerUmMs: .1, ligandKoffPerMs: .05 };
  const a = new GpcrReceptor(config), b = new GpcrReceptor(config);
  a.setLigandConcentrationUm(1); b.setLigandConcentrationUm(1);
  const sa = new CellularSubstrate(), sb = new CellularSubstrate();
  a.step(sa, 20); for (let i = 0; i < 200; i++) b.step(sb, .1);
  close(a.getLigandOccupancyFraction(), .1 / .15 * (1 - Math.exp(-.15 * 20)));
  close(a.getLigandOccupancyFraction(), b.getLigandOccupancyFraction());
  a.setLigandConcentrationUm(0); a.step(sa, 20);
  close(a.getLigandOccupancyFraction(), b.getLigandOccupancyFraction() * Math.exp(-.05 * 20));
});
test('cortical observation, detached snapshots and zero-time calls cannot advance or overwrite state', () => {
  const n = new CorticalColumnNetwork();
  const input: CorticalColumnInput = { dtMs: 20, visual: 1, auditory: .5, somatosensory: .2, motor: .2,
    association: .8, limbic: .2, thalamicHigherOrder: .5, neuromodulatoryGain: 1,
    developmentalPlasticity: .5, leftHemisphereDrive: .6, rightHemisphereDrive: .6 };
  const before = n.step(input);
  for (let i = 0; i < 10; i++) assert.deepEqual(n.getState(), before);
  const snapshot = n.getState(); snapshot.areas.V1.columns[0].output = 999;
  assert.deepEqual(n.getState(), before);
  assert.deepEqual(n.step({ ...input, dtMs: 0, visual: 0 }), before);
  n.reset(); assert.equal(n.getState().timeMs, 0); assert.equal(n.getState().callosalFlow, 0);
});
