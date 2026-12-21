import { CellularSubstrate } from '../CellularSubstrate';
import { NaKAtpase } from '../NaKAtpase';
import { CellMembrane } from '../CellMembrane';
import { Ip3Receptor } from '../Ip3Receptor';
import { PhospholipaseC } from '../PhospholipaseC';
import { ProteinKinaseC } from '../ProteinKinaseC';
import { ProteinPhosphatase } from '../ProteinPhosphatase';
import { GqProtein } from '../GqProtein';
import { GpcrReceptor } from '../GpcrReceptor';
import { GpcrDesensitization } from '../GpcrDesensitization';
import { PresynapticCalciumReleaseEngine } from '../PresynapticCalciumReleaseEngine';
import { SynapticVesicleRecyclingEngine } from '../SynapticVesicleRecyclingEngine';
import { VesicleDockingPrimingEngine } from '../VesicleDockingPrimingEngine';
import { SynapticJunction } from '../SynapticJunction';

export interface CellularSubstrateVerification {
  passed: boolean;
  checks: Array<{
    name: string;
    passed: boolean;
    actual: string;
  }>;
}

export function verifyCellularSubstrate(): CellularSubstrateVerification {
  const presynapticRelease = new PresynapticCalciumReleaseEngine();
  const presynapticRest = presynapticRelease.step(-65, 0.1);
  const presynapticSpike = presynapticRelease.step(30, 0.5);
  const integratedSynapse = new SynapticJunction('Glutamate');
  const integratedSynapseState = integratedSynapse.step(30, 0.5);

  const recycling = new SynapticVesicleRecyclingEngine({
    endocytosisTauMs: 2,
    scissionTauMs: 1,
    uncoatingTauMs: 2,
    refillingTauMs: 3,
  });
  recycling.registerFusion(10);
  const recyclingLowAtp = recycling.step(2, 0.2);
  const recyclingMid = recycling.step(10, 1);
  const recycledReady = recycling.consumeReadyVesicles();
  const recyclingResetBefore = recycling.getState();
  recycling.reset();
  const recyclingResetAfter = recycling.getState();

  const dockingPriming = new VesicleDockingPrimingEngine({
    dockingTauMs: 2,
    primingTauMs: 2,
    superPrimingTauMs: 3,
    unprimingTauMs: 100,
  });
  const dockingInitial = dockingPriming.step(30, 2, 0.2);
  const dockingPrimed = dockingPriming.step(30, 8, 1);
  dockingPriming.registerFusion(6);
  const dockingAfterFusion = dockingPriming.getState();
  dockingPriming.reset();
  const dockingReset = dockingPriming.getState();

  const cell = new CellularSubstrate();

  const initial = cell.getState();

  cell.applyIonFlux('Na', 0.01, -0.01);
  cell.consumeAtp(25);
  cell.regenerateAtp(10);
  cell.setMembranePotential(-55);
  cell.step(0.1);

  const after = cell.getState();

  const pump = new NaKAtpase({ atpMoleculesPerUnit: 1000, maxCyclesPerMs: 100000 });
  const pumpBefore = cell.getState();
  const pumpResult = pump.pump(cell, 100, 0.001);
  const pumpAfter = cell.getState();

  const membrane = new CellMembrane();
  const membraneBefore = membrane.getCellularSubstrate().getState();
  membrane.injectCurrent(1);
  // The RK4 transport quadrature uses the gate state held during its step.
  // The first step opens the voltage-gated Ca channel; the next step transports
  // that current into the shared ion and calcium-load ledgers.
  membrane.step(0.02);
  const membraneStep = membrane.step(0.02);
  const membraneAfter = membrane.getCellularSubstrate().getState();
  const membranePump = membraneStep.pumpResult;
  const membraneCalciumHomeostasis = membraneStep.calciumHomeostasis;
  const membraneSerca = membraneStep.sercaResult;
  const membraneCalciumBuffering = membraneStep.calciumBuffering;
  const membraneIp3Receptor = membraneStep.ip3Receptor;
  const membraneState = membrane.getState();

  const gqCell = new CellularSubstrate();
  const gq = new GqProtein({
    maxActivationPerMs: 10,
    gtpHydrolysisPerMs: 0.1,
  });
  gq.setReceptorActivationSignal(1);
  const gqBefore = gqCell.getState();
  const gqResult = gq.step(gqCell, 0.1);
  const gqAfter = gqCell.getState();

  const integratedGqMembrane = new CellMembrane();
  integratedGqMembrane.setGqReceptorActivation(1);
  integratedGqMembrane.setProteinPhosphataseActivity(0);
  integratedGqMembrane.getProteinKinaseC().reset();
  const integratedGqStep = integratedGqMembrane.step(0.02);
  const integratedGqState = integratedGqMembrane.getCellularSubstrate().getState();

  const gpcrCell = new CellularSubstrate();
  const gpcr = new GpcrReceptor({
    ligandKonPerUmMs: 0.1,
    ligandKoffPerMs: 0.01,
    activationTauMs: 1,
  });
  gpcr.setLigandConcentrationUm(10);
  const gpcrBefore = gpcrCell.getState();
  const gpcrResult = gpcr.step(gpcrCell, 0.1);
  const gpcrAfter = gpcrCell.getState();

  const integratedGpcrMembrane = new CellMembrane();
  integratedGpcrMembrane.setProteinPhosphataseActivity(0);
  integratedGpcrMembrane.setGpcrLigandConcentrationUm(10);
  const integratedGpcrStep = integratedGpcrMembrane.step(0.02);
  const integratedGpcrState = integratedGpcrMembrane.getCellularSubstrate().getState();

  const desensitizationCell = new CellularSubstrate();
  const desensitization = new GpcrDesensitization({
    maxPhosphorylationPerMs: 1,
    arrestinAssociationPerMs: 2,
  });
  const desensitizationResult = desensitization.step(
    desensitizationCell,
    1,
    1,
  );

  const integratedDesensitizationMembrane = new CellMembrane();
  integratedDesensitizationMembrane.setProteinPhosphataseActivity(0);
  integratedDesensitizationMembrane.setGpcrLigandConcentrationUm(10);
  const integratedDesensitizationStep = integratedDesensitizationMembrane.step(1);
  const integratedDesensitizationState =
    integratedDesensitizationMembrane.getCellularSubstrate().getState();

  const plcCell = new CellularSubstrate();
  const plcBefore = plcCell.getState();
  const plc = new PhospholipaseC({ ip3DecayPerMs: 0.001 });
  plc.setReceptorActivationSignal(1);
  const plcResult = plc.step(plcCell, 1);
  const plcAfter = plcCell.getState();

  const ip3Cell = new CellularSubstrate();
  ip3Cell.setIp3ConcentrationUm(2);
  const ip3Before = ip3Cell.getState();
  const ip3Receptor = new Ip3Receptor();
  const ip3Result = ip3Receptor.step(ip3Cell, 1);
  const ip3After = ip3Cell.getState();

  const integratedPlcMembrane = new CellMembrane();
  integratedPlcMembrane.setPhospholipaseCActivation(1);
  const integratedPlcStep = integratedPlcMembrane.step(0.02);
  const integratedPlcState = integratedPlcMembrane.getCellularSubstrate().getState();

  const pkcCell = new CellularSubstrate({ initialDagConcentrationUm: 2 });
  pkcCell.setIonConcentration('intracellular', 'Ca', 0.001);
  const pkcBefore = pkcCell.getState();
  const pkc = new ProteinKinaseC({ maxCatalyticCyclesPerMs: 1 });
  const pkcResult = pkc.step(pkcCell, 10);
  const pkcAfter = pkcCell.getState();

  const integratedPkcMembrane = new CellMembrane();
  // PKC-র causal effect আলাদা করে মাপতে এই test-এ downstream phosphatase বন্ধ রাখা হয়।
  integratedPkcMembrane.setProteinPhosphataseActivity(0);
  integratedPkcMembrane.getCellularSubstrate().setDagConcentrationUm(2);
  integratedPkcMembrane.getCellularSubstrate().setIonConcentration(
    'intracellular',
    'Ca',
    0.001,
  );
  const integratedPkcBefore = integratedPkcMembrane.getCellularSubstrate().getState();
  const integratedPkcStep = integratedPkcMembrane.step(0.02);
  const integratedPkcAfter = integratedPkcMembrane.getCellularSubstrate().getState();

  const phosphataseCell = new CellularSubstrate();
  phosphataseCell.recordProteinKinaseCPhosphorylation(100);
  const phosphataseBefore = phosphataseCell.getState();
  const phosphatase = new ProteinPhosphatase({ maxDephosphorylationCyclesPerMs: 10 });
  const phosphataseResult = phosphatase.step(phosphataseCell, 1);
  const phosphataseAfter = phosphataseCell.getState();

  const integratedPhosphataseMembrane = new CellMembrane();
  integratedPhosphataseMembrane.getCellularSubstrate().recordProteinKinaseCPhosphorylation(100);
  integratedPhosphataseMembrane.setProteinPhosphataseActivity(1);
  integratedPhosphataseMembrane.getProteinKinaseC().reset();
  integratedPhosphataseMembrane.getCellularSubstrate().setIonConcentration(
    'intracellular',
    'Ca',
    0.000001,
  );
  integratedPhosphataseMembrane.getCellularSubstrate().setDagConcentrationUm(0);
  const integratedPhosphataseBefore =
    integratedPhosphataseMembrane.getCellularSubstrate().getState();
  const integratedPhosphataseStep = integratedPhosphataseMembrane.step(0.02);
  const integratedPhosphataseAfter =
    integratedPhosphataseMembrane.getCellularSubstrate().getState();

  const phase10Checks = [
    {
      name: 'Synaptic vesicle recycling retrieves fused vesicle membrane through ordered stages',
      passed:
        recyclingLowAtp.endocytosedVesicles > 0 &&
        recyclingLowAtp.scissionCompletedVesicles > 0 &&
        recyclingMid.uncoatedVesicles > 0 &&
        recyclingMid.refilledVesicles > 0 &&
        recycledReady > 0,
      actual: JSON.stringify({
        lowAtp: recyclingLowAtp,
        mid: recyclingMid,
        recycledReady,
      }),
    },
    {
      name: 'ATP availability slows clathrin uncoating and neurotransmitter refilling',
      passed:
        recyclingLowAtp.energyFactor < 1 &&
        recyclingLowAtp.refilledVesicles >= 0 &&
        recyclingMid.energyFactor === 1,
      actual: JSON.stringify({
        lowAtpEnergyFactor: recyclingLowAtp.energyFactor,
        lowAtpRefilledVesicles: recyclingLowAtp.refilledVesicles,
        fullAtpEnergyFactor: recyclingMid.energyFactor,
      }),
    },
    {
      name: 'Integrated synapse exposes vesicle recycling state and pool accounting',
      passed:
        integratedSynapseState.vesicleRecycling.endocytosedVesicles > 0 &&
        integratedSynapseState.vesicleRecycling.refilledVesicles >= 0 &&
        integratedSynapseState.vesiclePool.totalVesicles > 0 &&
        integratedSynapseState.vesiclePool.recycledVesicles >= 0,
      actual: JSON.stringify({
        recycling: integratedSynapseState.vesicleRecycling,
        pool: integratedSynapseState.vesiclePool,
      }),
    },
    {
      name: 'Vesicle recycling reset clears transient membrane-retrieval state',
      passed:
        recyclingResetBefore.completedRecyclingVesicles > 0 &&
        recyclingResetAfter.fusedVesiclesPending === 0 &&
        recyclingResetAfter.clathrinCoatedVesicles === 0 &&
        recyclingResetAfter.uncoatingVesicles === 0 &&
        recyclingResetAfter.refillingVesicles === 0 &&
        recyclingResetAfter.recycledVesiclesReady === 0,
      actual: JSON.stringify({ before: recyclingResetBefore, after: recyclingResetAfter }),
    },
  ];

  const phase11Checks = [
    {
      name: 'Vesicle docking and molecular priming progress toward fusion-ready state',
      passed:
        dockingInitial.dockedFraction > 0 &&
        dockingInitial.primedFraction >= 0 &&
        dockingPrimed.primedFraction > dockingInitial.primedFraction &&
        dockingPrimed.superPrimedFraction > 0 &&
        dockingPrimed.fusionCompetence > dockingInitial.fusionCompetence,
      actual: JSON.stringify({ dockingInitial, dockingPrimed }),
    },
    {
      name: 'Low ATP limits energy-sensitive vesicle priming',
      passed:
        dockingInitial.atpMultiplier < 1 &&
        dockingPrimed.atpMultiplier === 1 &&
        dockingInitial.fusionCompetence >= 0 &&
        dockingPrimed.fusionCompetence <= 1,
      actual: JSON.stringify({ lowAtp: dockingInitial, fullAtp: dockingPrimed }),
    },
    {
      name: 'Fusion consumes primed readiness and reset clears docking state',
      passed:
        dockingAfterFusion.primedFraction < dockingPrimed.primedFraction &&
        dockingAfterFusion.superPrimedFraction <= dockingPrimed.superPrimedFraction &&
        dockingReset.dockedFraction === 0 &&
        dockingReset.primedFraction === 0 &&
        dockingReset.superPrimedFraction === 0,
      actual: JSON.stringify({ dockingAfterFusion, dockingReset }),
    },
    {
      name: 'Integrated synapse exposes active-zone docking and priming state',
      passed:
        integratedSynapseState.vesicleDockingPriming.dockedFraction >= 0 &&
        integratedSynapseState.vesicleDockingPriming.primedFraction >= 0 &&
        integratedSynapseState.vesicleDockingPriming.fusionCompetence >= 0 &&
        integratedSynapseState.vesicleDockingPriming.fusionCompetence <= 1,
      actual: JSON.stringify(integratedSynapseState.vesicleDockingPriming),
    },
  ];

  const checks = [
    {
      name: 'Presynaptic CaV opening converts depolarization into Ca2+ nanodomain and Synaptotagmin activation',
      passed:
        presynapticRest.calciumChannelOpenFraction < presynapticSpike.calciumChannelOpenFraction &&
        presynapticSpike.calciumCurrentNa < 0 &&
        presynapticSpike.calciumNanodomainMicroMolar >
          presynapticRest.calciumNanodomainMicroMolar &&
        presynapticSpike.synaptotagminBoundFraction > 0,
      actual: JSON.stringify({ rest: presynapticRest, spike: presynapticSpike }),
    },
    {
      name: 'Ca2+-dependent Synaptotagmin/SNARE gate drives vesicle fusion',
      passed:
        integratedSynapseState.presynapticRelease.fusionTriggered &&
        integratedSynapseState.presynapticRelease.fusionProbability > 0 &&
        integratedSynapseState.releasedMolecules > 0 &&
        integratedSynapseState.vesiclePool.lastReleasedVesicles > 0 &&
        integratedSynapseState.presynapticRelease.snareReadyFraction < 1,
      actual: JSON.stringify({
        release: integratedSynapseState.presynapticRelease,
        releasedMolecules: integratedSynapseState.releasedMolecules,
        vesiclePool: integratedSynapseState.vesiclePool,
      }),
    },
    {
      name: 'Initial physiological membrane potential',
      passed: initial.membranePotentialMv === -65,
      actual: `${initial.membranePotentialMv} mV`,
    },
    {
      name: 'Ion concentrations remain non-negative',
      passed:
        Object.values(after.intracellular).every((v) => v >= 0) &&
        Object.values(after.extracellular).every((v) => v >= 0),
      actual: JSON.stringify({
        intracellular: after.intracellular,
        extracellular: after.extracellular,
      }),
    },
    {
      name: 'ATP remains bounded',
      passed: after.atpUnits >= 0 && after.atpUnits <= after.atpCapacity,
      actual: `${after.atpUnits}/${after.atpCapacity}`,
    },
    {
      name: 'Membrane state can evolve independently of stale snapshots',
      passed: after.membranePotentialMv === -55,
      actual: `${after.membranePotentialMv} mV`,
    },
    {
      name: 'Time advances',
      passed: after.timeMs > initial.timeMs,
      actual: `${after.timeMs} ms`,
    },
    {
      name: 'Na+/K+ ATPase obeys 3 Na+ : 2 K+ stoichiometry',
      passed:
        pumpResult.sodiumExportedMolecules === pumpResult.completedCycles * 3 &&
        pumpResult.potassiumImportedMolecules === pumpResult.completedCycles * 2,
      actual: `${pumpResult.sodiumExportedMolecules} Na+ out / ${pumpResult.potassiumImportedMolecules} K+ in for ${pumpResult.completedCycles} cycles`,
    },
    {
      name: 'Integrated membrane pump performs active transport',
      passed:
        membranePump.completedCycles > 0 &&
        membranePump.sodiumIntracellularDeltaMm < 0 &&
        membranePump.potassiumIntracellularDeltaMm > 0 &&
        membranePump.atpUnitsConsumed > 0 &&
        membraneAfter.atpUnits < membraneBefore.atpUnits,
      actual: JSON.stringify({
        pump: membranePump,
        substrateBefore: membraneBefore.intracellular,
        substrateAfter: membraneAfter.intracellular,
        atpBefore: membraneBefore.atpUnits,
        atpAfter: membraneAfter.atpUnits,
      }),
    },
    {
      name: 'Ca2+ and Cl- currents are represented in membrane state',
      passed: Number.isFinite(membraneStep.calciumCurrent) && Number.isFinite(membraneStep.chlorideCurrent) && Number.isFinite(membraneState.nernstPotentials.eCa) && Number.isFinite(membraneState.nernstPotentials.eCl),
      actual: JSON.stringify({ calciumCurrentNa: membraneStep.calciumCurrent, chlorideCurrentNa: membraneStep.chlorideCurrent, eCa: membraneState.nernstPotentials.eCa, eCl: membraneState.nernstPotentials.eCl }),
    },
    {
      name: 'Ca2+ influx changes intracellular calcium and records load',
      passed:
        membraneStep.calciumCurrent < 0 &&
        membraneAfter.calciumLoadPicoCoulombs > 0 &&
        membraneAfter.intracellular.Ca >= 0,
      actual: JSON.stringify({ calciumBefore: membraneBefore.intracellular.Ca, calciumAfter: membraneAfter.intracellular.Ca, calciumLoadPicoCoulombs: membraneAfter.calciumLoadPicoCoulombs }),
    },
    {
      name: 'Ca2+ homeostasis actively extrudes calcium',
      passed:
        membraneCalciumHomeostasis.pmcaCompletedCycles > 0 &&
        membraneCalciumHomeostasis.pmcaCalciumIntracellularDeltaMm < 0 &&
        membraneCalciumHomeostasis.pmcaAtpUnitsConsumed > 0 &&
        membraneCalciumHomeostasis.ncxCompletedCycles >= 0 &&
        membraneCalciumHomeostasis.ncxCalciumIntracellularDeltaMm <= 0 &&
        membraneCalciumHomeostasis.ncxSodiumIntracellularDeltaMm >= 0,
      actual: JSON.stringify(membraneCalciumHomeostasis),
    },
    {
      name: 'Cytosolic Ca2+ buffer binds free calcium reversibly',
      passed:
        membraneCalciumBuffering.bindingCompletedMm > 0 &&
        membraneCalciumBuffering.netBoundCalciumDeltaMm > 0 &&
        membraneCalciumBuffering.freeCalciumDeltaMm < 0 &&
        membraneAfter.cytosolicCalciumBufferBoundMm >
          membraneBefore.cytosolicCalciumBufferBoundMm &&
        membraneCalciumBuffering.bufferOccupancyFraction > 0 &&
        Number.isFinite(membraneCalciumBuffering.bufferPowerKappa),
      actual: JSON.stringify({
        buffering: membraneCalciumBuffering,
        bufferBoundBefore:
          membraneBefore.cytosolicCalciumBufferBoundMm,
        bufferBoundAfter:
          membraneAfter.cytosolicCalciumBufferBoundMm,
      }),
    },
    {
      name: 'Cytosolic Ca2+ buffer transfer conserves its own Ca2+ exchange',
      passed:
        Math.abs(
          membraneCalciumBuffering.freeCalciumDeltaMm +
            membraneCalciumBuffering.netBoundCalciumDeltaMm,
        ) < 1e-15,
      actual: JSON.stringify({
        freeCalciumDeltaMm:
          membraneCalciumBuffering.freeCalciumDeltaMm,
        boundCalciumDeltaMm:
          membraneCalciumBuffering.netBoundCalciumDeltaMm,
      }),
    },
    {
      name: 'SERCA actively sequesters Ca2+ into the ER',
      passed:
        membraneSerca.completedCycles > 0 &&
        membraneSerca.calciumSequesteredMolecules > 0 &&
        membraneSerca.cytosolicCalciumDeltaMm < 0 &&
        membraneSerca.endoplasmicReticulumCalciumDeltaMm > 0 &&
        membraneSerca.atpUnitsConsumed > 0 &&
        membraneAfter.endoplasmicReticulumCalciumMm >
          membraneBefore.endoplasmicReticulumCalciumMm,
      actual: JSON.stringify({
        serca: membraneSerca,
        erCalciumBefore: membraneBefore.endoplasmicReticulumCalciumMm,
        erCalciumAfter: membraneAfter.endoplasmicReticulumCalciumMm,
      }),
    },
    {
      name: 'SERCA preserves 2 Ca2+ : 1 ATP stoichiometry',
      passed:
        membraneSerca.calciumSequesteredMolecules ===
          membraneSerca.completedCycles * 2 &&
        Math.abs(
          membraneSerca.atpUnitsConsumed -
            membraneSerca.completedCycles /
              membrane.getSerca().getConfig().atpMoleculesPerUnit,
        ) < 1e-18,
      actual: JSON.stringify(membraneSerca),
    },
    {
      name: 'GPCR ligand binding increases receptor occupancy and active conformation',
      passed:
        gpcrResult.ligandConcentrationUm === 10 &&
        gpcrResult.ligandOccupancyFraction > gpcrBefore.gpcrLigandOccupancyFraction &&
        gpcrResult.activeFractionAfter > gpcrResult.activeFractionBefore &&
        gpcrAfter.gpcrLigandOccupancyFraction === gpcrResult.ligandOccupancyFraction &&
        gpcrAfter.gpcrActiveFraction === gpcrResult.activeFractionAfter,
      actual: JSON.stringify({
        result: gpcrResult,
        before: {
          occupancy: gpcrBefore.gpcrLigandOccupancyFraction,
          activeFraction: gpcrBefore.gpcrActiveFraction,
        },
        after: {
          occupancy: gpcrAfter.gpcrLigandOccupancyFraction,
          activeFraction: gpcrAfter.gpcrActiveFraction,
        },
      }),
    },
    {
      name: 'Integrated GPCR ligand signal drives Gq and PLC',
      passed:
        integratedGpcrStep.gpcrReceptor.ligandOccupancyFraction > 0 &&
        integratedGpcrStep.gpcrReceptor.activeFractionAfter >
          integratedGpcrStep.gpcrReceptor.activeFractionBefore &&
        integratedGpcrStep.gpcrDesensitization.gProteinCouplingFractionAfter > 0 &&
        integratedGpcrStep.gqProtein.receptorActivationSignal ===
          integratedGpcrStep.gpcrDesensitization.gProteinCouplingFractionAfter &&
        integratedGpcrStep.gqProtein.activeFractionAfter > 0 &&
        integratedGpcrStep.phospholipaseC.ip3ProducedUm > 0 &&
        integratedGpcrState.gpcrActiveFraction ===
          integratedGpcrStep.gpcrReceptor.activeFractionAfter,
      actual: JSON.stringify({
        gpcr: integratedGpcrStep.gpcrReceptor,
        gq: integratedGpcrStep.gqProtein,
        plc: integratedGpcrStep.phospholipaseC,
        gpcrActiveFraction: integratedGpcrState.gpcrActiveFraction,
      }),
    },
    {
      name: 'GPCR phosphorylation recruits arrestin and reduces G-protein coupling',
      passed:
        desensitizationResult.phosphorylationFractionAfter > 0 &&
        desensitizationResult.arrestinBoundFractionAfter > 0 &&
        desensitizationResult.gProteinCouplingFractionAfter <
          desensitizationResult.receptorActiveFraction &&
        desensitizationCell.getState().gpcrPhosphorylationFraction ===
          desensitizationResult.phosphorylationFractionAfter &&
        desensitizationCell.getState().gpcrArrestinBoundFraction ===
          desensitizationResult.arrestinBoundFractionAfter,
      actual: JSON.stringify(desensitizationResult),
    },
    {
      name: 'Integrated GPCR desensitization attenuates Gq coupling',
      passed:
        integratedDesensitizationStep.gpcrReceptor.activeFractionAfter > 0 &&
        integratedDesensitizationStep.gpcrDesensitization.phosphorylationFractionAfter > 0 &&
        integratedDesensitizationStep.gpcrDesensitization.arrestinBoundFractionAfter > 0 &&
        integratedDesensitizationStep.gpcrDesensitization.gProteinCouplingFractionAfter <
          integratedDesensitizationStep.gpcrReceptor.activeFractionAfter &&
        integratedDesensitizationStep.gqProtein.receptorActivationSignal ===
          integratedDesensitizationStep.gpcrDesensitization.gProteinCouplingFractionAfter &&
        integratedDesensitizationState.gpcrGProteinCouplingFraction ===
          integratedDesensitizationStep.gpcrDesensitization.gProteinCouplingFractionAfter,
      actual: JSON.stringify({
        gpcr: integratedDesensitizationStep.gpcrReceptor,
        desensitization: integratedDesensitizationStep.gpcrDesensitization,
        gq: integratedDesensitizationStep.gqProtein,
      }),
    },
    {
      name: 'Gq receptor activation loads GTP-bound active state and hydrolyzes it',
      passed:
        gqResult.receptorActivationSignal === 1 &&
        gqResult.gtpLoadingFraction > 0 &&
        gqResult.activeFractionAfter > 0 &&
        gqResult.gtpHydrolysisFraction > 0 &&
        gqAfter.gqActiveFraction === gqResult.activeFractionAfter &&
        gqAfter.gqActiveFraction >= gqBefore.gqActiveFraction,
      actual: JSON.stringify({
        result: gqResult,
        activeFractionBefore: gqBefore.gqActiveFraction,
        activeFractionAfter: gqAfter.gqActiveFraction,
      }),
    },
    {
      name: 'Integrated membrane couples Gq activation into PLC',
      passed:
        integratedGqStep.gqProtein.activeFractionAfter > 0 &&
        integratedGqStep.phospholipaseC.receptorActivationSignal > 0 &&
        integratedGqStep.phospholipaseC.ip3ProducedUm > 0 &&
        integratedGqState.gqActiveFraction ===
          integratedGqStep.gqProtein.activeFractionAfter,
      actual: JSON.stringify({
        gq: integratedGqStep.gqProtein,
        plc: integratedGqStep.phospholipaseC,
        gqActiveFraction: integratedGqState.gqActiveFraction,
      }),
    },
    {
      name: 'PLC hydrolyzes PIP2 and produces IP3 and DAG',
      passed:
        plcResult.plcActivationFraction > 0 &&
        plcResult.pip2HydrolyzedUm > 0 &&
        plcResult.ip3ProducedUm === plcResult.pip2HydrolyzedUm &&
        plcResult.dagProducedUm === plcResult.pip2HydrolyzedUm &&
        plcAfter.pip2ConcentrationUm < plcBefore.pip2ConcentrationUm &&
        plcAfter.ip3ConcentrationUm > plcBefore.ip3ConcentrationUm &&
        plcAfter.dagConcentrationUm > plcBefore.dagConcentrationUm,
      actual: JSON.stringify({
        result: plcResult,
        before: {
          pip2: plcBefore.pip2ConcentrationUm,
          ip3: plcBefore.ip3ConcentrationUm,
          dag: plcBefore.dagConcentrationUm,
        },
        after: {
          pip2: plcAfter.pip2ConcentrationUm,
          ip3: plcAfter.ip3ConcentrationUm,
          dag: plcAfter.dagConcentrationUm,
        },
      }),
    },
    {
      name: 'PLC IP3 decays when production is absent',
      passed: (() => {
        const decayCell = new CellularSubstrate({ initialIp3ConcentrationUm: 2 });
        const decayPlc = new PhospholipaseC({ ip3DecayPerMs: 0.1 });
        const before = decayCell.getState().ip3ConcentrationUm;
        decayPlc.step(decayCell, 1);
        const after = decayCell.getState().ip3ConcentrationUm;
        return after < before && after > 0;
      })(),
      actual: JSON.stringify(plcResult),
    },
    {
      name: 'Integrated membrane PLC raises cellular IP3',
      passed:
        integratedPlcStep.phospholipaseC.ip3ProducedUm > 0 &&
        integratedPlcState.ip3ConcentrationUm > 0 &&
        integratedPlcStep.ip3Receptor.ip3ConcentrationUm ===
          integratedPlcState.ip3ConcentrationUm,
      actual: JSON.stringify({
        plc: integratedPlcStep.phospholipaseC,
        ip3: integratedPlcState.ip3ConcentrationUm,
        ip3Receptor: integratedPlcStep.ip3Receptor,
      }),
    },
    {
      name: 'Conventional PKC requires Ca2+ and DAG for activation',
      passed:
        pkcResult.calciumBindingFraction > 0 &&
        pkcResult.dagBindingFraction > 0 &&
        pkcResult.activeFraction > 0 &&
        pkcResult.membraneRecruitmentFraction > 0,
      actual: JSON.stringify(pkcResult),
    },
    {
      name: 'PKC converts activation into ATP-dependent phosphorylation',
      passed:
        pkcResult.completedCatalyticCycles > 0 &&
        pkcResult.phosphorylationEvents > 0 &&
        pkcResult.atpUnitsConsumed > 0 &&
        pkcAfter.atpUnits < pkcBefore.atpUnits &&
        pkcAfter.pkcPhosphorylatedSubstrateSites >
          pkcBefore.pkcPhosphorylatedSubstrateSites &&
        Math.abs(
          pkcResult.atpUnitsConsumed *
            pkc.getConfig().atpMoleculesPerUnit -
            pkcResult.phosphorylationEvents,
        ) < 1e-12,
      actual: JSON.stringify({
        result: pkcResult,
        atpBefore: pkcBefore.atpUnits,
        atpAfter: pkcAfter.atpUnits,
        phosphorylatedSites:
          pkcAfter.pkcPhosphorylatedSubstrateSites,
      }),
    },
    {
      name: 'Protein phosphatase removes phosphate from phosphorylated substrate sites',
      passed:
        phosphataseResult.dephosphorylationEvents > 0 &&
        phosphataseResult.completedDephosphorylationCycles > 0 &&
        phosphataseAfter.pkcPhosphorylatedSubstrateSites <
          phosphataseBefore.pkcPhosphorylatedSubstrateSites &&
        phosphataseResult.phosphorylatedSubstrateSites ===
          phosphataseAfter.pkcPhosphorylatedSubstrateSites,
      actual: JSON.stringify({
        result: phosphataseResult,
        phosphorylatedSitesBefore:
          phosphataseBefore.pkcPhosphorylatedSubstrateSites,
        phosphorylatedSitesAfter:
          phosphataseAfter.pkcPhosphorylatedSubstrateSites,
      }),
    },
    {
      name: 'Protein phosphatase dephosphorylation does not consume ATP',
      passed:
        phosphataseAfter.atpUnits === phosphataseBefore.atpUnits,
      actual: `${phosphataseBefore.atpUnits} -> ${phosphataseAfter.atpUnits}`,
    },
    {
      name: 'Phosphorylation state is reversible under kinase/phosphatase opposition',
      passed: (() => {
        const reversibleCell = new CellularSubstrate();
        reversibleCell.recordProteinKinaseCPhosphorylation(25);
        const kinase = new ProteinKinaseC({ maxCatalyticCyclesPerMs: 1 });
        reversibleCell.setIonConcentration('intracellular', 'Ca', 0.001);
        reversibleCell.setDagConcentrationUm(2);
        kinase.step(reversibleCell, 1);
        const beforeDephosphorylation =
          reversibleCell.getState().pkcPhosphorylatedSubstrateSites;
        const phosphataseAgain = new ProteinPhosphatase({
          maxDephosphorylationCyclesPerMs: 100,
        });
        phosphataseAgain.step(reversibleCell, 1);
        const afterDephosphorylation =
          reversibleCell.getState().pkcPhosphorylatedSubstrateSites;
        return (
          beforeDephosphorylation > 25 &&
          afterDephosphorylation < beforeDephosphorylation
        );
      })(),
      actual: JSON.stringify({
        initialSites: 25,
        kinaseAndPhosphataseCycle: true,
      }),
    },
    {
      name: 'Integrated membrane exposes DAG/Ca2+-driven PKC activity',
      passed:
        integratedPkcStep.proteinKinaseC.activeFraction > 0 &&
        integratedPkcStep.proteinKinaseC.phosphorylationEvents > 0 &&
        integratedPkcStep.proteinKinaseC.atpUnitsConsumed > 0 &&
        integratedPkcAfter.pkcPhosphorylatedSubstrateSites >
          integratedPkcBefore.pkcPhosphorylatedSubstrateSites,
      actual: JSON.stringify({
        pkc: integratedPkcStep.proteinKinaseC,
        phosphorylatedSites:
          integratedPkcAfter.pkcPhosphorylatedSubstrateSites,
      }),
    },
    {
      name: 'Integrated membrane exposes protein phosphatase dephosphorylation',
      passed:
        integratedPhosphataseStep.proteinPhosphatase.dephosphorylationEvents > 0 &&
        integratedPhosphataseAfter.pkcPhosphorylatedSubstrateSites <
          integratedPhosphataseBefore.pkcPhosphorylatedSubstrateSites,
      actual: JSON.stringify({
        phosphatase: integratedPhosphataseStep.proteinPhosphatase,
        phosphorylatedSitesBefore:
          integratedPhosphataseBefore.pkcPhosphorylatedSubstrateSites,
        phosphorylatedSitesAfter:
          integratedPhosphataseAfter.pkcPhosphorylatedSubstrateSites,
      }),
    },
    {
      name: 'IP3R releases Ca2+ from the ER into cytosol when IP3 is present',
      passed:
        ip3Result.openProbability > 0 &&
        ip3Result.releasedCalciumMolecules > 0 &&
        ip3Result.cytosolicCalciumDeltaMm > 0 &&
        ip3Result.endoplasmicReticulumCalciumDeltaMm < 0 &&
        ip3After.intracellular.Ca > ip3Before.intracellular.Ca &&
        ip3After.endoplasmicReticulumCalciumMm < ip3Before.endoplasmicReticulumCalciumMm,
      actual: JSON.stringify({
        result: ip3Result,
        calciumBefore: ip3Before.intracellular.Ca,
        calciumAfter: ip3After.intracellular.Ca,
        erBefore: ip3Before.endoplasmicReticulumCalciumMm,
        erAfter: ip3After.endoplasmicReticulumCalciumMm,
      }),
    },
    {
      name: 'IP3R preserves Ca2+ transfer between ER and cytosol',
      passed:
        Math.abs(
          ip3Result.cytosolicCalciumDeltaMm *
            (ip3Cell.getConfig().intracellularVolumeFemtoliters) +
            ip3Result.endoplasmicReticulumCalciumDeltaMm *
              (ip3Cell.getConfig().endoplasmicReticulumVolumeFemtoliters),
        ) < 1e-12,
      actual: JSON.stringify(ip3Result),
    },
    {
      name: 'IP3R open probability is suppressed at high cytosolic Ca2+',
      passed:
        ip3Receptor.estimateOpenProbability(0.0001).openProbability >
        ip3Receptor.estimateOpenProbability(0.01).openProbability,
      actual: JSON.stringify({
        lowCa: ip3Receptor.estimateOpenProbability(0.0001).openProbability,
        highCa: ip3Receptor.estimateOpenProbability(0.01).openProbability,
      }),
    },
    {
      name: 'Integrated membrane exposes IP3R calcium release state',
      passed:
        Number.isFinite(membraneIp3Receptor.openProbability) &&
        Number.isFinite(membraneIp3Receptor.cytosolicCalciumDeltaMm),
      actual: JSON.stringify(membraneIp3Receptor),
    },
    {
      name: 'PMCA and NCX preserve transport stoichiometry',
      passed:
        membraneCalciumHomeostasis.pmcaCalciumExtrudedMolecules === membraneCalciumHomeostasis.pmcaCompletedCycles &&
        membraneCalciumHomeostasis.ncxCalciumExtrudedMolecules === membraneCalciumHomeostasis.ncxCompletedCycles &&
        membraneCalciumHomeostasis.ncxSodiumImportedMolecules === membraneCalciumHomeostasis.ncxCompletedCycles * 3,
      actual: JSON.stringify(membraneCalciumHomeostasis),
    },
    {
      name: 'Na+/K+ ATPase changes substrate concentrations and consumes ATP',
      passed:
        pumpAfter.intracellular.Na < pumpBefore.intracellular.Na &&
        pumpAfter.intracellular.K > pumpBefore.intracellular.K &&
        pumpAfter.atpUnits < pumpBefore.atpUnits,
      actual: JSON.stringify({
        intracellularBefore: pumpBefore.intracellular,
        intracellularAfter: pumpAfter.intracellular,
        atpBefore: pumpBefore.atpUnits,
        atpAfter: pumpAfter.atpUnits,
      }),
    },
  ];

  checks.push(...phase10Checks, ...phase11Checks);

  return {
    passed: checks.every((check) => check.passed),
    checks,
  };
}
