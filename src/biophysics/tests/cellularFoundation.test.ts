import assert from 'node:assert/strict';
import { test } from 'node:test';
import { IonGates } from '../IonGates';
import { CellularSubstrate, type IonName } from '../CellularSubstrate';
import { NaKAtpase } from '../NaKAtpase';
import { CellMembrane } from '../CellMembrane';
import { calculateNernstPotential, calculateGHKRestingPotential, calculateDrivingForce } from '../nernstGHK';
import { DEFAULT_PHYSIOLOGICAL_ENV as env, FARADAY_CONSTANT_F, GAS_CONSTANT_R } from '../constants';

function close(actual: number, expected: number, relative = 1e-11, absolute = 1e-14) {
  assert.ok(Number.isFinite(actual) && Math.abs(actual - expected) <= absolute + relative * Math.abs(expected),
    `${actual} != ${expected}`);
}
function total(cell: CellularSubstrate, ion: IonName) {
  const s = cell.getState(), c = cell.getConfig();
  return s.intracellular[ion] * c.intracellularVolumeFemtoliters +
    s.extracellular[ion] * c.extracellularVolumeFemtoliters;
}

test('HH zero speed and zero dt leave gates exactly unchanged', () => {
  const g = new IonGates(), before = g.getState(-65);
  g.step(35, 1, 0); assert.deepEqual(g.getState(-65), before);
  g.step(35, 0); assert.deepEqual(g.getState(-65), before);
});
test('HH singular voltages have continuous finite rates', () => {
  const g = new IonGates();
  for (const offset of [-1e-8, 0, 1e-8]) {
    close(g.alphaM(-40 + offset), 1, 1e-8);
    close(g.alphaN(-55 + offset), .1, 1e-8);
  }
});
test('HH exact relaxation obeys time/speed equivalence and bounded gates', () => {
  const a = new IonGates(), b = new IonGates();
  a.step(-20, 2, .25); b.step(-20, .5);
  assert.deepEqual(a.getState(-20), b.getState(-20));
  for (let i = 0; i < 2000; i++) {
    a.step(-100 + (i % 151), .02, (i % 11) / 10);
    const { m, h, n } = a.getState(-65);
    assert.ok([m, h, n].every(x => Number.isFinite(x) && x >= 0 && x <= 1));
  }
});
test('HH rejects invalid updates without partial gate mutation', () => {
  const g = new IonGates(), before = g.getState(-65);
  for (const args of [[NaN, 1, 1], [-65, -1, 1], [-65, 1, -1], [-65, 1, Infinity], [-1e9, 1, 1]]) {
    assert.throws(() => g.step(args[0], args[1], args[2]));
    assert.deepEqual(g.getState(-65), before);
  }
  assert.throws(() => new IonGates({ gNa: -1 }));
  assert.throws(() => new IonGates({ EK: NaN }));
});
test('Nernst agrees with ordinary equation and avoids extreme ratio overflow', () => {
  close(calculateNernstPotential(env.Na), GAS_CONSTANT_R * env.temperatureKelvin /
    FARADAY_CONSTANT_F * Math.log(145 / 12) * 1000);
  const ion = { ...env.Na, intracellular: 1e-300, extracellular: 1e300 };
  assert.ok(Number.isFinite(calculateNernstPotential(ion)));
  close(calculateNernstPotential({ ...ion, valence: -1 }), -calculateNernstPotential(ion));
});
test('Nernst and driving force reject nonfinite or unphysical inputs', () => {
  for (const bad of [0, -1, NaN, Infinity]) {
    assert.throws(() => calculateNernstPotential({ ...env.Na, intracellular: bad }));
    assert.throws(() => calculateNernstPotential(env.Na, bad));
  }
  for (const z of [0, NaN, Infinity]) assert.throws(() => calculateNernstPotential({ ...env.Na, valence: z }));
  assert.throws(() => calculateDrivingForce(Infinity, 1));
  assert.throws(() => calculateDrivingForce(Number.MAX_VALUE, -Number.MAX_VALUE));
});
test('GHK remains scale invariant and single-ion reduction matches Nernst', () => {
  close(calculateGHKRestingPotential(env, { pK: 0, pNa: 1, pCl: 0 }), calculateNernstPotential(env.Na));
  close(calculateGHKRestingPotential(env, { pK: 0, pNa: 0, pCl: 1 }), calculateNernstPotential(env.Cl));
  const scaled = structuredClone(env);
  for (const name of ['K', 'Na', 'Cl'] as const) {
    scaled[name].intracellular *= 1e300; scaled[name].extracellular *= 1e300;
  }
  close(calculateGHKRestingPotential(scaled, { pK: 1e100, pNa: 4e98, pCl: 4.5e99 }),
    calculateGHKRestingPotential(env), 1e-11);
});
test('GHK rejects unsupported valences and invalid permeabilities', () => {
  for (const bad of [-1, NaN, Infinity]) assert.throws(() => calculateGHKRestingPotential(env, { pK: bad, pNa: 1, pCl: 1 }));
  assert.throws(() => calculateGHKRestingPotential(env, { pK: 0, pNa: 0, pCl: 0 }));
  assert.throws(() => calculateGHKRestingPotential({ ...env, K: { ...env.K, valence: 2 } }));
});
test('substrate validates geometry and initial chemistry before construction', () => {
  for (const key of ['temperatureKelvin', 'intracellularVolumeFemtoliters', 'extracellularVolumeFemtoliters',
    'endoplasmicReticulumVolumeFemtoliters', 'membraneAreaUm2', 'capacitanceNanoFarads']) {
    for (const bad of [0, -1, NaN, Infinity]) assert.throws(() => new CellularSubstrate({ [key]: bad }));
  }
  assert.throws(() => new CellularSubstrate({ initialIp3ConcentrationUm: -1 }));
});
test('invalid current, valence and open exchange cannot corrupt substrate', () => {
  const s = new CellularSubstrate(), before = s.getState();
  for (const z of [0, -1, 2, NaN, Infinity]) assert.throws(() => s.applyCurrentFlux('Na', .1, 1, z));
  assert.throws(() => s.applyCurrentFlux('Na', Number.MAX_VALUE, Number.MAX_VALUE, 1));
  assert.throws(() => s.applyIonFlux('Na', NaN, 0));
  assert.throws(() => s.applyIonFlux('K', 0, Infinity));
  assert.throws(() => s.recordCalciumInflux(-Number.MAX_VALUE, Number.MAX_VALUE));
  assert.throws(() => s.setIonConcentration('intracellular', 'X' as IonName, 1));
  assert.deepEqual(s.getState(), before);
});
test('multi-ion transport and ATP cost commit atomically or not at all', () => {
  const s = new CellularSubstrate(), before = s.getState();
  assert.throws(() => s.transportIons({ Na: -.01, K: -1000 }, .1));
  assert.throws(() => s.transportIons({ Na: -.01 }, 10001));
  assert.throws(() => s.transportIons({ Na: -.01, Ca: NaN }, .1));
  assert.deepEqual(s.getState(), before);
  s.transportIons({ Na: -.01, K: .02 }, .1);
  close(total(s, 'Na'), total(new CellularSubstrate(), 'Na'));
  close(total(s, 'K'), total(new CellularSubstrate(), 'K'));
  close(s.getState().totalAtpConsumed, .1);
});
test('Faraday ion transport conserves amount across unequal compartment volumes and signs', () => {
  for (const volumes of [[1000, 100000], [500, 500], [5000, 2000]]) {
    const s = new CellularSubstrate({ intracellularVolumeFemtoliters: volumes[0], extracellularVolumeFemtoliters: volumes[1] });
    for (const [ion, z] of [['Na', 1], ['K', 1], ['Cl', -1], ['Ca', 2]] as const) {
      const amount = total(s, ion), before = s.getState().intracellular[ion];
      const delta = s.applyCurrentFlux(ion, -.00001, .02, z);
      close(delta, -(-.00001 * .02 * 1e6) / (z * FARADAY_CONSTANT_F * volumes[0]));
      close(total(s, ion), amount);
      s.applyCurrentFlux(ion, .00001, .02, z);
      close(s.getState().intracellular[ion], before);
    }
  }
});
test('Na/K pump independently accounts for 3:2 ions, one ATP and one outward charge', () => {
  const s = new CellularSubstrate(), p = new NaKAtpase();
  const amounts = [total(s, 'Na'), total(s, 'K')], r = p.pump(s, 100, 1);
  assert.equal(r.completedCycles, 100); assert.equal(r.sodiumExportedMolecules, 300);
  assert.equal(r.potassiumImportedMolecules, 200); close(r.atpUnitsConsumed, .01);
  close(r.outwardChargePicoCoulombs, 100 * FARADAY_CONSTANT_F / 6.02214076e23 * 1e12);
  close(r.outwardCurrentNanoAmps, r.outwardChargePicoCoulombs);
  close(total(s, 'Na'), amounts[0]); close(total(s, 'K'), amounts[1]);
  close(s.getState().totalAtpConsumed, .01);
});
test('Na/K transport is limited by ATP, intracellular sodium and extracellular potassium', () => {
  const p = new NaKAtpase();
  const s = new CellularSubstrate({ baselineAtpUnits: .001 });
  close(p.pump(s, 100, 1).completedCycles, 10); close(s.getState().atpUnits, 0);
  for (const [compartment, ion] of [['intracellular', 'Na'], ['extracellular', 'K']] as const) {
    const empty = new CellularSubstrate(); empty.setIonConcentration(compartment, ion, 0);
    const before = empty.getState(), result = p.pump(empty, 100, 1);
    assert.equal(result.completedCycles, 0); assert.equal(result.outwardCurrentNanoAmps, 0);
    assert.deepEqual(empty.getState(), before);
  }
});
test('zero-duration and unavailable-ATP pump are true no-ops', () => {
  const p = new NaKAtpase(), s = new CellularSubstrate({ baselineAtpUnits: 0 }), before = s.getState();
  assert.equal(p.pump(s, 100, 0).outwardChargePicoCoulombs, 0);
  assert.equal(p.pump(s, 100, 1).outwardChargePicoCoulombs, 0);
  assert.deepEqual(s.getState(), before);
});
test('positive ion-limited pump turnover reaches depletion without inventing mass or ATP', () => {
  const p = new NaKAtpase();
  for (const [compartment, ion, count] of [['intracellular', 'Na', 3], ['extracellular', 'K', 2]] as const) {
    const s = new CellularSubstrate();
    const volume = compartment === 'intracellular' ? s.getConfig().intracellularVolumeFemtoliters : s.getConfig().extracellularVolumeFemtoliters;
    const concentration = 15 * count / (6.02214076e23 * volume * 1e-18);
    s.setIonConcentration(compartment, ion, concentration);
    const amount = total(s, ion), r = p.pump(s, 100, 1);
    close(r.completedCycles, 15);
    close(total(s, ion), amount);
    close(s.getState()[compartment][ion], 0);
    close(s.getState().totalAtpConsumed, 15 / 10000);
  }
});
test('membrane applies actual pump charge once with the correct hyperpolarizing sign', () => {
  const on = new CellMembrane({ activeChannelsEnabled: false, electricalParameterization: 'area-density', calciumHomeostasisEnabled: false });
  const off = new CellMembrane({ activeChannelsEnabled: false, electricalParameterization: 'area-density', sodiumPotassiumPumpEnabled: false, calciumHomeostasisEnabled: false });
  const initial = on.getState();
  const r = on.step(.02); off.step(.02);
  assert.ok(r.pumpResult.outwardChargePicoCoulombs > 0);
  close(on.getState().membranePotentialMv - off.getState().membranePotentialMv,
    -r.pumpResult.outwardChargePicoCoulombs / initial.capacitance, 1e-4, 1e-14);
  close(on.getState().chargePicoCoulombs, on.getCellularSubstrateState().totalChargePicoCoulombs);
});
test('explicit pure-RC fixtures do not silently transport pump ions or charge', () => {
  const s = new CellMembrane({ activeChannelsEnabled: false,
    passiveParameters: { capacitanceNf: 1, leakConductanceUs: .05, restingPotentialMv: -70 } });
  assert.equal(s.step(.02).pumpResult.completedCycles, 0);
  assert.throws(() => new CellMembrane({ activeChannelsEnabled: false, sodiumPotassiumPumpEnabled: true,
    passiveParameters: { capacitanceNf: 1, leakConductanceUs: .05, restingPotentialMv: -70 } }));
});

test('Na/K pump can spend the last ATP even when the unit round trip rounds upward',()=>{
 const atp=4.1e-7;
 const s=new CellularSubstrate({baselineAtpUnits:atp}), pump=new NaKAtpase();
 assert.ok(atp*10000/10000>atp);
 const sodium=total(s,'Na'),potassium=total(s,'K');
 const result=pump.pump(s,1,1);
 assert.equal(result.completedCycles,atp*10000);
 assert.equal(result.atpUnitsConsumed,atp);
 assert.equal(s.getState().atpUnits,0);
 close(total(s,'Na'),sodium);
 close(total(s,'K'),potassium);
 assert.equal(pump.pump(s,1,1).completedCycles,0);
});

test('calcium charge stays separate from the decaying ATP expenditure accumulator',()=>{
 const cell=new CellularSubstrate();
 cell.consumeAtp(2);
 assert.equal(cell.recordCalciumInflux(-4,.5),2);
 const state=cell.getState();
 assert.equal(state.calciumLoadPicoCoulombs,2);
 assert.equal(state.totalAtpConsumed,2);
 assert.equal(state.metabolicDemandRate,2);
});

test('explicit potassium leak transfers conserved charge and changes voltage without active gates',()=>{
 const config={activeChannelsEnabled:false,sodiumPotassiumPumpEnabled:false,calciumHomeostasisEnabled:false,
  ionicLeakConductanceUs:{Na:0,K:.01,Cl:0}};
 const cell=new CellMembrane(config);
 const before=cell.getCellularSubstrateState();
 const runtime=cell.exportCheckpoint().runtime;
 const dt=.02,after=cell.step(dt);
 const next=cell.getCellularSubstrateState();
 const moved=(before.intracellular.K-next.intracellular.K)*cell.getCellularSubstrate().getConfig().intracellularVolumeFemtoliters;
 assert.ok(moved>0);
 // Subtraction of concentrations near baseline loses low bits before volume scaling.
 close(moved,(next.extracellular.K-before.extracellular.K)*cell.getCellularSubstrate().getConfig().extracellularVolumeFemtoliters,1e-8);
 close(runtime.Cm_nF*(runtime.Vm-after.membranePotential),moved*FARADAY_CONSTANT_F/1e6,1e-8);
 const restored=new CellMembrane(config);
 restored.importCheckpoint(cell.exportCheckpoint());
 assert.deepEqual(restored.step(dt),cell.step(dt));
 for(const K of [-1,NaN,0])assert.throws(()=>new CellMembrane({...config,ionicLeakConductanceUs:{Na:0,K,Cl:0}}));
});

test('matched sodium/potassium leak and pump maintain a synthetic resting balance',()=>{
 const config={activeChannelsEnabled:false,calciumHomeostasisEnabled:false,
  compartmentVolumesFemtoliters:{intracellular:750,extracellular:12000},
  sodiumPotassiumPumpKinetics:{baselineCyclesPerMs:100,maxCyclesPerMs:100,activityCouplingFraction:0}};
 const vm=-65;
 const eNa=calculateNernstPotential(env.Na,env.temperatureKelvin);
 const eK=calculateNernstPotential(env.K,env.temperatureKelvin);
 const pumpCurrent=100*FARADAY_CONSTANT_F/6.02214076e23*1e12;
 const balancedConfig={...config,ionicLeakConductanceUs:{Na:3*pumpCurrent/(eNa-vm),K:2*pumpCurrent/(vm-eK),Cl:0}};
 const cell=new CellMembrane(balancedConfig), withoutPump=new CellMembrane({...balancedConfig,sodiumPotassiumPumpEnabled:false});
 const before=cell.getCellularSubstrateState();
 for(let i=0;i<500;i++){cell.step(.2);withoutPump.step(.2);}
 const after=cell.getCellularSubstrateState();
 close(after.intracellular.Na,before.intracellular.Na,1e-7);
 close(after.intracellular.K,before.intracellular.K,1e-7);
 close(cell.getState().membranePotentialMv,vm,1e-7);
 assert.ok(withoutPump.getCellularSubstrateState().intracellular.Na>before.intracellular.Na);
 assert.ok(withoutPump.getCellularSubstrateState().intracellular.K<before.intracellular.K);
 const restored=new CellMembrane(balancedConfig);
 restored.importCheckpoint(cell.exportCheckpoint());
 assert.deepEqual(restored.step(.2),cell.step(.2));
 assert.throws(()=>new CellMembrane({...config,compartmentVolumesFemtoliters:{intracellular:0,extracellular:1000}}));
});

test('human-derived potassium profile inactivates during sustained depolarization and restores',()=>{
 const config={potassiumGateProfile:'wilbers-human-k-h1' as const,
  activeConductanceUs:{Na:0,K:.1,Ca:0,Cl:0}};
 const cell=new CellMembrane(config),gates=cell.getIonGates();
 gates.step(10,20);
 const early=gates.calculatePotassiumCurrent(10);
 gates.step(10,500);
 assert.ok(gates.calculatePotassiumCurrent(10)<early);
 const inactivated=gates.exportCheckpoint().hK!;
 gates.step(-90,500);
 assert.ok(gates.exportCheckpoint().hK!>inactivated);
 const restored=new CellMembrane(config);
 restored.importCheckpoint(cell.exportCheckpoint());
 assert.deepEqual(restored.step(.02),cell.step(.02));
 assert.equal(new CellMembrane().getIonGates().exportCheckpoint().hK,undefined);
});

test('two-gate potassium profile preserves slow inactivation and checkpoint continuation',()=>{
 const config={potassiumGateProfile:'wilbers-human-k-h1-h2' as const};
 const cell=new CellMembrane(config),gates=cell.getIonGates();
 const start=gates.exportCheckpoint();
 gates.step(10,450);
 const conditioned=gates.exportCheckpoint();
 assert.ok(conditioned.hKSlow!<start.hKSlow!);
 const target=gates.calculateSteadyStates(10).hKInf!;
 assert.ok(Math.abs(conditioned.hKSlow!-(target+(start.hKSlow!-target)*Math.exp(-1)))<1e-12);
 gates.step(-90,450);
 assert.ok(gates.exportCheckpoint().hKSlow!>conditioned.hKSlow!);
 const restored=new CellMembrane(config);
 restored.importCheckpoint(cell.exportCheckpoint());
 assert.deepEqual(restored.step(.02),cell.step(.02));
 cell.reset();
 assert.equal(gates.exportCheckpoint().hKSlow,start.hKSlow);
});

test('K-Cl cotransport conserves both ions and reverses with the concentration-product gradient',async()=>{
 const {stepPotassiumChlorideTransport}=await import('../PotassiumChlorideTransport');
 for(const inward of [false,true]){
  const s=new CellularSubstrate();
  s.setIonConcentration('intracellular','Cl',inward?1:40);
  const before=s.getState(),k=total(s,'K'),cl=total(s,'Cl');
  const moved=stepPotassiumChlorideTransport(s,1e12,1);
  const after=s.getState();
  assert.equal(Math.sign(moved),inward?-1:1);
  close(before.intracellular.K-after.intracellular.K,before.intracellular.Cl-after.intracellular.Cl);
  close(total(s,'K'),k);
  close(total(s,'Cl'),cl);
  close(after.intracellular.K*after.intracellular.Cl,after.extracellular.K*after.extracellular.Cl,1e-10);
  assert.equal(after.atpUnits,before.atpUnits);
  assert.equal(after.membranePotentialMv,before.membranePotentialMv);
  assert.equal(stepPotassiumChlorideTransport(s,1e12,0),0);
 }
});

test('membrane uses configured K-Cl transport without injecting charge, with checkpoint continuation',()=>{
 const shared={activeChannelsEnabled:false,sodiumPotassiumPumpEnabled:false,calciumHomeostasisEnabled:false};
 const config={...shared,potassiumChlorideMaxPairsPerMs:1e6};
 const enabled=new CellMembrane(config), disabled=new CellMembrane(shared);
 for(const cell of [enabled,disabled])cell.getCellularSubstrate().setIonConcentration('intracellular','Cl',40);
 const before=enabled.getCellularSubstrateState();
 assert.equal(enabled.step(.02).membranePotential,disabled.step(.02).membranePotential);
 const after=enabled.getCellularSubstrateState();
 assert.ok(after.intracellular.Cl<before.intracellular.Cl&&after.intracellular.K<before.intracellular.K);
 assert.equal(disabled.getCellularSubstrateState().intracellular.Cl,40);
 const restored=new CellMembrane(config);
 restored.importCheckpoint(enabled.exportCheckpoint());
 assert.deepEqual(restored.step(.02),enabled.step(.02));
});

test('NKCC-like transport imports Na, K and twice as much chloride with zero ATP cost',async()=>{
 const {stepSodiumPotassiumChlorideTransport}=await import('../PotassiumChlorideTransport');
 const cell=new CellularSubstrate(), before=cell.getState();
 const moved=stepSodiumPotassiumChlorideTransport(cell,1e8,1);
 const after=cell.getState(), amount=after.intracellular.Na-before.intracellular.Na;
 assert.ok(moved<0&&amount>0);
 close(after.intracellular.K-before.intracellular.K,amount,1e-8);
 close(after.intracellular.Cl-before.intracellular.Cl,2*amount,1e-8);
 assert.equal(after.atpUnits,before.atpUnits);
 assert.equal(after.membranePotentialMv,before.membranePotentialMv);
});

test('GABA-A response follows the target chloride gradient and transfers chloride in the circuit',async()=>{
 const {NeuralCircuit}=await import('../NeuralCircuit');
 for(const chloride of [4,40]){
  const circuit=new NeuralCircuit();
  circuit.addNeuron('pre',false);
  const post=circuit.addNeuron('post',true,undefined,{chlorideSynapsesEnabled:true,
   activeChannelsEnabled:false,sodiumPotassiumPumpEnabled:false,calciumHomeostasisEnabled:false});
  const synapse=circuit.connect('pre','post','Inhibitory').synapse;
  post.getCellularSubstrate().setIonConcentration('intracellular','Cl',chloride);
  const original=synapse.step.bind(synapse);
  let receptorCurrent=0;
  synapse.step=(_voltage,dt,atp,rate,stability,target)=>{
   assert.ok(target);
   const result=original(35,dt,atp,rate,stability,target);
   receptorCurrent+=result.synapticCurrentNa;
   return result;
  };
  for(let i=0;i<30;i++)circuit.step(.1);
  assert.equal(Math.sign(receptorCurrent),chloride===4?1:-1);
  assert.equal(Math.sign(post.getCellularSubstrateState().intracellular.Cl-chloride),Math.sign(receptorCurrent));
 }
});
