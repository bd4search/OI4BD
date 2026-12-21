/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module 16: Cerebellum — সেরিবেলাম, পুরকিঞ্জে কোষ ও মিলি-সেকেন্ড এরর কারেকশন ইঞ্জিন
 * 
 * অ্যানাটমিক্যাল বায়োলজি:
 *   ১. গ্র্যানিউল কোষ ও প্যারালাল ফাইবার্স (Parallel Fibers): সংবেদনশীল সেন্সরি ইনপুট বহন করে।
 *   ২. ক্লাইম্বিং ফাইবার্স (Climbing Fibers from Inferior Olive): ভুল বা বিচ্যুতির ত্রুটি সংকেত (Error Signal)।
 *   ৩. পুরকিঞ্জে কোষ (Purkinje Cells): বিশাল ডেনড্রাইটিক ট্রি; সেরিবেলার কর্টেক্সের একমাত্র আউটপুট (GABAergic)।
 *   ৪. সেরিবেলার প্লাস্টিসিটি (LTD at Parallel Fiber -> Purkinje Synapse):
 *      - যখনই প্যারালাল ফাইবার ইনপুটের সাথে ক্লাইম্বিং ফাইবারের 'Error' যুগপৎ ঘটে,
 *        তখন সেই সংযোগে লং-টার্ম ডিপ্রেশন (LTD) ঘটে।
 *      - এর ফলে পুরকিঞ্জে কোষের ইনহিবিশন কমে গিয়ে Deep Cerebellar Nuclei (DCN) নির্ভুল মোটর কারেকশন সম্পাদন করে।
 */

export interface CerebellumState {
  purkinjeOutput: number;       // পুরকিঞ্জে কোষের ইনহিবিটরি আউটপুট (০ হতে ১)
  deepCerebellarOutput: number; // DCN কারেক্টেড মোটর আউটপুট (০ হতে ১)
  errorSignal: number;          // ক্লাইম্বিং ফাইবারের ত্রুটি সিগন্যাল
  parallelFiberWeights: number[]; // প্যারালাল ফাইবার সিন্যাপ্টিক ওজন
  predictionAccuracy: number;   // ফরোয়ার্ড মডেলের সঠিকতা (শতাংশ)
}

export class Cerebellum {
  private numInputs: number = 8;
  private parallelFiberWeights: number[] = [];
  private learningRate: number = 0.08;

  constructor() {
    // প্রাথমিক সিন্যাপ্টিক ওজন (০.৫)
    for (let i = 0; i < this.numInputs; i++) {
      this.parallelFiberWeights.push(0.5);
    }
  }

  /**
   * মিলি-সেকেন্ড সেরিবেলার সাইকেল
   * @param sensoryContext সেন্সরি স্টেট ভেক্টর (প্যারালাল ফাইবার ইনপুট)
   * @param actualFeedback বাস্তব পরিবেশ থেকে প্রাপ্ত প্রতিক্রিয়া
   * @param expectedTarget কাঙ্ক্ষিত লক্ষ্য
   */
  public step(
    sensoryContext: number[],
    actualFeedback: number,
    expectedTarget: number
  ): CerebellumState {
    // ১. প্যারালাল ফাইবার দ্বারা পুরকিঞ্জে কোষের এক্সাইটেশন হিসাব
    let purkinjeActivation = 0;
    for (let i = 0; i < this.numInputs; i++) {
      const input = sensoryContext[i] ?? 0;
      purkinjeActivation += input * this.parallelFiberWeights[i];
    }
    purkinjeActivation = Math.min(1.0, Math.max(0.0, purkinjeActivation / 4.0));

    // ২. পুরকিঞ্জে কোষ DCN কে ইনহিবিট করে (DCN = 1.0 - Purkinje)
    const deepCerebellarOutput = Math.max(0.0, 1.0 - purkinjeActivation);

    // ৩. ক্লাইম্বিং ফাইবার দ্বারা ত্রুটি গণনা (Error Signal from Inferior Olive)
    const errorSignal = expectedTarget - actualFeedback;

    // ৪. প্যারালাল ফাইবার -> পুরকিঞ্জে সিন্যাপ্সে ক্লাইম্বিং ফাইবার চালিত LTD:
    // ত্রুটি পজিটিভ হলে (প্রত্যাশিত থেকে কম হলে) ওজন কমানো (LTD) যাতে DCN বেশি আউটপুট দিতে পারে
    if (Math.abs(errorSignal) > 0.05) {
      for (let i = 0; i < this.numInputs; i++) {
        const input = sensoryContext[i] ?? 0;
        if (input > 0.2) {
          // Ito (1982) Cerebellar LTD: Error * Parallel Input
          this.parallelFiberWeights[i] = Math.max(
            0.05,
            Math.min(1.0, this.parallelFiberWeights[i] - this.learningRate * errorSignal * input)
          );
        }
      }
    }

    const predictionAccuracy = Math.max(0, 100 - Math.abs(errorSignal) * 100);

    return {
      purkinjeOutput: purkinjeActivation,
      deepCerebellarOutput,
      errorSignal,
      parallelFiberWeights: [...this.parallelFiberWeights],
      predictionAccuracy,
    };
  }

  /** Restore cerebellar outputs and learned parallel-fiber weights without stepping. */
  public importState(state: CerebellumState): void {
    if (!state ||
        !Number.isFinite(state.purkinjeOutput) || state.purkinjeOutput < 0 || state.purkinjeOutput > 1 ||
        !Number.isFinite(state.deepCerebellarOutput) || state.deepCerebellarOutput < 0 || state.deepCerebellarOutput > 1 ||
        !Number.isFinite(state.errorSignal) || state.errorSignal < -1 || state.errorSignal > 1 ||
        !Number.isFinite(state.predictionAccuracy) || state.predictionAccuracy < 0 || state.predictionAccuracy > 100 ||
        !Array.isArray(state.parallelFiberWeights) || state.parallelFiberWeights.length !== this.numInputs ||
        state.parallelFiberWeights.some((weight) => !Number.isFinite(weight) || weight < 0.05 || weight > 1)) {
      throw new Error('Invalid cerebellum state.');
    }
    this.parallelFiberWeights = [...state.parallelFiberWeights];
  }

  public reset(): void {
    this.parallelFiberWeights = this.parallelFiberWeights.map(() => 0.5);
  }
}
