/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module 9C: PerineuronalNets — এক্সট্রাসেলুলার ম্যাট্রিক্স (ECM) ও মেমরি কনসোলিডেশন
 * 
 * বায়োলজিক্যাল মেকানিজম:
 *   - কনড্রয়টিন সালফেট প্রোটিওগ্লাইকান (CSPGs) ও হায়ালুরোনান দ্বারা গঠিত জালিকাকার জাল
 *     যা পরিণত নিউরোনাল সোমা ও মূল সিন্যাপ্সগুলোকে সুরক্ষিতভাবে ঘিরে রাখে।
 *   - বারবার সফল হেবিয়ান ফায়ারিংয়ের পর PNN স্তর ঘনীভূত হয় এবং সিন্যাপ্টিক ওজনকে
 *     স্থায়ীভাবে "লক" (Consolidation) করে রাখে, যাতে স্মৃতি মুছে না যায় বা ভুলবশত প্রুনড না হয়।
 */

export interface PNNState {
  matrixDensity: number;       // ০.০ (সম্পূর্ণ নমনীয় প্লাস্টিক) থেকে ১.০ (দৃঢ়ভাবে লকড)
  isConsolidated: boolean;     // স্মৃতি স্থায়ীভাবে সিল হয়েছে কি না
  protectionLevel: number;     // মাইক্রোগ্লিয়াল প্রুনিং প্রতিরোধ স্তর
}

import {checkpointTree,checkpointRange} from './checkpointValidation';

export class PerineuronalNets {
  public exportCheckpoint(){return {schema:'oi.edge-pnn.v1' as const,consolidationThreshold:this.consolidationThreshold,matrixDensity:this.matrixDensity};}
  public validateCheckpoint(input:unknown):ReturnType<PerineuronalNets['exportCheckpoint']>{
    const cp=checkpointTree(input,this.exportCheckpoint());
    if(cp.consolidationThreshold!==this.consolidationThreshold)throw new Error('Incompatible PNN threshold');
    checkpointRange([cp.matrixDensity],0,1);return cp;
  }
  public importCheckpoint(input:unknown):void{this.matrixDensity=this.validateCheckpoint(input).matrixDensity;}
  private matrixDensity: number = 0.1; // প্রাথমিক ঘনত্ব
  private consolidationThreshold: number = 0.75;

  /**
   * সফল সিন্যাপ্টিক ব্যবহারের প্রেক্ষিতে PNN ঘনীভবন (Matrix Condensation)
   */
  public updateMatrix(synapticWeight: number, dtMs: number): PNNState {
    // ওজন ১.২ এর বেশি থাকলে (তীব্র LTP) PNN ম্যাট্রিক্স ঘনীভূত হতে শুরু করে
    if (synapticWeight > 1.2) {
      const growthRate = 0.005 * (synapticWeight - 1.2) * (dtMs / 100.0);
      this.matrixDensity = Math.min(1.0, this.matrixDensity + growthRate);
    } else if (synapticWeight < 0.8 && this.matrixDensity < this.consolidationThreshold) {
      // যদি এখনো কনসোলিডেট না হয় এবং দুর্বল থাকে তবে ম্যাট্রিক্স ধীরে ধীরে দ্রবীভূত হয়
      this.matrixDensity = Math.max(0.05, this.matrixDensity - 0.002 * (dtMs / 100.0));
    }

    return this.getState();
  }

  /**
   * প্লাস্টিসিটি প্রতিরোধ ফ্যাক্টর (PNN ঘন হলে ওজন সহজে পরিবর্তিত হতে পারে না)
   */
  public getPlasticityResistance(): number {
    // ঘনত্ব ১.০ হলে প্রতিরোধ ৯৫% (প্লাস্টিসিটি লার্নিং ০.০৫ এ নেমে আসে)
    return Math.max(0.05, 1.0 - (this.matrixDensity * 0.95));
  }

  /**
   * মাইক্রোগ্লিয়ার হাত থেকে সিন্যাপ্স সুরক্ষিত কি না
   */
  public isProtectedFromPruning(): boolean {
    return this.matrixDensity >= 0.60;
  }

  public isConsolidated(): boolean {
    return this.matrixDensity >= this.consolidationThreshold;
  }

  public getState(): PNNState {
    return {
      matrixDensity: this.matrixDensity,
      isConsolidated: this.isConsolidated(),
      protectionLevel: this.matrixDensity,
    };
  }

  public reset(): void {
    this.matrixDensity = 0.1;
  }
}
