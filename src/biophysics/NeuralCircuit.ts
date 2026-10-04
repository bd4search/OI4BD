/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module 7, 9 & 10: NeuralCircuit — ক্লোজড-লুপ মাল্টি-কম্পার্টমেন্ট কর্টিক্যাল সার্কিট
 * 
 * মানব মস্তিষ্কের সম্পূর্ণ সেলুলার ইন্টিগ্রেশন:
 *   ১. মাল্টি-কম্পার্টমেন্ট ডেনড্রাইটিক ক্যাবল (DendriticArbor): সোমা, ব্যাসাল, এপিক্যাল ট্রাঙ্ক ও টাফট।
 *   ২. ব্যাক-প্রোপাগেটিং অ্যাকশন পটেনশিয়াল (bAP) ও মিলি-সেকেন্ড STDP (Bi & Poo 1998)।
 *   ৩. অ্যাক্সন ট্র‍্যাক্ট সল্টেটরি কন্ডাকশন (Nodes of Ranvier) ও কেমিক্যাল সিন্যাপ্স (২০nm ক্লেফট)।
 *   ৪. অ্যাস্ট্রোসাইটিক K⁺ বাফারিং ও ANLS ল্যাকটেট এনার্জি শাটল।
 *   ৫. মাইক্রোগ্লিয়াল প্রুনিং, CSF প্রেসার, রেট্রোগ্রেড সিগন্যালিং ও PNN মেমরি শিল্ড।
 *   ৬. গ্লিম্ফ্যাটিক বর্জ্য নিষ্কাশন ও PING ৪০ Hz গামা ব্রেন ওয়েভ অসিলেটর।
 */

import { CellMembrane, type MembraneState } from './CellMembrane';
import { SynapticJunction } from './SynapticJunction';
import { NMDAReceptor } from './NMDAReceptor';
import { PlasticityEngine } from './PlasticityEngine';
import { Astrocyte } from './Astrocyte';
import { Microglia } from './Microglia';
import { NeuromodulatorSystem, type NeuromodulatorLevels } from './NeuromodulatorSystem';
import { RetrogradeSignaling } from './RetrogradeSignaling';
import { PerineuronalNets } from './PerineuronalNets';
import { CerebrospinalFluid, type CSFState } from './CerebrospinalFluid';
import { AxonTract } from './AxonTract';
import { DendriticArbor, type ArborState } from './DendriticArbor';
import { GlymphaticEngine, type GlymphaticState } from './GlymphaticEngine';
import { NeuralOscillator, type OscillatorState } from './NeuralOscillator';
import { DendriticComputationEngine, type DendriticComputationState } from './DendriticComputationEngine';
import { AxonInitialSegmentEngine, type AxonInitialSegmentResult } from './AxonInitialSegmentEngine';
import { NeuronSubtypeEngine, type NeuronSubtype, type NeuronSubtypeProfile } from './NeuronSubtypeEngine';
import { Oligodendrocyte, type OligodendrocyteState } from './Oligodendrocyte';
import { GlialMetabolicInteractionEngine, type GlialMetabolicState } from './GlialMetabolicInteractionEngine';
import { ComplementSynapseSurveillance, type ComplementSynapseState } from './ComplementSynapseSurveillance';
import { EpendymalCellLayer, type EpendymalState } from './EpendymalCellLayer';
import { BloodBrainBarrier, type BBBState } from './BloodBrainBarrier';
import { ExtracellularMatrix, type ECMState } from './ExtracellularMatrix';
import { CellularEnergyIntegrationEngine, type CellularEnergyState } from './CellularEnergyIntegrationEngine';
import { CorticalMicrocircuitEngine, type CorticalMicrocircuitState } from './CorticalMicrocircuitEngine';
import { ThalamocorticalRelayEngine, type ThalamocorticalState } from './ThalamocorticalRelayEngine';
import { BrainStateControlEngine, type BrainStateControlState } from './BrainStateControlEngine';
import { MitochondrialQualityControlEngine, type MitochondrialQualityControlState } from './MitochondrialQualityControlEngine';
import { MetabolicFailureRecoveryEngine, type MetabolicFailureRecoveryState } from './MetabolicFailureRecoveryEngine';
import { BasalGangliaActionSelectionEngine, type BasalGangliaState } from './BasalGangliaActionSelectionEngine';
import { CerebellarMotorLearningEngine, type CerebellarMotorState } from './CerebellarMotorLearningEngine';
import { MotorSystemIntegrationEngine, type MotorSystemState } from './MotorSystemIntegrationEngine';
import { VisualSensoryProcessingEngine, type VisualSensoryState } from './VisualSensoryProcessingEngine';
import { AuditorySensoryProcessingEngine, type AuditorySensoryState } from './AuditorySensoryProcessingEngine';
import { SomatosensoryProcessingEngine, type SomatosensoryState } from './SomatosensoryProcessingEngine';
import { OlfactoryProcessingEngine, type OlfactoryState } from './OlfactoryProcessingEngine';
import { AmygdalaValenceSalienceEngine, type AmygdalaState } from './AmygdalaValenceSalienceEngine';
import { HypothalamicHomeostasisEngine, type HypothalamicHomeostasisState } from './HypothalamicHomeostasisEngine';

import { PrefrontalExecutiveControlEngine, type PrefrontalState } from './PrefrontalExecutiveControlEngine';
import { InteroceptiveSalienceNetworkEngine, type InteroceptiveState } from './InteroceptiveSalienceNetworkEngine';
import { BrainstemAutonomicIntegrationEngine, type BrainstemAutonomicState } from './BrainstemAutonomicIntegrationEngine';
import { DefaultModeCognitionEngine, type DefaultModeState } from './DefaultModeCognitionEngine';
import { CognitiveWorkspaceEngine, type CognitiveWorkspaceState } from './CognitiveWorkspaceEngine';
import { GlobalCognitiveIntegrationEngine, type GlobalCognitiveState } from './GlobalCognitiveIntegrationEngine';
import { LanguageSemanticProcessingEngine, type LanguageSemanticState } from './LanguageSemanticProcessingEngine';
import { SocialMentalizingEngine, type SocialMentalizingState } from './SocialMentalizingEngine';
import { GoalDecisionIntegrationEngine, type GoalDecisionState } from './GoalDecisionIntegrationEngine';
import { SpeechMotorControlEngine, type SpeechMotorState } from './SpeechMotorControlEngine';
import { ProceduralSkillLearningEngine, type ProceduralSkillState } from './ProceduralSkillLearningEngine';
import { PredictiveProcessingEngine, type PredictiveProcessingState } from './PredictiveProcessingEngine';
import { EpisodicMemoryDynamicsEngine, type EpisodicMemoryState } from './EpisodicMemoryDynamicsEngine';
import { SleepCircadianRegulationEngine, type SleepCircadianState } from './SleepCircadianRegulationEngine';
import { MemoryConsolidationReplayEngine, type MemoryConsolidationState } from './MemoryConsolidationReplayEngine';

export interface SynapticConnection {
  id: string;
  sourceId: string;
  targetId: string;
  type: 'Excitatory' | 'Inhibitory';
  targetCompartment: 'basal' | 'tuft';
  axon: AxonTract;
  synapse: SynapticJunction;
  nmda?: NMDAReceptor;
  plasticity?: PlasticityEngine;
  retrograde?: RetrogradeSignaling;
  pnn?: PerineuronalNets;
}

export interface CircuitState {
  timeMs: number;
  neuronVoltages: Record<string, number>;
  neuronAtpLevels: Record<string, number>;
  synapticWeights: Record<string, number>;
  dendriticStates: Record<string, ArborState>;
  lastStdpEvents: Record<string, { deltaTMs: number; event: 'LTP' | 'LTD' | 'Neutral' }>;
  extracellularKMm: number;
  neuromodulators: NeuromodulatorLevels;
  csf: CSFState;
  glymphatic: GlymphaticState;
  oscillator: OscillatorState;
  dendriticComputations: Record<string, DendriticComputationState>;
  axonInitialSegments: Record<string, AxonInitialSegmentResult>;
  neuronSubtypes: Record<string, NeuronSubtypeProfile>;
  oligodendrocytes: Record<string, OligodendrocyteState>;
  glialMetabolism: GlialMetabolicState;
  complementSurveillance: Record<string, ComplementSynapseState>;
  ependymal: EpendymalState;
  bloodBrainBarrier: BBBState;
  extracellularMatrix: ECMState;
  cellularEnergy: CellularEnergyState;
  corticalMicrocircuit: CorticalMicrocircuitState;
  thalamocortical: ThalamocorticalState;
  brainStateControl: BrainStateControlState;
  mitochondrialQualityControl: MitochondrialQualityControlState;
  metabolicFailureRecovery: MetabolicFailureRecoveryState;
  basalGanglia: BasalGangliaState;
  cerebellarMotor: CerebellarMotorState;
  motorSystem: MotorSystemState;
  visualSensory: VisualSensoryState;
  auditorySensory: AuditorySensoryState;
  somatosensory: SomatosensoryState;
  olfactory: OlfactoryState;
  amygdala: AmygdalaState;
  hypothalamicHomeostasis: HypothalamicHomeostasisState;
  prefrontalExecutive: PrefrontalState;
  interoceptiveSalience: InteroceptiveState;
  brainstemAutonomic: BrainstemAutonomicState;
  defaultMode: DefaultModeState;
  cognitiveWorkspace: CognitiveWorkspaceState;
  globalCognitive: GlobalCognitiveState;
  languageSemantic: LanguageSemanticState;
  socialMentalizing: SocialMentalizingState;
  goalDecision: GoalDecisionState;
  speechMotor: SpeechMotorState;
  proceduralSkill: ProceduralSkillState;
  predictiveProcessing: PredictiveProcessingState;
  episodicMemory: EpisodicMemoryState;
  sleepCircadian: SleepCircadianState;
  memoryConsolidation: MemoryConsolidationState;
}

export class NeuralCircuit {
  private neurons: Map<string, CellMembrane> = new Map();
  private arbors: Map<string, DendriticArbor> = new Map();
  private dendriticComputations: Map<string, DendriticComputationEngine> = new Map();
  private axonInitialSegments: Map<string, AxonInitialSegmentEngine> = new Map();
  private neuronSubtypes: Map<string, NeuronSubtypeEngine> = new Map();
  private oligodendrocytes: Map<string, Oligodendrocyte> = new Map();
  private glialMetabolism = new GlialMetabolicInteractionEngine();
  private complementSurveillance = new ComplementSynapseSurveillance();
  private ependymal = new EpendymalCellLayer();
  private bloodBrainBarrier = new BloodBrainBarrier();
  private extracellularMatrix = new ExtracellularMatrix();
  private cellularEnergy = new CellularEnergyIntegrationEngine();
  private corticalMicrocircuit = new CorticalMicrocircuitEngine();
  private thalamocortical = new ThalamocorticalRelayEngine();
  private brainStateControl = new BrainStateControlEngine();
  private mitochondrialQualityControl = new MitochondrialQualityControlEngine();
  private metabolicFailureRecovery = new MetabolicFailureRecoveryEngine();
  private basalGanglia = new BasalGangliaActionSelectionEngine();
  private cerebellarMotor = new CerebellarMotorLearningEngine();
  private motorSystem = new MotorSystemIntegrationEngine();
  private visualSensory = new VisualSensoryProcessingEngine();
  private auditorySensory = new AuditorySensoryProcessingEngine();
  private somatosensory = new SomatosensoryProcessingEngine();
  private olfactory = new OlfactoryProcessingEngine();
  private amygdala = new AmygdalaValenceSalienceEngine();
  private hypothalamicHomeostasis = new HypothalamicHomeostasisEngine();
  private prefrontalExecutive = new PrefrontalExecutiveControlEngine();
  private interoceptiveSalience = new InteroceptiveSalienceNetworkEngine();
  private brainstemAutonomic = new BrainstemAutonomicIntegrationEngine();
  private defaultMode = new DefaultModeCognitionEngine();
  private cognitiveWorkspace = new CognitiveWorkspaceEngine();
  private globalCognitive = new GlobalCognitiveIntegrationEngine();
  private languageSemantic = new LanguageSemanticProcessingEngine();
  private socialMentalizing = new SocialMentalizingEngine();
  private goalDecision = new GoalDecisionIntegrationEngine();
  private speechMotor = new SpeechMotorControlEngine();
  private proceduralSkill = new ProceduralSkillLearningEngine();
  private predictiveProcessing = new PredictiveProcessingEngine();
  private episodicMemory = new EpisodicMemoryDynamicsEngine();
  private sleepCircadian = new SleepCircadianRegulationEngine();
  private memoryConsolidation = new MemoryConsolidationReplayEngine();
  private connections: Map<string, SynapticConnection> = new Map();
  private astrocyte: Astrocyte;
  private microglia: Microglia;
  private neuromodulators: NeuromodulatorSystem;
  private csf: CerebrospinalFluid;
  private glymphatic: GlymphaticEngine;
  private oscillator: NeuralOscillator;
  private timeMs: number = 0;

  // স্পাইক ডিটেকশন ট্র্যাকার
  private previousVoltages: Map<string, number> = new Map();

  constructor() {
    this.astrocyte = new Astrocyte();
    this.microglia = new Microglia({ silenceThresholdMs: 150.0 });
    this.neuromodulators = new NeuromodulatorSystem();
    this.csf = new CerebrospinalFluid();
    this.glymphatic = new GlymphaticEngine();
    this.oscillator = new NeuralOscillator();
    this.cellularEnergy = new CellularEnergyIntegrationEngine();
    this.corticalMicrocircuit = new CorticalMicrocircuitEngine();
    this.thalamocortical = new ThalamocorticalRelayEngine();
    this.brainStateControl = new BrainStateControlEngine();
    this.mitochondrialQualityControl = new MitochondrialQualityControlEngine();
    this.metabolicFailureRecovery = new MetabolicFailureRecoveryEngine();
    this.basalGanglia = new BasalGangliaActionSelectionEngine();
    this.cerebellarMotor = new CerebellarMotorLearningEngine();
    this.motorSystem = new MotorSystemIntegrationEngine();
    this.visualSensory = new VisualSensoryProcessingEngine();
    this.auditorySensory = new AuditorySensoryProcessingEngine();
    this.somatosensory = new SomatosensoryProcessingEngine();
    this.olfactory = new OlfactoryProcessingEngine();
    this.amygdala = new AmygdalaValenceSalienceEngine();
    this.hypothalamicHomeostasis = new HypothalamicHomeostasisEngine();
    this.prefrontalExecutive = new PrefrontalExecutiveControlEngine();
    this.interoceptiveSalience = new InteroceptiveSalienceNetworkEngine();
    this.brainstemAutonomic = new BrainstemAutonomicIntegrationEngine();
    this.defaultMode = new DefaultModeCognitionEngine();
    this.cognitiveWorkspace = new CognitiveWorkspaceEngine();
    this.globalCognitive = new GlobalCognitiveIntegrationEngine();
    this.languageSemantic = new LanguageSemanticProcessingEngine();
    this.socialMentalizing = new SocialMentalizingEngine();
    this.goalDecision = new GoalDecisionIntegrationEngine();
    this.speechMotor = new SpeechMotorControlEngine();
    this.proceduralSkill = new ProceduralSkillLearningEngine();
    this.predictiveProcessing = new PredictiveProcessingEngine();
  }

  public addNeuron(id: string, isExcitatory: boolean = true, subtype?: NeuronSubtype): CellMembrane {
    const neuron = new CellMembrane({ activeChannelsEnabled: true });
    const resolvedSubtype = subtype ?? (isExcitatory ? 'Pyramidal' : 'PVInterneuron');
    const arbor = new DendriticArbor();
    this.neurons.set(id, neuron);
    this.arbors.set(id, arbor);
    this.dendriticComputations.set(id, new DendriticComputationEngine());
    this.axonInitialSegments.set(id, new AxonInitialSegmentEngine({
      baseThresholdMv: new NeuronSubtypeEngine(resolvedSubtype).getThresholdMv(),
    }));
    this.neuronSubtypes.set(id, new NeuronSubtypeEngine(resolvedSubtype));
    this.oligodendrocytes.set(id, new Oligodendrocyte());
    this.previousVoltages.set(id, -65.0);
    return neuron;
  }

  public connect(
    sourceId: string,
    targetId: string,
    type: 'Excitatory' | 'Inhibitory' = 'Excitatory',
    initialWeight: number = 0.5,
    targetCompartment: 'basal' | 'tuft' = 'basal'
  ): SynapticConnection {
    const id = `${sourceId}->${targetId}`;
    const axon = new AxonTract({
      numNodes: 3,
      internodesPerNode: 2,
      isMyelinated: true,
      axialResistanceMohm: 12.0,
    });
    const synapse = new SynapticJunction(type === 'Excitatory' ? 'Glutamate' : 'GABA');

    let nmda: NMDAReceptor | undefined;
    let plasticity: PlasticityEngine | undefined;
    let retrograde: RetrogradeSignaling | undefined;
    let pnn: PerineuronalNets | undefined;

    if (type === 'Excitatory') {
      nmda = new NMDAReceptor();
      plasticity = new PlasticityEngine({ initialWeight });
      retrograde = new RetrogradeSignaling();
      pnn = new PerineuronalNets();
    }

    const connection: SynapticConnection = {
      id,
      sourceId,
      targetId,
      type,
      targetCompartment,
      axon,
      synapse,
      nmda,
      plasticity,
      retrograde,
      pnn,
    };

    this.connections.set(id, connection);
    this.microglia.registerSynapse(id, this.timeMs);
    return connection;
  }

  public setSleepMode(isSleeping: boolean): void {
    this.glymphatic.setSleepState(isSleeping);
    this.oscillator.setMode(isSleeping ? 'slowWaveSleep' : 'active');
  }

  public step(dt: number, externalInjections: Map<string, number> = new Map()): CircuitState {
    const preVoltages = new Map<string, number>();

    // ১. বায়োকেমিক্যাল নিউরোমডুলেশন ও এক্সাইটাবিলিটি গেইন
    this.neuromodulators.step(dt);
    const plasticityMultiplier = this.neuromodulators.getPlasticityMultiplier();
    const excitabilityGain = this.neuromodulators.getExcitabilityGain();

    // ২. প্রতিটি নিউরনের পূর্ববর্তী ভোল্টেজ ক্যাপচার
    this.neurons.forEach((neuron, id) => {
      preVoltages.set(id, neuron.getState().membranePotentialMv);
    });

    // ৩. ক্লোজড-লুপ সিন্যাপ্টিক ও অ্যাক্সন সঞ্চালন
    const targetSynapticCurrents = new Map<string, number>();
    const lastStdpEvents: Record<string, { deltaTMs: number; event: 'LTP' | 'LTD' | 'Neutral' }> = {};
    let totalVesiclesReleased = 0;

    this.connections.forEach((conn) => {
      const isProtected = conn.pnn?.isProtectedFromPruning() ?? false;
      if (!isProtected && this.microglia.isSynapsePruned(conn.id)) return;

      const vSource = preVoltages.get(conn.sourceId) ?? -65.0;
      const targetNeuron = this.neurons.get(conn.targetId);
      const targetArbor = this.arbors.get(conn.targetId);
      const vTargetSoma = targetNeuron ? targetNeuron.getState().membranePotentialMv : -65.0;

      // প্রি-নিউরনের মাইটোকনড্রিয়াল এটিপি
      const sourceNeuron = this.neurons.get(conn.sourceId);
      const mito = sourceNeuron ? sourceNeuron.getMitochondria() : undefined;
      const atpPercentage = mito ? mito.getState().atpPercentage : 100.0;
      const atpMultiplier = Math.max(0.1, atpPercentage / 100.0);

      // (ক) অ্যাক্সন ট্র‍্যাক্ট ড্রাইভ ও সল্টেটরি কন্ডাকশন (Nodes of Ranvier)
      conn.axon.driveFromSomaVoltage(vSource);
      conn.axon.step(dt);
      const presynapticTerminalVm = conn.axon.getTerminalVoltage();

      // (খ) রেট্রোগ্রেড সিগন্যালিং মডুলেশন
      const retroFactor = conn.retrograde?.getPresynapticReleaseMultiplier() ?? 1.0;

      // (গ) অ্যাক্সন টার্মিনাল ভোল্টেজ ও এটিপি সাপেক্ষে সিন্যাপ্টিক ভেসিকল রিলিজ
      const synState = conn.synapse.step(
        presynapticTerminalVm,
        dt,
        atpMultiplier,
        0,
        conn.pnn?.getState().matrixDensity ?? 0.1,
      );
      totalVesiclesReleased += synState.releasedMolecules;

      // (ঘ) ভেসিকল নিঃসরণে এটিপি ব্যয়
      if (mito && synState.releasedMolecules > 0) {
        mito.consumeDirectAtp(synState.releasedMolecules * 0.015);
      }

      // (ঙ) গ্লুটামেট নির্গমনে অ্যাস্ট্রোসাইটের গ্লুটামেট শোষণ (GLT-1 Uptake)
      if (synState.cleftTransmitterMm > 0) {
        this.astrocyte.absorbSynapticGlutamate(synState.cleftTransmitterMm, dt);
      }

      if (vSource > 0) {
        this.microglia.recordSynapticActivity(conn.id, this.timeMs);
        this.astrocyte.accumulateExtracellularPotassium(0.04);
      }

      let weightMultiplier = 1.0;

      if (conn.type === 'Excitatory' && conn.nmda && conn.plasticity && conn.retrograde && conn.pnn) {
        const cleftGlu = synState.cleftTransmitterMm * retroFactor;

        // ডেনড্রাইটিক bAP আনব্লক ফ্যাক্টর: যদি সিন্যাপ্স এপিক্যাল টাফটে যুক্ত থাকে
        const tuftUnblock = targetArbor ? targetArbor.getNMDAUnblockFactor() : 1.0;
        const vEffective = conn.targetCompartment === 'tuft' && targetArbor
          ? targetArbor.getTuftVoltage()
          : vTargetSoma;

        const nmdaState = conn.nmda.step(vEffective, cleftGlu, dt);

        // রেট্রোগ্রেড মেসেঞ্জার তৈরি
        const targetCa = vEffective > 0 ? 5.0 : (vEffective > -30 ? 1.8 : 0.1);
        conn.retrograde.generateRetrogradeMessengers(vEffective, targetCa, dt);

        // PNN রেজিস্ট্যান্স ও bAP সমন্বিত ক্যালসিয়াম ইনফ্লাক্স
        const pnnResistance = conn.pnn.getPlasticityResistance();
        const effectiveCaCurrent = nmdaState.calciumCurrentNa * plasticityMultiplier * pnnResistance * (0.8 + 0.4 * tuftUnblock);

        conn.plasticity.step(effectiveCaCurrent, dt);
        weightMultiplier = conn.plasticity.getWeight();

        // PNN ম্যাট্রিক্স ঘনীভবন
        conn.pnn.updateMatrix(weightMultiplier, dt);

        const plastState = conn.plasticity.getState();
        lastStdpEvents[conn.id] = {
          deltaTMs: plastState.lastDeltaTMs,
          event: plastState.lastPlasticityEvent,
        };
      }

      const synapticCurrent = -synState.synapticCurrentNa * weightMultiplier * excitabilityGain;
      const currentSum = targetSynapticCurrents.get(conn.targetId) ?? 0;
      targetSynapticCurrents.set(conn.targetId, currentSum + synapticCurrent);
    });

    // ৪. প্রতিটি নিউরনে কারেন্ট প্রয়োগ, সোমা মেমব্রেন ও ডেনড্রাইটিক ক্যাবল আপডেট
    const neuronVoltages: Record<string, number> = {};
    const neuronAtpLevels: Record<string, number> = {};
    const dendriticStates: Record<string, ArborState> = {};
    const dendriticComputations: Record<string, DendriticComputationState> = {};
    const axonInitialSegments: Record<string, AxonInitialSegmentResult> = {};
    const neuronSubtypes: Record<string, NeuronSubtypeProfile> = {};
    const oligodendrocytes: Record<string, OligodendrocyteState> = {};
    const complementSurveillance: Record<string, ComplementSynapseState> = {};
    let totalSpikesThisStep = 0;

    this.neurons.forEach((neuron, id) => {
      const extInj = externalInjections.get(id) ?? 0;
      const synInj = targetSynapticCurrents.get(id) ?? 0;
      const totalInj = extInj + synInj;
      const arbor = this.arbors.get(id);
      const dendriticEngine = this.dendriticComputations.get(id);
      const subtypeEngine = this.neuronSubtypes.get(id);
      const bapFraction = arbor ? arbor.getState().bapIntensity : 0;
      const dendriticComputation = dendriticEngine?.step([
        { branch: 'basal', amplitudePa: Math.max(0, synInj * 1000), dtMs: dt, glutamateFraction: synInj > 0 ? 1 : 0, bAPFraction: bapFraction },
        { branch: 'tuft', amplitudePa: Math.max(0, extInj * 1000), dtMs: dt, glutamateFraction: extInj > 0 ? 1 : 0, bAPFraction: bapFraction },
      ]);
      if (dendriticComputation) dendriticComputations[id] = dendriticComputation;
      if (subtypeEngine) neuronSubtypes[id] = subtypeEngine.getProfile();
      const oligodendrocyte = this.oligodendrocytes.get(id);
      const dendriticNonlinearity = dendriticComputation?.nonlinearOutput ?? 0;
      const dendriticGain = subtypeEngine?.getDendriticGain(1) ?? 1;
      const effectiveInj = totalInj + dendriticNonlinearity * dendriticGain * 0.5;

      const vmBefore = preVoltages.get(id) ?? -65.0;
      neuron.injectCurrent(effectiveInj);
      neuron.step(dt);

      const vm = neuron.getState().membranePotentialMv;
      neuronVoltages[id] = vm;
      neuronAtpLevels[id] = neuron.getMitochondria().getState().atpPercentage;

      const ais = this.axonInitialSegments.get(id);
      const aisState = ais?.step(vm, dt, subtypeEngine?.getAxonalGain(excitabilityGain) ?? excitabilityGain);
      if (aisState) axonInitialSegments[id] = aisState;
      const apInitiated = aisState?.actionPotential ?? (vmBefore <= -15.0 && vm > 0);
      const oligoState = oligodendrocyte?.step(dt, apInitiated ? 1 : 0, neuron.getMitochondria().getState().atpPercentage / 100);
      if (oligoState) oligodendrocytes[id] = oligoState;
      if (apInitiated) {
        totalSpikesThisStep++;
        this.connections.forEach((conn) => {
          if (conn.sourceId === id) conn.axon.driveFromSomaVoltage(35.0);
        });
        this.connections.forEach((conn) => {
          if (conn.sourceId === id) conn.plasticity?.registerPreSpike(this.timeMs, plasticityMultiplier);
          if (conn.targetId === id) conn.plasticity?.registerPostSpike(this.timeMs, plasticityMultiplier);
        });
      }

      // ডেনড্রাইটিক ক্যাবল ও bAP পরিবহন সমাধান:
      if (arbor) {
        dendriticStates[id] = arbor.step(dt, vm, synInj * 0.4, extInj * 0.3);
      }

      this.previousVoltages.set(id, vm);
    });

    // ৫. গ্লিয়াল সাপোর্ট ও ANLS ল্যাকটেট এনার্জি শাটল
    this.astrocyte.bufferPotassium(dt);
    this.neurons.forEach((neuron) => {
      this.astrocyte.shuttleLactateToNeuron(neuron.getMitochondria(), dt);
    });
    const astroState = this.astrocyte.getState();
    this.connections.forEach((conn) => {
      const record = this.microglia.getTrackedSynapses().find((r) => r.id === conn.id);
      const age = record ? this.timeMs - record.lastActiveTimeMs : 0;
      const protection = conn.pnn?.isProtectedFromPruning() ? 1 : 0;
      complementSurveillance[conn.id] = this.complementSurveillance.update(conn.id, record?.totalTransmissions ? Math.min(1, record.totalTransmissions / 10) : 0, age, protection);
    });
    this.microglia.step(this.timeMs, dt);
    const avgAtp = this.neurons.size ? Array.from(this.neurons.values()).reduce((sum,n)=>sum+n.getMitochondria().getState().atpPercentage,0)/this.neurons.size : 100;
    const avgOligo = Object.values(oligodendrocytes).length ? Object.values(oligodendrocytes).reduce((sum,o)=>sum+o.axonalAtpSupport,0)/Object.values(oligodendrocytes).length : 0;
    const glialMetabolism = this.glialMetabolism.step({dtMs:dt,spikeRateHz:totalSpikesThisStep/Math.max(dt/1000,0.001),atpPercentage:avgAtp,astrocyteLactateSupport:astroState.totalLactateDelivered>0?1:0,oligodendrocyteSupport:avgOligo,glutamateMm:astroState.totalGlutamateAbsorbed,extracellularKMm:astroState.extracellularKMm});
    const ependymalState = this.ependymal.step(dt, this.glymphatic.getState().isSleeping ? 0.7 : 1, 0);
    const csfState = this.csf.step(totalSpikesThisStep * 0.01, dt);
    this.csf.replenishSink(dt);
    const ecmState = this.extracellularMatrix.step(dt, Math.min(1, totalSpikesThisStep / 10), 0);
    const bbbState = this.bloodBrainBarrier.step(dt, 0, Math.min(1, astroState.totalGlutamateAbsorbed / 100));

    // ৬. গ্লিম্ফ্যাটিক বর্জ্য সঞ্চয় ও নিষ্কাশন (মেটাবলিক ক্লোজড-লুপ)
    if (totalSpikesThisStep > 0 || totalVesiclesReleased > 0) {
      this.glymphatic.depositMetabolicWaste(totalSpikesThisStep * 0.08 + totalVesiclesReleased * 0.015);
    }
    this.glymphatic.coupleToCSF(csfState.csfFlowRateMlPerMin);
    this.glymphatic.setAquaporin4Polarization(Math.min(1, 0.6 + 0.4 * (astroState.totalLactateDelivered > 0 ? 1 : 0.8)));
    this.glymphatic.step(dt);
    const glymphaticState = this.glymphatic.getState();

    // ৭. Phase 28: cellular energy integration; per-neuron mitochondria remains authoritative.
    const avgAtpForEnergy = this.neurons.size ? Array.from(this.neurons.values()).reduce((sum,n)=>sum+n.getMitochondria().getState().atpPercentage,0)/this.neurons.size : 100;
    const energyState = this.cellularEnergy.step({
      dtMs: dt,
      spikeRateHz: totalSpikesThisStep / Math.max(dt / 1000, 0.001),
      synapticReleaseEvents: totalVesiclesReleased,
      calciumLoad: totalVesiclesReleased,
      atpPercentage: avgAtpForEnergy,
      lactateSupport: astroState.totalLactateDelivered > 0 ? 1 : 0,
    });

    // Phase 34–35: mitochondrial quality and reversible metabolic resilience.
    // Per-neuron Mitochondria remains the authoritative ATP ledger; these
    // engines integrate circuit-level quality/failure state only.
    const averageVm = this.neurons.size
      ? Array.from(this.neurons.values()).reduce((sum, neuron) => sum + neuron.getState().membranePotentialMv, 0) / this.neurons.size
      : -65;
    const membranePotentialFraction = Math.max(0, Math.min(1, (averageVm + 90) / 120));
    const mitochondrialQualityControl = this.mitochondrialQualityControl.step({
      dtMs: dt,
      atpPercentage: avgAtpForEnergy,
      membranePotentialFraction,
      rosFraction: energyState.stressFraction,
      metabolicDemand: energyState.metabolicDemand,
    });
    const metabolicFailureRecovery = this.metabolicFailureRecovery.step({
      dtMs: dt,
      atpPercentage: avgAtpForEnergy,
      oxygenAvailability: 1 - energyState.stressFraction * 0.6,
      glucoseAvailability: 1 - energyState.stressFraction * 0.35,
      calciumLoad: Math.min(1, totalVesiclesReleased / Math.max(1, this.neurons.size * 20)),
      mitochondrialCapacity: mitochondrialQualityControl.functionalCapacity,
    });

    // ৮. Phase 30: subtype-aware cortical E/I microcircuit state.
    let pyramidalActivity = 0, pvActivity = 0, sstActivity = 0, vipActivity = 0, subtypeCount = 0;
    this.neuronSubtypes.forEach((engine) => {
      const p = engine.getProfile();
      const v = neuronVoltages[Array.from(this.neuronSubtypes.entries()).find(([,e])=>e===engine)?.[0] ?? ''] ?? -65;
      const a = Math.max(0, Math.min(1, (v - p.baselineThresholdMv) / 80));
      if (p.subtype === 'Pyramidal') pyramidalActivity += a;
      else if (p.subtype === 'PVInterneuron') pvActivity += a;
      else if (p.subtype === 'SSTInterneuron') sstActivity += a;
      else if (p.subtype === 'VIPInterneuron') vipActivity += a;
      subtypeCount++;
    });
    const normalizer = Math.max(1, subtypeCount);
    const microcircuitState = this.corticalMicrocircuit.step({
      dtMs: dt,
      pyramidalActivity: pyramidalActivity / normalizer,
      pvActivity: pvActivity / normalizer,
      sstActivity: sstActivity / normalizer,
      vipActivity: vipActivity / normalizer,
      recurrentExcitation: Math.min(1, totalSpikesThisStep / Math.max(1, this.neurons.size)),
    });

    // ৯. ফিল্ড পটেনশিয়াল ও ৪০ Hz গামা অসিলেশন সমাধান
    const oscState = this.oscillator.step(dt, excitabilityGain);

    this.timeMs += dt;

    // ওজনের রেকর্ড
    const synapticWeights: Record<string, number> = {};
    this.connections.forEach((conn) => {
      synapticWeights[conn.id] = conn.plasticity ? conn.plasticity.getWeight() : 1.0;
    });

    const sleepFraction = this.glymphatic.getState().isSleeping ? 1 : 0;
    const neuromodLevels = this.neuromodulators.getLevels();
    const brainStateControl = this.brainStateControl.step({
      dtMs: dt,
      dopamineUm: neuromodLevels.dopamineUm,
      serotoninUm: neuromodLevels.serotoninUm,
      acetylcholineUm: neuromodLevels.acetylcholineUm,
      norepinephrineUm: neuromodLevels.norepinephrineUm,
      thetaPower: oscState.thetaPower,
      gammaPower: oscState.gammaPower,
      sleepFraction,
    });
    const thalamocortical = this.thalamocortical.step({
      dtMs: dt,
      sensoryDrive: Math.min(1, Math.max(0, externalInjections.size ? Array.from(externalInjections.values()).reduce((s,v)=>s+Math.max(0,v),0) / Math.max(1, externalInjections.size * 10) : 0)),
      corticothalamicFeedback: microcircuitState.netDrive,
      neuromodulatoryGain: brainStateControl.signalToNoiseGain,
      sleepFraction,
      membranePotentialMv: this.neurons.size ? Array.from(this.neurons.values()).reduce((s,n)=>s+n.getState().membranePotentialMv,0)/this.neurons.size : -65,
    });

    // Phase 40–42: sensory transduction/relay states feed the existing thalamocortical controller.
    const attentionGain = brainStateControl.attention;
    const visualSensory = this.visualSensory.step({dtMs:dt,luminance:0.7,contrast:0.6,motion:0.4,colorContrast:0.5,spatialDetail:0.7,corticalFeedback:microcircuitState.netDrive,attentionGain});
    const auditorySensory = this.auditorySensory.step({dtMs:dt,soundIntensity:0.5,frequency:0.5,temporalModulation:0.5,spatialCue:0.5,corticalFeedback:microcircuitState.netDrive,attentionGain});
    const somatosensory = this.somatosensory.step({dtMs:dt,touch:0.5,proprioception:0.4,temperature:0.3,nociceptiveDrive:0.05,bodyLocation:0.5,attentionGain});

    // Phase 43: olfactory bulb -> anterior olfactory/piriform association.
    const olfactory = this.olfactory.step({
      dtMs: dt,
      odorIntensity: 0.5,
      molecularComplexity: 0.55,
      concentration: 0.45,
      familiarity: 0.5,
      trigeminalComponent: 0.08,
      attentionGain,
    });

    // Phase 44: limbic valence/salience couples sensory novelty, hippocampal context,
    // and authoritative neuromodulator levels into amygdala output state.
    const amygdala = this.amygdala.step({
      dtMs: dt,
      sensorySalience: Math.min(1, (visualSensory.v1FeatureDrive + auditorySensory.auditoryCortexDrive + somatosensory.corticalS1Drive) / 3),
      threatCue: Math.max(somatosensory.thermalFeatureDrive, somatosensory.proprioceptiveFeatureDrive * 0.25),
      rewardCue: Math.min(1, brainStateControl.learningGate + Math.max(0, neuromodLevels.dopamineUm - 0.05)),
      uncertainty: olfactory.noveltyDrive,
      hippocampalContext: Math.min(1, microcircuitState.netDrive),
      olfactoryAssociation: olfactory.limbicAssociationDrive,
      dopamineUm: neuromodLevels.dopamineUm,
      norepinephrineUm: neuromodLevels.norepinephrineUm,
      serotoninUm: neuromodLevels.serotoninUm,
    });

    // Phase 45: hypothalamic homeostasis converts internal metabolic/thermal/osmotic
    // errors into bounded autonomic and endocrine control signals.
    const hypothalamicHomeostasis = this.hypothalamicHomeostasis.step({
      dtMs: dt,
      energyAvailability: energyState.supplyDemandBalance,
      glucoseAvailability: Math.max(0, 1 - energyState.stressFraction * 0.35),
      osmolarityFraction: Math.min(1, Math.max(0, this.astrocyte.getExtracellularKMm() / 12)),
      coreTemperatureFraction: 0.5,
      sleepFraction,
      stressDrive: Math.max(amygdala.autonomicDefenseDrive, energyState.stressFraction),
      arousal: brainStateControl.arousal,
    });

    // Phase 46: prefrontal executive control gates working-state maintenance and action competition.
    const prefrontalExecutive = this.prefrontalExecutive.step({
      dtMs: dt,
      sensoryEvidence: Math.min(1, (visualSensory.v1FeatureDrive + auditorySensory.auditoryCortexDrive + somatosensory.corticalS1Drive + olfactory.piriformAssociationDrive) / 4),
      workingMemoryLoad: Math.min(1, microcircuitState.recurrentAmplification),
      goalStrength: brainStateControl.learningGate,
      distractorLoad: Math.min(1, 1 - brainStateControl.signalToNoiseGain),
      actionCompetition: Math.min(1, microcircuitState.recurrentAmplification * 0.8),
      dopamineUm: neuromodLevels.dopamineUm,
      attentionGain: brainStateControl.attention,
    });

    // Phase 47: interoceptive insula/ACC salience network integrates internal-state error.
    const interoceptiveSalience = this.interoceptiveSalience.step({
      dtMs: dt,
      visceralSignal: hypothalamicHomeostasis.homeostaticError,
      cardiovascularSignal: Math.min(1, metabolicFailureRecovery.failureFraction + 0.15 * amygdala.salience),
      respiratorySignal: Math.min(1, energyState.stressFraction + 0.10 * brainStateControl.arousal),
      thermalSignal: hypothalamicHomeostasis.thermoregulationDrive,
      painSignal: somatosensory.thermalFeatureDrive,
      amygdalaSalience: amygdala.salience,
      hypothalamicError: hypothalamicHomeostasis.homeostaticError,
      attentionGain: brainStateControl.attention,
    });

    // Phase 48: brainstem visceral/autonomic integration closes the homeostatic loop.
    const brainstemAutonomic = this.brainstemAutonomic.step({
      dtMs: dt,
      hypothalamicAutonomicDrive: hypothalamicHomeostasis.autonomicOutput,
      interoceptiveDrive: interoceptiveSalience.autonomicAwareness,
      amygdalaDefenseDrive: amygdala.autonomicDefenseDrive,
      arousal: brainStateControl.arousal,
      sleepFraction,
      cardiovascularError: interoceptiveSalience.bodilyPredictionError,
      respiratoryError: energyState.stressFraction,
      gastrointestinalDrive: hypothalamicHomeostasis.hungerDrive * 0.6 + hypothalamicHomeostasis.thirstDrive * 0.4,
    });

    // Phase 49: default-mode/internal cognition integrates hippocampal context, recurrent cortex,
    // self-relevance and the balance between external sensory engagement and internal simulation.
    const defaultMode = this.defaultMode.step({
      dtMs: dt,
      hippocampalMemoryDrive: Math.min(1, microcircuitState.netDrive * 0.55 + this.corticalMicrocircuit.getState().recurrentAmplification * 0.45),
      recurrentCorticalDrive: microcircuitState.netDrive,
      sensoryLoad: Math.min(1, (visualSensory.v1FeatureDrive + auditorySensory.auditoryCortexDrive + somatosensory.corticalS1Drive + olfactory.piriformAssociationDrive) / 4),
      attentionExternal: brainStateControl.attention,
      selfRelevance: Math.min(1, prefrontalExecutive.goalRepresentation * 0.65 + interoceptiveSalience.autonomicAwareness * 0.35),
      memoryRetrieval: Math.min(1, microcircuitState.recurrentAmplification),
      prospectionDemand: Math.min(1, prefrontalExecutive.workingMemoryStability * 0.6 + brainStateControl.learningGate * 0.4),
      socialContext: Math.min(1, prefrontalExecutive.goalRepresentation * 0.35 + amygdala.salience * 0.25 + interoceptiveSalience.salienceDrive * 0.4),
      arousal: brainStateControl.arousal,
    });

    // Phase 50: attention selects among sensory, internal, salience and goal representations.
    const cognitiveWorkspace = this.cognitiveWorkspace.step({
      dtMs: dt,
      visualDrive: visualSensory.v1FeatureDrive,
      auditoryDrive: auditorySensory.auditoryCortexDrive,
      somatosensoryDrive: somatosensory.corticalS1Drive,
      olfactoryDrive: olfactory.piriformAssociationDrive,
      internalDrive: defaultMode.internalSimulation,
      salienceDrive: interoceptiveSalience.salienceDrive + amygdala.salience * 0.5,
      goalStrength: prefrontalExecutive.cognitiveControl,
      attentionGain: brainStateControl.attention,
      thalamicRelay: thalamocortical.tonicTransmission,
      arousal: brainStateControl.arousal,
      recurrentCorticalDrive: microcircuitState.netDrive,
    });

    // Phase 51: global access integrates recurrent amplification, thalamocortical gating,
    // memory, executive, interoceptive and motor states into a bounded cognitive-access state.
    const globalCognitive = this.globalCognitive.step({
      dtMs: dt,
      arousal: brainStateControl.arousal,
      attentionSelection: cognitiveWorkspace.attentionSelection,
      workspaceIgnition: cognitiveWorkspace.workspaceIgnition,
      broadcastAvailability: cognitiveWorkspace.broadcastAvailability,
      recurrentAmplification: cognitiveWorkspace.recurrentAmplification,
      thalamicRelay: thalamocortical.tonicTransmission,
      gammaPower: oscState.gammaPower,
      thetaPower: oscState.thetaPower,
      hippocampalMemoryDrive: defaultMode.medialTemporalMemoryCoupling,
      prefrontalControl: prefrontalExecutive.cognitiveControl,
      interoceptiveSalience: interoceptiveSalience.salienceDrive,
      motorSelection: 0,
      internalDrive: defaultMode.internalSimulation,
      externalDrive: cognitiveWorkspace.sensoryPriority,
    });

    // Phase 52: language/semantic processing consumes sensory, memory and workspace state.
    const languageSemantic = this.languageSemantic.step({
      dtMs: dt,
      auditoryDrive: auditorySensory.auditoryCortexDrive,
      visualOrthographicDrive: visualSensory.v1FeatureDrive,
      lexicalCue: cognitiveWorkspace.broadcastAvailability,
      memoryContext: defaultMode.medialTemporalMemoryCoupling,
      workspaceBroadcast: globalCognitive.globalBroadcast,
      attention: cognitiveWorkspace.attentionSelection,
      recurrentCortex: cognitiveWorkspace.recurrentAmplification,
      goalStrength: prefrontalExecutive.goalRepresentation,
    });

    // Phase 53: social mentalizing integrates internal cognition, language, salience and PFC control.
    const socialMentalizing = this.socialMentalizing.step({
      dtMs: dt,
      sensorySocialCue: Math.min(1, somatosensory.corticalS1Drive * 0.35 + visualSensory.v1FeatureDrive * 0.35 + auditorySensory.auditoryCortexDrive * 0.30),
      languageContext: languageSemantic.contextualMeaning,
      defaultModeDrive: defaultMode.internalSimulation,
      prefrontalControl: prefrontalExecutive.cognitiveControl,
      amygdalaSalience: amygdala.salience,
      attention: cognitiveWorkspace.attentionSelection,
      memoryContext: defaultMode.medialTemporalMemoryCoupling,
      selfRelevance: defaultMode.medialPrefrontalSelfModel,
      externalOutcome: cognitiveWorkspace.saliencePriority,
    });

    // Phase 37: basal-ganglia action selection from existing cortical/thalamic/DA state.
    const basalGanglia = this.basalGanglia.step({
      dtMs: dt,
      corticalDrive: Math.min(1, Math.max(0, microcircuitState.netDrive * (0.72 + 0.28 * prefrontalExecutive.cognitiveControl))),
      thalamicDrive: thalamocortical.tonicTransmission,
      dopamineUm: neuromodLevels.dopamineUm,
      competingActionLoad: Math.min(1, microcircuitState.recurrentAmplification * (0.75 - 0.20 * prefrontalExecutive.inhibitoryControl)),
    });

    // Phase 38: cerebellar prediction/error correction consumes motor context and sensory mismatch.
    const motorContext = Math.min(1, Math.max(0, microcircuitState.excitatoryDrive));
    const sensoryPrediction = Math.min(1, Math.max(0, thalamocortical.relayDrive));
    const sensoryFeedback = Math.min(1, Math.max(0, 1 - metabolicFailureRecovery.failureFraction));
    const cerebellarMotor = this.cerebellarMotor.step({
      dtMs: dt,
      motorContext,
      sensoryPrediction,
      sensoryFeedback,
      actionDrive: basalGanglia.actionSelection,
      learningRate: brainStateControl.learningGate * 0.12,
    });

    // Phase 39: final motor-command integration; neuronal/axon dynamics remain authoritative.
    const motorSystem = this.motorSystem.step({
      dtMs: dt,
      corticalMotorDrive: microcircuitState.excitatoryDrive,
      thalamicRelay: thalamocortical.tonicTransmission,
      basalGanglia,
      cerebellum: cerebellarMotor,
      arousalGain: brainStateControl.arousal,
    });

    // Phase 54: goal/value/conflict integration consumes the completed action-selection and motor states.
    const goalDecision = this.goalDecision.step({
      dtMs: dt,
      workspaceBroadcast: globalCognitive.globalBroadcast,
      goalStrength: prefrontalExecutive.goalRepresentation,
      dopamine: neuromodLevels.dopamineUm,
      amygdalaSalience: amygdala.salience,
      interoceptiveUrgency: interoceptiveSalience.actionUrgency,
      pfcControl: prefrontalExecutive.cognitiveControl,
      basalGangliaSelection: basalGanglia.actionSelection,
      motorReadiness: motorSystem.motorCommand,
      socialContext: socialMentalizing.socialDecisionContext,
    });

    // Phase 55: speech motor control closes language planning with auditory/somatosensory feedback and cerebellar correction.
    const speechMotor = this.speechMotor.step({
      dtMs: dt,
      semanticActivation: languageSemantic.semanticActivation,
      articulationPlanning: languageSemantic.articulationPlanning,
      auditoryDrive: auditorySensory.auditoryCortexDrive,
      somatosensoryDrive: somatosensory.corticalS1Drive,
      motorReadiness: motorSystem.motorCommand,
      cerebellarCorrection: cerebellarMotor.motorCorrection,
      attention: cognitiveWorkspace.attentionSelection,
      predictionGain: Math.min(1, globalCognitive.globalBroadcast + globalCognitive.consciousAccess * 0.5),
    });

    // Phase 56: procedural skill acquisition combines repetition, dopamine/reward learning and motor-error learning.
    const proceduralSkill = this.proceduralSkill.step({
      dtMs: dt,
      repetition: Math.min(1, motorSystem.motorCommand * 0.6 + speechMotor.articulationDrive * 0.4),
      rewardPredictionError: goalDecision.rewardValue - goalDecision.threatCost,
      dopamineUm: neuromodLevels.dopamineUm,
      cerebellarPredictionError: cerebellarMotor.predictionError,
      motorExecutionConfidence: motorSystem.executionConfidence,
      basalGangliaSelection: basalGanglia.actionSelection,
      corticalDrive: microcircuitState.excitatoryDrive,
      hippocampalContext: defaultMode.medialTemporalMemoryCoupling,
      attention: cognitiveWorkspace.attentionSelection,
    });

    // Phase 57: distributed predictive state links sensory, interoceptive, social, language and motor errors.
    const predictiveProcessing = this.predictiveProcessing.step({
      dtMs: dt,
      sensoryEvidence: Math.min(1, (visualSensory.v1FeatureDrive + auditorySensory.auditoryCortexDrive + somatosensory.corticalS1Drive + olfactory.piriformAssociationDrive) / 4),
      interoceptiveState: interoceptiveSalience.salienceDrive,
      socialContext: socialMentalizing.socialDecisionContext,
      languageState: languageSemantic.contextualMeaning,
      motorCommand: motorSystem.motorCommand,
      recurrentCortex: microcircuitState.netDrive,
      attention: cognitiveWorkspace.attentionSelection,
      amygdalaSalience: amygdala.salience,
      globalBroadcast: globalCognitive.globalBroadcast,
    });

    // Phase 58: episodic dynamics binds sensory context, hippocampal-like drive, cortical context and prediction error.
    const episodicMemory = this.episodicMemory.step({
      dtMs: dt,
      sensoryContext: Math.min(1, (visualSensory.v1FeatureDrive + auditorySensory.auditoryCortexDrive + somatosensory.corticalS1Drive + olfactory.piriformAssociationDrive) / 4),
      hippocampalDrive: defaultMode.medialTemporalMemoryCoupling,
      corticalContext: microcircuitState.recurrentAmplification,
      attention: cognitiveWorkspace.attentionSelection,
      goalRelevance: prefrontalExecutive.goalRepresentation,
      predictionError: predictiveProcessing.globalPredictionError,
      memoryTrace: defaultMode.medialTemporalMemoryCoupling,
    });

    // Phase 59: sleep/circadian regulation uses homeostatic load, arousal and light-like drive.
    const sleepCircadian = this.sleepCircadian.step({
      dtMs: dt,
      lightDrive: Math.min(1, cognitiveWorkspace.sensoryPriority),
      activityLoad: Math.min(1, microcircuitState.netDrive),
      arousal: brainStateControl.arousal,
      attention: brainStateControl.attention,
      metabolicStress: energyState.stressFraction,
      sleepInitiationBias: Math.min(1, 1 - brainStateControl.arousal + hypothalamicHomeostasis.homeostaticError * 0.25),
    });

    // Phase 60: replay/consolidation couples sleep rhythms to hippocampal-cortical memory transfer.
    const memoryConsolidation = this.memoryConsolidation.step({
      dtMs: dt,
      sleepState: sleepCircadian.sleepState,
      slowWaveActivity: sleepCircadian.slowWaveActivity,
      spindleDrive: sleepCircadian.spindleDrive,
      hippocampalDrive: defaultMode.medialTemporalMemoryCoupling,
      corticalContext: microcircuitState.recurrentAmplification,
      episodicStrength: episodicMemory.episodicStrength,
      memoryTrace: defaultMode.medialTemporalMemoryCoupling,
      plasticityGate: brainStateControl.learningGate,
      neuromodulatorySupport: Math.min(1, (neuromodLevels.dopamineUm + neuromodLevels.serotoninUm + neuromodLevels.norepinephrineUm) / 3),
    });

    return {
      timeMs: this.timeMs,
      neuronVoltages,
      neuronAtpLevels,
      synapticWeights,
      dendriticStates,
      lastStdpEvents,
      extracellularKMm: this.astrocyte.getExtracellularKMm(),
      neuromodulators: this.neuromodulators.getLevels(),
      csf: csfState,
      glymphatic: glymphaticState,
      oscillator: oscState,
      dendriticComputations,
      axonInitialSegments,
      neuronSubtypes,
      oligodendrocytes,
      glialMetabolism,
      complementSurveillance,
      ependymal: ependymalState,
      bloodBrainBarrier: bbbState,
      extracellularMatrix: ecmState,
      cellularEnergy: energyState,
      corticalMicrocircuit: microcircuitState,
      thalamocortical,
      brainStateControl,
      mitochondrialQualityControl,
      metabolicFailureRecovery,
      basalGanglia,
      cerebellarMotor,
      motorSystem,
      visualSensory,
      auditorySensory,
      somatosensory,
      olfactory,
      amygdala,
      hypothalamicHomeostasis,
      prefrontalExecutive,
      interoceptiveSalience,
      brainstemAutonomic,
      defaultMode,
      cognitiveWorkspace,
      globalCognitive,
      languageSemantic,
      socialMentalizing,
      goalDecision,
      speechMotor,
      proceduralSkill,
      predictiveProcessing,
      episodicMemory,
      sleepCircadian,
      memoryConsolidation,
    };
  }

  public getNeuron(id: string): CellMembrane | undefined {
    return this.neurons.get(id);
  }

  public getArbor(id: string): DendriticArbor | undefined {
    return this.arbors.get(id);
  }

  public getDendriticComputation(id: string): DendriticComputationEngine | undefined {
    return this.dendriticComputations.get(id);
  }

  public getAxonInitialSegment(id: string): AxonInitialSegmentEngine | undefined {
    return this.axonInitialSegments.get(id);
  }

  public getNeuronSubtype(id: string): NeuronSubtypeEngine | undefined {
    return this.neuronSubtypes.get(id);
  }

  public getConnection(id: string): SynapticConnection | undefined {
    return this.connections.get(id);
  }

  public getAstrocyte(): Astrocyte {
    return this.astrocyte;
  }

  public getMicroglia(): Microglia {
    return this.microglia;
  }

  public getNeuromodulatorSystem(): NeuromodulatorSystem {
    return this.neuromodulators;
  }

  public getCSF(): CerebrospinalFluid {
    return this.csf;
  }

  public getGlymphatic(): GlymphaticEngine {
    return this.glymphatic;
  }

  public getOscillator(): NeuralOscillator {
    return this.oscillator;
  }

  public getOligodendrocyte(id: string): Oligodendrocyte | undefined { return this.oligodendrocytes.get(id); }
  public getGlialMetabolism(): GlialMetabolicInteractionEngine { return this.glialMetabolism; }
  public getComplementSurveillance(): ComplementSynapseSurveillance { return this.complementSurveillance; }
  public getEpendymal(): EpendymalCellLayer { return this.ependymal; }
  public getBloodBrainBarrier(): BloodBrainBarrier { return this.bloodBrainBarrier; }
  public getExtracellularMatrix(): ExtracellularMatrix { return this.extracellularMatrix; }
  public getCellularEnergy(): CellularEnergyIntegrationEngine { return this.cellularEnergy; }
  public getCorticalMicrocircuit(): CorticalMicrocircuitEngine { return this.corticalMicrocircuit; }
  public getThalamocorticalRelay(): ThalamocorticalRelayEngine { return this.thalamocortical; }
  public getBrainStateControl(): BrainStateControlEngine { return this.brainStateControl; }
  public getMitochondrialQualityControl(): MitochondrialQualityControlEngine { return this.mitochondrialQualityControl; }
  public getMetabolicFailureRecovery(): MetabolicFailureRecoveryEngine { return this.metabolicFailureRecovery; }
  public getBasalGanglia(): BasalGangliaActionSelectionEngine { return this.basalGanglia; }
  public getCerebellarMotor(): CerebellarMotorLearningEngine { return this.cerebellarMotor; }
  public getMotorSystem(): MotorSystemIntegrationEngine { return this.motorSystem; }
  public getVisualSensory(): VisualSensoryProcessingEngine { return this.visualSensory; }
  public getAuditorySensory(): AuditorySensoryProcessingEngine { return this.auditorySensory; }
  public getSomatosensory(): SomatosensoryProcessingEngine { return this.somatosensory; }
  public getOlfactory(): OlfactoryProcessingEngine { return this.olfactory; }
  public getAmygdala(): AmygdalaValenceSalienceEngine { return this.amygdala; }
  public getHypothalamicHomeostasis(): HypothalamicHomeostasisEngine { return this.hypothalamicHomeostasis; }
  public getPrefrontalExecutive(): PrefrontalExecutiveControlEngine { return this.prefrontalExecutive; }
  public getInteroceptiveSalience(): InteroceptiveSalienceNetworkEngine { return this.interoceptiveSalience; }
  public getBrainstemAutonomic(): BrainstemAutonomicIntegrationEngine { return this.brainstemAutonomic; }
  public getDefaultMode(): DefaultModeCognitionEngine { return this.defaultMode; }
  public getCognitiveWorkspace(): CognitiveWorkspaceEngine { return this.cognitiveWorkspace; }
  public getGlobalCognitive(): GlobalCognitiveIntegrationEngine { return this.globalCognitive; }
  public getLanguageSemantic(): LanguageSemanticProcessingEngine { return this.languageSemantic; }
  public getSocialMentalizing(): SocialMentalizingEngine { return this.socialMentalizing; }
  public getGoalDecision(): GoalDecisionIntegrationEngine { return this.goalDecision; }
  public getSpeechMotor(): SpeechMotorControlEngine { return this.speechMotor; }
  public getProceduralSkill(): ProceduralSkillLearningEngine { return this.proceduralSkill; }
  public getPredictiveProcessing(): PredictiveProcessingEngine { return this.predictiveProcessing; }
  public getEpisodicMemory(): EpisodicMemoryDynamicsEngine { return this.episodicMemory; }
  public getSleepCircadian(): SleepCircadianRegulationEngine { return this.sleepCircadian; }
  public getMemoryConsolidation(): MemoryConsolidationReplayEngine { return this.memoryConsolidation; }

  public reset(): void {
    this.timeMs = 0;
    this.neurons.forEach((n) => n.reset());
    this.arbors.forEach((a) => a.reset());
    this.dendriticComputations.forEach((d) => d.reset());
    this.axonInitialSegments.forEach((a) => a.reset());
    this.neuronSubtypes.forEach((s) => s.reset());
    this.oligodendrocytes.forEach((o) => o.reset());
    this.glialMetabolism.reset();
    this.complementSurveillance.reset();
    this.ependymal.reset();
    this.bloodBrainBarrier.reset();
    this.extracellularMatrix.reset();
    this.cellularEnergy.reset();
    this.corticalMicrocircuit.reset();
    this.thalamocortical.reset();
    this.brainStateControl.reset();
    this.mitochondrialQualityControl.reset();
    this.metabolicFailureRecovery.reset();
    this.basalGanglia.reset();
    this.cerebellarMotor.reset();
    this.motorSystem.reset();
    this.visualSensory.reset();
    this.auditorySensory.reset();
    this.somatosensory.reset();
    this.olfactory.reset();
    this.amygdala.reset();
    this.hypothalamicHomeostasis.reset();
    this.prefrontalExecutive.reset();
    this.interoceptiveSalience.reset();
    this.brainstemAutonomic.reset();
    this.defaultMode.reset();
    this.cognitiveWorkspace.reset();
    this.globalCognitive.reset();
    this.languageSemantic.reset();
    this.socialMentalizing.reset();
    this.goalDecision.reset();
    this.speechMotor.reset();
    this.proceduralSkill.reset();
    this.predictiveProcessing.reset();
    this.episodicMemory.reset();
    this.sleepCircadian.reset();
    this.memoryConsolidation.reset();
    this.previousVoltages.clear();
    this.connections.forEach((c) => {
      c.axon.reset();
      c.synapse.reset();
      c.nmda?.reset();
      c.plasticity?.reset();
      c.retrograde?.reset();
      c.pnn?.reset();
    });
    this.astrocyte.reset();
    this.microglia.reset();
    this.neuromodulators.reset();
    this.csf.reset();
    this.glymphatic.reset();
    this.oscillator.reset();
  }
}
