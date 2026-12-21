/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module 12: HippocampusCircuit — হিপোক্যাম্পাল ট্রাই-সিন্যাপ্টিক মেমরি সার্কিট
 * 
 * বায়োলজিক্যাল মেমরি আর্কিটেকচার:
 *   ১. পারফোরেন্ট পাথ (Perforant Path): Entorhinal Cortex (EC) -> Dentate Gyrus (DG)।
 *   ২. ডেনটেট জাইরাস (Dentate Gyrus - Granule Cells):
 *      - স্পার্স ফায়ারিং ও শক্তিশালী ফিডব্যাক ইনহিবিশন।
 *      - মেকানিজম: Pattern Separation (দুটি ৮০% ওভারল্যাপিং স্মৃতিকে অর্থোগোনাল ও পৃথক কোডে রূপান্তর)।
 *   ৩. মসি ফাইবার্স ও CA3 রিকারেন্ট কোলেটরালস (Mossy Fibers -> CA3 Pyramidal):
 *      - CA3 নিউরনগুলো নিজেদের মধ্যে ঘন জালিকা দিয়ে যুক্ত (CA3 -> CA3 Recurrent Collaterals)।
 *      - মেকানিজম: Auto-Associative Pattern Completion (অসম্পূর্ণ বা নয়েজযুক্ত সংকেত থেকে পূর্ণ স্মৃতি রিকল)।
 *   ৪. শ্যাফার কোলেটরালস ও CA1 কম্পারেটর (Schaffer Collaterals -> CA1):
 *      - CA3 থেকে আগত স্মৃতি এবং EC থেকে সরাসরি আসা সংকেতের তুলনা (Novelty/Mismatch Detection)।
 *   ৫. সাবিকুলাম (Subiculum): কর্টেক্সে মেমরি কনসোলিডেশনের আউটপুট গেটওয়ে।
 */

import { NeuralOscillator, type OscillatorState } from './NeuralOscillator';
import { BiologicalMemorySubstrateEngine, type MemorySubstrateState } from './BiologicalMemorySubstrateEngine';
import { HippocampalCorticalIntegrationEngine, type HippocampalCorticalState } from './HippocampalCorticalIntegrationEngine';
import {checkpointTree,checkpointRange} from './checkpointValidation';
import {GrowingAssociativeMemory,type GrowingMemoryConfig} from './GrowingAssociativeMemory';
import {AdaptiveAssemblyMemory} from './AdaptiveAssemblyMemory';
import {AnatomicalLearningBridge,type AnatomicalLearningConfig} from './AnatomicalLearningBridge';

export interface HippocampusState {
  experienceMemory:ReturnType<GrowingAssociativeMemory['getState']>;
  assemblies:ReturnType<AdaptiveAssemblyMemory['getState']>;
  timeMs: number;
  ecActivity: number[];
  dgActivity: number[];
  ca3Activity: number[];
  ca1Activity: number[];
  subiculumOutput: number[];
  lastRecallAccuracy: number;
  mismatchScore: number;
  storedMemoriesCount: number;
  oscillatorState: OscillatorState;
  memorySubstrate: MemorySubstrateState;
  hippocampalCorticalIntegration: HippocampalCorticalState;
  ca3RecurrentWeights: number[][];
  memoryLibrary: number[][];
}

export class HippocampusCircuit {
  private readonly vectorSize: number = 8; // ৮-ডাইমেনশনাল বায়োলজিক্যাল ফিচার ভেক্টর
  private timeMs: number = 0;

  // নোড অ্যাক্টিভেশন স্টেট
  private ecActivity: number[];
  private dgActivity: number[];
  private ca3Activity: number[];
  private ca1Activity: number[];
  private subiculumOutput: number[];

  // CA3 রিকারেন্ট হেবিয়ান অটো-অ্যাসোসিয়েটিভ ওয়েট ম্যাট্রিক্স (৮ x ৮)
  private ca3RecurrentWeights: number[][];

  // সংরক্ষিত স্মৃতির তালিকা
  private memoryLibrary: number[][] = [];
  private lastAccuracy: number = 100.0;
  private mismatchScore: number = 0.0;

  // ব্রেন ওয়েভ অসিলেটর (থিটা-গামা সমন্বয়)
  private oscillator: NeuralOscillator;
  private memorySubstrate: BiologicalMemorySubstrateEngine;
  private hippocampalCorticalIntegration: HippocampalCorticalIntegrationEngine;
  private experienceMemory:GrowingAssociativeMemory;
  private assemblies:AdaptiveAssemblyMemory;
  private anatomy?:AnatomicalLearningBridge;

  constructor(experienceCapacity:Partial<GrowingMemoryConfig>={},anatomy?:AnatomicalLearningConfig) {
    this.experienceMemory=new GrowingAssociativeMemory(experienceCapacity);
    this.assemblies=new AdaptiveAssemblyMemory(experienceCapacity);
    if(anatomy)this.anatomy=new AnatomicalLearningBridge(anatomy);
    this.ecActivity = new Array(this.vectorSize).fill(0);
    this.dgActivity = new Array(this.vectorSize).fill(0);
    this.ca3Activity = new Array(this.vectorSize).fill(0);
    this.ca1Activity = new Array(this.vectorSize).fill(0);
    this.subiculumOutput = new Array(this.vectorSize).fill(0);

    // ৮x৮ অটো-অ্যাসোসিয়েটিভ ম্যাট্রিক্স ইনিশিয়ালাইজেশন
    this.ca3RecurrentWeights = Array.from({ length: this.vectorSize }, () =>
      new Array(this.vectorSize).fill(0)
    );

    this.oscillator = new NeuralOscillator();
    this.memorySubstrate = new BiologicalMemorySubstrateEngine();
    this.hippocampalCorticalIntegration = new HippocampalCorticalIntegrationEngine();
  }

  /**
   * ১. ডেনটেট জাইরাস (DG) প্যাটার্ন সেপারেশন ফাংশন:
   * স্পার্স কোডিং ও লেটারাল ইনহিবিশনের মাধ্যমে ওভারল্যাপিং ইনপুটকে ডিস্টিঙ্কট করে।
   */
  private patternSeparation(ecInput: number[]): number[] {
    // শুধুমাত্র সর্বোচ্চ ২০-২৫% এক্টিভেটেড কোষ চালু থাকবে (Sparse coding)
    const threshold = 0.65;
    return ecInput.map((val, idx) => {
      // পার্শ্ববর্তী নোড থেকে ইনহিবিটরি ইন্টারঅ্যাকশন
      const neighborInhibition = idx > 0 ? ecInput[idx - 1] * 0.35 : 0;
      const netVal = val - neighborInhibition;
      return netVal > threshold ? 1.0 : 0.0;
    });
  }

  /**
   * ২. স্মৃতি এনকোডিং (Perforant Path -> DG -> CA3 Hebbian Matrix):
   * কোনো নতুন প্যাটার্ন হিপোক্যাম্পাসে সংরক্ষণ করা
   */
  public encodeMemory(pattern: number[]): { ec: number[]; dg: number[]; ca3: number[] } {
    this.validatePattern(pattern);
    this.ecActivity = [...pattern];

    // ক) DG-তে প্যাটার্ন সেপারেশন
    this.dgActivity = this.patternSeparation(this.ecActivity);

    // খ) CA3-তে মসি ফাইবার দ্বারা উদ্দীপনা
    this.ca3Activity = this.dgActivity.map((v, i) => (v > 0 ? 1.0 : this.ecActivity[i] > 0.5 ? 0.8 : 0));

    // গ) CA3 রিকারেন্ট হেবিয়ান লার্নিং (Auto-Associative Storage):
    // w_ij = w_ij + eta * (x_i * x_j)
    const eta = 0.45;
    for (let i = 0; i < this.vectorSize; i++) {
      for (let j = 0; j < this.vectorSize; j++) {
        if (i !== j) {
          const hebbianTerm = (this.ca3Activity[i] * this.ca3Activity[j]);
          this.ca3RecurrentWeights[i][j] = Math.min(2.5, this.ca3RecurrentWeights[i][j] + eta * hebbianTerm);
        }
      }
    }

    // ঘ) CA1 ও সাবিকুলামে ফরোয়ার্ড করা
    this.ca1Activity = [...this.ca3Activity];
    this.subiculumOutput = [...this.ca1Activity];

    this.memoryLibrary.push([...pattern]);
    this.memorySubstrate.encode(`pattern-${this.memoryLibrary.length}`, Math.min(1, this.ca3Activity.reduce((a,b)=>a+b,0)/this.vectorSize));
    this.lastAccuracy = 100.0;
    this.mismatchScore = 0.0;

    return {
      ec: [...this.ecActivity],
      dg: [...this.dgActivity],
      ca3: [...this.ca3Activity],
    };
  }

  /**
   * ৩. অটো-অ্যাসোসিয়েটিভ প্যাটার্ন কমপ্লিশন (CA3 Pattern Completion):
   * আংশিক বা নয়েজযুক্ত সংকেত (Partial Cue) থেকে রিকারেন্ট আকর্ষণ বলয়ের মাধ্যমে পূর্ণ স্মৃতি পুনর্গঠন
   */
  public recallMemory(partialCue: number[], targetPattern?: number[]): {
    recalledPattern: number[];
    completionAccuracy: number;
    mismatchScore: number;
  } {
    this.validatePattern(partialCue);
    if(targetPattern!==undefined)this.validatePattern(targetPattern);
    this.ecActivity = [...partialCue];
    let state = [...partialCue];

    // রিকারেন্ট ডায়নামিক্সের ৩-৫টি আইটারেশন (Energy Attractor Descent)
    for (let iter = 0; iter < 4; iter++) {
      const nextState = new Array(this.vectorSize).fill(0);
      for (let i = 0; i < this.vectorSize; i++) {
        let sum = partialCue[i] * 1.2; // প্রাথমিক ক্লু ইনপুট
        for (let j = 0; j < this.vectorSize; j++) {
          sum += this.ca3RecurrentWeights[i][j] * state[j];
        }
        // নন-লিনিয়ার সিগময়েড থ্রেশহোল্ডিং
        nextState[i] = sum > 0.7 ? 1.0 : 0.0;
      }
      state = nextState;
    }

    this.ca3Activity = [...state];

    // CA1 কম্পারেটর (স্মৃতি বনাম বর্তমান ইনপুট তুলনা)
    let mismatchCount = 0;
    for (let i = 0; i < this.vectorSize; i++) {
      if (this.ca3Activity[i] !== this.ecActivity[i]) {
        mismatchCount++;
      }
    }
    this.mismatchScore = (mismatchCount / this.vectorSize) * 100.0;

    // সংরক্ষিত স্মৃতির সাথে সাদৃশ্য মিলিয়ে নির্ভুলতা নির্ণয়
    let bestMatchAccuracy = 0;
    for (const stored of this.memoryLibrary) {
      let matched = 0;
      for (let i = 0; i < this.vectorSize; i++) {
        if (stored[i] === this.ca3Activity[i]) matched++;
      }
      const acc = (matched / this.vectorSize) * 100.0;
      if (acc > bestMatchAccuracy) bestMatchAccuracy = acc;
    }

    const targetAccuracy = Array.isArray(targetPattern) && targetPattern.length === this.vectorSize
      ? (targetPattern.reduce((matched, value, index) => matched + (value === this.ca3Activity[index] ? 1 : 0), 0) / this.vectorSize) * 100.0
      : undefined;
    this.lastAccuracy = targetAccuracy ?? (this.memoryLibrary.length > 0 ? bestMatchAccuracy : 75.0);
    if (this.memoryLibrary.length > 0) this.memorySubstrate.retrieve(`pattern-${Math.max(1, Math.min(this.memoryLibrary.length, 1))}`);
    this.ca1Activity = [...this.ca3Activity];
    this.subiculumOutput = [...this.ca1Activity];

    return {
      recalledPattern: [...this.ca3Activity],
      completionAccuracy: this.lastAccuracy,
      mismatchScore: this.mismatchScore,
    };
  }

  /**
   * ক্রমাগত সময় অতিবাহিত ও অসিলেশন সিমুলেশন
   */
  public prepareAnatomicalFrame(dt:number){return dt===0?undefined:this.anatomy?.prepare(dt,this.assemblies);}
  public step(dt: number,anatomicalFrame=this.prepareAnatomicalFrame(dt)): HippocampusState {
    if(!Number.isFinite(dt)||dt<0||!Number.isFinite(this.timeMs+dt))throw new Error('Invalid hippocampal frame');
    if(anatomicalFrame){
      if(!this.anatomy||Math.abs(anatomicalFrame.cable.timeMs-(this.timeMs+dt))>1e-6||Math.abs(anatomicalFrame.assemblies.learner.timeMs-this.timeMs)>1e-6)throw new Error('Anatomical frame clock mismatch');
      this.assemblies.validateCheckpoint(anatomicalFrame.assemblies);
      this.anatomy.commit(anatomicalFrame);this.assemblies.importCheckpoint(anatomicalFrame.assemblies);
    }
    this.timeMs += dt;
    this.experienceMemory.step(dt);
    this.assemblies.step(dt);
    const oscState = this.oscillator.step(dt, 1.2);
    const sleeping = oscState.currentBand === 'Delta (2Hz)' || oscState.currentBand === 'SWR (200Hz)';
    const memorySubstrate = this.memorySubstrate.step(dt, sleeping, 0.65);
    const hippocampalCorticalIntegration = this.hippocampalCorticalIntegration.step({
      dtMs: dt,
      hippocampalActivity: Math.max(this.experienceMemory.getState().recallDrive,this.assemblies.getState().recallDrive,Math.min(1, this.ca3Activity.reduce((a,b)=>a+b,0) / Math.max(1,this.vectorSize))),
      corticalActivity: Math.min(1, this.ca1Activity.reduce((a,b)=>a+b,0) / Math.max(1,this.vectorSize)),
      replayDrive: sleeping ? oscState.thetaPower : 0.15 * oscState.gammaPower,
      attentionGate: sleeping ? 0.2 : 0.7,
      consolidationDrive: memorySubstrate.consolidationFraction,
      sensoryContext: Math.min(1, this.ecActivity.reduce((a,b)=>a+b,0) / Math.max(1,this.vectorSize)),
    });

    return {
      experienceMemory:this.experienceMemory.getState(),
      assemblies:this.assemblies.getState(),
      timeMs: this.timeMs,
      ecActivity: [...this.ecActivity],
      dgActivity: [...this.dgActivity],
      ca3Activity: [...this.ca3Activity],
      ca1Activity: [...this.ca1Activity],
      subiculumOutput: [...this.subiculumOutput],
      lastRecallAccuracy: this.lastAccuracy,
      mismatchScore: this.mismatchScore,
      storedMemoriesCount: this.memoryLibrary.length,
      oscillatorState: oscState,
      memorySubstrate,
      hippocampalCorticalIntegration,
      ca3RecurrentWeights: this.ca3RecurrentWeights.map((row) => [...row]),
      memoryLibrary: this.memoryLibrary.map((v) => [...v]),
    };
  }

  public getOscillator(): NeuralOscillator {
    return this.oscillator;
  }

  public getState(): HippocampusState {
    return {
      experienceMemory:this.experienceMemory.getState(),
      assemblies:this.assemblies.getState(),
      timeMs: this.timeMs,
      ecActivity: [...this.ecActivity],
      dgActivity: [...this.dgActivity],
      ca3Activity: [...this.ca3Activity],
      ca1Activity: [...this.ca1Activity],
      subiculumOutput: [...this.subiculumOutput],
      lastRecallAccuracy: this.lastAccuracy,
      mismatchScore: this.mismatchScore,
      storedMemoriesCount: this.memoryLibrary.length,
      oscillatorState: this.oscillator.getState(),
      memorySubstrate: this.memorySubstrate.getState(),
      hippocampalCorticalIntegration: this.hippocampalCorticalIntegration.getState(),
      ca3RecurrentWeights: this.ca3RecurrentWeights.map((row) => [...row]),
      memoryLibrary: this.memoryLibrary.map((v) => [...v]),
    };
  }

  /**
   * বায়োলজিক্যাল এংগ্রাম স্ন্যাপশট এক্সপোর্ট (CA3 সিন্যাপ্স ও মেমরি ভেক্টর)
   */
  public exportEngramState(): { ca3Weights: number[][]; memoryLibrary: number[][]; lastAccuracy: number } {
    return {
      ca3Weights: this.ca3RecurrentWeights.map((row) => [...row]),
      memoryLibrary: this.memoryLibrary.map((v) => [...v]),
      lastAccuracy: this.lastAccuracy,
    };
  }

  /**
   * বায়োলজিক্যাল এংগ্রাম স্ন্যাপশট থেকে স্মৃতি পুনরুদ্ধার (Rehydration)
   */
  public importEngramState(state: { ca3Weights?: number[][]; memoryLibrary?: number[][]; lastAccuracy?: number }): void {
    // Validate the entire legacy partial payload before changing any field.
    if(!state||typeof state!=='object')throw new Error('Invalid legacy engram payload');
    if(state.ca3Weights!==undefined)this.validateWeights(state.ca3Weights);
    if(state.memoryLibrary!==undefined){
      if(!Array.isArray(state.memoryLibrary))throw new Error('Invalid memory library');
      for(const pattern of state.memoryLibrary)this.validatePattern(pattern);
    }
    if(state.lastAccuracy!==undefined)checkpointRange([state.lastAccuracy],0,100);
    if (state.ca3Weights && Array.isArray(state.ca3Weights)) {
      this.ca3RecurrentWeights = state.ca3Weights.map((row) => [...row]);
    }
    if (state.memoryLibrary && Array.isArray(state.memoryLibrary)) {
      this.memoryLibrary = state.memoryLibrary.map((v) => [...v]);
    }
    if (typeof state.lastAccuracy === 'number') {
      this.lastAccuracy = state.lastAccuracy;
    }
  }

  /** Complete state for this reduced eight-feature owner, not human memory. */
  public learnExperience(input:unknown){return this.experienceMemory.learn(input);}
  public recallExperience(input:unknown,topK?:number){return this.experienceMemory.recall(input,topK);}
  public getExperienceMemory():GrowingAssociativeMemory{return this.experienceMemory;}
  public observeExperience(input:unknown){return this.assemblies.observe(input);}
  public recallAssembly(input:unknown){return this.assemblies.recall(input);}
  public getAssemblies(){return this.assemblies;}
  public exportLearningContent(){return {schema:'oi.hippocampal-learning-content.v1' as const,
    guided:this.experienceMemory.exportLearnedContent(),assemblies:this.assemblies.exportLearnedContent()};}
  public validateLearningContent(input:unknown):ReturnType<HippocampusCircuit['exportLearningContent']>{
    const raw=input as ReturnType<HippocampusCircuit['exportLearningContent']>;
    if(!raw)throw new Error('Missing hippocampal learning content');
    return checkpointTree(raw,{schema:'oi.hippocampal-learning-content.v1' as const,
      guided:this.experienceMemory.validateLearnedContent(raw.guided),assemblies:this.assemblies.validateLearnedContent(raw.assemblies)});
  }
  public importLearningContent(input:unknown){
    const cp=this.validateLearningContent(input);this.experienceMemory.importLearnedContent(cp.guided);this.assemblies.importLearnedContent(cp.assemblies);
  }
  public queueAnatomicalInput(input:ReadonlyMap<string,number>,learn:boolean){if(!this.anatomy)throw new Error('Anatomical circuit not configured');this.anatomy.queue(input,learn);}
  public getAnatomicalState(){return this.anatomy?.getState();}
  public exportCheckpoint(){return {schema:'oi.hippocampus-circuit.v3' as const,vectorSize:this.vectorSize,timeMs:this.timeMs,
    activity:{ec:[...this.ecActivity],dg:[...this.dgActivity],ca3:[...this.ca3Activity],ca1:[...this.ca1Activity],subiculum:[...this.subiculumOutput]},
    weights:this.ca3RecurrentWeights.map(row=>[...row]),memoryLibrary:this.memoryLibrary.map(row=>[...row]),
    lastAccuracy:this.lastAccuracy,mismatchScore:this.mismatchScore,
    children:{anatomy:this.anatomy?{enabled:true as const,state:this.anatomy.exportCheckpoint()}:{enabled:false as const},assemblies:this.assemblies.exportCheckpoint(),experience:this.experienceMemory.exportCheckpoint(),oscillator:this.oscillator.exportCheckpoint(),memory:this.memorySubstrate.exportCheckpoint(),
      corticalIntegration:this.hippocampalCorticalIntegration.exportCheckpoint()}};}
  public validateCheckpoint(input:unknown):ReturnType<HippocampusCircuit['exportCheckpoint']>{
    const raw=input as ReturnType<HippocampusCircuit['exportCheckpoint']>;
    if(!raw||raw.vectorSize!==this.vectorSize||!Number.isFinite(raw.timeMs)||raw.timeMs<0||!raw.activity||
      !Array.isArray(raw.memoryLibrary))throw new Error('Invalid hippocampal checkpoint dimension/clock');
    for(const [key,vector] of Object.entries(raw.activity)){
      this.validatePattern(vector);
      if(key!=='ec')checkpointRange(vector,0,1);
    }
    this.validateWeights(raw.weights);
    const memoryLibrary=Array.from(raw.memoryLibrary,vector=>{this.validatePattern(vector);return [...vector];});
    if(raw.children?.anatomy?.enabled!==!!this.anatomy)throw new Error('Anatomical owner configuration mismatch');
    const anatomy=this.anatomy?{enabled:true as const,state:this.anatomy.validateCheckpoint((raw.children.anatomy as {state:unknown}).state)}:{enabled:false as const};
    const cp=checkpointTree(raw,{...this.exportCheckpoint(),memoryLibrary,
      children:{anatomy,assemblies:this.assemblies.validateCheckpoint(raw.children?.assemblies),experience:this.experienceMemory.validateCheckpoint(raw.children?.experience),oscillator:this.oscillator.validateCheckpoint(raw.children?.oscillator),
        memory:this.memorySubstrate.validateCheckpoint(raw.children?.memory),
        corticalIntegration:this.hippocampalCorticalIntegration.validateCheckpoint(raw.children?.corticalIntegration)}});
    checkpointRange([cp.lastAccuracy,cp.mismatchScore],0,100);
    if([...(cp.children.anatomy.enabled?[cp.children.anatomy.state.cable.timeMs]:[]),cp.children.assemblies.learner.timeMs,cp.children.experience.timeMs,cp.children.oscillator.timeMs,cp.children.memory.timeMs].some(t=>Math.abs(t-cp.timeMs)>1e-6))
      throw new Error('Hippocampal child clock mismatch');return cp;
  }
  public importCheckpoint(input:unknown):void{
    const cp=this.validateCheckpoint(input);
    if(cp.children.anatomy.enabled)this.anatomy!.importCheckpoint(cp.children.anatomy.state);
    this.assemblies.importCheckpoint(cp.children.assemblies);
    this.experienceMemory.importCheckpoint(cp.children.experience);
    this.oscillator.importCheckpoint(cp.children.oscillator);this.memorySubstrate.importCheckpoint(cp.children.memory);
    this.hippocampalCorticalIntegration.importCheckpoint(cp.children.corticalIntegration);
    this.timeMs=cp.timeMs;this.ecActivity=cp.activity.ec;this.dgActivity=cp.activity.dg;this.ca3Activity=cp.activity.ca3;
    this.ca1Activity=cp.activity.ca1;this.subiculumOutput=cp.activity.subiculum;
    this.ca3RecurrentWeights=cp.weights;this.memoryLibrary=cp.memoryLibrary;this.lastAccuracy=cp.lastAccuracy;this.mismatchScore=cp.mismatchScore;
  }
  private validatePattern(pattern:unknown):asserts pattern is number[]{
    if(!Array.isArray(pattern)||pattern.length!==this.vectorSize)throw new Error('Expected eight-feature memory vector');
    // DocumentLearningEngine emits signed, normalized eight-feature vectors.
    checkpointTree(pattern,new Array(this.vectorSize).fill(0));checkpointRange(pattern,-1,1);
  }
  private validateWeights(weights:unknown):asserts weights is number[][]{
    if(!Array.isArray(weights)||weights.length!==this.vectorSize)throw new Error('Expected eight-by-eight CA3 matrix');
    const matrix=checkpointTree(weights,Array.from({length:this.vectorSize},()=>new Array(this.vectorSize).fill(0)));
    for(const row of matrix)checkpointRange(row,0,2.5);
  }
  public reset(): void {
    this.anatomy?.reset();this.assemblies.reset();
    this.experienceMemory.reset();
    this.timeMs = 0;
    this.ecActivity.fill(0);
    this.dgActivity.fill(0);
    this.ca3Activity.fill(0);
    this.ca1Activity.fill(0);
    this.subiculumOutput.fill(0);
    this.memoryLibrary = [];
    this.lastAccuracy = 100.0;
    this.mismatchScore = 0.0;
    this.ca3RecurrentWeights = Array.from({ length: this.vectorSize }, () =>
      new Array(this.vectorSize).fill(0)
    );
    this.oscillator.reset();
    this.memorySubstrate.reset();
    this.hippocampalCorticalIntegration.reset();
  }
}
