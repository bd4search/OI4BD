/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module 7: PatternMemory — ডাটাবেসবিহীন জৈবিক মেমরি স্টোরেজ ও অ্যাসোসিয়েটিভ রিকল ইঞ্জিন
 * 
 * মেমরি মেকানিজম:
 *   - মেমরি কোনো এক্সটার্নাল স্টোরেজে সেভ হয় না; এটি সম্পূর্ণরূপে লাইভ নিউরাল সার্কিটের
 *     সিন্যাপ্টিক ওজন (AMPA ও NMDA গেটিং) এবং রিকারেন্ট রিভারবারেশনের ভেতর স্থায়ী থাকে।
 *   - প্যাটার্ন কমপ্লিশন (Associative Pattern Completion):
 *     অভিজ্ঞতা [A + B] একসাথে উদ্দীপিত করার পর, শুধুমাত্র আংশিক সংকেত [A] দিলে
 *     LTP দ্বারা শক্তিশালী সংযোগ স্বয়ংক্রিয়ভাবে অনুপস্থিত উপাদান [B] কে পুনরুজ্জীবিত করে।
 */

import { NeuralCircuit } from './NeuralCircuit';

export interface MemoryTraceEvent {
  timeMs: number;
  stage: 'Pre-Training' | 'Training' | 'Glial-Rest' | 'Recall-Test';
  activeStimuli: string[];
  voltages: Record<string, number>;
  keySynapseWeight: number;
}

export class PatternMemory {
  private circuit: NeuralCircuit;

  // ক্লাস্টার নিউরন আইডি
  public readonly clusterA = ['A1', 'A2'];
  public readonly clusterB = ['B1', 'B2'];
  public readonly inhibitoryInterneurons = ['Inh1', 'Inh2'];

  constructor() {
    this.circuit = new NeuralCircuit();
    this.initializeTopology();
  }

  /**
   * কর্টিক্যাল আর্কিটেকচার ও প্রারম্ভিক দুর্বল সংযোগ গঠন
   */
  private initializeTopology(): void {
    // ১. ক্লাস্টার A নিউরনসমূহ (সেন্সরি প্যাটার্ন ১)
    this.clusterA.forEach((id) => this.circuit.addNeuron(id, true));

    // ২. ক্লাস্টার B নিউরনসমূহ (সেন্সরি প্যাটার্ন ২)
    this.clusterB.forEach((id) => this.circuit.addNeuron(id, true));

    // ৩. ফিডব্যাক ইনহিবিটরি ইন্টারনিউরন
    this.inhibitoryInterneurons.forEach((id) => this.circuit.addNeuron(id, false));

    // ৪. ক্লাস্টার A এবং B এর মধ্যে দ্বিমুখী এক্সাইটেটরি সংযোগ (প্রাথমিক দুর্বল ওজন: ০.৪৫)
    this.clusterA.forEach((src) => {
      this.clusterB.forEach((tgt) => {
        this.circuit.connect(src, tgt, 'Excitatory', 0.45, 'basal', { gReceptor_uS: 1.0 });
        this.circuit.connect(tgt, src, 'Excitatory', 0.45);
      });
    });

    // ৫. ক্লাস্টারের অভ্যন্তরীণ সংযোগ (ইন্ট্রা-ক্লাস্টার সংযোগ)
    this.circuit.connect('A1', 'A2', 'Excitatory', 0.8);
    this.circuit.connect('A2', 'A1', 'Excitatory', 0.8);
    this.circuit.connect('B1', 'B2', 'Excitatory', 0.8);
    this.circuit.connect('B2', 'B1', 'Excitatory', 0.8);

    // ৬. অতিরিক্ত উত্তেজনা রোধে ইনহিবিটরি ফিডব্যাক লুপ
    this.circuit.connect('A1', 'Inh1', 'Excitatory', 0.3);
    this.circuit.connect('B1', 'Inh2', 'Excitatory', 0.3);
    this.circuit.connect('Inh1', 'A1', 'Inhibitory', 1.0);
    this.circuit.connect('Inh2', 'B1', 'Inhibitory', 1.0);
  }

  /**
   * একটি নির্দিষ্ট নিউরন সেটে নির্দিষ্ট সময় কারেন্ট স্টিমুলাস প্রয়োগ
   */
  public runSimulationWindow(
    durationMs: number,
    activeNeuronIds: string[],
    pulseCurrentNa: number = 12.0,
    dt: number = 0.1
  ): MemoryTraceEvent[] {
    const events: MemoryTraceEvent[] = [];
    const steps = Math.round(durationMs / dt);

    for (let s = 0; s < steps; s++) {
      const injections = new Map<string, number>();
      activeNeuronIds.forEach((id) => injections.set(id, pulseCurrentNa));

      const state = this.circuit.step(dt, injections);

      // মূল সিন্যাপ্স 'A1->B1' এর ওজন পর্যবেক্ষণ
      const keyWeight = state.synapticWeights['A1->B1'] ?? 0.45;

      events.push({
        timeMs: state.timeMs,
        stage: 'Training',
        activeStimuli: activeNeuronIds,
        voltages: state.neuronVoltages,
        keySynapseWeight: keyWeight,
      });
    }

    return events;
  }

  public getCircuit(): NeuralCircuit {
    return this.circuit;
  }

  public reset(): void {
    this.circuit.reset();
  }
}
