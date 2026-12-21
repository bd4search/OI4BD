/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module 14: Amygdala — আবেগীয় মূল্যায়ন, ভয় ও সংবেদনশীলতা ইঞ্জিন (Emotional Valence & Salience)
 * 
 * অ্যানাটমিক্যাল সাব-নিউক্লিয়াই:
 *   ১. Basolateral Amygdala (BLA): কর্টেক্স ও থ্যালামাস থেকে সেন্সরি ইনপুট গ্রহণ করে এবং
 *      লব্ধ অভিজ্ঞতার সাথে ভালো/খারাপ আবেগীয় ট্যাগিং (Valence) যুক্ত করে।
 *   ২. Central Nucleus (CeA): আউটপুট হাব; অটোনমিক নার্ভাস সিস্টেম ও ব্রেনস্টেম অ্যাক্টিভেশন
 *      (Locus Coeruleus ও VTA-তে সংকেত পাঠিয়ে তাৎক্ষণিক নর-এপিনেফ্রিন ও ডোপামিন বিস্ফোরণ ঘটায়)।
 *   ৩. প্যাভলভিয়ান ফিয়ার কন্ডিশনিং (Fear Conditioning):
 *      - নিরপেক্ষ উদ্দীপক (CS) + ক্ষতিকর/ভীতিকর উদ্দীপক (US) একসাথে এলে BLA-তে দ্রুত প্লাস্টিসিটি ঘটে।
 */

export interface AmygdalaState {
  fearLevel: number;        // ০ থেকে ১ (ভয় বা উদ্বেগের মাত্রা)
  emotionalValence: number; // -১ (তীব্র নেতিবাচক/ভীতিকর) হতে +১ (আনন্দদায়ক/পুরস্কার)
  salienceArousal: number;  // ০ থেকে ১ (সচেতনতা ও মনোযোগের তীব্রতা)
  isThreatDetected: boolean;
  conditionedResponseStrength: number;
}

export class Amygdala {
  private fearLevel: number = 0;
  private emotionalValence: number = 0;
  private salienceArousal: number = 0.1;
  private csUsAssociationWeight: number = 0.1; // প্যাভলভিয়ান কন্ডিশনিং ওয়েট

  constructor() {}

  /**
   * থ্যালামাস ও কর্টেক্স থেকে সেন্সরি ইনপুট প্রক্রিয়াকরণ
   * @param sensoryIntensity ইনপুটের তীব্রতা
   * @param unconditionedStimulus জন্মগত হুমকি/পুরস্কার সংকেত (+১ পুরস্কার, -১ হুমকি/ব্যথা)
   * @param dt সময় স্টেপ (ms)
   */
  public step(sensoryIntensity: number, unconditionedStimulus: number = 0, dt: number = 0.1): AmygdalaState {
    // ১. জন্মগত হুমকি শনাক্তকরণ (Innate Threat Detection)
    if (unconditionedStimulus < -0.5) {
      this.fearLevel = Math.min(1.0, this.fearLevel + 0.65 * sensoryIntensity);
      this.emotionalValence = -0.9;
      // প্যাভলভিয়ান হেবিয়ান লার্নিং: সেন্সরি সংকেতের সাথে ভয়ের সংযোগ বৃদ্ধি
      this.csUsAssociationWeight = Math.min(1.0, this.csUsAssociationWeight + 0.15 * sensoryIntensity);
    } else if (unconditionedStimulus > 0.5) {
      this.fearLevel = Math.max(0.0, this.fearLevel - 0.2);
      this.emotionalValence = 0.8;
    } else {
      // নিরপেক্ষ অবস্থায় কন্ডিশনড স্টিমুলাস প্রতিক্রিয়া পরীক্ষা
      const conditionedFear = sensoryIntensity * this.csUsAssociationWeight;
      this.fearLevel = Math.min(1.0, this.fearLevel * 0.98 + conditionedFear * 0.15);
      this.emotionalValence = this.fearLevel > 0.4 ? -this.fearLevel : 0.0;
    }

    // ২. প্রাকৃতিক ক্ষয় ও শান্ত হওয়া (Fear Extinction / Baseline Decay)
    if (unconditionedStimulus === 0) {
      this.fearLevel = Math.max(0.0, this.fearLevel - 0.005 * (dt / 0.1));
    }

    // ৩. সেলিয়েন্স ও শারীরিক উত্তেজনা (Arousal Calculation)
    this.salienceArousal = Math.min(1.0, 0.1 + Math.abs(this.emotionalValence) * 0.6 + this.fearLevel * 0.3);

    return {
      fearLevel: this.fearLevel,
      emotionalValence: this.emotionalValence,
      salienceArousal: this.salienceArousal,
      isThreatDetected: this.fearLevel > 0.5,
      conditionedResponseStrength: this.csUsAssociationWeight,
    };
  }

  /** Restore emotional and conditioned-response state without advancing dynamics. */
  public importState(state: AmygdalaState): void {
    if (!state ||
        !Number.isFinite(state.fearLevel) || state.fearLevel < 0 || state.fearLevel > 1 ||
        !Number.isFinite(state.emotionalValence) || state.emotionalValence < -1 || state.emotionalValence > 1 ||
        !Number.isFinite(state.salienceArousal) || state.salienceArousal < 0 || state.salienceArousal > 1 ||
        !Number.isFinite(state.conditionedResponseStrength) ||
        state.conditionedResponseStrength < 0 || state.conditionedResponseStrength > 1 ||
        typeof state.isThreatDetected !== 'boolean' ||
        state.isThreatDetected !== (state.fearLevel > 0.5)) {
      throw new Error('Invalid amygdala state.');
    }
    this.fearLevel = state.fearLevel;
    this.emotionalValence = state.emotionalValence;
    this.salienceArousal = state.salienceArousal;
    this.csUsAssociationWeight = state.conditionedResponseStrength;
  }

  public getFearLevel(): number {
    return this.fearLevel;
  }

  public getSalienceArousal(): number {
    return this.salienceArousal;
  }

  public reset(): void {
    this.fearLevel = 0;
    this.emotionalValence = 0;
    this.salienceArousal = 0.1;
    this.csUsAssociationWeight = 0.1;
  }
}
