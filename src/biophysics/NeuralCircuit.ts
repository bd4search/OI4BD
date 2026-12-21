/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module 7, 9 & 10: NeuralCircuit — ক্লোজড-লুপ মাল্টি-কম্পার্টমেন্ট কর্টিক্যাল সার্কিট
 * 
 * সীমিত computational circuit-এর উপাদান; সম্পূর্ণ মানব মস্তিষ্ক নয়:
 *   ১. মাল্টি-কম্পার্টমেন্ট ডেনড্রাইটিক ক্যাবল (DendriticArbor): সোমা, ব্যাসাল, এপিক্যাল ট্রাঙ্ক ও টাফট।
 *   ২. ব্যাক-প্রোপাগেটিং অ্যাকশন পটেনশিয়াল (bAP) ও মিলি-সেকেন্ড STDP (Bi & Poo 1998)।
 *   ৩. অ্যাক্সন ট্র‍্যাক্ট সল্টেটরি কন্ডাকশন (Nodes of Ranvier) ও কেমিক্যাল সিন্যাপ্স (২০nm ক্লেফট)।
 *   ৪. অ্যাস্ট্রোসাইটিক K⁺ বাফারিং ও ANLS ল্যাকটেট এনার্জি শাটল।
 *   ৫. মাইক্রোগ্লিয়াল প্রুনিং, CSF প্রেসার, রেট্রোগ্রেড সিগন্যালিং ও PNN মেমরি শিল্ড।
 *   ৬. গ্লিম্ফ্যাটিক বর্জ্য নিষ্কাশন ও PING ৪০ Hz গামা ব্রেন ওয়েভ অসিলেটর।
 */

import { CellMembrane, type MembraneState, type MembraneConfig } from './CellMembrane';
import {checkpointTree,compatibleConfig} from './checkpointValidation';
import {electricalCurrents,type ElectricalEdge} from './ElectricalCoupling';
import { CellularRespiration, type MetabolicDelivery, type CellularRespirationState } from './CellularRespiration';
import { SynapticJunction, type SynapseConfig } from './SynapticJunction';
import { NMDAReceptor } from './NMDAReceptor';
import { PlasticityEngine } from './PlasticityEngine';
import { Astrocyte } from './Astrocyte';
import { Microglia } from './Microglia';
import { NeuromodulatorSystem, type NeuromodulatorLevels } from './NeuromodulatorSystem';
import { RetrogradeSignaling } from './RetrogradeSignaling';
import { PerineuronalNets } from './PerineuronalNets';
import { CerebrospinalFluid, type CSFState } from './CerebrospinalFluid';
import { AxonTract, type AxonTractConfig } from './AxonTract';
import { CORTICAL_GEOMETRY_PROFILE } from './CorticalAxonGeometry';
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
import {chemicalContactIdentity} from './ChemicalContactIdentity';
import {readSensoryAfferents} from './SensoryAfferents';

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
  /** Explicit normalized multiplier; omitted legacy connections retain 1. */
  inhibitoryWeight?: number;
}

export interface CircuitState {
  electricalCoupling?:{scope:'last-circuit-substep';dtMs:number;injectedCurrentsNa:Record<string,number>;netCurrentNa:number};
  timeMs: number;
  neuronVoltages: Record<string, number>;
  neuronAtpLevels: Record<string, number>;
  neuronMetabolism: Record<string, CellularRespirationState>;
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
  private metabolicDelivery: MetabolicDelivery = { oxygenFraction: 1, glucoseFraction: 1, oxidativeCapacity: 1 };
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
  private electricalConnections:ElectricalEdge[]=[];
  /** Short-lived postsynaptic current trace for physiologic temporal summation. */
  private synapticCurrentTraces: Map<string, number> = new Map();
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

  public addNeuron(id: string, isExcitatory: boolean = true, subtype?: NeuronSubtype, membrane?: Partial<MembraneConfig>): CellMembrane {
    const neuron = new CellMembrane({ activeChannelsEnabled: true, ...membrane });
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
    this.previousVoltages.set(id, neuron.getState().membranePotential);
    return neuron;
  }

  public connect(
    sourceId: string,
    targetId: string,
    type: 'Excitatory' | 'Inhibitory' = 'Excitatory',
    initialWeight: number = 0.5,
    targetCompartment: 'basal' | 'tuft' = 'basal',
    synapseConfig?: Partial<SynapseConfig>,
    axonConfig?: Partial<AxonTractConfig>,
    inhibitoryWeight: number = 1,
    contactId?:string
  ): SynapticConnection {
    if (!Number.isFinite(inhibitoryWeight) || inhibitoryWeight < 0 || inhibitoryWeight > 10) throw new Error('Invalid inhibitory weight');
    const id=chemicalContactIdentity(sourceId,targetId,contactId);
    if(!this.neurons.has(sourceId)||!this.neurons.has(targetId)||this.connections.has(id))throw new Error('Unresolved or duplicate chemical contact');
    const axon = new AxonTract({
      ...CORTICAL_GEOMETRY_PROFILE,
      numNodes: 3,
      internodesPerNode: 2,
      isMyelinated: true,
      ...axonConfig,
    });
    const synapse = new SynapticJunction(
      type === 'Excitatory' ? 'Glutamate' : 'GABA',
      synapseConfig,
    );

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
      inhibitoryWeight,
    };

    this.connections.set(id, connection);
    this.microglia.registerSynapse(id, this.timeMs);
    return connection;
  }

  public setSleepMode(isSleeping: boolean): void {
    this.glymphatic.setSleepState(isSleeping);
    this.oscillator.setMode(isSleeping ? 'slowWaveSleep' : 'active');
  }

  public setMetabolicDelivery(delivery: MetabolicDelivery): void {
    CellularRespiration.validateDelivery(delivery);
    this.metabolicDelivery = { ...delivery };
  }

  public connectElectrical(cellA:string,cellB:string,conductanceUs:number):void {
    if(!this.neurons.has(cellA)||!this.neurons.has(cellB)||cellA===cellB||!Number.isFinite(conductanceUs)||conductanceUs<0||conductanceUs>10||
      this.electricalConnections.some(e=>(e.cellA===cellA&&e.cellB===cellB)||(e.cellA===cellB&&e.cellB===cellA)))throw new Error('Invalid or duplicate electrical edge');
    this.electricalConnections.push({cellA,cellB,conductanceUs});
  }

  public validateStepBudget(dt:number):{count:number;h:number} {
    if (!Number.isFinite(dt) || dt <= 0 || dt > 100) throw new Error('Circuit frame dt must be in (0, 100] ms');
    const incident=new Map<string,number>();
    for(const e of this.electricalConnections)for(const id of [e.cellA,e.cellB])incident.set(id,(incident.get(id)??0)+e.conductanceUs);
    let fastest=0;
    for(const [id,g] of incident)fastest=Math.max(fastest,g/this.neurons.get(id)!.getState().capacitance);
    // Explicit electrical coupling: bound each node's incident h*g/C by 0.25.
    const hMax=fastest>0?Math.min(.1,.25/fastest):.1,count=Math.ceil(dt/hMax);
    if(!Number.isSafeInteger(count)||count>100000)throw new Error('Electrical solver step budget exceeded');
    return {count,h:dt/count};
  }

  public step(dt: number, externalInjections: Map<string, number> = new Map()): CircuitState {
    readSensoryAfferents(externalInjections); // validate typed ports before advancing owners
    // Keep legacy multi-ms controller frames, but integrate the coupled circuit
    // at <=0.1 ms. Call the private kernel, not subclass-dispatched this.step().
    const {count,h}=this.validateStepBudget(dt);
    let state!: CircuitState;
    for (let i = 0; i < count; i++) state = this.stepInterval(h, externalInjections);
    return state;
  }

  private stepInterval(dt: number, externalInjections: Map<string, number>): CircuitState {
    const preVoltages = new Map<string, number>();

    // ১. বায়োকেমিক্যাল নিউরোমডুলেশন ও এক্সাইটাবিলিটি গেইন
    this.neuromodulators.step(dt);
    const plasticityMultiplier = this.neuromodulators.getPlasticityMultiplier();
    const excitabilityGain = this.neuromodulators.getExcitabilityGain();

    // ২. প্রতিটি নিউরনের পূর্ববর্তী ভোল্টেজ ক্যাপচার
    this.neurons.forEach((neuron, id) => {
      preVoltages.set(id, neuron.getState().membranePotentialMv);
    });
    const electricalInjections=electricalCurrents(preVoltages,this.electricalConnections);

    // ৩. ক্লোজড-লুপ সিন্যাপ্টিক ও অ্যাক্সন সঞ্চালন
    const targetSynapticCurrents = new Map<string, number>();
    const targetChlorideCurrents = new Map<string,number>();
    const basalSynapticCurrents = new Map<string, number>();
    const tuftSynapticCurrents = new Map<string, number>();
    const sourceAxialCurrents = new Map<string, number>();
    const lastStdpEvents: Record<string, { deltaTMs: number; event: 'LTP' | 'LTD' | 'Neutral' }> = {};
    let totalVesiclesReleased = 0;
    // Current excitatory-cleft concentration statistic, NOT accumulated uptake.
    // Equal-contact mean is a regulatory proxy, not a tissue-volume mass pool.
    let currentGlutamateMm = 0, glutamateContacts = 0;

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
      // Reciprocal lagged coupling: the soma pays exactly the boundary charge
      // transferred into the axon during this interval. This is not a fully
      // simultaneous soma/cable voltage solve; check timestep convergence.
      sourceAxialCurrents.set(conn.sourceId, (sourceAxialCurrents.get(conn.sourceId) ?? 0) -
        conn.axon.getLastSomaTransferChargePc() / dt);
      const presynapticTerminalVm = conn.axon.getTerminalVoltage();

      // (খ) রেট্রোগ্রেড সিগন্যালিং মডুলেশন
      const retroFactor = conn.retrograde?.getPresynapticReleaseMultiplier() ?? 1.0;

      // (গ) অ্যাক্সন টার্মিনাল ভোল্টেজ ও এটিপি সাপেক্ষে সিন্যাপ্টিক ভেসিকল রিলিজ
      const chlorideReversal=conn.type==='Inhibitory'
        ?this.neurons.get(conn.targetId)?.getSynapticChlorideReversal():undefined;
      const chlorideTarget=chlorideReversal===undefined?undefined:
        {voltageMv:preVoltages.get(conn.targetId)??-65,reversalMv:chlorideReversal};
      const synState = conn.synapse.step(
        presynapticTerminalVm,
        dt,
        atpMultiplier,
        0,
        conn.pnn?.getState().matrixDensity ?? 0.1,
        chlorideTarget,
      );
      totalVesiclesReleased += synState.releasedMolecules;

      // (ঘ) ভেসিকল নিঃসরণে এটিপি ব্যয়
      if (mito && synState.releasedMolecules > 0) {
        mito.consumeDirectAtp(synState.releasedMolecules * 0.015);
      }

      // (ঙ) গ্লুটামেট নির্গমনে অ্যাস্ট্রোসাইটের গ্লুটামেট শোষণ (GLT-1 Uptake)
      if (conn.type === 'Excitatory') {
        currentGlutamateMm += synState.cleftTransmitterMm;
        glutamateContacts++;
      }
      if (conn.type === 'Excitatory' && synState.cleftTransmitterMm > 0) {
        this.astrocyte.absorbSynapticGlutamate(synState.cleftTransmitterMm, dt);
      }

      if (vSource > 0) {
        this.microglia.recordSynapticActivity(conn.id, this.timeMs);
        this.astrocyte.accumulateExtracellularPotassium(0.04);
      }

      let weightMultiplier = conn.type === 'Inhibitory' ? (conn.inhibitoryWeight ?? 1) : 1;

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

      const rawSynapticCurrent = -synState.synapticCurrentNa * weightMultiplier * excitabilityGain;
      // A chemical EPSC does not disappear completely after one 0.1 ms integration step.
      // Preserve a short trace so temporally adjacent receptor openings can summate at the
      // postsynaptic soma; this is especially important for learned recurrent associations.
      const previousTrace = this.synapticCurrentTraces.get(conn.id) ?? 0;
      const synapticCurrent = conn.type === 'Excitatory'
        ? rawSynapticCurrent * 0.65 + previousTrace * 0.35
        : rawSynapticCurrent;
      if (conn.type === 'Excitatory') this.synapticCurrentTraces.set(conn.id, synapticCurrent);
      if(chlorideTarget&&synState.receptorType==='GABA-A'&&synapticCurrent!==0)
        targetChlorideCurrents.set(conn.targetId,(targetChlorideCurrents.get(conn.targetId)??0)-synapticCurrent);
      const currentSum = targetSynapticCurrents.get(conn.targetId) ?? 0;
      targetSynapticCurrents.set(conn.targetId, currentSum + synapticCurrent);
      const branch=conn.targetCompartment==='tuft'?tuftSynapticCurrents:basalSynapticCurrents;
      branch.set(conn.targetId,(branch.get(conn.targetId)??0)+synapticCurrent);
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
      const basalInj=basalSynapticCurrents.get(id)??0,tuftInj=tuftSynapticCurrents.get(id)??0;
      const totalInj = extInj + synInj + (sourceAxialCurrents.get(id) ?? 0)+(electricalInjections.get(id)??0);
      const arbor = this.arbors.get(id);
      const dendriticEngine = this.dendriticComputations.get(id);
      const subtypeEngine = this.neuronSubtypes.get(id);
      const bapFraction = arbor ? arbor.getState().bapIntensity : 0;
      const dendriticComputation = dendriticEngine?.step([
        { branch: 'basal', amplitudePa: Math.max(0, basalInj * 1000), dtMs: dt, glutamateFraction: basalInj > 0 ? 1 : 0, bAPFraction: bapFraction },
        { branch: 'tuft', amplitudePa: Math.max(0, tuftInj * 1000), dtMs: dt, glutamateFraction: tuftInj > 0 ? 1 : 0, bAPFraction: bapFraction },
      ]);
      if (dendriticComputation) dendriticComputations[id] = dendriticComputation;
      if (subtypeEngine) neuronSubtypes[id] = subtypeEngine.getProfile();
      const oligodendrocyte = this.oligodendrocytes.get(id);
      const dendriticNonlinearity = dendriticComputation?.nonlinearOutput ?? 0;
      const dendriticGain = subtypeEngine?.getDendriticGain(1) ?? 1;
      // A declared pure RC control must not acquire an unconfigured active
      // dendritic current. Explicit external/synaptic/electrical inputs remain.
      const effectiveInj = totalInj + (neuron.isPassiveTestbench()?0:dendriticNonlinearity * dendriticGain * 0.5);

      const vmBefore = preVoltages.get(id) ?? -65.0;
      neuron.injectCurrent(effectiveInj);
      neuron.step(dt);
      const chlorideCurrent=targetChlorideCurrents.get(id);
      if(chlorideCurrent!==undefined)neuron.getCellularSubstrate().applyCurrentFlux('Cl',chlorideCurrent,dt,-1);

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
          if (conn.sourceId === id) conn.plasticity?.registerPreSpike(this.timeMs, plasticityMultiplier);
          if (conn.targetId === id) conn.plasticity?.registerPostSpike(this.timeMs, plasticityMultiplier);
        });
      }

      // ডেনড্রাইটিক ক্যাবল ও bAP পরিবহন সমাধান:
      if (arbor) {
        // Actual chemical contact location, nA -> pA. A direct soma injection
        // is not relabelled as an apical synapse. Soma integration remains the
        // existing reduced lumped model, not a morphology-resolved cable solver.
        // Use the interval's start voltage, not a just-computed future spike.
        dendriticStates[id] = arbor.step(dt, vmBefore, basalInj * 1000, tuftInj * 1000);
      }

      this.previousVoltages.set(id, vm);
    });

    // ৫. গ্লিয়াল সাপোর্ট ও ANLS ল্যাকটেট এনার্জি শাটল
    this.astrocyte.bufferPotassium(dt);
    this.astrocyte.supplyGlucose(dt, this.metabolicDelivery.glucoseFraction);
    const recipients = [...this.neurons.values()].filter(n => n.getMitochondria().getState().atpPercentage < 80);
    const fairShare = recipients.length ? this.astrocyte.getState().lactatePoolMolecules / recipients.length : 0;
    let intervalLactateDelivered = 0;
    recipients.forEach(neuron => { intervalLactateDelivered += this.astrocyte.shuttleLactateToNeuron(neuron.getMitochondria(), dt, fairShare); });
    // Actual accepted transfer per ms, normalized to this model's 50 molecules/ms
    // shuttle capacity per eligible recipient. No lifetime latch or free ATP.
    const lactateSupport = recipients.length ? Math.min(1, intervalLactateDelivered / (dt * 50 * recipients.length)) : 0;
    currentGlutamateMm = glutamateContacts ? currentGlutamateMm / glutamateContacts : 0;
    const neuronMetabolism: Record<string, CellularRespirationState> = {};
    this.neurons.forEach((neuron, id) => {
      neuron.getMitochondria().advanceMetabolism(dt, this.metabolicDelivery);
      neuronAtpLevels[id] = neuron.getMitochondria().getState().atpPercentage;
      neuronMetabolism[id] = neuron.getMitochondria().getMetabolicState();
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
    const glialMetabolism = this.glialMetabolism.step({dtMs:dt,spikeRateHz:totalSpikesThisStep/Math.max(dt/1000,0.001),atpPercentage:avgAtp,astrocyteLactateSupport:lactateSupport,oligodendrocyteSupport:avgOligo,glutamateMm:currentGlutamateMm,extracellularKMm:astroState.extracellularKMm});
    const ependymalState = this.ependymal.step(dt, this.glymphatic.getState().isSleeping ? 0.7 : 1, 0);
    const csfState = this.csf.step(totalSpikesThisStep * 0.01, dt);
    this.csf.replenishSink(dt);
    const ecmState = this.extracellularMatrix.step(dt, Math.min(1, totalSpikesThisStep / 10), 0);
    const bbbState = this.bloodBrainBarrier.step(dt, 0, Math.min(1, currentGlutamateMm / 100));

    // ৬. গ্লিম্ফ্যাটিক বর্জ্য সঞ্চয় ও নিষ্কাশন (মেটাবলিক ক্লোজড-লুপ)
    if (totalSpikesThisStep > 0 || totalVesiclesReleased > 0) {
      this.glymphatic.depositMetabolicWaste(totalSpikesThisStep * 0.08 + totalVesiclesReleased * 0.015);
    }
    this.glymphatic.coupleToCSF(csfState.csfFlowRateMlPerMin);
    this.glymphatic.setAquaporin4Polarization(0.92 + 0.08 * lactateSupport);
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
      lactateSupport,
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
      synapticWeights[conn.id] = conn.plasticity ? conn.plasticity.getWeight() : (conn.inhibitoryWeight ?? 1);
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
    const afferents=readSensoryAfferents(externalInjections);
    // No fabricated stimulus in the three typed input paths. Internal cortical
    // feedback is still an explicit separate top-down input, not peripheral data.
    const visualSensory = this.visualSensory.step({dtMs:dt,luminance:afferents.visual,contrast:afferents.visual,motion:0,colorContrast:0,spatialDetail:0,corticalFeedback:microcircuitState.netDrive,attentionGain});
    const auditorySensory = this.auditorySensory.step({dtMs:dt,soundIntensity:afferents.auditory,frequency:.5,temporalModulation:afferents.auditory,spatialCue:0,corticalFeedback:microcircuitState.netDrive,attentionGain});
    const somatosensory = this.somatosensory.step({dtMs:dt,touch:afferents.somatic,proprioception:0,temperature:0,nociceptiveDrive:0,bodyLocation:.5,attentionGain});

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
      ...(this.electricalConnections.length?{electricalCoupling:{scope:'last-circuit-substep' as const,dtMs:dt,
        injectedCurrentsNa:Object.fromEntries(electricalInjections),netCurrentNa:[...electricalInjections.values()].reduce((a,b)=>a+b,0)}}:{}),
      neuronVoltages,
      neuronAtpLevels,
      neuronMetabolism,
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

  /** Actual owner clocks, not reconstructed from the latest report. */
  public getOwnedClockReadout(): {circuitTimeMs:number; membraneTimesMs:Record<string,number>} {
    return {circuitTimeMs:this.timeMs,membraneTimesMs:Object.fromEntries(
      [...this.neurons].map(([id,cell])=>[id,cell.getState().timeMs]))};
  }

  public getNeuron(id: string): CellMembrane | undefined {
    return this.neurons.get(id);
  }

  /** Enumerate actual base AND inherited own fields. This is a read-only
   * inventory, not reflective serialization or a completeness score. */
  public getRecoveryOwnerManifest(){
    const api=(value:unknown)=>{
      const o=value!==null&&typeof value==='object'?value as Record<string,unknown>:{};
      return {export:typeof o.exportCheckpoint==='function',validate:typeof o.validateCheckpoint==='function',
        import:typeof o.importCheckpoint==='function'};
    };
    const coverage:Record<string,string>={neurons:'membrane-owners',arbors:'propagation-owners',
      connections:'partial-junction-and-axon-owners',astrocyte:'membrane-owners',oscillator:'oscillator-owner',
      visualSensory:'sensory-regions',auditorySensory:'sensory-regions',somatosensory:'sensory-regions',
      previousVoltages:'runtime-boundary',synapticCurrentTraces:'runtime-boundary',metabolicDelivery:'runtime-boundary',
      dendriticComputations:'local-regulator-owners',axonInitialSegments:'local-regulator-owners',oligodendrocytes:'local-regulator-owners',
      glialMetabolism:'local-regulator-owners',microglia:'local-regulator-owners',complementSurveillance:'local-regulator-owners',
      csf:'fluid-support-owners',glymphatic:'fluid-support-owners',neuromodulators:'fluid-support-owners',
      corticalMicrocircuit:'fluid-support-owners',thalamocortical:'fluid-support-owners',brainStateControl:'fluid-support-owners',
      bloodBrainBarrier:'fluid-support-owners',ependymal:'fluid-support-owners',extracellularMatrix:'fluid-support-owners',
      cellularEnergy:'energy-regulator-owners',mitochondrialQualityControl:'energy-regulator-owners',
      metabolicFailureRecovery:'energy-regulator-owners',neuronSubtypes:'energy-subtype-binding-only',
      neurovascular:'metabolic-routing-owners',oxygenGlucose:'metabolic-routing-owners',metabolicStress:'metabolic-routing-owners',
      neuronPopulationEngine:'cellular-population-owners',astrocytes:'cellular-population-owners',
      oligodendrocytePopulationEngine:'cellular-population-owners',microgliaPopulationEngine:'cellular-population-owners',
      integration:'cellular-population-owners',
      episodicMemory:'memory-regulator-owners',sleepCircadian:'memory-regulator-owners',memoryConsolidation:'memory-regulator-owners',
      timeMs:'anchor-only',electricalConnections:'topology-validation-only'};
    const fields=Object.entries(this).map(([id,value])=>({id,
      kind:value instanceof Map?'map':Array.isArray(value)?'array':value===null?'null':typeof value,
      implementation:value!==null&&typeof value==='object'?value.constructor.name:typeof value,
      checkpointApi:api(value),coverage:coverage[id]??'not-in-selected-bundle',
      entries:value instanceof Map?[...value].map(([key,owner])=>({id:String(key),
        implementation:owner!==null&&typeof owner==='object'?owner.constructor.name:typeof owner,checkpointApi:api(owner)})):[],
    })).sort((a,b)=>a.id.localeCompare(b.id));
    return {schema:'oi.circuit-owner-inventory.v1' as const,scope:'actual-base-and-inherited-fields-with-map-entry-api-inventory' as const,
      fields,uncoveredFieldIds:fields.filter(f=>f.coverage==='not-in-selected-bundle'||f.coverage.startsWith('partial-')).map(f=>f.id),
      nestedChildClosureAudited:false as const,wholeCircuitContinuation:false as const,methodPresenceIsRecoveryProof:false as const};
  }

  /** Selected controller-bound numerical history. The circuit clock is an
   * anchor only: this API never moves it or hydrates omitted regional owners. */
  public exportRuntimeBoundaryCheckpoint(){
    return {schema:'oi.circuit-runtime-boundary.v1' as const,scope:'same-anchor-traces-voltage-history-and-delivery-only' as const,
      wholeCircuitContinuation:false as const,timeMs:this.timeMs,
      topology:{neurons:[...this.neurons.keys()],connections:[...this.connections].map(([id,c])=>({id,
        sourceId:c.sourceId,targetId:c.targetId,type:c.type,targetCompartment:c.targetCompartment})),
        electricalConnections:this.electricalConnections.map(e=>({...e}))},
      metabolicDelivery:{oxygenFraction:this.metabolicDelivery.oxygenFraction,glucoseFraction:this.metabolicDelivery.glucoseFraction,
        oxidativeCapacity:this.metabolicDelivery.oxidativeCapacity},previousVoltages:[...this.previousVoltages].map(([id,v])=>[id,v] as [string,number]),
      synapticCurrentTraces:[...this.synapticCurrentTraces].map(([id,v])=>[id,v] as [string,number])};
  }
  public validateRuntimeBoundaryCheckpoint(input:unknown):ReturnType<NeuralCircuit['exportRuntimeBoundaryCheckpoint']>{
    const raw=input as ReturnType<NeuralCircuit['exportRuntimeBoundaryCheckpoint']>,template=this.exportRuntimeBoundaryCheckpoint();
    if(!raw||!Array.isArray(raw.synapticCurrentTraces))throw new Error('Invalid circuit history checkpoint');
    const seen=new Set<string>();
    template.synapticCurrentTraces=raw.synapticCurrentTraces.map(pair=>{
      if(!Array.isArray(pair)||pair.length!==2||typeof pair[0]!=='string'||!Number.isFinite(pair[1])||
        seen.has(pair[0])||this.connections.get(pair[0])?.type!=='Excitatory')throw new Error('Invalid synaptic trace owner');
      seen.add(pair[0]);return [pair[0],pair[1]];
    });
    const cp=checkpointTree(input,template);compatibleConfig(cp.topology,template.topology);
    CellularRespiration.validateDelivery(cp.metabolicDelivery);
    if(cp.wholeCircuitContinuation!==false||cp.timeMs<0||Math.abs(cp.timeMs-this.timeMs)>1e-6)
      throw new Error('Circuit boundary requires an existing matching clock anchor');
    return cp;
  }
  public importRuntimeBoundaryCheckpoint(input:unknown):void{
    const cp=this.validateRuntimeBoundaryCheckpoint(input);
    this.metabolicDelivery=cp.metabolicDelivery;this.previousVoltages=new Map(cp.previousVoltages);
    this.synapticCurrentTraces=new Map(cp.synapticCurrentTraces);
  }
  public exportSensoryRegionCheckpoint(){return {schema:'oi.circuit-sensory-regions.v1' as const,
    scope:'visual-auditory-somatosensory-population-owners-only' as const,wholeCircuitContinuation:false as const,
    visual:this.visualSensory.exportCheckpoint(),auditory:this.auditorySensory.exportCheckpoint(),
    somatosensory:this.somatosensory.exportCheckpoint()};}
  public validateSensoryRegionCheckpoint(input:unknown):ReturnType<NeuralCircuit['exportSensoryRegionCheckpoint']>{
    const raw=input as ReturnType<NeuralCircuit['exportSensoryRegionCheckpoint']>;
    if(!raw||raw.wholeCircuitContinuation!==false)throw new Error('Invalid sensory region checkpoint');
    const template={...this.exportSensoryRegionCheckpoint(),visual:this.visualSensory.validateCheckpoint(raw.visual),
      auditory:this.auditorySensory.validateCheckpoint(raw.auditory),somatosensory:this.somatosensory.validateCheckpoint(raw.somatosensory)};
    return checkpointTree(raw,template);
  }
  public importSensoryRegionCheckpoint(input:unknown):void{
    const cp=this.validateSensoryRegionCheckpoint(input);
    this.visualSensory.importCheckpoint(cp.visual);this.auditorySensory.importCheckpoint(cp.auditory);
    this.somatosensory.importCheckpoint(cp.somatosensory);
  }

  /** Actual cell-local regulators and selected glial ledgers, not all glia or
   * inherited regional engines. The circuit clock remains an existing anchor. */
  public exportMemoryRegulatorCheckpoint(){return {schema:'oi.circuit-memory-regulators.v1' as const,
    scope:'same-anchor-episodic-sleep-and-consolidation-owners-only' as const,wholeCircuitContinuation:false as const,
    anchorTimeMs:this.timeMs,episodic:this.episodicMemory.exportCheckpoint(),sleep:this.sleepCircadian.exportCheckpoint(),
    consolidation:this.memoryConsolidation.exportCheckpoint()};}
  public validateMemoryRegulatorCheckpoint(input:unknown):ReturnType<NeuralCircuit['exportMemoryRegulatorCheckpoint']>{
    const raw=input as ReturnType<NeuralCircuit['exportMemoryRegulatorCheckpoint']>;
    if(!raw||raw.wholeCircuitContinuation!==false||!Number.isFinite(raw.anchorTimeMs)||raw.anchorTimeMs<0||
      Math.abs(raw.anchorTimeMs-this.timeMs)>1e-6)throw new Error('Invalid memory regulator anchor/scope');
    return checkpointTree(raw,{...this.exportMemoryRegulatorCheckpoint(),episodic:this.episodicMemory.validateCheckpoint(raw.episodic),
      sleep:this.sleepCircadian.validateCheckpoint(raw.sleep),consolidation:this.memoryConsolidation.validateCheckpoint(raw.consolidation)});
  }
  public importMemoryRegulatorCheckpoint(input:unknown):void{
    const cp=this.validateMemoryRegulatorCheckpoint(input);
    this.episodicMemory.importCheckpoint(cp.episodic);this.sleepCircadian.importCheckpoint(cp.sleep);
    this.memoryConsolidation.importCheckpoint(cp.consolidation);
  }

  public exportEnergyRegulatorCheckpoint(){return {schema:'oi.circuit-energy-regulators.v1' as const,
    scope:'same-anchor-energy-quality-failure-owners-not-atp-stocks' as const,wholeCircuitContinuation:false as const,
    anchorTimeMs:this.timeMs,subtypes:[...this.neuronSubtypes].map(([id,o])=>({id,profile:o.getProfile()})),
    energy:this.cellularEnergy.exportCheckpoint(),quality:this.mitochondrialQualityControl.exportCheckpoint(),
    failure:this.metabolicFailureRecovery.exportCheckpoint()};}
  public validateEnergyRegulatorCheckpoint(input:unknown):ReturnType<NeuralCircuit['exportEnergyRegulatorCheckpoint']>{
    const raw=input as ReturnType<NeuralCircuit['exportEnergyRegulatorCheckpoint']>;
    if(!raw||raw.wholeCircuitContinuation!==false||!Number.isFinite(raw.anchorTimeMs)||raw.anchorTimeMs<0||
      Math.abs(raw.anchorTimeMs-this.timeMs)>1e-6)throw new Error('Invalid energy regulator anchor/scope');
    const template=this.exportEnergyRegulatorCheckpoint();compatibleConfig(raw.subtypes,template.subtypes);
    return checkpointTree(raw,{...template,energy:this.cellularEnergy.validateCheckpoint(raw.energy),
      quality:this.mitochondrialQualityControl.validateCheckpoint(raw.quality),failure:this.metabolicFailureRecovery.validateCheckpoint(raw.failure)});
  }
  public importEnergyRegulatorCheckpoint(input:unknown):void{
    const cp=this.validateEnergyRegulatorCheckpoint(input);
    this.cellularEnergy.importCheckpoint(cp.energy);this.mitochondrialQualityControl.importCheckpoint(cp.quality);
    this.metabolicFailureRecovery.importCheckpoint(cp.failure);
  }

  public exportFluidSupportCheckpoint(){return {schema:'oi.circuit-fluid-support.v1' as const,
    scope:'same-anchor-selected-fluid-barrier-modulator-and-regional-control-owners' as const,wholeCircuitContinuation:false as const,
    anchorTimeMs:this.timeMs,csf:this.csf.exportCheckpoint(),glymphatic:this.glymphatic.exportCheckpoint(),
    neuromodulators:this.neuromodulators.exportCheckpoint(),bbb:this.bloodBrainBarrier.exportCheckpoint(),
    ependymal:this.ependymal.exportCheckpoint(),ecm:this.extracellularMatrix.exportCheckpoint(),
    microcircuit:this.corticalMicrocircuit.exportCheckpoint(),thalamocortical:this.thalamocortical.exportCheckpoint(),
    brainState:this.brainStateControl.exportCheckpoint()};}
  public validateFluidSupportCheckpoint(input:unknown):ReturnType<NeuralCircuit['exportFluidSupportCheckpoint']>{
    const raw=input as ReturnType<NeuralCircuit['exportFluidSupportCheckpoint']>;
    if(!raw||raw.wholeCircuitContinuation!==false||!Number.isFinite(raw.anchorTimeMs)||
      Math.abs(raw.anchorTimeMs-this.timeMs)>1e-6||raw.anchorTimeMs<0)throw new Error('Invalid fluid support anchor');
    const template={...this.exportFluidSupportCheckpoint(),csf:this.csf.validateCheckpoint(raw.csf),
      glymphatic:this.glymphatic.validateCheckpoint(raw.glymphatic),
      neuromodulators:this.neuromodulators.validateCheckpoint(raw.neuromodulators),
      bbb:this.bloodBrainBarrier.validateCheckpoint(raw.bbb),ependymal:this.ependymal.validateCheckpoint(raw.ependymal),
      ecm:this.extracellularMatrix.validateCheckpoint(raw.ecm),microcircuit:this.corticalMicrocircuit.validateCheckpoint(raw.microcircuit),
      thalamocortical:this.thalamocortical.validateCheckpoint(raw.thalamocortical),brainState:this.brainStateControl.validateCheckpoint(raw.brainState)};
    return checkpointTree(raw,template);
  }
  public importFluidSupportCheckpoint(input:unknown):void{
    const cp=this.validateFluidSupportCheckpoint(input);
    this.csf.importCheckpoint(cp.csf);this.glymphatic.importCheckpoint(cp.glymphatic);
    this.neuromodulators.importCheckpoint(cp.neuromodulators);this.bloodBrainBarrier.importCheckpoint(cp.bbb);
    this.ependymal.importCheckpoint(cp.ependymal);this.extracellularMatrix.importCheckpoint(cp.ecm);
    this.corticalMicrocircuit.importCheckpoint(cp.microcircuit);this.thalamocortical.importCheckpoint(cp.thalamocortical);
    this.brainStateControl.importCheckpoint(cp.brainState);
  }

  public exportLocalRegulatorCheckpoint(){return {schema:'oi.circuit-local-regulators.v1' as const,
    scope:'same-anchor-dendritic-ais-myelin-and-selected-glial-owners' as const,wholeCircuitContinuation:false as const,anchorTimeMs:this.timeMs,
    dendriticComputations:[...this.dendriticComputations].map(([id,o])=>({id,checkpoint:o.exportCheckpoint()})),
    axonInitialSegments:[...this.axonInitialSegments].map(([id,o])=>({id,checkpoint:o.exportCheckpoint()})),
    oligodendrocytes:[...this.oligodendrocytes].map(([id,o])=>({id,checkpoint:o.exportCheckpoint()})),
    glialMetabolism:this.glialMetabolism.exportCheckpoint(),microglia:this.microglia.exportCheckpoint(),
    complement:this.complementSurveillance.exportCheckpoint()};}
  public validateLocalRegulatorCheckpoint(input:unknown):ReturnType<NeuralCircuit['exportLocalRegulatorCheckpoint']>{
    const raw=input as ReturnType<NeuralCircuit['exportLocalRegulatorCheckpoint']>;
    if(!raw||raw.wholeCircuitContinuation!==false||!Number.isFinite(raw.anchorTimeMs)||raw.anchorTimeMs<0||
      Math.abs(raw.anchorTimeMs-this.timeMs)>1e-6)throw new Error('Invalid local regulator checkpoint anchor/scope');
    const validateMap=<T>(value:unknown,owners:ReadonlyMap<string,{validateCheckpoint(input:unknown):T}>)=>{
      if(!Array.isArray(value)||value.length!==owners.size)throw new Error('Invalid local regulator owner count');
      return [...owners].map(([id,owner],i)=>{
        const row=value[i];if(!row||row.id!==id)throw new Error('Invalid local regulator owner identity/order');
        return {id,checkpoint:owner.validateCheckpoint(row.checkpoint)};
      });
    };
    const template={...this.exportLocalRegulatorCheckpoint(),
      dendriticComputations:validateMap(raw.dendriticComputations,this.dendriticComputations),
      axonInitialSegments:validateMap(raw.axonInitialSegments,this.axonInitialSegments),
      oligodendrocytes:validateMap(raw.oligodendrocytes,this.oligodendrocytes),
      glialMetabolism:this.glialMetabolism.validateCheckpoint(raw.glialMetabolism),
      microglia:this.microglia.validateCheckpoint(raw.microglia),complement:this.complementSurveillance.validateCheckpoint(raw.complement)};
    const cp=checkpointTree(raw,template);
    if(cp.microglia.trackedSynapses.length!==this.connections.size||cp.microglia.trackedSynapses.some(row=>
      !this.connections.has(row.id)||row.lastActiveTimeMs>this.timeMs+1e-6)||
      cp.complement.records.some(row=>!this.connections.has(row.id)))throw new Error('Unresolved or future glial synapse ledger');
    return cp;
  }
  public importLocalRegulatorCheckpoint(input:unknown):void{
    const cp=this.validateLocalRegulatorCheckpoint(input);
    cp.dendriticComputations.forEach(row=>this.dendriticComputations.get(row.id)!.importCheckpoint(row.checkpoint));
    cp.axonInitialSegments.forEach(row=>this.axonInitialSegments.get(row.id)!.importCheckpoint(row.checkpoint));
    cp.oligodendrocytes.forEach(row=>this.oligodendrocytes.get(row.id)!.importCheckpoint(row.checkpoint));
    this.glialMetabolism.importCheckpoint(cp.glialMetabolism);this.microglia.importCheckpoint(cp.microglia);
    this.complementSurveillance.importCheckpoint(cp.complement);
  }

  /** Cortical neuron energy/fuel only: not membrane gates, glia, synapses or circuit time. */
  public exportMetabolicCheckpoint() {
    return { schema: 'oi.circuit-metabolism.v1' as const,
      scope: 'neuron-energy-and-fuel-only' as const,
      neurons: [...this.neurons].map(([id, neuron]) => ({ id, checkpoint: neuron.getMitochondria().exportCheckpoint() })) };
  }

  /** Chemical edge junctions/spines and their outer plasticity owners, not regional/controller state. */
  public exportSynapticCheckpoint(){
    return {schema:'oi.circuit-junctions.v1' as const,scope:'chemical-edge-junction-and-plasticity-owners-only' as const,
      wholeCircuitContinuation:false as const,
      connections:[...this.connections].map(([id,c])=>({id,sourceId:c.sourceId,targetId:c.targetId,
        type:c.type,targetCompartment:c.targetCompartment,inhibitoryWeight:c.inhibitoryWeight??1,checkpoint:c.synapse.exportCheckpoint(),
        nmda:c.nmda?[c.nmda.exportCheckpoint()]:[],plasticity:c.plasticity?[c.plasticity.exportCheckpoint()]:[],
        retrograde:c.retrograde?[c.retrograde.exportCheckpoint()]:[],pnn:c.pnn?[c.pnn.exportCheckpoint()]:[]}))};
  }
  public validateSynapticCheckpoint(input:unknown):ReturnType<NeuralCircuit['exportSynapticCheckpoint']>{
    const cp=input as ReturnType<NeuralCircuit['exportSynapticCheckpoint']>,template=this.exportSynapticCheckpoint();
    if(!cp||Object.keys(cp).sort().join()!==Object.keys(template).sort().join()||
      cp.schema!==template.schema||cp.scope!==template.scope||cp.wholeCircuitContinuation!==false||
      !Array.isArray(cp.connections)||cp.connections.length!==template.connections.length)
      throw new Error('Invalid circuit junction checkpoint');
    const connections=cp.connections.map((entry,i)=>{
      const expected=template.connections[i];
      if(!entry||Object.keys(entry).sort().join()!==Object.keys(expected).sort().join())throw new Error('Invalid junction ownership');
      compatibleConfig({id:entry.id,sourceId:entry.sourceId,targetId:entry.targetId,type:entry.type,targetCompartment:entry.targetCompartment,inhibitoryWeight:entry.inhibitoryWeight},
        {id:expected.id,sourceId:expected.sourceId,targetId:expected.targetId,type:expected.type,targetCompartment:expected.targetCompartment,inhibitoryWeight:expected.inhibitoryWeight});
      for(const key of ['nmda','plasticity','retrograde','pnn'] as const)
        if(!Array.isArray(entry[key])||entry[key].length!==expected[key].length)throw new Error('Invalid edge accessory ownership');
      const c=this.connections.get(entry.id)!;
      return {...expected,checkpoint:c.synapse.validateCheckpoint(entry.checkpoint),
        nmda:c.nmda?[c.nmda.validateCheckpoint(entry.nmda[0])]:[],
        plasticity:c.plasticity?[c.plasticity.validateCheckpoint(entry.plasticity[0])]:[],
        retrograde:c.retrograde?[c.retrograde.validateCheckpoint(entry.retrograde[0])]:[],
        pnn:c.pnn?[c.pnn.validateCheckpoint(entry.pnn[0])]:[]};
    });
    return {...template,connections};
  }
  public importSynapticCheckpoint(input:unknown):void{
    const cp=this.validateSynapticCheckpoint(input);
    cp.connections.forEach(entry=>{
      const c=this.connections.get(entry.id)!;c.synapse.importCheckpoint(entry.checkpoint);
      c.nmda?.importCheckpoint(entry.nmda[0]);c.plasticity?.importCheckpoint(entry.plasticity[0]);
      c.retrograde?.importCheckpoint(entry.retrograde[0]);c.pnn?.importCheckpoint(entry.pnn[0]);
    });
  }

  /** Actual arbor and edge-axon owners; not a whole-circuit resume token. */
  public exportPropagationCheckpoint() {
    return {schema:'oi.circuit-propagation.v1' as const,
      scope:'cortical-arbors-and-chemical-edge-axons-only' as const,
      wholeCircuitContinuation:false as const,
      arbors:[...this.arbors].map(([id,arbor])=>({id,checkpoint:arbor.exportCheckpoint()})),
      axons:[...this.connections].map(([id,c])=>({id,sourceId:c.sourceId,targetId:c.targetId,
        type:c.type,targetCompartment:c.targetCompartment,checkpoint:c.axon.exportCheckpoint()}))};
  }
  public validatePropagationCheckpoint(input:unknown):ReturnType<NeuralCircuit['exportPropagationCheckpoint']> {
    const raw=input as ReturnType<NeuralCircuit['exportPropagationCheckpoint']>,template=this.exportPropagationCheckpoint();
    if(!raw||!Array.isArray(raw.arbors)||raw.arbors.length!==template.arbors.length)throw new Error('Invalid propagation arbor owners');
    // Delay histories are variable-length. Validate each owner's history before
    // using its detached shape, rather than matching a fresh empty queue length.
    raw.arbors.forEach((entry,i)=>{
      if(!entry||entry.id!==template.arbors[i].id)throw new Error('Propagation arbor identity mismatch');
      template.arbors[i].checkpoint=this.arbors.get(entry.id)!.validateCheckpoint(entry.checkpoint);
    });
    const cp=checkpointTree(input,template);
    if(cp.wholeCircuitContinuation!==false)throw new Error('Propagation checkpoint is not whole-circuit continuation');
    // IDs/endpoints/types/order are bound by checkpointTree; every dynamic owner
    // validates before committing any arbor or axon. This does NOT rewind the
    // membrane, synapse, regional model, circuit/controller clock or body.
    return {...cp,arbors:cp.arbors.map(entry=>({...entry,
      checkpoint:this.arbors.get(entry.id)!.validateCheckpoint(entry.checkpoint)})),
      axons:cp.axons.map(entry=>({...entry,
        checkpoint:this.connections.get(entry.id)!.axon.validateCheckpoint(entry.checkpoint)}))};
  }
  public importPropagationCheckpoint(input:unknown):void {
    const cp=this.validatePropagationCheckpoint(input);
    cp.arbors.forEach(({id,checkpoint})=>this.arbors.get(id)!.importCheckpoint(checkpoint));
    cp.axons.forEach(({id,checkpoint})=>this.connections.get(id)!.axon.importCheckpoint(checkpoint));
  }

  /** Membrane and astrocyte owners. Arbor/axon/synapses and circuit timing remain separate. */
  public exportMembraneCheckpoint() {
    return { schema: 'oi.circuit-membranes.v1' as const,
      scope: 'cortical-membrane-and-astrocyte-owners-only' as const,
      astrocyte: this.astrocyte.exportCheckpoint(),
      neurons: [...this.neurons].map(([id, neuron]) => ({ id, checkpoint: neuron.exportCheckpoint() })) };
  }
  public validateMembraneCheckpoint(input: unknown): ReturnType<NeuralCircuit['exportMembraneCheckpoint']> {
    const cp = input as ReturnType<NeuralCircuit['exportMembraneCheckpoint']>;
    if (!cp || cp.schema !== 'oi.circuit-membranes.v1' || cp.scope !== 'cortical-membrane-and-astrocyte-owners-only' ||
        Object.keys(cp).sort().join()!=='astrocyte,neurons,schema,scope'||
        !Array.isArray(cp.neurons) || cp.neurons.length !== this.neurons.size) throw new Error('Invalid circuit membrane checkpoint');
    const seen = new Set<string>();
    const glia = this.astrocyte.validateCheckpoint(cp.astrocyte);
    const staged = cp.neurons.map(entry => {
      if (!entry || Object.keys(entry).sort().join()!=='checkpoint,id'||seen.has(entry.id) || !this.neurons.has(entry.id)) throw new Error('Invalid checkpoint neuron ownership');
      seen.add(entry.id);
      const owner = this.neurons.get(entry.id)!;
      return { id:entry.id, checkpoint: owner.validateCheckpoint(entry.checkpoint) };
    });
    return {schema:cp.schema,scope:cp.scope,astrocyte:glia,neurons:staged};
  }
  public importMembraneCheckpoint(input: unknown): void {
    const cp=this.validateMembraneCheckpoint(input);
    cp.neurons.forEach(({id,checkpoint})=>this.neurons.get(id)!.importCheckpoint(checkpoint));
    this.astrocyte.importCheckpoint(cp.astrocyte);
  }

  public importMetabolicCheckpoint(input: unknown): void {
    const cp = input as ReturnType<NeuralCircuit['exportMetabolicCheckpoint']>;
    if (!cp || cp.schema !== 'oi.circuit-metabolism.v1' || cp.scope !== 'neuron-energy-and-fuel-only' ||
        !Array.isArray(cp.neurons) || cp.neurons.length !== this.neurons.size) throw new Error('Invalid circuit metabolic checkpoint');
    const seen = new Set<string>();
    const staged = cp.neurons.map(entry => {
      if (!entry || seen.has(entry.id) || !this.neurons.has(entry.id)) throw new Error('Invalid checkpoint neuron ownership');
      seen.add(entry.id);
      const owner = this.neurons.get(entry.id)!.getMitochondria();
      return { owner, checkpoint: owner.validateCheckpoint(entry.checkpoint) };
    });
    staged.forEach(({ owner, checkpoint }) => owner.importCheckpoint(checkpoint));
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
    this.metabolicDelivery = { oxygenFraction: 1, glucoseFraction: 1, oxidativeCapacity: 1 };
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
    })
    this.synapticCurrentTraces.clear();;
    this.astrocyte.reset();
    this.microglia.reset();
    this.neurons.forEach((n,id)=>this.previousVoltages.set(id,n.getState().membranePotential));
    this.connections.forEach(c=>this.microglia.registerSynapse(c.id,0));
    this.neuromodulators.reset();
    this.csf.reset();
    this.glymphatic.reset();
    this.oscillator.reset();
  }
}
