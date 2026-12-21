/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module 13-19: OrganicBrain — unified multi-scale biological brain architecture
 * 
 * বর্তমান authoritative coverage: multi-scale reduced biological substrate; full human neuroanatomical fidelity remains an active roadmap.
 *   ১. নিওকর্টেক্স (Neocortex): ৬-স্তরী কর্টেক্স (Sensory A1/A2 ও Associative B1/B2) এবং ৪-কম্পার্টমেন্ট ক্যাবল ডেনড্রাইট।
 *   ২. থ্যালামাস ও থ্যালামো-কর্টিক্যাল গেট (Thalamus): সচেতনতা ও সেন্সরি ফিল্টারিং।
 *   ৩. হিপোক্যাম্পাস (Hippocampal Complex): EC -> DG (প্যাটার্ন সেপারেশন) -> CA3 (অটো-অ্যাসোসিয়েশন) -> CA1 -> Subiculum।
 *   ৪. অ্যামিগডালা (Amygdala): আবেগীয় মূল্যায়ন (Valence), ফিয়ার কন্ডিশনিং ও সেলিয়েন্স অ্যারাইজাল।
 *   ৫. ব্যাসাল গ্যাংলিয়া (Basal Ganglia): স্ট্রায়াটাল D1 ("Go") বনাম D2 ("No-Go") অ্যাকশন সিলেকশন ও থ্যালামিক ডিসইনহিবিশন।
 *   ৬. সেরিবেলাম (Cerebellum): পুরকিঞ্জে কোষ, প্যারালাল ফাইবার ও ক্লাইম্বিং ফাইবার দ্বারা মিলি-সেকেন্ড মোটর/কগনিটিভ এরর কারেকশন (LTD)।
 *   ৭. হাইপোথ্যালামাস (Hypothalamus): SCN সার্কাডিয়ান ক্লক (২৪ ঘণ্টা), মেলাটোনিন, ওরেক্সিন ও শক্তি হোমিওস্ট্যাসিস।
 *   ৮. নিউরোভাসকুলার ইউনিট (NVU & BBB): রক্ত-মস্তিষ্ক প্রাচীর (Claudin-5), পেরিসাইট ও সেরিব্রাল ব্লাড ফ্লো (CBF)।
 *   ৯. ইলেকট্রিক্যাল সিন্যাপ্স (Cx36 Gap Junctions): সাব-মিলি-সেকেন্ড আয়নিক ইন্টারনিউরন কাপলিং।
 *   ১০. গ্লিয়াল নেটওয়ার্ক, সিএসএফ ও গ্লিম্ফ্যাটিক বর্জ্য নিষ্কাশন: Kir4.1 K⁺ বাফারিং, ANLS ল্যাকটেট, ও নিদ্রাকালীন ক্লিয়ারেন্স।
 */

import { NeuralCircuit185to188, type OrganicBrain185to188State, type OrganicBrain185to188Input } from './NeuralCircuit185to188';
import {captureBodyLoop,validateBodyLoop,restoreBodyLoop,type BodyLoopOwners} from './BodyLoopRecovery';
import {compatibleConfig} from './checkpointValidation';
import {PerineuronalNets} from './PerineuronalNets';
import {validateCorticalSubstrate,corticalSubstrateReport,corticalSubstratesMatch,corticalContactLabel,type CorticalSubstrate,type CorticalRole} from './CorticalSubstrate';
import {readSensoryAfferents,sensoryAfferentIds,documentExposurePort} from './SensoryAfferents';
import { HippocampusCircuit, type HippocampusState } from './HippocampusCircuit';
import type {AnatomicalLearningConfig} from './AnatomicalLearningBridge';
import { NeuromodulatorSystem, type NeuromodulatorLevels } from './NeuromodulatorSystem';
import { CerebrospinalFluid, type CSFState } from './CerebrospinalFluid';
import { GlymphaticEngine, type GlymphaticState } from './GlymphaticEngine';
import { NeuralOscillator, type OscillatorState } from './NeuralOscillator';
import { Amygdala, type AmygdalaState } from './Amygdala';
import { BasalGanglia, type BasalGangliaState } from './BasalGanglia';
import { Cerebellum, type CerebellumState } from './Cerebellum';
import { Hypothalamus, type HypothalamusState } from './Hypothalamus';
import { NeurovascularUnit, type NeurovascularState } from './NeurovascularUnit';
import { GapJunction, type GapJunctionState } from './GapJunction';
import { Thalamus, type ThalamusState } from './Thalamus';
import { CorticalLaminarArchitecture, type CorticalLaminarState } from './CorticalLaminarArchitecture';
import { CorticalColumnNetwork, type CorticalColumnNetworkState } from './CorticalColumnNetwork';
import { BrainstemPopulationNetwork, type BrainstemPopulationNetworkState } from './BrainstemPopulationNetwork';
import { PopulationDistributedConnectome, type PopulationConnectomeState } from './PopulationDistributedConnectome';
import { Brainstem, type BrainstemState } from './Brainstem';
import { DistributedConnectomeArchitecture, type DistributedConnectomeArchitectureState } from './DistributedConnectomeArchitecture';
import { DevelopmentalPlasticityEngine, type DevelopmentalPlasticityState } from './DevelopmentalPlasticityEngine';
import { Retina, type RetinaState } from './Retina';
import { Cochlea, type CochleaState } from './Cochlea';
import { SpinalCord, type SpinalCordState } from './SpinalCord';
import { NeuromuscularJunction, type NeuromuscularJunctionState } from './NeuromuscularJunction';
import { Muscle, type MuscleState } from './Muscle';
import { CorpusCallosum, type CorpusCallosumState } from './CorpusCallosum';
import { DevelopmentalStructuralRemodeling, type StructuralRemodelingState } from './DevelopmentalStructuralRemodeling';
import { MolecularRegulationEngine, type MolecularRegulationState } from './MolecularRegulationEngine';
import { CognitiveMemoryEngine, type CognitiveMemoryState } from './CognitiveMemoryEngine';
import { LearningConsolidationEngine, type LearningState } from './LearningConsolidationEngine';
import { MetacognitiveReasoningEngine, type ReasoningState } from './MetacognitiveReasoningEngine';
import { WholeBrainIntegrationEngine, type WholeBrainIntegrationState } from './WholeBrainIntegrationEngine';
import { InteroceptiveEncodingEngine, type InteroceptiveState } from './InteroceptiveEncodingEngine';
import { BrainBodyClosedLoopEngine, type BrainBodyClosedLoopState } from './BrainBodyClosedLoopEngine';
import { BrainBodyHomeostasisEngine, type BrainBodyHomeostasisState } from './BrainBodyHomeostasisEngine';
import { WholeOrganismHomeostasisEngine, type WholeOrganismHomeostasisState } from './WholeOrganismHomeostasisEngine';
import { OrganicBodySystemEngine, type OrganicBodySystemState } from './OrganicBodySystemEngine';
import {
  ORGANIC_BRAIN_SNAPSHOT_KIND,
  ORGANIC_BRAIN_SNAPSHOT_SCHEMA_VERSION,
  type OrganicBrainSnapshot,
  isOrganicBrainSnapshot,
} from './OrganicBrainSnapshot';

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module 13-19: OrganicBrain — unified multi-scale biological brain architecture
 * 
 * বর্তমান authoritative coverage: multi-scale reduced biological substrate; full human neuroanatomical fidelity remains an active roadmap.
 *   ১. নিওকর্টেক্স (Neocortex): ৬-স্তরী কর্টেক্স (Sensory A1/A2 ও Associative B1/B2) এবং ৪-কম্পার্টমেন্ট ক্যাবল ডেনড্রাইট।
 *   ২. থ্যালামাস ও থ্যালামো-কর্টিক্যাল গেট (Thalamus): সচেতনতা ও সেন্সরি ফিল্টারিং।
 *   ৩. হিপোক্যাম্পাস (Hippocampal Complex): EC -> DG (প্যাটার্ন সেপারেশন) -> CA3 (অটো-অ্যাসোসিয়েশন) -> CA1 -> Subiculum।
 *   ৪. অ্যামিগডালা (Amygdala): আবেগীয় মূল্যায়ন (Valence), ফিয়ার কন্ডিশনিং ও সেলিয়েন্স অ্যারাইজাল।
 *   ৫. ব্যাসাল গ্যাংলিয়া (Basal Ganglia): স্ট্রায়াটাল D1 ("Go") বনাম D2 ("No-Go") অ্যাকশন সিলেকশন ও থ্যালামিক ডিসইনহিবিশন।
 *   ৬. সেরিবেলাম (Cerebellum): পুরকিঞ্জে কোষ, প্যারালাল ফাইবার ও ক্লাইম্বিং ফাইবার দ্বারা মিলি-সেকেন্ড মোটর/কগনিটিভ এরর কারেকশন (LTD)।
 *   ৭. হাইপোথ্যালামাস (Hypothalamus): SCN সার্কাডিয়ান ক্লক (২৪ ঘণ্টা), মেলাটোনিন, ওরেক্সিন ও শক্তি হোমিওস্ট্যাসিস।
 *   ৮. নিউরোভাসকুলার ইউনিট (NVU & BBB): রক্ত-মস্তিষ্ক প্রাচীর (Claudin-5), পেরিসাইট ও সেরিব্রাল ব্লাড ফ্লো (CBF)।
 *   ৯. ইলেকট্রিক্যাল সিন্যাপ্স (Cx36 Gap Junctions): সাব-মিলি-সেকেন্ড আয়নিক ইন্টারনিউরন কাপলিং।
 *   ১০. গ্লিয়াল নেটওয়ার্ক, সিএসএফ ও গ্লিম্ফ্যাটিক বর্জ্য নিষ্কাশন: Kir4.1 K⁺ বাফারিং, ANLS ল্যাকটেট, ও নিদ্রাকালীন ক্লিয়ারেন্স।
 */


export interface OrganicBrainState {
  timeMs: number;
  isSleeping: boolean;
  cortexState: OrganicBrain185to188State;
  hippocampusState: HippocampusState;
  amygdalaState: AmygdalaState;
  basalGangliaState: BasalGangliaState;
  cerebellumState: CerebellumState;
  hypothalamusState: HypothalamusState;
  neurovascularState: NeurovascularState;
  gapJunctionState: GapJunctionState;
  neuromodulators: NeuromodulatorLevels;
  csf: CSFState;
  glymphatic: GlymphaticState;
  oscillator: OscillatorState;
  thalamocorticalGating: number; // ০ হতে ১ (Sensory Filter)
  corticoHippocampalFeedback: number[]; // সাবিকুলাম থেকে কর্টেক্সে ফিরে আসা সিগন্যাল
  wholeBrainAtpPercentage: number;
  thalamusState: ThalamusState;
  corticalLaminarState: CorticalLaminarState;
  corticalColumnNetworkState: CorticalColumnNetworkState;
  brainstemPopulationNetworkState: BrainstemPopulationNetworkState;
  populationConnectomeState: PopulationConnectomeState;
  brainstemState: BrainstemState;
  distributedConnectomeState: DistributedConnectomeArchitectureState;
  developmentalPlasticityState: DevelopmentalPlasticityState;
  structuralRemodelingState: StructuralRemodelingState;
  molecularRegulationState: MolecularRegulationState;
  retinaState: RetinaState;
  cochleaState: CochleaState;
  spinalCordState: SpinalCordState;
  neuromuscularJunctionState: NeuromuscularJunctionState;
  muscleState: MuscleState;
  corpusCallosumState: CorpusCallosumState;
  cognitiveMemoryState: CognitiveMemoryState;
  learningState: LearningState;
  reasoningState: ReasoningState;
  wholeBrainIntegrationState: WholeBrainIntegrationState;
  organicBodyState: OrganicBodySystemState;
  interoceptiveState: InteroceptiveState;
  brainBodyClosedLoopState: BrainBodyClosedLoopState;
  brainBodyHomeostasisState: BrainBodyHomeostasisState;
  wholeOrganismHomeostasisState: WholeOrganismHomeostasisState;
}


function hippocampusProxy(hippocampus: HippocampusCircuit): number {
  const state = hippocampus.getState();
  const values = [...state.subiculumOutput, ...state.ca1Activity];
  if (values.length === 0) return 0;
  return Math.max(0, Math.min(1, values.reduce((a, b) => a + Math.abs(b), 0) / values.length));
}

export class OrganicBrain {
  // ১. কেন্দ্রীয় মস্তিষ্ক অঞ্চলসমূহ
  private neocortex: NeuralCircuit185to188;
  private hippocampus: HippocampusCircuit;
  private amygdala: Amygdala;
  private basalGanglia: BasalGanglia;
  private cerebellum: Cerebellum;
  private hypothalamus: Hypothalamus;
  private neurovascularUnit: NeurovascularUnit;
  private interneuronGapJunction: GapJunction;
  private thalamus: Thalamus;
  private corticalLaminar: CorticalLaminarArchitecture;
  private corticalColumnNetwork: CorticalColumnNetwork;
  private brainstemPopulationNetwork: BrainstemPopulationNetwork;
  private populationConnectome: PopulationDistributedConnectome;
  private brainstem: Brainstem;
  private distributedConnectome: DistributedConnectomeArchitecture;
  private developmentalPlasticity: DevelopmentalPlasticityEngine;
  private structuralRemodeling: DevelopmentalStructuralRemodeling;
  private molecularRegulation: MolecularRegulationEngine;
  private biologicalAgeDays = 9000;
  private retina: Retina;
  private cochlea: Cochlea;
  private spinalCord: SpinalCord;
  private neuromuscularJunction: NeuromuscularJunction;
  private muscle: Muscle;
  private corpusCallosum: CorpusCallosum;
  private cognitiveMemory: CognitiveMemoryEngine;
  private learningConsolidation: LearningConsolidationEngine;
  private metacognitiveReasoning: MetacognitiveReasoningEngine;
  private wholeBrainIntegration: WholeBrainIntegrationEngine;
  private organicBody: OrganicBodySystemEngine;
  private interoceptiveEncoding: InteroceptiveEncodingEngine;
  private brainBodyClosedLoop: BrainBodyClosedLoopEngine;
  private brainBodyHomeostasis: BrainBodyHomeostasisEngine;
  private wholeOrganismHomeostasis: WholeOrganismHomeostasisEngine;

  // ২. বায়োকেমিক্যাল ও তরল পরিবেশ
  private neuromodulators: NeuromodulatorSystem;
  private csf: CerebrospinalFluid;
  private glymphatic: GlymphaticEngine;
  private oscillator: NeuralOscillator;

  private timeMs: number = 0;
  private isSleeping: boolean = false;
  private thalamocorticalGating: number = 1.0;
  private latestState: OrganicBrainState | null = null;

  private readonly corticalSubstrate?: CorticalSubstrate;

  constructor(options: {corticalSubstrate?: unknown;experienceCapacity?:ConstructorParameters<typeof HippocampusCircuit>[0];anatomicalLearning?:AnatomicalLearningConfig} = {}) {
    this.corticalSubstrate = options.corticalSubstrate === undefined ? undefined : validateCorticalSubstrate(options.corticalSubstrate);
    this.neocortex = new NeuralCircuit185to188();
    this.hippocampus = new HippocampusCircuit(options.experienceCapacity,options.anatomicalLearning);
    this.amygdala = new Amygdala();
    this.basalGanglia = new BasalGanglia();
    this.cerebellum = new Cerebellum();
    this.hypothalamus = new Hypothalamus();
    this.neurovascularUnit = new NeurovascularUnit();
    this.interneuronGapJunction = new GapJunction(0.08);
    this.thalamus = new Thalamus();
    this.corticalLaminar = new CorticalLaminarArchitecture();
    this.corticalColumnNetwork = new CorticalColumnNetwork(4);
    this.brainstemPopulationNetwork = new BrainstemPopulationNetwork();
    this.populationConnectome = new PopulationDistributedConnectome();
    this.brainstem = new Brainstem();
    this.distributedConnectome = new DistributedConnectomeArchitecture();
    this.developmentalPlasticity = new DevelopmentalPlasticityEngine();
    this.structuralRemodeling = new DevelopmentalStructuralRemodeling();
    this.molecularRegulation = new MolecularRegulationEngine();
    this.retina = new Retina();
    this.cochlea = new Cochlea();
    this.spinalCord = new SpinalCord();
    this.neuromuscularJunction = new NeuromuscularJunction();
    this.muscle = new Muscle();
    this.corpusCallosum = new CorpusCallosum();
    this.cognitiveMemory = new CognitiveMemoryEngine();
    this.learningConsolidation = new LearningConsolidationEngine();
    this.metacognitiveReasoning = new MetacognitiveReasoningEngine();
    this.wholeBrainIntegration = new WholeBrainIntegrationEngine();
    this.organicBody = new OrganicBodySystemEngine();
    this.interoceptiveEncoding = new InteroceptiveEncodingEngine();
    this.brainBodyClosedLoop = new BrainBodyClosedLoopEngine();
    this.brainBodyHomeostasis = new BrainBodyHomeostasisEngine();
    this.wholeOrganismHomeostasis = new WholeOrganismHomeostasisEngine();

    this.neuromodulators = new NeuromodulatorSystem();
    this.csf = new CerebrospinalFluid();
    this.glymphatic = new GlymphaticEngine();
    this.oscillator = new NeuralOscillator();

    if (this.corticalSubstrate) {
      for (const n of this.corticalSubstrate.neurons) this.neocortex.addNeuron(n.id,n.excitatory,n.subtype,n.membrane);
      for (const c of this.corticalSubstrate.connections) this.neocortex.connect(c.sourceId,c.targetId,c.type,c.weight,c.targetCompartment,c.synapse,c.axon,c.type==='Inhibitory'?c.weight:1,corticalContactLabel(this.corticalSubstrate,c));
      for(const e of this.corticalSubstrate.electricalConnections??[])this.neocortex.connectElectrical(e.cellA,e.cellB,e.conductanceUs);
    } else this.wireCorticoThalamicTopology();
  }

  public getCorticalSubstrateReport() { return corticalSubstrateReport(this.corticalSubstrate); }
  public exportCorticalSubstrate(): CorticalSubstrate | undefined { return this.corticalSubstrate ? structuredClone(this.corticalSubstrate) : undefined; }
  public getCorticalRoleId(role:CorticalRole):string|undefined {
    return this.corticalSubstrate ? this.corticalSubstrate.roles?.[role] : role;
  }
  public getCorticalRoleNeuron(role:CorticalRole) {
    const id=this.getCorticalRoleId(role);return id===undefined?undefined:this.neocortex.getNeuron(id);
  }
  public getCorticalRoleVoltage(role:CorticalRole,voltages:Record<string,number>):number|undefined {
    const id=this.getCorticalRoleId(role);return id===undefined?undefined:voltages[id];
  }

  /** Partial-owner checkpoint only: profile identity must match before any live owner changes. */
  public exportCorticalMembraneCheckpoint() {
    return {schema:'oi.source-bound-cortical-membranes.v1' as const,
      scope:'profile-and-cortical-membrane-owners-only' as const,
      substrate:this.exportCorticalSubstrate()??null,
      membranes:this.neocortex.exportMembraneCheckpoint(),wholeBrainContinuation:false as const};
  }

  public validateCorticalMembraneCheckpoint(input:unknown):ReturnType<OrganicBrain['exportCorticalMembraneCheckpoint']> {
    const cp=input as ReturnType<OrganicBrain['exportCorticalMembraneCheckpoint']>;
    if(!cp||cp.schema!=='oi.source-bound-cortical-membranes.v1'||
      cp.scope!=='profile-and-cortical-membrane-owners-only'||cp.wholeBrainContinuation!==false||
      Object.keys(cp).sort().join()!=='membranes,schema,scope,substrate,wholeBrainContinuation')
      throw new Error('Invalid source-bound cortical membrane checkpoint');
    const incoming=cp.substrate===null?undefined:validateCorticalSubstrate(cp.substrate);
    // Conservative exact recipe match, not a claim of independent source verification.
    if(!corticalSubstratesMatch(incoming,this.corticalSubstrate))throw new Error('Cortical substrate mismatch');
    return {...this.exportCorticalMembraneCheckpoint(),membranes:this.neocortex.validateMembraneCheckpoint(cp.membranes)};
  }
  public importCorticalMembraneCheckpoint(input:unknown):void {
    this.neocortex.importMembraneCheckpoint(this.validateCorticalMembraneCheckpoint(input).membranes);
  }

  /**
   * কর্টেক্সের অভ্যন্তরীণ নিউরোনাল ক্লাস্টার ও সংযোগ গঠন
   */
  private wireCorticoThalamicTopology(): void {
    // সেন্সরি কর্টেক্স নিউরন (A1, A2)
    this.neocortex.addNeuron('Sensory_A1', true);
    this.neocortex.addNeuron('Sensory_A2', true);

    // অ্যাসোসিয়েটিভ কর্টেক্স নিউরন (B1, B2)
    this.neocortex.addNeuron('Associative_B1', true);
    this.neocortex.addNeuron('Associative_B2', true);

    // ইনহিবিটরি ইন্টারনিউরন (PV+ বাস্কেট সেলস)
    this.neocortex.addNeuron('Inhibitory_PV1', false);
    this.neocortex.addNeuron('Inhibitory_PV2', false);

    // কর্টিক্যাল সংযোগ ও হেবিয়ান সাইট
    this.neocortex.connect('Sensory_A1', 'Associative_B1', 'Excitatory', 0.45, 'basal');
    this.neocortex.connect('Sensory_A2', 'Associative_B2', 'Excitatory', 0.45, 'basal');
    this.neocortex.connect('Associative_B1', 'Sensory_A1', 'Excitatory', 0.4, 'tuft');

    // ফিডব্যাক ইনহিবিশন
    this.neocortex.connect('Sensory_A1', 'Inhibitory_PV1', 'Excitatory', 0.5);
    this.neocortex.connect('Inhibitory_PV1', 'Sensory_A1', 'Inhibitory', 1.0);
    this.neocortex.connect('Associative_B1', 'Inhibitory_PV2', 'Excitatory', 0.5);
    this.neocortex.connect('Inhibitory_PV2', 'Associative_B1', 'Inhibitory', 1.0);
  }

  /**
   * Reduced brain controller frame; not a complete human brain simulation.
   */
  public step(
    dt: number,
    externalSensoryInput: Map<string, number> = new Map(),
    unconditionedThreat: number = 0,
    motorGoalTarget: number = 0.8,
    personEncounter: any = {},
    personalMemory2: any = {},
    organicBody: any = {},
    externalWorld: any = {},
    sensorimotor: OrganicBrain185to188Input = {}
  ): OrganicBrainState {
    // Reject invalid controller frames before advancing any owner. This does not claim whole-brain rollback.
    if (!Number.isFinite(dt) || dt <= 0 || dt > 100) throw new Error('Brain frame dt must be in (0, 100] ms');
    // Stage body input before any neural/body clock moves. Otherwise a late
    // organ-input error can leave a partially advanced controller frame.
    if(!organicBody||typeof organicBody!=='object'||Array.isArray(organicBody))throw new Error('Invalid body frame');
    const bodyFrame={energyIntake:Number(organicBody.energyIntake??0),fluidIntake:Number(organicBody.fluidIntake??0),
      temperatureDrive:Number(organicBody.temperatureDrive??.05)};
    if(Object.values(bodyFrame).some(value=>!Number.isFinite(value)))throw new Error('Invalid body frame');
    if (!(externalSensoryInput instanceof Map) || [...externalSensoryInput].some(([id,current])=>typeof id!=='string'||!Number.isFinite(current)) || !Number.isFinite(this.timeMs + dt)||!Number.isFinite(unconditionedThreat)||!Number.isFinite(motorGoalTarget)) throw new Error('Invalid brain input or clock');
    if([...externalSensoryInput.keys()].some(id=>
      !this.neocortex.getNeuron(id)&&id!==documentExposurePort&&!(sensoryAfferentIds as readonly string[]).includes(id)))
      throw new Error('Unresolved cortical input owner');
    // Even individually finite inputs can overflow their aggregate. Validate the
    // actual magnitude calculation before controller/organ clocks or ATP move.
    let rawSensoryIntensity = 0;
    for(const current of externalSensoryInput.values()){
      rawSensoryIntensity += Math.abs(current);
      if(!Number.isFinite(rawSensoryIntensity))throw new Error('Sensory magnitude overflow');
    }
    this.neocortex.validateStepBudget(dt);
    // Stage optional anatomical solve and learning budget checks before any
    // controller/organ clock advances. This does not claim whole-brain rollback.
    const anatomicalFrame=this.hippocampus.prepareAnatomicalFrame(dt);
    this.timeMs += dt;

    // ১. হাইপোথ্যালামাস সার্কাডিয়ান ড্রাইভ ও স্লিপ-ওয়েক রিকমেন্ডেশন
    const hypoState = this.hypothalamus.step(dt, this.isSleeping, 0.02);
    let totalSensoryIntensity = 0;
    const afferents=readSensoryAfferents(externalSensoryInput);
    const visualAfferent=afferents.visual,auditoryAfferent=afferents.auditory,somatosensoryAfferent=afferents.somatic;
    const retinaState = this.retina.step(dt, visualAfferent, 0.5);
    const cochleaState = this.cochlea.step(dt, auditoryAfferent, auditoryAfferent);
    const peripheralSensoryDrive = Math.max(retinaState.opticNerveDrive, cochleaState.auditoryNerveDrive, somatosensoryAfferent);
    const preGatingSensoryIntensity = Math.min(1, Math.max(0, Math.max(rawSensoryIntensity / 10, peripheralSensoryDrive)));
    if (hypoState.recommendedBrainState === 'Sleep' && !this.isSleeping) {
      // সার্কাডিয়ান ও মেলাটোনিন ড্রাইভের কারণে স্বয়ংক্রিয় নিদ্রা প্রস্তুতি
      this.thalamocorticalGating = 0.05;
    }

    // ২. বাহ্যিক sensory drive-এর raw magnitude উপরের pre-gating causal path-এ ব্যবহৃত হয়েছে।
    // ৩. developmental substrate: বয়স, অভিজ্ঞতা ও structural plasticity
    const developmentalState = this.developmentalPlasticity.step({
      dtMs: dt,
      biologicalAgeDays: this.biologicalAgeDays,
      activityLevel: Math.min(1, Math.max(0, rawSensoryIntensity / 10)),
      trophicSupport: 0.85,
      sensoryExperience: Math.min(1, Math.max(0, rawSensoryIntensity / 10)),
      sleepQuality: this.isSleeping ? 0.9 : 0.65,
    });

    // ৪. অ্যামিগডালা আবেগ ও সেলিয়েন্স প্রসেসিং
    const amygdalaState = this.amygdala.step(preGatingSensoryIntensity, unconditionedThreat, dt);
    if (amygdalaState.isThreatDetected) {
      // ভয় বা হুমকিতে ব্রেনস্টেম অ্যাক্টিভেশন: ডোপামিন ও নর-এপিনেফ্রিন বৃদ্ধি
      this.neuromodulators.triggerAttentionPulse(1.5);
    }

    // ৫. brainstem: arousal, autonomic state ও ascending neuromodulatory drive
    const brainstemState = this.brainstem.step({
      dtMs: dt,
      hypothalamicDrive: hypoState.orexinArousalDrive,
      interoceptiveDrive: Math.min(1, Math.max(0, preGatingSensoryIntensity * 10 / 12)),
      threatDrive: unconditionedThreat,
      sensoryDrive: preGatingSensoryIntensity,
      motorDrive: motorGoalTarget,
      sleepFraction: this.isSleeping ? 1 : 0,
      cardiovascularError: 0.05,
      respiratoryError: 0.05,
      painDrive: unconditionedThreat * 0.5,
    });

    const brainstemPopulationNetworkState = this.brainstemPopulationNetwork.step({
      dtMs: dt,
      sensory: preGatingSensoryIntensity,
      threat: unconditionedThreat,
      interoception: Math.min(1, preGatingSensoryIntensity * 10 / 12),
      motor: motorGoalTarget,
      hypothalamic: hypoState.orexinArousalDrive,
      arousal: this.brainstem.getState().arousal,
      respiratoryError: 0.05,
      cardiovascularError: 0.05,
      sleep: this.isSleeping ? 1 : 0,
    });

    // Phase 4: body physiology is sensed before higher cognition.
    const bodySeed=this.organicBody.getState();
    const bodyToInteroception={timeMs:bodySeed.timeMs,cardiovascularLoad:bodySeed.organs.cardiacOutput,
      respiratoryLoad:bodySeed.organs.ventilation,oxygenAvailability:bodySeed.organs.oxygenSaturation,
      carbonDioxideLoad:bodySeed.organs.carbonDioxide,glucoseAvailability:bodySeed.glucose,energyReserve:bodySeed.energyReserve,
      hydration:bodySeed.hydration,electrolyteBalance:bodySeed.organs.electrolyteBalance,
      temperatureStability:1-Math.abs(bodySeed.organs.bodyTemperature-.55),metabolicDemand:bodySeed.metabolicDemand,
      fatigue:bodySeed.fatigue,recoveryCapacity:1-bodySeed.fatigue,bodyHomeostaticError:bodySeed.homeostaticError,
      bodyStateStability:1-bodySeed.homeostaticError};
    const interoceptiveState=this.interoceptiveEncoding.step({dtMs:dt,body:bodyToInteroception,
      brainHomeostasis:1-bodySeed.homeostaticError,stressSignal:unconditionedThreat,predictionPrecision:this.thalamocorticalGating});

    // ৬. authoritative thalamus: first-order + higher-order + TRN + intralaminar
    const previousLaminar = this.corticalLaminar.getState();
    const thalamusState = this.thalamus.step({
      dtMs: dt,
      visualDrive: retinaState.opticNerveDrive,
      auditoryDrive: cochleaState.auditoryNerveDrive,
      somatosensoryDrive: somatosensoryAfferent,
      motorDrive: motorGoalTarget,
      cognitiveDrive: preGatingSensoryIntensity,
      limbicDrive: amygdalaState.salienceArousal,
      corticalFeedback: previousLaminar.layer6CorticothalamicOutput,
      brainstemArousal: Math.max(brainstemState.ascendingArousalDrive, brainstemPopulationNetworkState.ascendingDrive),
      neuromodulatoryGain: 1 + brainstemState.locusCoeruleus * 0.5,
      sleepFraction: this.isSleeping ? 1 : 0,
    });
    // Awake thalamus maintains a tonic relay floor; sleep still enforces strong gating.
    const wakeGate = Math.max(0.25, thalamusState.thalamocorticalGate);
    this.thalamocorticalGating = this.isSleeping
      ? Math.min(0.12, thalamusState.thalamocorticalGate)
      : wakeGate;

    const gatedSensoryInput = new Map<string, number>();
    externalSensoryInput.forEach((current, id) => {
      const gated = current * this.thalamocorticalGating;
      gatedSensoryInput.set(id, gated);
      totalSensoryIntensity += Math.abs(gated);
    });

    // ৭. নিওকর্টেক্স সিমুলেশন (সোমা, ডেনড্রাইটিক ক্যাবল, মায়েলিন, অ্যাস্ট্রোসাইট)
    // Body arterial/nutrient signals now constrain actual cortical fuel delivery.
    // Explicit caller interventions remain possible without mutating its input object.
    sensorimotor = { vascularFlowGain: this.neurovascularUnit.getPerfusionGain(), ...sensorimotor, neurovascular: {
      oxygenAvailability: bodySeed.organs.oxygenSaturation,
      glucoseAvailability: bodySeed.glucose,
      ...sensorimotor.neurovascular,
    } };
    const socialSignal = Math.max(0, Math.min(1, amygdalaState.salienceArousal));
    const cortexState = this.neocortex.step(dt, gatedSensoryInput, { memoryLearningDrive: Math.max(0, Math.min(1, totalSensoryIntensity / 10)), sleepState: this.isSleeping ? 'NREM' : 'Wake', languageExposure: Math.max(0, Math.min(1, totalSensoryIntensity / 10)), conversationSalience: socialSignal, socialCue: socialSignal, observedBehavior: Math.max(0, Math.min(1, totalSensoryIntensity / 10)), observedEmotion: socialSignal, observedOutcome: Math.max(0, Math.min(1, totalSensoryIntensity / 10)), identityCue: Math.max(0, Math.min(1, totalSensoryIntensity / 10)), socialNovelty: Math.max(0, Math.min(1, totalSensoryIntensity / 10)), observedAction: Math.max(0, Math.min(1, totalSensoryIntensity / 10)), socialFeedback: socialSignal, socialReward: Math.max(0, Math.min(1, totalSensoryIntensity / 10)), observedReliability: Math.max(0, Math.min(1, 1 - socialSignal * 0.2)), reciprocity: socialSignal, personEncounter, personalMemory2, organicBody, externalWorld, ...sensorimotor });
    const roleVoltage=(role:CorticalRole)=>this.getCorticalRoleVoltage(role,cortexState.neuronVoltages);
    const roleDrive=(role:CorticalRole)=>{const v=roleVoltage(role);return v===undefined?0:Math.max(0,Math.min(1,(v+70)/100));};
    const leftCorticalDrive = roleDrive('Sensory_A1');
    const rightCorticalDrive = roleDrive('Sensory_A2');
    const corpusCallosumState = this.corpusCallosum.step(dt, leftCorticalDrive, rightCorticalDrive, developmentalState.structuralPlasticity);
    
    // ৮. ছয়-স্তরী cortical laminar loop: L4 entry -> L2/3 -> L5 -> L6 -> thalamus
    const corticalLaminarState = this.corticalLaminar.step({
      dtMs: dt,
      thalamicSensoryDrive: thalamusState.sensoryRelay,
      thalamicHigherOrderDrive: thalamusState.higherOrderRelay,
      thalamicMotorDrive: thalamusState.motorRelay,
      associationDrive: Math.min(1, Math.max(0, totalSensoryIntensity / 10)),
      corticalFeedback: thalamusState.corticothalamicFeedback,
      neuromodulatoryGain: 1 + brainstemState.locusCoeruleus * 0.5,
      developmentalPlasticity: developmentalState.structuralPlasticity,
    });

    // ৯. cortical column network: canonical columns + functional cortical areas
    const corticalColumnNetworkState = this.corticalColumnNetwork.step({
      dtMs: dt,
      visual: retinaState.opticNerveDrive,
      auditory: cochleaState.auditoryNerveDrive,
      somatosensory: somatosensoryAfferent,
      motor: Math.max(thalamusState.motorRelay, motorGoalTarget),
      association: corticalLaminarState.laminarIntegration,
      limbic: amygdalaState.salienceArousal,
      thalamicHigherOrder: thalamusState.higherOrderRelay,
      neuromodulatoryGain: 1 + brainstemState.locusCoeruleus * 0.5,
      developmentalPlasticity: developmentalState.structuralPlasticity,
      leftHemisphereDrive: leftCorticalDrive,
      rightHemisphereDrive: rightCorticalDrive,
    });

    // ১১. distributed recurrent connectome: region-to-region causal loop
    const distributedConnectomeState = this.distributedConnectome.step(dt, {
      Cortex: Math.max(corticalLaminarState.laminarIntegration, corticalColumnNetworkState.functionalIntegration),
      Thalamus: thalamusState.thalamicIntegration,
      Hippocampus: 0.25 + 0.50 * (hippocampusProxy(this.hippocampus)),
      BasalGanglia: 0.25,
      Cerebellum: 0.25,
      Brainstem: brainstemState.arousal,
      Hypothalamus: hypoState.orexinArousalDrive,
      Amygdala: amygdalaState.salienceArousal,
    }, 1 + brainstemState.locusCoeruleus * 0.5, developmentalState.structuralPlasticity);


    // ৫. ইন্টারনিউরনগুলোর মধ্যে Cx36 ইলেকট্রিক্যাল সিন্যাপ্স (Gap Junctions)
    const vPv1 = roleVoltage('Inhibitory_PV1');
    const vPv2 = roleVoltage('Inhibitory_PV2');
    const pvId1=this.getCorticalRoleId('Inhibitory_PV1'),pvId2=this.getCorticalRoleId('Inhibitory_PV2');
    const declaredGap=this.corticalSubstrate?.electricalConnections?.find(e=>
      (e.cellA===pvId1&&e.cellB===pvId2)||(e.cellA===pvId2&&e.cellB===pvId1));
    const gapState = vPv1===undefined||vPv2===undefined
      ? {...this.interneuronGapJunction.step(-65,-65),phaseSynchronyIndex:0}
      : declaredGap?new GapJunction(declaredGap.conductanceUs).step(vPv1,vPv2):this.interneuronGapJunction.step(vPv1,vPv2);

    // ৬. কর্টেক্স থেকে হিপোক্যাম্পাসে তথ্য প্রবাহ (Cortex -> Entorhinal Cortex EC):
    // Neutral threshold fallback is not a measured voltage; missing roles are reported above.
    const vA1 = roleVoltage('Sensory_A1') ?? -65.0;
    const vA2 = roleVoltage('Sensory_A2') ?? -65.0;
    const vB1 = roleVoltage('Associative_B1') ?? -65.0;
    const vB2 = roleVoltage('Associative_B2') ?? -65.0;

    const ecInputVector = [
      vA1 > -20.0 ? 1 : 0,
      vA2 > -20.0 ? 1 : 0,
      vB1 > -20.0 ? 1 : 0,
      vB2 > -20.0 ? 1 : 0,
      vA1 > 0.0 ? 1 : 0,
      vA2 > 0.0 ? 1 : 0,
      vB1 > 0.0 ? 1 : 0,
      vB2 > 0.0 ? 1 : 0,
    ];

    if (vA1 > 0 || vA2 > 0 || vB1 > 0 || vB2 > 0) {
      this.hippocampus.recallMemory(ecInputVector);
    }
    const hippoState = this.hippocampus.step(dt,anatomicalFrame);

    // ৭. হিপোক্যাম্পো-কর্টিক্যাল ফিডব্যাক (Subiculum -> Cortex):
    const subiculumFeedback = hippoState.subiculumOutput;
    // Engineering readout from learned sparse associations into the existing
    // hippocampal-cortical feedback port, not new calibrated anatomy.
    const feedbackCurrentToB1 = (subiculumFeedback[0] + subiculumFeedback[2]) * 3.5 + Math.max(hippoState.experienceMemory.recallDrive,hippoState.assemblies.recallDrive)*.5;
    if (feedbackCurrentToB1 > 0) {
      const b1Neuron = this.getCorticalRoleNeuron('Associative_B1');
      if (b1Neuron) b1Neuron.injectCurrent(feedbackCurrentToB1);
    }

    // ৮. ব্যাসাল গ্যাংলিয়া অ্যাকশন সিলেকশন (Striatum D1 Go vs D2 No-Go)
    const neuromodLevels = this.neuromodulators.getLevels();
    const bgDrives = {
      'Action_Explore': (vA1 > -40 ? 0.8 : 0.2),
      'Action_Consolidate': (vB1 > -40 ? 0.7 : 0.3),
      'Action_Rest': this.isSleeping ? 0.9 : 0.1,
    };
    const bgState = this.basalGanglia.step(bgDrives, neuromodLevels.dopamineUm, amygdalaState.isThreatDetected);

    // ৯. সেরিবেলাম এরর কারেকশন (Purkinje LTD)
    const sensoryContext8 = [
      vA1 > -30 ? 1 : 0,
      vA2 > -30 ? 1 : 0,
      vB1 > -30 ? 1 : 0,
      vB2 > -30 ? 1 : 0,
      gapState.phaseSynchronyIndex,
      amygdalaState.salienceArousal,
      bgState.thalamicDisinhibition,
      hypoState.energySatietyLevel,
    ];
    const actualMotorPerformance = bgState.thalamicDisinhibition * 0.8;
    const cerebellumState = this.cerebellum.step(sensoryContext8, actualMotorPerformance, motorGoalTarget);
    const spinalCordState = this.spinalCord.step(
      dt,
      somatosensoryAfferent,
      Math.max(bgState.thalamicDisinhibition, cerebellumState.deepCerebellarOutput),
      unconditionedThreat,
    );
    const neuromuscularJunctionState = this.neuromuscularJunction.step(
      dt,
      spinalCordState.motorNeuronDrive,
      Math.max(0.2, neuromodLevels.acetylcholineUm / 1.0),
    );
    const muscleState = this.muscle.step(
      dt,
      neuromuscularJunctionState.endplatePotential,
      motorGoalTarget,
    );

    // ১০. population-level distributed connectome: area/population causal topology
    const populationConnectomeState = this.populationConnectome.step(dt, {
      V1: corticalColumnNetworkState.areas.V1.output,
      A1: corticalColumnNetworkState.areas.A1.output,
      S1: corticalColumnNetworkState.areas.S1.output,
      M1: corticalColumnNetworkState.areas.M1.output,
      PFC: corticalColumnNetworkState.areas.PFC.output,
      Parietal: corticalColumnNetworkState.areas.Parietal.output,
      Temporal: corticalColumnNetworkState.areas.Temporal.output,
      Insula: corticalColumnNetworkState.areas.Insula.output,
      Cingulate: corticalColumnNetworkState.areas.Cingulate.output,
      Thalamus: thalamusState.thalamicIntegration,
      Hippocampus: hippocampusProxy(this.hippocampus),
      Amygdala: amygdalaState.salienceArousal,
      BasalGanglia: bgState.thalamicDisinhibition,
      Cerebellum: cerebellumState.deepCerebellarOutput,
      Brainstem: brainstemPopulationNetworkState.ascendingDrive,
      Hypothalamus: hypoState.orexinArousalDrive,
      SpinalCord: spinalCordState.motorNeuronDrive,
    }, 1 + brainstemState.locusCoeruleus * 0.5, developmentalState.structuralPlasticity);

    
    // ১০. developmental structural remodeling: activity -> synapse/dendrite/axon/myelin/pruning
    const structuralRemodelingState = this.structuralRemodeling.step({
      dtMs: dt,
      developmentalIntegration: developmentalState.developmentalIntegration,
      structuralPlasticity: developmentalState.structuralPlasticity,
      synaptogenesisDrive: developmentalState.synaptogenesisDrive,
      pruningDrive: developmentalState.pruningDrive,
      myelinationMaturity: developmentalState.myelinationMaturity,
      activity: corticalColumnNetworkState.totalExcitatoryActivity,
      sensoryExperience: preGatingSensoryIntensity,
      connectomeMaturation: developmentalState.connectomeMaturation,
    });

    // ১১. নিউরোভাসকুলার ইউনিট ও ব্লাড-ব্রেন ব্যারিয়ার (CBF & Glucose Supply)
    const corticalActivityNorm = Math.min(1.0, Math.max(0.1, (vA1 + vB1 + 130) / 100));
    const nvuState = this.neurovascularUnit.step(corticalActivityNorm, 0.05, dt);

    // ১২. molecular regulation: activity -> Ca2+/GPCR -> second messenger -> gene/protein -> receptor/channel
    const molecularRegulationState = this.molecularRegulation.step({
      dtMs: dt,
      activity: corticalColumnNetworkState.totalExcitatoryActivity,
      calcium: Math.max(0, Math.min(1, corticalLaminarState.laminarIntegration * 0.55 + hippocampusProxy(this.hippocampus) * 0.45)),
      dopamine: Math.min(1, neuromodLevels.dopamineUm),
      serotonin: Math.min(1, neuromodLevels.serotoninUm),
      acetylcholine: Math.min(1, neuromodLevels.acetylcholineUm),
      norepinephrine: Math.min(1, neuromodLevels.norepinephrineUm),
      glutamate: corticalColumnNetworkState.areas.V1.output,
      gaba: corticalColumnNetworkState.totalInhibitoryActivity,
      plasticitySignal: Math.max(developmentalState.structuralPlasticity, populationConnectomeState.structuralPlasticity),
      metabolicEnergy: Math.max(0, Math.min(1, 0.55 + 0.45 * corticalColumnNetworkState.totalExcitatoryActivity)),
      stress: unconditionedThreat,
      sleep: this.isSleeping ? 1 : 0,
    });

    // ১৩. গ্লিম্ফ্যাটিক বর্জ্য নিষ্কাশন, সিএসএফ ও ব্রেন ওয়েভস
    const csfState = this.csf.step(0, dt);
    this.glymphatic.step(dt);
    const glymphaticState = this.glymphatic.getState();
    const oscState = this.oscillator.step(dt, this.isSleeping ? 0.4 : 1.2);

    // Phase 1 cognitive memory: biological signals now feed the cognitive substrate.
    const predictionError = Math.min(1, Math.abs(actualMotorPerformance - motorGoalTarget));
    const cognitiveMemoryState = this.cognitiveMemory.step({
      dtMs: dt,
      incomingInformation: preGatingSensoryIntensity,
      goalRelevance: motorGoalTarget,
      attention: this.thalamocorticalGating,
      distractorLoad: 1 - this.thalamocorticalGating,
      prefrontalMaintenance: corticalLaminarState.layer6CorticothalamicOutput,
      globalBroadcast: Math.max(0, Math.min(1, corticalColumnNetworkState.areas.PFC.output)),
      recurrentAmplification: Math.max(0, Math.min(1, corticalLaminarState.laminarIntegration)),
      novelty: amygdalaState.salienceArousal,
      capacityPressure: preGatingSensoryIntensity,
      predictionError,
      worldPredictionError: predictionError * 0.5,
      memoryAccess: hippocampusProxy(this.hippocampus),
      actionOutcome: 1 - predictionError,
      confidenceEstimate: hippocampusProxy(this.hippocampus),
      errorAwareness: predictionError,
      policyAdaptation: cerebellumState.deepCerebellarOutput,
      strategyMonitoring: Math.max(0, Math.min(1, corticalColumnNetworkState.areas.PFC.output)),
      reward: Math.max(0, Math.min(1, neuromodLevels.dopamineUm)),
    });

    // Phase 2: convert memory activity into learning, replay, consolidation,
    // spacing and transfer signals.
    const learningState = this.learningConsolidation.step({
      dtMs: dt,
      cognitive: cognitiveMemoryState,
      sleepFraction: this.isSleeping ? 1 : 0,
      attention: this.thalamocorticalGating,
      novelty: amygdalaState.salienceArousal,
      predictionError,
      reward: Math.max(0, Math.min(1, neuromodLevels.dopamineUm)),
      plasticity: Math.max(0, Math.min(1, developmentalState.structuralPlasticity)),
      semanticSimilarity: Math.max(0, Math.min(1, hippocampusProxy(this.hippocampus))),
      applicationSuccess: 1 - predictionError,
      workingMemoryStability: cognitiveMemoryState.workingDynamics.workingMemoryStability,
    });

    // Phase 3: explicit metacognitive monitoring, contradiction sensitivity,
    // alternative generation, causal/critical reasoning and decision quality.
    const reasoningState = this.metacognitiveReasoning.step({
      dtMs: dt,
      cognitive: cognitiveMemoryState,
      learning: learningState,
      predictionError,
      attention: this.thalamocorticalGating,
      workingMemoryStability: cognitiveMemoryState.workingDynamics.workingMemoryStability,
      curiosity: amygdalaState.salienceArousal,
      goalClarity: motorGoalTarget,
      evidenceQuality: Math.max(0, Math.min(1, cognitiveMemoryState.stats.evidenceEvents / 20)),
      contradictionSignal: predictionError,
      outcomeQuality: 1 - predictionError,
      riskTolerance: Math.max(0, Math.min(1, neuromodLevels.dopamineUm)),
      actionCompetition: Math.max(0, Math.min(1, 1 - bgState.thalamicDisinhibition)),
    });

    // Phase 4: close the brain-wide causal loop across perception, attention,
    // workspace broadcast, memory, emotion, reasoning, action, body and learning.
    const wholeBrainIntegrationState = this.wholeBrainIntegration.step({
      dtMs: dt,
      sensoryDrive: preGatingSensoryIntensity,
      thalamicRelay: thalamusState.thalamicIntegration,
      corticalIntegration: corticalColumnNetworkState.functionalIntegration,
      corticalCoherence: corticalColumnNetworkState.columnCoherence,
      hippocampalRecall: hippocampusProxy(this.hippocampus),
      amygdalaSalience: amygdalaState.salienceArousal,
      dopamine: Math.max(0, Math.min(1, neuromodLevels.dopamineUm)),
      arousal: brainstemState.arousal,
      cognitive: cognitiveMemoryState,
      learning: learningState,
      reasoning: reasoningState,
      motorPerformance: actualMotorPerformance,
      motorGoal: motorGoalTarget,
      cerebellarCorrection: cerebellumState.deepCerebellarOutput,
      bodyCoupling: Math.max(0, Math.min(1,
        0.40 * bodySeed.organCoupling + 0.25 * (1-bodySeed.homeostaticError) +
        0.20 * interoceptiveState.interoceptiveCoherence + 0.15 * brainstemState.arousal)),
      externalPredictionError: predictionError,
      executiveDrive: corticalColumnNetworkState.areas.PFC.output,
      actionSelection: bgState.thalamicDisinhibition,
    });

    // সমগ্র মস্তিষ্কের গড় এটিপি
    let totalAtp = 0;
    let neuronCount = 0;
    Object.values(cortexState.neuronAtpLevels).forEach((atp) => {
      totalAtp += atp;
      neuronCount++;
    });
    const wholeBrainAtp = neuronCount > 0 ? totalAtp / neuronCount : 100.0;

    const brainBodyClosedLoopState=this.brainBodyClosedLoop.step({dtMs:dt,body:bodyToInteroception,interoception:interoceptiveState,
      brainHomeostasis:1-bodySeed.homeostaticError,arousal:brainstemState.arousal,autonomicBias:brainstemState.arousal,
      endocrineBias:hypoState.orexinArousalDrive,actionDrive:actualMotorPerformance});
    const brainBodyHomeostasisState=this.brainBodyHomeostasis.step({dtMs:dt,energyAvailability:bodySeed.energyReserve,
      glucoseAvailability:bodySeed.glucose,osmolarity:bodySeed.hydration,temperature:bodySeed.organs.bodyTemperature,
      cardiovascularControl:bodySeed.organs.cardiacOutput,respiratoryControl:bodySeed.organs.ventilation,
      sympatheticOutput:brainstemState.arousal,parasympatheticOutput:1-brainstemState.arousal,
      interoceptiveSalience:interoceptiveState.interoceptiveArousal,hypothalamicError:bodySeed.homeostaticError,
      endocrineOutput:bodySeed.organs.cortisol,cortisol:bodySeed.organs.cortisol,vasopressin:bodySeed.organs.vasopressin,
      thyroidAxis:bodySeed.organs.thyroidDrive,sleepFraction:this.isSleeping?1:0,metabolicStress:bodySeed.inflammatoryLoad});
    const wholeOrganismHomeostasisState=this.wholeOrganismHomeostasis.step({dtMs:dt,body:bodyToInteroception,
      interoception:interoceptiveState,loop:brainBodyClosedLoopState,brainHomeostasis:1-bodySeed.homeostaticError,
      metabolicSupport:bodySeed.organCoupling,sleepState:this.isSleeping?1:0});
    const organicBodyState=this.organicBody.step({dtMs:dt,activity:Math.max(motorGoalTarget,muscleState.force),stress:unconditionedThreat,
      energyIntake:bodyFrame.energyIntake,fluidIntake:bodyFrame.fluidIntake,
      autonomicOutput:brainstemState.arousal*2-1,endocrineOutput:hypoState.orexinArousalDrive*2-1,
      respiratoryDrive:Math.max(0.05,brainstemState.arousal),temperatureDrive:bodyFrame.temperatureDrive,sleep:this.isSleeping?1:0});

    const state: OrganicBrainState = {
      timeMs: this.timeMs,
      isSleeping: this.isSleeping,
      cortexState,
      hippocampusState: hippoState,
      amygdalaState,
      basalGangliaState: bgState,
      cerebellumState,
      hypothalamusState: hypoState,
      neurovascularState: nvuState,
      gapJunctionState: gapState,
      neuromodulators: neuromodLevels,
      csf: csfState,
      glymphatic: glymphaticState,
      oscillator: oscState,
      thalamocorticalGating: this.thalamocorticalGating,
      corticoHippocampalFeedback: subiculumFeedback,
      wholeBrainAtpPercentage: wholeBrainAtp,
      thalamusState,
      corticalLaminarState,
      corticalColumnNetworkState,
      brainstemPopulationNetworkState,
      populationConnectomeState,
      brainstemState,
      distributedConnectomeState,
      developmentalPlasticityState: developmentalState,
      structuralRemodelingState,
      molecularRegulationState,
      retinaState,
      cochleaState,
      spinalCordState,
      neuromuscularJunctionState,
      muscleState,
      corpusCallosumState,
      cognitiveMemoryState,
      learningState,
      reasoningState,
      wholeBrainIntegrationState,organicBodyState,interoceptiveState,brainBodyClosedLoopState,
      brainBodyHomeostasisState,wholeOrganismHomeostasisState,
    };

    this.latestState = state;
    return state;
  }

  /**
   * Export the latest canonical biological state without advancing the brain.
   * A brain must have completed at least one step before it has a materialized
   * OrganicBrainState to export.
   */
  public exportState(): OrganicBrainSnapshot {
    if (!this.latestState) {
      throw new Error('OrganicBrain state is not materialized; call step() before exportState().');
    }

    return {
      metadata: {
        schemaVersion: ORGANIC_BRAIN_SNAPSHOT_SCHEMA_VERSION,
        kind: ORGANIC_BRAIN_SNAPSHOT_KIND,
        capturedAt: new Date().toISOString(),
        stateOwner: 'OrganicBrain',
      },
      state: structuredClone(this.latestState),
    };
  }

  /**
   * Restore only OrganicBrain-owned core runtime scalars.
   *
   * This does not claim full brain restoration; child subsystem hydration is
   * handled by later Phase 2 sub-phases.
   */
  /** Hydrate hippocampal engram state without advancing dynamics. */
  public hydrateHippocampalEngramState(state: OrganicBrainState['hippocampusState']): void {
    if (!Array.isArray(state.ca3RecurrentWeights) || !Array.isArray(state.memoryLibrary)) {
      throw new Error('OrganicBrain hippocampal engram state is incomplete.');
    }
    this.hippocampus.importEngramState({
      ca3Weights: state.ca3RecurrentWeights,
      memoryLibrary: state.memoryLibrary,
      lastAccuracy: state.lastRecallAccuracy,
    });
    if (this.latestState) {
      this.latestState = {
        ...this.latestState,
        hippocampusState: structuredClone(state),
      };
    }
  }

  /** Hydrate the cortical laminar subsystem without advancing the brain. */
  public hydrateCorticalLaminarState(state: OrganicBrainState['corticalLaminarState']): void {
    this.corticalLaminar.importState(state);
    if (this.latestState) {
      this.latestState = {
        ...this.latestState,
        corticalLaminarState: structuredClone(state),
      };
    }
  }

  /** Hydrate thalamic relay state without advancing dynamics. */
  public hydrateThalamusState(state: OrganicBrainState['thalamusState']): void {
    this.thalamus.importState(state);
    if (this.latestState) {
      this.latestState = { ...this.latestState, thalamusState: structuredClone(state) };
    }
  }

  /** Hydrate emotional valuation and conditioned-response state. */
  public hydrateAmygdalaState(state: OrganicBrainState['amygdalaState']): void {
    this.amygdala.importState(state);
    if (this.latestState) {
      this.latestState = { ...this.latestState, amygdalaState: structuredClone(state) };
    }
  }

  /** Hydrate cerebellar motor-prediction outputs and learned weights. */
  public hydrateCerebellumState(state: OrganicBrainState['cerebellumState']): void {
    this.cerebellum.importState(state);
    if (this.latestState) {
      this.latestState = { ...this.latestState, cerebellumState: structuredClone(state) };
    }
  }

  /** Hydrate circadian phase, energy reserves, and sleep pressure. */
  public hydrateHypothalamusState(state: OrganicBrainState['hypothalamusState']): void {
    this.hypothalamus.importState(state);
    if (this.latestState) {
      this.latestState = { ...this.latestState, hypothalamusState: structuredClone(state) };
    }
  }

  /** Hydrate neurovascular flow and barrier state without advancing dynamics. */
  public hydrateNeurovascularState(state: OrganicBrainState['neurovascularState']): void {
    this.neurovascularUnit.importState(state);
    if (this.latestState) {
      this.latestState = { ...this.latestState, neurovascularState: structuredClone(state) };
    }
  }

  /** Hydrate electrical-synapse conductance and snapshot output without stepping. */
  public hydrateGapJunctionState(state: OrganicBrainState['gapJunctionState']): void {
    this.interneuronGapJunction.importState(state);
    if (this.latestState) {
      this.latestState = { ...this.latestState, gapJunctionState: structuredClone(state) };
    }
  }

  /** Hydrate chemical modulation levels without advancing decay. */
  public hydrateNeuromodulatorState(state: NeuromodulatorLevels): void {
    this.neuromodulators.importState(state);
    // Reward/attention APIs mirror these levels into the cortical subsystem.
    this.neocortex.getNeuromodulatorSystem().importState(state);
    if (this.latestState) {
      this.latestState = { ...this.latestState, neuromodulators: { ...state } };
    }
  }

  public hydrateCoreRuntimeState(
    state: Pick<OrganicBrainState, 'timeMs' | 'isSleeping' | 'thalamocorticalGating'>,
  ): void {
    if (!Number.isFinite(state.timeMs) || state.timeMs < 0) {
      throw new Error('OrganicBrain timeMs must be finite and non-negative.');
    }
    if (!Number.isFinite(state.thalamocorticalGating) ||
        state.thalamocorticalGating < 0 ||
        state.thalamocorticalGating > 1) {
      throw new Error('OrganicBrain thalamocorticalGating must be within [0, 1].');
    }

    this.timeMs = state.timeMs;
    this.thalamocorticalGating = state.thalamocorticalGating;
    this.setSleepState(state.isSleeping);

    if (this.latestState) {
      this.latestState = {
        ...this.latestState,
        timeMs: this.timeMs,
        isSleeping: this.isSleeping,
        thalamocorticalGating: this.thalamocorticalGating,
      };
    }
  }

  /**
   * Restore the snapshot layers that have explicit hydration support.
   *
   * This is intentionally a partial recovery boundary: it restores only the
   * core runtime, hippocampal engram, cortical laminar, thalamic relay, amygdala, cerebellar, and hypothalamic layers. It does not
   * claim that every OrganicBrain child subsystem has been rehydrated yet.
   */
  public restoreHydratableSnapshot(snapshot: OrganicBrainSnapshot): void {
    const stable = structuredClone(snapshot);
    if (!isOrganicBrainSnapshot(stable)) {
      throw new Error('Invalid OrganicBrain snapshot.');
    }

    // Reject a late malformed subsystem before changing ANY live owner. This
    // stages only the explicitly hydratable layers, not an all-owner checkpoint.
    const staged = new OrganicBrain({corticalSubstrate:this.exportCorticalSubstrate()});
    staged.applyHydratableSnapshot(stable);
    this.applyHydratableSnapshot(stable);
  }

  private applyHydratableSnapshot(snapshot: OrganicBrainSnapshot): void {

    const state = snapshot.state;
    this.hydrateCoreRuntimeState({
      timeMs: state.timeMs,
      isSleeping: state.isSleeping,
      thalamocorticalGating: state.thalamocorticalGating,
    });
    this.hydrateHippocampalEngramState(state.hippocampusState);
    this.hydrateCorticalLaminarState(state.corticalLaminarState);
    this.hydrateThalamusState(state.thalamusState);
    this.hydrateAmygdalaState(state.amygdalaState);
    this.hydrateCerebellumState(state.cerebellumState);
    this.hydrateHypothalamusState(state.hypothalamusState);
    this.hydrateNeurovascularState(state.neurovascularState);
    this.hydrateGapJunctionState(state.gapJunctionState);
    this.hydrateNeuromodulatorState(state.neuromodulators);
  }

  public setSleepState(sleeping: boolean): void {
    this.isSleeping = sleeping;
    this.neocortex.setSleepMode(sleeping);
    this.hippocampus.getOscillator().setMode(sleeping ? 'slowWaveSleep' : 'active');
    this.oscillator.setMode(sleeping ? 'slowWaveSleep' : 'active');
    this.glymphatic.setSleepState(sleeping);
  }

  public stimulateSensoryNeuron(neuronId: string, currentNa: number): void {
    const neuron = this.neocortex.getNeuron(neuronId);
    if (neuron) {
      neuron.injectCurrent(currentNa * this.thalamocorticalGating);
    }
  }

  public triggerDopamineReward(amount: number = 1.0): void {
    this.neuromodulators.triggerRewardBurst(amount);
    this.neocortex.getNeuromodulatorSystem().triggerRewardBurst(amount);
  }

  public triggerAcetylcholineAttention(amount: number = 1.0): void {
    this.neuromodulators.triggerAttentionPulse(amount);
    this.neocortex.getNeuromodulatorSystem().triggerAttentionPulse(amount);
  }

  public getNeocortex(): NeuralCircuit185to188 {
    return this.neocortex;
  }

  /** Direct, read-only owner values. Unlike latestState, this also reflects
   * membrane/ATP updates imported by the selected audio worker. No step,
   * clock catch-up, implicit materialization or human-calibration claim. */
  public getCurrentDialogueState() {
    const ids=Object.keys(this.neocortex.getOwnedClockReadout().membraneTimesMs);
    const levels=ids.map(id=>this.neocortex.getNeuron(id)!.getMitochondria().getState().atpPercentage);
    return {dopamineUm:this.neuromodulators.getLevels().dopamineUm,
      fearLevel:this.amygdala.getFearLevel(),thalamicGating:this.thalamocorticalGating,
      atpPercentage:levels.length?levels.reduce((sum,value)=>sum+value,0)/levels.length:0};
  }

  public getHippocampus(): HippocampusCircuit {
    return this.hippocampus;
  }
  /** Structured perceptual/supervised features, not automatic text semantics. */
  public learnExperience(input:unknown){return this.hippocampus.learnExperience(input);}
  public recallExperience(input:unknown,topK?:number){return this.hippocampus.recallExperience(input,topK);}
  public observeExperience(input:unknown){return this.hippocampus.observeExperience(input);}
  public recallAssembly(input:unknown){return this.hippocampus.recallAssembly(input);}
  public queueAnatomicalInput(input:ReadonlyMap<string,number>,learn:boolean){this.hippocampus.queueAnatomicalInput(input,learn);}

  public getAmygdala(): Amygdala {
    return this.amygdala;
  }

  public getBasalGanglia(): BasalGanglia {
    return this.basalGanglia;
  }

  public getCerebellum(): Cerebellum {
    return this.cerebellum;
  }

  public getHypothalamus(): Hypothalamus {
    return this.hypothalamus;
  }

  public getNeurovascularUnit(): NeurovascularUnit {
    return this.neurovascularUnit;
  }

  public getGapJunction(): GapJunction {
    return this.interneuronGapJunction;
  }

  public getGlymphatic(): GlymphaticEngine {
    return this.glymphatic;
  }

  public getOscillator(): NeuralOscillator {
    return this.oscillator;
  }

  public getCSF(): CerebrospinalFluid {
    return this.csf;
  }

  public getThalamus(): Thalamus { return this.thalamus; }
  public getCorticalLaminarArchitecture(): CorticalLaminarArchitecture { return this.corticalLaminar; }
  public getCorticalColumnNetwork(): CorticalColumnNetwork { return this.corticalColumnNetwork; }
  public getBrainstem(): Brainstem { return this.brainstem; }
  public getBrainstemPopulationNetwork(): BrainstemPopulationNetwork { return this.brainstemPopulationNetwork; }
  public getPopulationConnectome(): PopulationDistributedConnectome { return this.populationConnectome; }
  public getDistributedConnectome(): DistributedConnectomeArchitecture { return this.distributedConnectome; }
  public getDevelopmentalPlasticity(): DevelopmentalPlasticityEngine { return this.developmentalPlasticity; }
  public getStructuralRemodeling(): DevelopmentalStructuralRemodeling { return this.structuralRemodeling; }
  public getMolecularRegulation(): MolecularRegulationEngine { return this.molecularRegulation; }
  public getRetina(): Retina { return this.retina; }
  public getCochlea(): Cochlea { return this.cochlea; }
  public getSpinalCord(): SpinalCord { return this.spinalCord; }
  public getNeuromuscularJunction(): NeuromuscularJunction { return this.neuromuscularJunction; }
  public getMuscle(): Muscle { return this.muscle; }
  public getCorpusCallosum(): CorpusCallosum { return this.corpusCallosum; }
  public getCognitiveMemory(): CognitiveMemoryEngine { return this.cognitiveMemory; }
  public getLearningConsolidation(): LearningConsolidationEngine { return this.learningConsolidation; }
  public getMetacognitiveReasoning(): MetacognitiveReasoningEngine { return this.metacognitiveReasoning; }
  public getWholeBrainIntegration(): WholeBrainIntegrationEngine { return this.wholeBrainIntegration; }
  /** Limited clock audit. Does not repair drift or certify unlisted regional owners. */
  public getOwnedClockReport() {
    const cortex=this.neocortex.getOwnedClockReadout();
    const cognition=this.cognitiveMemory.snapshot();
    const clocksMs={controller:this.timeMs,circuit:cortex.circuitTimeMs,
      'cognition:memory':cognition.timeMs,
      'cognition:uncertainty':cognition.confidence.timeMs,
      'cognition:self-evaluation':cognition.selfEvaluation.timeMs,
      'cognition:learning':this.learningConsolidation.snapshot().timeMs,
      'cognition:reasoning':this.metacognitiveReasoning.snapshot().timeMs,
      'cognition:integration':this.wholeBrainIntegration.getState().timeMs,
      'sensory:retina':this.retina.getState().timeMs,
      'sensory:cochlea':this.cochlea.getState().timeMs,
      'region:connectome':this.distributedConnectome.getState().timeMs,
      'region:hippocampus':this.hippocampus.getState().timeMs,
      'learning:assemblies':this.hippocampus.getAssemblies().getState().timeMs,
      ...(this.hippocampus.getAnatomicalState()?{'anatomy:cable':this.hippocampus.getAnatomicalState()!.timeMs}:{}),
      'oscillator:brain':this.oscillator.getState().timeMs,
      'oscillator:cortex':this.neocortex.getOscillator().getState().timeMs,
      'oscillator:hippocampus':this.hippocampus.getOscillator().getState().timeMs,
      body:this.organicBody.getState().timeMs,
      'body:interoception':this.interoceptiveEncoding.getState().timeMs,
      'body:closed-loop':this.brainBodyClosedLoop.getState().timeMs,
      'body:organism-homeostasis':this.wholeOrganismHomeostasis.getState().timeMs,...Object.fromEntries(
        Object.entries(cortex.membraneTimesMs).map(([id,time])=>[`membrane:${id}`,time]))};
    const toleranceMs=1e-6; // Numerical comparison tolerance, not physiological latency.
    const mismatchedOwners=Object.entries(clocksMs).filter(([,time])=>
      !Number.isFinite(time)||Math.abs(time-this.timeMs)>toleranceMs).map(([id])=>id);
    return {schema:'oi.owned-clock-audit.v1' as const,
      scope:'controller-circuit-body-cognition-selected-regions-and-oscillators' as const,clocksMs,toleranceMs,
      mismatchedOwners,aligned:mismatchedOwners.length===0,allOwnersAudited:false as const,
      alignmentScope:'reported-independent-clock-readouts-only' as const,
      coverage:{includedOwnerIds:Object.keys(clocksMs),unverifiedOwnerGroups:[
        'other regional/population and molecular internal dynamics',
        'axon/dendrite/synapse internal clocks, call-indexed updates and delay queues',
        'glial/pituitary/speech-motor accumulated time: no independent public clock readout',
        'external ear/nerve/routing and experimental vocal owners',
      ]},
      humanTimingValidated:false as const};
  }

  public getOrganicBody(): OrganicBodySystemEngine { return this.organicBody; }
  /** Discover actual direct owner roots, not a claim that a method name proves
   * complete serialization. Nested circuit owners still need a closure audit. */
  public getRecoveryOwnerManifest(){
    const fullSelected=new Set(['retina','cochlea','organicBody','interoceptiveEncoding',
      'brainBodyClosedLoop','brainBodyHomeostasis','wholeOrganismHomeostasis','oscillator','csf','glymphatic','neuromodulators','neurovascularUnit','hippocampus','distributedConnectome']);
    const partialSelected=new Set(['neocortex']);
    const owners=Object.entries(this).filter(([id,value])=>value!==null&&typeof value==='object'&&
      !['latestState','corticalSubstrate'].includes(id)).map(([id,value])=>{
      const owner=value as Record<string,unknown>;
      return {id,implementation:value.constructor.name,
        checkpointApi:{export:typeof owner.exportCheckpoint==='function',validate:typeof owner.validateCheckpoint==='function',
          import:typeof owner.importCheckpoint==='function'},
        selectedCoverage:fullSelected.has(id)?'declared-owner':partialSelected.has(id)?'partial-owner':'not-in-bundle'};
    }).sort((a,b)=>a.id.localeCompare(b.id));
    return {schema:'oi.recovery-owner-manifest.v1' as const,scope:'actual-direct-controller-owner-roots-only' as const,
      owners,uncoveredOrPartialOwnerIds:owners.filter(o=>o.selectedCoverage!=='declared-owner').map(o=>o.id),
      controllerScalars:Object.entries(this).filter(([id,value])=>!['latestState','corticalSubstrate'].includes(id)&&
        (typeof value==='number'||typeof value==='boolean'||typeof value==='string')).map(([id])=>id).sort(),
      derivedReports:['latestState'],configuration:['corticalSubstrate'],
      corticalInventory:this.neocortex.getRecoveryOwnerManifest(),
      nestedClosureAudited:false as const,fullBrainRecovery:false as const,
      checkpointApiIsContinuationProof:false as const};
  }
  /** One synchronous selected-owner transaction at an EXISTING matching
   * controller/circuit clock. Not restart hydration or a whole-brain rewind. */
  public captureSelectedPhysicalCheckpoint(){
    if(!this.getOwnedClockReport().aligned)throw new Error('Selected capture requires aligned reported clocks');
    const cp={schema:'oi.selected-physical-owners.v10' as const,
      scope:'same-anchor-physical-owners-not-whole-brain' as const,wholeBrainContinuation:false as const,
      anchorTimeMs:this.timeMs,controllerContext:{sleeping:this.isSleeping,gating:this.thalamocorticalGating,ageDays:this.biologicalAgeDays},
      membranes:this.exportCorticalMembraneCheckpoint(),synapses:this.neocortex.exportSynapticCheckpoint(),
      propagation:this.neocortex.exportPropagationCheckpoint(),body:captureBodyLoop(this.bodyLoopOwners(),this.timeMs),
      circuitBoundary:this.neocortex.exportRuntimeBoundaryCheckpoint(),sensoryRegions:this.neocortex.exportSensoryRegionCheckpoint(),
      regionalNetwork:this.distributedConnectome.exportCheckpoint(),
      localRegulators:this.neocortex.exportLocalRegulatorCheckpoint(),
      cellularPopulations:this.neocortex.exportCellularPopulationCheckpoint(),
      memorySupport:{cortex:this.neocortex.exportMemoryRegulatorCheckpoint(),hippocampus:this.hippocampus.exportCheckpoint()},
      metabolicSupport:{regulators:this.neocortex.exportEnergyRegulatorCheckpoint(),routing:this.neocortex.exportMetabolicRoutingCheckpoint()},
      fluidSupport:{cortex:this.neocortex.exportFluidSupportCheckpoint(),controller:{
        csf:this.csf.exportCheckpoint(),glymphatic:this.glymphatic.exportCheckpoint(),
        neuromodulators:this.neuromodulators.exportCheckpoint(),neurovascular:this.neurovascularUnit.exportCheckpoint()}},
      sensory:{retina:this.retina.exportCheckpoint(),cochlea:this.cochlea.exportCheckpoint()},
      oscillators:{brain:this.oscillator.exportCheckpoint(),cortex:this.neocortex.getOscillator().exportCheckpoint()}};
    this.validateSelectedPhysicalCheckpoint(cp);return cp;
  }
  public validateSelectedPhysicalCheckpoint(input:unknown):ReturnType<OrganicBrain['captureSelectedPhysicalCheckpoint']>{
    const raw=input as ReturnType<OrganicBrain['captureSelectedPhysicalCheckpoint']>;
    if(['oi.selected-physical-owners.v1','oi.selected-physical-owners.v2','oi.selected-physical-owners.v3','oi.selected-physical-owners.v4','oi.selected-physical-owners.v5','oi.selected-physical-owners.v6','oi.selected-physical-owners.v7','oi.selected-physical-owners.v8','oi.selected-physical-owners.v9'].includes((input as {schema?:string})?.schema??''))
      throw new Error('Earlier selected physical format lacks supported owner history; explicit migration required');
    if(!raw||raw.schema!=='oi.selected-physical-owners.v10'||raw.scope!=='same-anchor-physical-owners-not-whole-brain'||
      raw.wholeBrainContinuation!==false||!Number.isFinite(raw.anchorTimeMs)||raw.anchorTimeMs<0||
      Math.abs(raw.anchorTimeMs-this.timeMs)>1e-6)throw new Error('Invalid selected recovery anchor/scope');
    if(Object.keys(raw).sort().join()!=='anchorTimeMs,body,cellularPopulations,circuitBoundary,controllerContext,fluidSupport,localRegulators,membranes,memorySupport,metabolicSupport,oscillators,propagation,regionalNetwork,schema,scope,sensory,sensoryRegions,synapses,wholeBrainContinuation'||
      !raw.sensory||Object.keys(raw.sensory).sort().join()!=='cochlea,retina'||
      !raw.oscillators||Object.keys(raw.oscillators).sort().join()!=='brain,cortex')
      throw new Error('Invalid selected recovery owner shape');
    const context={sleeping:this.isSleeping,gating:this.thalamocorticalGating,ageDays:this.biologicalAgeDays};
    compatibleConfig(raw.controllerContext,context);
    // Selected owners may be repaired, but an unselected reported clock cannot
    // be teleported by this API. Never rewrite the controller/circuit clock.
    const supported=(id:string)=>id==='body'||id.startsWith('body:')||id.startsWith('membrane:')||
      id.startsWith('oscillator:')||id==='region:hippocampus'||id==='region:connectome'||id==='learning:assemblies'||id==='anatomy:cable'||id==='sensory:retina'||id==='sensory:cochlea';
    if(this.getOwnedClockReport().mismatchedOwners.some(id=>!supported(id)))throw new Error('Unselected recovery clock drift');
    const membranes=this.validateCorticalMembraneCheckpoint(raw.membranes);
    const synapses=this.neocortex.validateSynapticCheckpoint(raw.synapses);
    const propagation=this.neocortex.validatePropagationCheckpoint(raw.propagation);
    const body=validateBodyLoop(raw.body,this.bodyLoopOwners(),this.timeMs);
    const circuitBoundary=this.neocortex.validateRuntimeBoundaryCheckpoint(raw.circuitBoundary);
    const sensoryRegions=this.neocortex.validateSensoryRegionCheckpoint(raw.sensoryRegions);
    const regionalNetwork=this.distributedConnectome.validateCheckpoint(raw.regionalNetwork);
    const localRegulators=this.neocortex.validateLocalRegulatorCheckpoint(raw.localRegulators);
    const cellularPopulations=this.neocortex.validateCellularPopulationCheckpoint(raw.cellularPopulations);
    if(!raw.memorySupport||Object.keys(raw.memorySupport).sort().join()!=='cortex,hippocampus')
      throw new Error('Invalid memory support owners');
    const memorySupport={cortex:this.neocortex.validateMemoryRegulatorCheckpoint(raw.memorySupport.cortex),
      hippocampus:this.hippocampus.validateCheckpoint(raw.memorySupport.hippocampus)};
    if(!raw.metabolicSupport||Object.keys(raw.metabolicSupport).sort().join()!=='regulators,routing')
      throw new Error('Invalid metabolic support owners');
    const metabolicSupport={regulators:this.neocortex.validateEnergyRegulatorCheckpoint(raw.metabolicSupport.regulators),
      routing:this.neocortex.validateMetabolicRoutingCheckpoint(raw.metabolicSupport.routing)};
    if(!raw.fluidSupport||Object.keys(raw.fluidSupport).sort().join()!=='controller,cortex'||
      !raw.fluidSupport.controller||Object.keys(raw.fluidSupport.controller).sort().join()!=='csf,glymphatic,neuromodulators,neurovascular')
      throw new Error('Invalid fluid support owners');
    const fluidSupport={cortex:this.neocortex.validateFluidSupportCheckpoint(raw.fluidSupport.cortex),controller:{
      csf:this.csf.validateCheckpoint(raw.fluidSupport.controller.csf),
      glymphatic:this.glymphatic.validateCheckpoint(raw.fluidSupport.controller.glymphatic),
      neuromodulators:this.neuromodulators.validateCheckpoint(raw.fluidSupport.controller.neuromodulators),
      neurovascular:this.neurovascularUnit.validateCheckpoint(raw.fluidSupport.controller.neurovascular)}};
    if(fluidSupport.controller.glymphatic.runtime.isSleeping!==context.sleeping||
      fluidSupport.cortex.glymphatic.runtime.isSleeping!==context.sleeping)
      throw new Error('Selected fluid support sleep context mismatch');
    const sensory={retina:this.retina.validateCheckpoint(raw.sensory?.retina),cochlea:this.cochlea.validateCheckpoint(raw.sensory?.cochlea)};
    const oscillators={brain:this.oscillator.validateCheckpoint(raw.oscillators?.brain),
      cortex:this.neocortex.getOscillator().validateCheckpoint(raw.oscillators?.cortex)};
    // Subtree validators own their variable histories and nullable profile;
    // do not force these through the numeric-only checkpointTree helper.
    const cp={schema:raw.schema,scope:raw.scope,wholeBrainContinuation:false as const,
      anchorTimeMs:raw.anchorTimeMs,controllerContext:context,membranes,synapses,propagation,body,circuitBoundary,sensoryRegions,regionalNetwork,localRegulators,cellularPopulations,memorySupport,metabolicSupport,fluidSupport,sensory,oscillators};
    const times=[...cp.membranes.membranes.neurons.map(n=>n.checkpoint.runtime.timeMs),
      ...cp.propagation.arbors.map(n=>n.checkpoint.timeMs),
      cp.memorySupport.cortex.anchorTimeMs,cp.memorySupport.hippocampus.timeMs,cp.regionalNetwork.state.timeMs,
      cp.circuitBoundary.timeMs,cp.localRegulators.anchorTimeMs,cp.cellularPopulations.anchorTimeMs,cp.sensory.retina.state.timeMs,cp.sensory.cochlea.state.timeMs,...Object.values(cp.oscillators).map(o=>o.timeMs)];
    if(times.some(t=>Math.abs(t-cp.anchorTimeMs)>1e-6))throw new Error('Selected owner checkpoint clock mismatch');
    // Existing kernel does not step unprotected pruned edge axons. Preserve
    // their frozen local clock; never fake a catch-up to the controller time.
    const pruned=new Set(cp.localRegulators.microglia.trackedSynapses.filter(r=>r.isPruned).map(r=>r.id));
    for(const axon of cp.propagation.axons){
      const edge=cp.synapses.connections.find(e=>e.id===axon.id)!;
      const pnn=new PerineuronalNets();if(edge.pnn.length)pnn.importCheckpoint(edge.pnn[0]);
      const inactive=pruned.has(axon.id)&&(!edge.pnn.length||!pnn.isProtectedFromPruning());
      if(axon.checkpoint.timeMs>cp.anchorTimeMs+1e-6||(!inactive&&Math.abs(axon.checkpoint.timeMs-cp.anchorTimeMs)>1e-6))
        throw new Error('Selected axon checkpoint clock mismatch');
    }
    return cp;
  }
  public restoreSelectedPhysicalCheckpoint(input:unknown):void{
    const cp=this.validateSelectedPhysicalCheckpoint(input); // every owner validates before the first import
    this.importCorticalMembraneCheckpoint(cp.membranes);
    this.neocortex.importSynapticCheckpoint(cp.synapses);this.neocortex.importPropagationCheckpoint(cp.propagation);
    this.neocortex.importRuntimeBoundaryCheckpoint(cp.circuitBoundary);this.neocortex.importSensoryRegionCheckpoint(cp.sensoryRegions);
    this.distributedConnectome.importCheckpoint(cp.regionalNetwork);
    this.neocortex.importLocalRegulatorCheckpoint(cp.localRegulators);
    this.neocortex.importCellularPopulationCheckpoint(cp.cellularPopulations);
    this.neocortex.importMemoryRegulatorCheckpoint(cp.memorySupport.cortex);
    this.hippocampus.importCheckpoint(cp.memorySupport.hippocampus);
    this.neocortex.importEnergyRegulatorCheckpoint(cp.metabolicSupport.regulators);
    this.neocortex.importMetabolicRoutingCheckpoint(cp.metabolicSupport.routing);
    this.neocortex.importFluidSupportCheckpoint(cp.fluidSupport.cortex);
    this.csf.importCheckpoint(cp.fluidSupport.controller.csf);
    this.glymphatic.importCheckpoint(cp.fluidSupport.controller.glymphatic);
    this.neuromodulators.importCheckpoint(cp.fluidSupport.controller.neuromodulators);
    this.neurovascularUnit.importCheckpoint(cp.fluidSupport.controller.neurovascular);
    restoreBodyLoop(cp.body,this.bodyLoopOwners(),this.timeMs);
    this.retina.importCheckpoint(cp.sensory.retina);this.cochlea.importCheckpoint(cp.sensory.cochlea);
    this.oscillator.importCheckpoint(cp.oscillators.brain);this.neocortex.getOscillator().importCheckpoint(cp.oscillators.cortex);
    // Avoid publishing a pre-repair mixed report. Owners are readable directly;
    // the next real controller frame materializes a new aggregate report.
    this.latestState=null;
  }
  private bodyLoopOwners():BodyLoopOwners {
    return {body:this.organicBody,interoception:this.interoceptiveEncoding,closedLoop:this.brainBodyClosedLoop,
      brainHomeostasis:this.brainBodyHomeostasis,organism:this.wholeOrganismHomeostasis};
  }
  private assertBodyLoopRecoveryAnchor():void {
    const report=this.getOwnedClockReport();
    // This checkpoint restores body owners only; do not widen its recovery
    // contract merely because the diagnostic report now includes more clocks.
    if(Object.entries(report.clocksMs).some(([id,time])=>(id==='controller'||id==='circuit'||id.startsWith('membrane:'))&&
      (!Number.isFinite(time)||Math.abs(time-this.timeMs)>report.toleranceMs)))
      throw new Error('Controller/cortical clocks must align before selected body recovery');
  }
  public exportBodyLoopCheckpoint(){
    this.assertBodyLoopRecoveryAnchor();return captureBodyLoop(this.bodyLoopOwners(),this.timeMs);
  }
  public importBodyLoopCheckpoint(input:unknown):void{
    this.assertBodyLoopRecoveryAnchor();restoreBodyLoop(input,this.bodyLoopOwners(),this.timeMs);
    // latestState is a report, not an owner. Do not retain stale pre-restore body values.
    if(this.latestState)this.latestState={...this.latestState,
      organicBodyState:this.organicBody.getState(),interoceptiveState:this.interoceptiveEncoding.getState(),
      brainBodyClosedLoopState:this.brainBodyClosedLoop.getState(),brainBodyHomeostasisState:this.brainBodyHomeostasis.getState(),
      wholeOrganismHomeostasisState:this.wholeOrganismHomeostasis.getState()};
  }
  public getInteroceptiveEncoding(): InteroceptiveEncodingEngine { return this.interoceptiveEncoding; }
  public getBrainBodyClosedLoop(): BrainBodyClosedLoopEngine { return this.brainBodyClosedLoop; }
  public getBrainBodyHomeostasis(): BrainBodyHomeostasisEngine { return this.brainBodyHomeostasis; }
  public getWholeOrganismHomeostasis(): WholeOrganismHomeostasisEngine { return this.wholeOrganismHomeostasis; }
  public setBiologicalAgeDays(ageDays: number): void {
    if (!Number.isFinite(ageDays) || ageDays < 0) throw new Error('ageDays must be finite and non-negative');
    this.biologicalAgeDays = ageDays;
  }

  public reset(): void {
    this.latestState = null;
    this.timeMs = 0;
    this.isSleeping = false;
    this.thalamocorticalGating = 1.0;
    this.neocortex.reset();
    this.hippocampus.reset();
    this.amygdala.reset();
    this.basalGanglia.reset();
    this.cerebellum.reset();
    this.hypothalamus.reset();
    this.neurovascularUnit.reset();
    this.interneuronGapJunction.reset();
    this.neuromodulators.reset();
    this.csf.reset();
    this.glymphatic.reset();
    this.oscillator.reset();
    this.thalamus.reset();
    this.corticalLaminar.reset();
    this.corticalColumnNetwork.reset();
    this.brainstemPopulationNetwork.reset();
    this.populationConnectome.reset();
    this.brainstem.reset();
    this.distributedConnectome.reset();
    this.developmentalPlasticity.reset();
    this.structuralRemodeling.reset();
    this.molecularRegulation.reset();
    this.retina.reset();
    this.cochlea.reset();
    this.spinalCord.reset();
    this.neuromuscularJunction.reset();
    this.muscle.reset();
    this.corpusCallosum.reset();
    this.cognitiveMemory.reset();
    this.learningConsolidation.reset();
    this.metacognitiveReasoning.reset();
    this.wholeBrainIntegration.reset();
    this.organicBody.reset();
    this.interoceptiveEncoding.reset();
    this.brainBodyClosedLoop.reset();
    this.brainBodyHomeostasis.reset();
    this.wholeOrganismHomeostasis.reset();
  }
}
