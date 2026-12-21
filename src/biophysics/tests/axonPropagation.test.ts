import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AxonTract, cylindricalCableParameters } from '../AxonTract';
import { SynapticJunction } from '../SynapticJunction';
import { NeuralCircuit } from '../NeuralCircuit';
import { CORTICAL_GEOMETRY_PROFILE } from '../CorticalAxonGeometry';
import { runSaltatoryConductionSimulation } from '../testRunnerSaltatory';

test('cylinder units and spatial refinement preserve membrane area and series axial resistance', () => {
  const base = cylindricalCableParameters(50, 2, 100);
  assert.ok(Math.abs(base.areaCm2 - Math.PI * 1e-6) < 1e-18);
  assert.ok(Math.abs(base.capacitanceNf - Math.PI * .001) < 1e-14);
  assert.ok(Math.abs(base.axialResistanceMohm - 50 / Math.PI) < 1e-12);
  const fine = cylindricalCableParameters(50 / 5, 2, 100);
  assert.ok(Math.abs(fine.capacitanceNf * 5 - base.capacitanceNf) < 1e-14);
  assert.ok(Math.abs(fine.axialResistanceMohm * 5 - base.axialResistanceMohm) < 1e-12);
  const totalC = (n: number) => new AxonTract({ spatialSubdivisions: n }).getState().segments.reduce((sum, s) => sum + s.capacitance, 0);
  assert.ok(Math.abs(totalC(1) - totalC(5)) < 1e-14);
});

test('default current pulse propagates in spatial order, with no forced 2x acceleration', () => {
  const r = runSaltatoryConductionSimulation();
  assert.equal(r.passedSaltatoryConduction, true);
  for (const nodes of [r.myelinatedNodes, r.unmyelinatedNodes]) {
    assert.ok(nodes.every((n, i) => n.passedSpike && (i === 0 || n.peakTimeMs! > nodes[i - 1].peakTimeMs!)));
  }
  assert.ok(r.myelinatedVelocityMps! > r.unmyelinatedVelocityMps!);
  assert.equal(r.passedVelocityAcceleration, r.speedupRatio! >= 2);
});

test('temporal and spatial refinement retain measured propagation with decreasing grid differences', () => {
  const measure = (spatialSubdivisions: number, maxSolverStepMs: number) =>
    runSaltatoryConductionSimulation(.2, 1.5, 10, .01, { spatialSubdivisions, maxSolverStepMs });
  const coarse = measure(1, .005), medium = measure(3, .005), fine = measure(5, .005);
  for (const key of ['myelinatedVelocityMps', 'unmyelinatedVelocityMps'] as const) {
    assert.ok(Math.abs(fine[key]! - medium[key]!) < Math.abs(medium[key]! - coarse[key]!));
    assert.ok(Math.abs(fine[key]! / medium[key]! - 1) < .02);
    const refinedTime = measure(5, .0025);
    assert.ok(Math.abs(refinedTime[key]! / fine[key]! - 1) < .005);
  }
});

test('soma-driven terminal output is the actual segment waveform, and broken coupling cannot fabricate a spike', () => {
  for (const blocked of [false, true]) {
    const axon = new AxonTract(blocked ? { axialResistanceMohm: 1e9 } : {});
    let peak = -Infinity, firstArrival: number | null = null;
    for (let i = 0; i < 1000; i++) {
      axon.driveFromSomaVoltage(i >= 100 && i < 200 ? 35 : -65);
      axon.step(.01);
      const terminal = axon.getTerminalVoltage();
      assert.equal(terminal, axon.getSegments().at(-1)!.getVoltage());
      peak = Math.max(peak, terminal);
      if (terminal >= 20 && firstArrival === null) firstArrival = axon.getTime();
    }
    if (blocked) { assert.ok(peak < -60); assert.equal(firstArrival, null); }
    else { assert.ok(peak > 20); assert.ok(firstArrival! > 1); }
    axon.getSegments().at(-1)!.setVoltage(-85);
    assert.equal(axon.getTerminalVoltage(), -85); // No Math.max(-65, measured) floor.
    axon.reset(); assert.equal(axon.getTime(), 0); assert.equal(axon.getTerminalVoltage(), -65);
  }
});

test('measured axon waveform drives synapse calcium, while a blocked cable matches resting control', () => {
  const run = (blocked: boolean) => {
    const axon = new AxonTract(blocked ? { axialResistanceMohm: 1e9 } : {}), synapse = new SynapticJunction();
    let peakCalcium = 0;
    for (let i = 0; i < 800; i++) {
      axon.driveFromSomaVoltage(i >= 100 && i < 200 ? 35 : -65); axon.step(.01);
      const s = synapse.step(axon.getTerminalVoltage(), .01);
      peakCalcium = Math.max(peakCalcium, s.intracellularCalciumMicroMolar);
    }
    return peakCalcium;
  };
  assert.ok(run(false) > run(true) * 2);
});

test('invalid cable configuration, time and input cannot silently become a valid spike', () => {
  for (const config of [{ axialResistanceMohm: 0 }, { numNodes: 0 }, { spatialSubdivisions: 100 },
    { maxSolverStepMs: NaN }, { diameterMicrons: -1 }]) assert.throws(() => new AxonTract(config));
  const axon = new AxonTract();
  for (const dt of [NaN, Infinity, 0, -1, 2]) assert.throws(() => axon.step(dt));
  assert.throws(() => axon.injectHillockCurrent(Infinity));
  assert.throws(() => axon.driveFromSomaVoltage(NaN));
  assert.equal(axon.getTime(), 0);
});

test('soma boundary reports reciprocal charge without a synthetic fixed-latency source', () => {
  const axon = new AxonTract();
  axon.driveFromSomaVoltage(35); axon.step(.005);
  const expected = (35 - axon.getSegments()[0].getVoltage()) / (50 / Math.PI) * .005;
  assert.ok(Math.abs(axon.getLastSomaTransferChargePc() - expected) < 1e-12);
  assert.ok(expected > 0);
  axon.injectHillockCurrent(0); axon.step(.005);
  assert.equal(axon.getLastSomaTransferChargePc(), 0);
  axon.reset(); assert.equal(axon.getLastSomaTransferChargePc(), 0);
});

test('circuit subtracts the sum of actual outgoing cable boundary charges from soma input', () => {
  const circuit = new NeuralCircuit(), source = circuit.addNeuron('s');
  circuit.addNeuron('a'); circuit.addNeuron('b');
  const connections = [circuit.connect('s', 'a'), circuit.connect('s', 'b')];
  source.setMembranePotential(35);
  circuit.step(.01);
  const expectedCurrent = -connections.reduce((sum, c) => sum + c.axon.getLastSomaTransferChargePc(), 0) / .01;
  assert.ok(expectedCurrent < 0);
  assert.ok(Math.abs(source.getInjectedCurrent() - expectedCurrent) < 1e-9);
  for (const dt of [NaN, 0, -1, 101]) assert.throws(() => circuit.step(dt));
});

test('multi-ms circuit controller frames subdivide instead of passing an unsafe giant step to the axon', () => {
  const make = () => { const c = new NeuralCircuit(); c.addNeuron('s'); c.addNeuron('t'); c.connect('s', 't'); return c; };
  const framed = make(), explicit = make(), input = new Map([['s', 12]]);
  const result = framed.step(2, input);
  for (let i = 0; i < 20; i++) explicit.step(.1, input);
  assert.ok(Math.abs(result.timeMs - 2) < 1e-12);
  assert.ok(Math.abs(framed.getNeuron('s')!.getState().membranePotentialMv - explicit.getNeuron('s')!.getState().membranePotentialMv) < 1e-10);
});

test('full soma-cable-synapse circuit responds to source stimulus but not to a broken axon', () => {
  const run = (blocked: boolean) => {
    const circuit = new NeuralCircuit(), source = circuit.addNeuron('s'); circuit.addNeuron('t');
    const connection = circuit.connect('s', 't');
    if (blocked) connection.axon = new AxonTract({ ...CORTICAL_GEOMETRY_PROFILE, numNodes: 3, axialResistanceMohm: 1e9 });
    let terminalPeak = -Infinity, sourcePeak = -Infinity, calciumPeak = 0;
    for (let i = 0; i < 1000; i++) {
      circuit.step(.01, new Map([['s', i >= 100 && i < 300 ? 12 : 0]]));
      terminalPeak = Math.max(terminalPeak, connection.axon.getTerminalVoltage());
      sourcePeak = Math.max(sourcePeak, source.getState().membranePotentialMv);
      calciumPeak = Math.max(calciumPeak, connection.synapse.getState().intracellularCalciumMicroMolar);
    }
    const energy = source.getCellularSubstrateState(), visible = source.getMitochondria().getState();
    assert.equal(visible.currentAtp, energy.atpUnits);
    assert.ok(Math.abs(energy.atpUnits - (10000 - energy.totalAtpConsumed + energy.totalAtpRegenerated)) < 1e-6);
    return { terminalPeak, sourcePeak, calciumPeak };
  };
  const connected = run(false), blocked = run(true);
  assert.ok(connected.sourcePeak > 20 && blocked.sourcePeak > 20);
  assert.ok(connected.terminalPeak > 20 && blocked.terminalPeak < -60);
  assert.ok(connected.calciumPeak > 2 * blocked.calciumPeak);
});

test('reciprocal circuit output refines in time rather than imposing a fixed arrival delay', () => {
  const run = (dt: number) => {
    const circuit = new NeuralCircuit(); circuit.addNeuron('s'); circuit.addNeuron('t');
    const connection = circuit.connect('s', 't');
    let peak = -Infinity, arrival: number | null = null;
    for (let i = 0; i < Math.round(10 / dt); i++) {
      const t = i * dt;
      circuit.step(dt, new Map([['s', t >= 1 && t < 3 ? 12 : 0]]));
      const terminal = connection.axon.getTerminalVoltage(); peak = Math.max(peak, terminal);
      if (terminal >= 20 && arrival === null) arrival = (i + 1) * dt;
    }
    assert.notEqual(arrival, null); return { peak, arrival: arrival! };
  };
  const coarse = run(.1), medium = run(.05), fine = run(.025);
  assert.ok(Math.abs(fine.peak - medium.peak) < Math.abs(medium.peak - coarse.peak));
  assert.ok(Math.abs(fine.peak - medium.peak) < .1);
  assert.ok(Math.abs(fine.arrival - medium.arrival) < Math.abs(medium.arrival - coarse.arrival));
  assert.ok(Math.abs(fine.arrival - medium.arrival) <= .05 + 1e-12);
});
