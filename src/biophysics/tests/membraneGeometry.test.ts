import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CellMembrane } from '../CellMembrane';

test('legacy fixture is explicitly labeled rather than presenting lumped C as anatomy', () => {
  const cell = new CellMembrane();
  assert.equal(cell.getState().electricalParameterization, 'lumped-reference');
  assert.equal(cell.getState().capacitance, 1);
  assert.throws(() => cell.setSurfaceArea(2400));
  assert.throws(() => cell.setSpecificCapacitance(2));
});

test('area-density mode converts C, leak and active HH conductance to total nF/uS consistently', () => {
  const cell = new CellMembrane({ electricalParameterization: 'area-density' });
  const s = cell.getState(), p = cell.getIonGates().getParams();
  assert.equal(s.electricalParameterization, 'area-density');
  assert.ok(Math.abs(s.capacitance - .012) < 1e-12);
  assert.ok(Math.abs(s.leakConductance - .0036) < 1e-12);
  assert.ok(Math.abs(p.gNa - 1.44) < 1e-12);
  assert.ok(Math.abs(p.gK - .432) < 1e-12);
  assert.equal(cell.getCellularSubstrate().getConfig().capacitanceNanoFarads, s.capacitance);
  cell.setSurfaceArea(2400);
  assert.ok(Math.abs(cell.getState().capacitance - .024) < 1e-12);
  assert.ok(Math.abs(cell.getIonGates().getParams().gNa - 2.88) < 1e-12);
  cell.setSpecificCapacitance(2);
  assert.ok(Math.abs(cell.getState().capacitance - .048) < 1e-12);
  assert.ok(Math.abs(cell.getIonGates().getParams().gNa - 2.88) < 1e-12);
  assert.equal(cell.getState().chargePicoCoulombs,
    cell.getCellularSubstrateState().totalChargePicoCoulombs);
});

test('density-scaled passive RC matches analytic solution at equal current density across areas', () => {
  for (const area of [600, 1200, 2400]) {
    // Analytic reference is pure RC, so explicitly exclude electrogenic pump current.
    const cell = new CellMembrane({ electricalParameterization: 'area-density', surfaceAreaUm2: area,
      activeChannelsEnabled: false, sodiumPotassiumPumpEnabled: false, calciumHomeostasisEnabled: false });
    const initial = cell.getState(), current = .006 * area / 1200;
    cell.injectCurrent(current);
    for (let i = 0; i < 50; i++) cell.step(.02);
    const expected = initial.restingPotentialMv + current / initial.leakConductance *
      (1 - Math.exp(-1 / initial.timeConstantTauMs));
    assert.ok(Math.abs(cell.getState().membranePotentialMv - expected) < 1e-8);
    cell.reset();
    assert.equal(cell.getState().capacitance, initial.capacitance);
    assert.equal(cell.getState().chargePicoCoulombs, cell.getCellularSubstrateState().totalChargePicoCoulombs);
  }
});

test('ion concentration setter changes authoritative chemistry and survives reset', () => {
  const cell = new CellMembrane(), oldENa = cell.getState().nernstPotentials.eNa;
  cell.setIonConcentration('Na', 'intracellular', 15);
  assert.equal(cell.getCellularSubstrateState().intracellular.Na, 15);
  assert.ok(cell.getState().nernstPotentials.eNa < oldENa);
  cell.reset(); assert.equal(cell.getCellularSubstrateState().intracellular.Na, 15);
  assert.throws(() => cell.setIonConcentration('Na', 'intracellular', NaN));
});

test('invalid geometry is rejected without poisoning live state or disguising a passive fixture', () => {
  for (const value of [NaN, Infinity, -1, 0, 1e100]) {
    assert.throws(() => new CellMembrane({ surfaceAreaUm2: value }));
    const cell = new CellMembrane({ electricalParameterization: 'area-density' });
    assert.throws(() => cell.setSurfaceArea(value));
    assert.equal(cell.getConfig().surfaceAreaUm2, 1200);
  }
  const fixture = new CellMembrane({ activeChannelsEnabled: false,
    electricalParameterization: 'area-density',
    passiveParameters: { capacitanceNf: 1, leakConductanceUs: .05, restingPotentialMv: -70 } });
  assert.equal(fixture.getState().electricalParameterization, 'passive-testbench');
  assert.throws(() => fixture.setSurfaceArea(2400));
});

test('geometry updates preserve explicitly supplied whole-cell ionic leak and checkpoint compatibility',()=>{
 const cell=new CellMembrane({electricalParameterization:'area-density',ionicLeakConductanceUs:{Na:.001,K:.004,Cl:.002}});
 const before=cell.getState();
 cell.setSurfaceArea(2400);
 cell.setSpecificCapacitance(1.5);
 const after=cell.getState();
 assert.equal(after.leakConductance,before.leakConductance);
 assert.equal(after.resistanceMohm,before.resistanceMohm);
 assert.ok(Math.abs(after.capacitance/before.capacitance-3)<1e-12);
 const restored=new CellMembrane(cell.getConfig());
 restored.importCheckpoint(cell.exportCheckpoint());
 assert.deepEqual(restored.step(.02),cell.step(.02));
});

test('explicit active whole-cell conductances survive geometry changes and restore',()=>{
 const activeConductanceUs={Na:.4,K:.1,Ca:.001,Cl:.002};
 const cell=new CellMembrane({electricalParameterization:'area-density',activeConductanceUs});
 activeConductanceUs.Na=12;
 cell.setSurfaceArea(2400);
 assert.equal(cell.getIonGates().getParams().gNa,.4);
 assert.equal(cell.getIonGates().getParams().gK,.1);
 assert.equal(cell.exportCheckpoint().children.calciumChlorideChannels.config.calciumMaxConductanceUS,.001);
 assert.equal(cell.exportCheckpoint().children.calciumChlorideChannels.config.chlorideConductanceUS,.002);
 const restored=new CellMembrane(cell.getConfig());
 restored.importCheckpoint(cell.exportCheckpoint());
 assert.deepEqual(restored.step(.02),cell.step(.02));
 assert.throws(()=>new CellMembrane({activeConductanceUs:{Na:NaN,K:0,Ca:0,Cl:0}}));
});
