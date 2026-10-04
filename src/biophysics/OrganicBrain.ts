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
import { HippocampusCircuit, type HippocampusState } from './HippocampusCircuit';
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

  // ২. বায়োকেমিক্যাল ও তরল পরিবেশ
  private neuromodulators: NeuromodulatorSystem;
  private csf: CerebrospinalFluid;
  private glymphatic: GlymphaticEngine;
  private oscillator: NeuralOscillator;

  private timeMs: number = 0;
  private isSleeping: boolean = false;
  private thalamocorticalGating: number = 1.0;

  constructor() {
    this.neocortex = new NeuralCircuit185to188();
    this.hippocampus = new HippocampusCircuit();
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

    this.neuromodulators = new NeuromodulatorSystem();
    this.csf = new CerebrospinalFluid();
    this.glymphatic = new GlymphaticEngine();
    this.oscillator = new NeuralOscillator();

    this.wireCorticoThalamicTopology();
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
   * সম্পূর্ণ মানব জৈব মস্তিষ্কের এক সমন্বিত লাইভ স্টেপ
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
    this.timeMs += dt;

    // ১. হাইপোথ্যালামাস সার্কাডিয়ান ড্রাইভ ও স্লিপ-ওয়েক রিকমেন্ডেশন
    const hypoState = this.hypothalamus.step(dt, this.isSleeping, 0.02);
    let totalSensoryIntensity = 0;
    let rawSensoryIntensity = 0;
    externalSensoryInput.forEach((current) => { rawSensoryIntensity += Math.abs(current); });
    const visualAfferent = Math.min(1, Math.max(0, Math.abs(externalSensoryInput.get('Visual_Afferent') ?? 0) / 10));
    const auditoryAfferent = Math.min(1, Math.max(0, Math.abs(externalSensoryInput.get('Auditory_Afferent') ?? 0) / 10));
    const somatosensoryAfferent = Math.min(1, Math.max(0, Math.abs(externalSensoryInput.get('Somatosensory_Afferent') ?? 0) / 10));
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

    // ৬. authoritative thalamus: first-order + higher-order + TRN + intralaminar
    const previousLaminar = this.corticalLaminar.getState();
    const thalamusState = this.thalamus.step({
      dtMs: dt,
      visualDrive: Math.max(retinaState.opticNerveDrive, Math.min(1, Math.max(0, rawSensoryIntensity / 12))),
      auditoryDrive: Math.max(cochleaState.auditoryNerveDrive, Math.min(1, Math.max(0, rawSensoryIntensity / 14))),
      somatosensoryDrive: Math.max(somatosensoryAfferent, Math.min(1, Math.max(0, rawSensoryIntensity / 16))),
      motorDrive: motorGoalTarget,
      cognitiveDrive: preGatingSensoryIntensity,
      limbicDrive: amygdalaState.salienceArousal,
      corticalFeedback: previousLaminar.layer6CorticothalamicOutput,
      brainstemArousal: Math.max(brainstemState.ascendingArousalDrive, brainstemPopulationNetworkState.ascendingDrive),
      neuromodulatoryGain: 1 + brainstemState.locusCoeruleus * 0.5,
      sleepFraction: this.isSleeping ? 1 : 0,
    });
    this.thalamocorticalGating = this.isSleeping
      ? Math.min(0.12, thalamusState.thalamocorticalGate)
      : thalamusState.thalamocorticalGate;

    const gatedSensoryInput = new Map<string, number>();
    externalSensoryInput.forEach((current, id) => {
      const gated = current * this.thalamocorticalGating;
      gatedSensoryInput.set(id, gated);
      totalSensoryIntensity += Math.abs(gated);
    });

    // ৭. নিওকর্টেক্স সিমুলেশন (সোমা, ডেনড্রাইটিক ক্যাবল, মায়েলিন, অ্যাস্ট্রোসাইট)
    const socialSignal = Math.max(0, Math.min(1, amygdalaState.salienceArousal));
    const cortexState = this.neocortex.step(dt, gatedSensoryInput, { memoryLearningDrive: Math.max(0, Math.min(1, totalSensoryIntensity / 10)), sleepState: this.isSleeping ? 'NREM' : 'Wake', languageExposure: Math.max(0, Math.min(1, totalSensoryIntensity / 10)), conversationSalience: socialSignal, socialCue: socialSignal, observedBehavior: Math.max(0, Math.min(1, totalSensoryIntensity / 10)), observedEmotion: socialSignal, observedOutcome: Math.max(0, Math.min(1, totalSensoryIntensity / 10)), identityCue: Math.max(0, Math.min(1, totalSensoryIntensity / 10)), socialNovelty: Math.max(0, Math.min(1, totalSensoryIntensity / 10)), observedAction: Math.max(0, Math.min(1, totalSensoryIntensity / 10)), socialFeedback: socialSignal, socialReward: Math.max(0, Math.min(1, totalSensoryIntensity / 10)), observedReliability: Math.max(0, Math.min(1, 1 - socialSignal * 0.2)), reciprocity: socialSignal, personEncounter, personalMemory2, organicBody, externalWorld, ...sensorimotor });
    const leftCorticalDrive = Math.max(0, Math.min(1, ((cortexState.neuronVoltages['Sensory_A1'] ?? -65) + 70) / 100));
    const rightCorticalDrive = Math.max(0, Math.min(1, ((cortexState.neuronVoltages['Sensory_A2'] ?? -65) + 70) / 100));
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
    const vPv1 = cortexState.neuronVoltages['Inhibitory_PV1'] ?? -65.0;
    const vPv2 = cortexState.neuronVoltages['Inhibitory_PV2'] ?? -65.0;
    const gapState = this.interneuronGapJunction.step(vPv1, vPv2);

    // ৬. কর্টেক্স থেকে হিপোক্যাম্পাসে তথ্য প্রবাহ (Cortex -> Entorhinal Cortex EC):
    const vA1 = cortexState.neuronVoltages['Sensory_A1'] ?? -65.0;
    const vA2 = cortexState.neuronVoltages['Sensory_A2'] ?? -65.0;
    const vB1 = cortexState.neuronVoltages['Associative_B1'] ?? -65.0;
    const vB2 = cortexState.neuronVoltages['Associative_B2'] ?? -65.0;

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
    const hippoState = this.hippocampus.step(dt);

    // ৭. হিপোক্যাম্পো-কর্টিক্যাল ফিডব্যাক (Subiculum -> Cortex):
    const subiculumFeedback = hippoState.subiculumOutput;
    const feedbackCurrentToB1 = (subiculumFeedback[0] + subiculumFeedback[2]) * 3.5;
    if (feedbackCurrentToB1 > 0) {
      const b1Neuron = this.neocortex.getNeuron('Associative_B1');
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

    // সমগ্র মস্তিষ্কের গড় এটিপি
    let totalAtp = 0;
    let neuronCount = 0;
    Object.values(cortexState.neuronAtpLevels).forEach((atp) => {
      totalAtp += atp;
      neuronCount++;
    });
    const wholeBrainAtp = neuronCount > 0 ? totalAtp / neuronCount : 100.0;

    return {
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
    };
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

  public getHippocampus(): HippocampusCircuit {
    return this.hippocampus;
  }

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
  public setBiologicalAgeDays(ageDays: number): void {
    if (!Number.isFinite(ageDays) || ageDays < 0) throw new Error('ageDays must be finite and non-negative');
    this.biologicalAgeDays = ageDays;
  }

  public reset(): void {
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
  }
}
