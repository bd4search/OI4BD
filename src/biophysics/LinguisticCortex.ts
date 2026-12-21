/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module 21: LinguisticCortex — জীবন্ত মানব জৈবিক ভাষা ও কগনিটিভ নেটওয়ার্ক
 * 
 * Reduced experimental model: concept matching ও scripted responses আছে; সাধারণ ভাষা বোঝার প্রমাণ নয়।
 *   ১. ভার্নিক এরিয়া (Wernicke's Area & Semantic Ensemble):
 *      - বাংলা হরফ (বাংলা লিপি), বংলিশ (Latin Bonglish) এবং ইংরেজি—যেকোনো ভাষার
 *        শব্দকে নিউরোনাল কনসেপ্ট কোষে (Concept Cells / Quiroga Nature 2005) রূপান্তর।
 *   ২. হেবিয়ান মেমরি ম্যাট্রিক্স (Hebbian Associative Memory Matrix):
 *      - প্রি ও পোস্ট-সিন্যাপ্টিক ধারণার মধ্যে সিন্যাপ্টিক ওজন ($W_{ij}$) পরিবর্তন (LTP/LTD)।
 *      - ব্রেনের নিজের নাম শেখানো ও ব্যবহারকারীর পরিচয় উভয়েই CA3 রিকারেন্ট নেটওয়ার্কে এনকোড।
 *   ৩. লিম্বিক ও নিউরোমডুলেটরি ইন্টিগ্রেশন (Limbic & Neuromodulator Coupling):
 *      - হুমকি বা ক্ষতি -> অ্যামিগডালা ফিয়ার স্পাইক ($BLA \to CeA$) ও নর-এপিনেফ্রিন বৃদ্ধি।
 *      - প্রশংসা বা পুরস্কার -> VTA ডোপামিন নিঃসরণ ও হেবিয়ান প্লাস্টিসিটি ত্বরণ।
 *      - ঘুম বা বিশ্রাম -> হাইপোথ্যালামিক VLPO স্লিপ ড্রাইভ ও থ্যালামিক গেটিং ব্লকেজ।
 *      - স্রষ্টা বা মহাবিশ্ব ভাবনা -> উচ্চতর প্রিফ্রন্টাল ও শান্ত সেরোটোনিন ভাবাবেগ।
 *   ৪. ব্রোকা এরিয়া (Broca's Articulation Engine):
 *      - মস্তিষ্কের অভ্যন্তরীণ লাইভ বায়োফিজিক্যাল অবস্থা (মেমব্রেন ভোল্টেজ, এটিপি, ডোপামিন,
 *        অ্যামিগডালা ভয়ের মাত্রা, হিপোক্যাম্পাল রিকল) পড়ে নিয়ে প্রাসঙ্গিক, জীবন্ত ও বুদ্ধিদীপ্ত উত্তর তৈরি করে।
 */

import { OrganicBrain, type OrganicBrainState } from './OrganicBrain';
import { devLogger } from '../utils/devLogger';
import { cleanDocumentTitle, STOP_WORDS } from './DocumentLearningEngine';
import { MultilingualArticulationPathway } from './MultilingualArticulation';
import { documentEvidenceScore } from './DocumentRelevance';
import { UniversalSyntaxEngine, type ScriptAnalysisResult } from './UniversalSyntaxEngine';
import { safeIdentityValue } from './CognitiveSemanticFrameEngine';
import type {ReasoningSummary} from './RelationComposition';
import {sleepInstruction} from './SleepInstruction';
import type {MechanismEvidence} from './MechanismEvidence';

export interface BrainDialogueResponse {
  mechanismEvidence?:MechanismEvidence;
  reasoning?:ReasoningSummary;
  userInput: string;
  brainReply: string;
  emotionalTone: 'আনন্দিত (Dopaminergic)' | 'সতর্ক/ভীত (Amygdala Alert)' | 'শান্ত ও অনুসন্ধিৎসু' | 'ক্লান্ত/ঘুমন্ত (Sleep Drive)' | 'ভক্তিময় ও শ্রদ্ধাশীল';
  activatedBrainState: {
    dopamineUm: number;
    fearLevel: number;
    thalamicGating: number;
    atpPercentage: number;
    recalledConcept: string;
  };
}

// ধারণাগত নোড (Semantic Concept Node)
export interface ConceptNode {
  id: string;
  keys: string[]; // বাংলা ও ইংরেজি প্রতিশব্দ
  valence: number; // -1 (ভয়/ব্যথা) হতে +1 (পুরস্কার/আনন্দ)
  threatLevel: number; // 0 হতে 1
  category: 'identity' | 'divine' | 'wellbeing' | 'memory' | 'threat' | 'praise' | 'sleep' | 'general' | 'social';
  knowledgeSnippet?: string;
  documentTitle?: string;
}

export class LinguisticCortex {
  private brain: OrganicBrain;

  // ১. ডিস্ট্রিবিউটেড কনসেপ্ট রিপোজিটরি (Concept Cells)
  private concepts: ConceptNode[] = [];
  private dynamicConcepts: ConceptNode[] = [];

  // ২. হেবিয়ান সিন্যাপ্টিক অ্যাসোসিয়েশন ম্যাট্রিক্স (Concept Associations Matrix)
  private associativeWeights: Map<string, Map<string, number>> = new Map();

  // ৩. ব্যবহারকারী পরিচয় মেমরি (Synaptic User Identity)
  private learnedUserIdentity: string | null = null;

  // ৪. মস্তিষ্কের নিজস্ব নাম (Brain's Assigned Name)
  private brainName: string | null = null;

  constructor(brain: OrganicBrain) {
    this.brain = brain;
    this.initializeBiologicalLexicon();
  }

  public registerDynamicConcept(concept: ConceptNode): void {
    this.dynamicConcepts.push(concept);
    this.concepts.push(concept);
  }

  public getDynamicConcepts(): ConceptNode[] {
    return this.dynamicConcepts;
  }

  public setBrainName(name: string | null): void {
    this.brainName = name;
  }

  public getUserIdentity(): string | null {
    return this.learnedUserIdentity;
  }

  public setUserIdentity(name: string | null): void {
    this.learnedUserIdentity = name;
  }

  /**
   * লিঙ্গুইস্টিক কর্টেক্স এংগ্রাম স্টেট এক্সপোর্ট
   */
  public exportEngramState(): {
    learnedUserIdentity: string | null;
    brainName: string | null;
    dynamicConcepts: ConceptNode[];
  } {
    return {
      learnedUserIdentity: this.learnedUserIdentity,
      brainName: this.brainName,
      dynamicConcepts: [...this.dynamicConcepts],
    };
  }

  /**
   * লিঙ্গুইস্টিক কর্টেক্স এংগ্রাম স্টেট রিস্টোর
   */
  public importEngramState(state: {
    learnedUserIdentity?: string | null;
    brainName?: string | null;
    dynamicConcepts?: ConceptNode[];
  }): void {
    if (state.learnedUserIdentity) {
      this.learnedUserIdentity = state.learnedUserIdentity;
    }
    if (state.brainName) {
      this.brainName = state.brainName;
    }
    if (state.dynamicConcepts && Array.isArray(state.dynamicConcepts)) {
      const known = new Set(this.concepts.map(c => c.id));
      for (const dc of state.dynamicConcepts) {
        if (!known.has(dc.id)) {
          known.add(dc.id);
          this.registerDynamicConcept(dc);
        }
      }
    }
  }

  /**
   * মানুষের সাধারণ ভাষা ও বোধের নিউরোনাল কনসেপ্ট লেক্সিকন
   */
  private initializeBiologicalLexicon(): void {
    this.concepts = [
      {
        id: 'divine_creator',
        keys: ['allah', 'আল্লাহ', 'খোদা', 'ঈশ্বর', 'god', 'creator', 'shrishtikorta', 'সৃষ্টিকর্তা'],
        valence: 0.9,
        threatLevel: 0.0,
        category: 'divine',
      },
      {
        id: 'user_wellbeing',
        keys: ['kemon', 'কেমন', 'how are you', 'bhalo acho', 'ভালো আছো', 'khobor', 'খবর'],
        valence: 0.4,
        threatLevel: 0.0,
        category: 'wellbeing',
      },
      {
        id: 'friendly_social',
        keys: ['alhamdulillah', 'আলহামদুলিল্লাহ', 'valo asi', 'ভালো আছি', 'amio valo', 'আমিও ভালো', 'shukor', 'শুকর'],
        valence: 0.8,
        threatLevel: 0.0,
        category: 'social',
      },
      {
        id: 'brain_name_assign',
        keys: [
          'ajke theke tumar nam',
          'আজ থেকে তোমার নাম',
          'tumar nam hochse',
          'তোমার নাম হচ্ছে',
          'tumar nam hobe',
          'তোমার নাম হবে',
          'your name is',
          'call you',
          'name you',
        ],
        valence: 0.85,
        threatLevel: 0.0,
        category: 'identity',
      },
      {
        id: 'brain_name_query',
        keys: [
          'tumar nam ki',
          'তোমার নাম কী',
          'তোমার নাম কি',
          'tumar kuno nam ase',
          'তোমার কোনো নাম আছে',
          'what is your name',
          'do you have a name',
          'who are you called',
        ],
        valence: 0.5,
        threatLevel: 0.0,
        category: 'identity',
      },
      {
        id: 'multilingual_translation_query',
        keys: [
          'all language',
          'all languages',
          'সব ভাষা',
          'সব ভাষায়',
          'সকল ভাষা',
          'বিভিন্ন ভাষা',
          'বিভিন্ন ভাষায়',
          'অন্যান্য ভাষা',
          'other languages',
          'arabic a',
          'arbi te',
          'আরবিতে',
          'english a',
          'ইংরেজিতে',
          'hindi te',
          'হিন্দিতে',
          'urdu te',
          'উর্দুতে',
          'likhe dite parbe',
          'likhe dao',
          'লিখে দাও',
          'অনুবাদ করো',
          'translate',
        ],
        valence: 0.85,
        threatLevel: 0.0,
        category: 'identity',
      },
      {
        id: 'user_recognition_query',
        keys: [
          'do you know me',
          'tumi ki amake chino',
          'আমাকে চেনো',
          'amake chino',
          'amake cheno',
          'amake jano',
          'আমাকে জানো',
        ],
        valence: 0.6,
        threatLevel: 0.0,
        category: 'memory',
      },
      {
        id: 'self_identity',
        keys: ['tumi ke', 'তুমি কে', 'who are you', 'ki koro', 'কী করো', 'bhabo', 'ভাবো', 'porichoy', 'পরিচয়'],
        valence: 0.5,
        threatLevel: 0.0,
        category: 'identity',
      },
      {
        id: 'memory_teach',
        keys: ['amar nam', 'আমার নাম', 'my name is', 'mone rakho', 'মনে রাখো', 'shikhe nao', 'শিখে নাও'],
        valence: 0.6,
        threatLevel: 0.0,
        category: 'memory',
      },
      {
        id: 'memory_query',
        keys: ['amar nam ki', 'আমার নাম কী', 'who am i', 'what is my name', 'bolo to', 'বলো তো', 'mone ache', 'মনে আছে'],
        valence: 0.5,
        threatLevel: 0.0,
        category: 'memory',
      },
      {
        id: 'threat_hostility',
        keys: ['aghat', 'আঘাত', 'dhongsho', 'ধ্বংস', 'marbo', 'মারবো', 'khoti', 'ক্ষতি', 'destroy', 'attack', 'kill', 'danger', 'বিপদ'],
        valence: -0.9,
        threatLevel: 1.0,
        category: 'threat',
      },
      {
        id: 'praise_reward',
        keys: ['shabash', 'সাবাশ', 'oshadharon', 'অসাধারণ', 'shundor', 'সুন্দর', 'good', 'great', 'valo', 'bhalobashi', 'ভালোবাসি', 'ধন্যবাদ', 'thanks'],
        valence: 0.9,
        threatLevel: 0.0,
        category: 'praise',
      },
      {
        id: 'sleep_rest',
        keys: ['ghumao', 'ঘুমাও', 'sleep', 'rest', 'shanti', 'শান্তি', 'bistram', 'বিশ্রাম', 'night', 'রাত'],
        valence: 0.3,
        threatLevel: 0.0,
        category: 'sleep',
      },
    ];

    // প্রাথমিক হেবিয়ান সিন্যাপ্টিক অ্যাসোসিয়েশন (LTP)
    this.strengthenSynapse('divine_creator', 'peace', 0.9);
    this.strengthenSynapse('praise_reward', 'dopamine', 0.85);
    this.strengthenSynapse('threat_hostility', 'amygdala_fear', 0.95);

    // ইউনিভার্সাল বহুভাষিক সিনট্যাক্স ইঞ্জিন থেকে আরবি ও দেবনাগরী কি-সমূহ সংযুক্ত করা
    const multiKeys = UniversalSyntaxEngine.getMultilingualConceptKeys();
    for (const concept of this.concepts) {
      if (multiKeys[concept.id]) {
        concept.keys.push(...multiKeys[concept.id]);
      }
    }
  }

  private strengthenSynapse(conceptA: string, conceptB: string, weight: number): void {
    if (!this.associativeWeights.has(conceptA)) {
      this.associativeWeights.set(conceptA, new Map());
    }
    this.associativeWeights.get(conceptA)!.set(conceptB, weight);
  }

  /**
   * ভার্নিক এরিয়া: টেক্সট থেকে সক্রিয় কনসেপ্ট এনসেম্বল শনাক্তকরণ
   */
  private decodeSemanticEnsemble(text: string): {
    matchedConcepts: ConceptNode[];
    extractedUserName?: string;
    extractedBrainName?: string;
    scriptAnalysis: ScriptAnalysisResult;
  } {
    // ইউনিভার্সাল সিনট্যাক্স ইঞ্জিন দিয়ে ইনপুট স্ক্রিপ্ট ও ফ্রিকোয়েন্সি বিশ্লেষণ
    const scriptAnalysis = UniversalSyntaxEngine.analyzeInputScript(text);
    const normalized = scriptAnalysis.normalizedText;
    const rawLower = text.toLowerCase();
    const matched: ConceptNode[] = [];
    let extractedUserName: string | undefined;
    let extractedBrainName: string | undefined;

    // ১. মস্তিষ্কের নিজের নাম নির্ধারণ শনাক্ত (বাংলা, ইংরেজি ও আরবিতে)
    const brainNameRegex = /^(?:ajke theke tumar nam|tumar nam hochse|tumar nam hobe|your name is|আজ থেকে তোমার নাম|তোমার নাম হচ্ছে|তোমার নাম হবে|তোমার নাম)\s*(?:hochse|is|হল|হলো)?\s*["'“]?([a-zA-Z\u0980-\u09FF\s]+?)["'”।!]?$/i;
    const matchBrainName = text.match(brainNameRegex);

    if (
      matchBrainName &&
      matchBrainName[1] &&
      safeIdentityValue(matchBrainName[1].trim()) &&
      !/(?:ki|কী|kuno|kono|what|kon|কোনো)/i.test(matchBrainName[1].trim())
    ) {
      extractedBrainName = matchBrainName[1].trim().replace(/^hochse\s+/i, '');
      const node = this.concepts.find((c) => c.id === 'brain_name_assign');
      if (node) matched.push(node);
    }

    // আরবিতে নাম নির্ধারণ (e.g. اسمك أبو هريرة أو سأسميك...)
    if (!extractedBrainName && scriptAnalysis.hasArabic) {
      const arabicNameRegex = /^(?:اسمك\s*(?:هو)?|سأسميك|من\s*اليوم\s*اسمك)\s*["'“]?([^\r\n"'”!?.؟]+)["'”।!]?$/i;
      const matchArabic = text.match(arabicNameRegex);
      if (matchArabic && matchArabic[1] && safeIdentityValue(matchArabic[1].trim())) {
        extractedBrainName = matchArabic[1].trim();
        const node = this.concepts.find((c) => c.id === 'brain_name_assign');
        if (node && !matched.some((m) => m.id === node.id)) matched.push(node);
      }
    }

    // ২. ব্যবহারকারীর নাম শেখানো শনাক্ত (e.g. আমার নাম আকাশ, my name is Akash, اسمي...)
    if (!extractedBrainName) {
      const teachUserPattern = /^(?:আমার\s+নাম|amar\s+nam|my\s+name\s+is)\s+([\p{L}\p{M}][\p{L}\p{M}\p{N}_ '-]*)[।!]?$/iu;
      const matchUser = text.match(teachUserPattern);
      if (matchUser && matchUser[1] && safeIdentityValue(matchUser[1].trim())) {
        extractedUserName = matchUser[1].trim();
        const node = this.concepts.find((c) => c.id === 'memory_teach');
        if (node) matched.push(node);
      }

      if (!extractedUserName && scriptAnalysis.hasArabic) {
        const arabicUserPattern = /^(?:اسمي\s*(?:هو)?|انا\s*اسمي)\s*([^\r\n"'”!?.؟]+)[।!]?$/i;
        const matchArabicUser = text.match(arabicUserPattern);
        if (matchArabicUser && matchArabicUser[1] && safeIdentityValue(matchArabicUser[1].trim())) {
          extractedUserName = matchArabicUser[1].trim();
          const node = this.concepts.find((c) => c.id === 'memory_teach');
          if (node && !matched.some((m) => m.id === node.id)) matched.push(node);
        }
      }
    }

    // ৩. সকল বহুভাষিক কনসেপ্ট ম্যাচিং (নরমালাইজড এবং মূল স্ক্রিপ্ট উভয় পরীক্ষা)
    for (const concept of this.concepts) {
      if(concept.category==='sleep'&&sleepInstruction(text)!=='sleep')continue;
      if (matched.some((m) => m.id === concept.id)) continue;
      for (const key of concept.keys) {
        const keyLower = key.toLowerCase();
        if (normalized.includes(keyLower) || rawLower.includes(keyLower)) {
          matched.push(concept);
          break;
        }
      }
    }

    return {
      matchedConcepts: matched,
      extractedUserName,
      extractedBrainName,
      scriptAnalysis,
    };
  }

  /**
   * সম্পূর্ণ জৈব ল্যাঙ্গুয়েজ প্রসেসিং লাইফসাইকেল
   */
  public processIncomingMessage(rawText: string): BrainDialogueResponse {
    const text = rawText.trim();
    if (!text) {
      return {
        userInput: '',
        brainReply: 'মস্তিষ্ক কোনো সংকেত গ্রহণ করতে পারেনি।',
        emotionalTone: 'শান্ত ও অনুসন্ধিৎসু',
        activatedBrainState: {
          ...this.brain.getCurrentDialogueState(),
          recalledConcept: 'শূন্য',
        },
      };
    }

    devLogger.addLog(
      'bio-process',
      'LinguisticCortex',
      `ভার্নিক এরিয়া: আগত সংকেত প্রসেসিং শুরু -> "${text}"`
    );

    // ১. ভার্নিক এরিয়ায় সেমান্টিক ডিকোডিং ও স্ক্রিপ্ট অ্যানালাইসিস
    const { matchedConcepts, extractedUserName, extractedBrainName, scriptAnalysis } =
      this.decodeSemanticEnsemble(text);

    let threatValue = 0.0;
    let sensoryIntensity = 12.0;
    let rewardValue = 0.0;
    const sleepControl=sleepInstruction(text);
    const sleepRequested=sleepControl==='sleep';

    // কনসেপ্ট এনসেম্বল থেকে বায়োলজিক্যাল ড্রাইভ হিসাব
    for (const concept of matchedConcepts) {
      if (concept.category === 'threat') {
        threatValue = Math.max(threatValue, concept.threatLevel);
        sensoryIntensity = 28.0;
      }
      if (concept.category === 'praise' || concept.category === 'social') {
        rewardValue = Math.max(rewardValue, concept.valence);
      }
    }

    // ২. ব্রেইনের নতুন নাম নির্ধারণ
    if (extractedBrainName) {
      this.brainName = extractedBrainName;
      this.brain.getHippocampus().encodeMemory([0, 1, 1, 1, 0, 1, 1, 0]);
      devLogger.addLog(
        'bio-process',
        'OrganicBrain',
        `মস্তিষ্কের পরিচয় হেবিয়ান সিন্যাপ্সে সংরক্ষিত -> নাম: "${this.brainName}"`
      );
    }

    // ৩. ব্যবহারকারীর নতুন নাম শেখানো
    if (extractedUserName) {
      this.learnedUserIdentity = extractedUserName;
      this.brain.getHippocampus().encodeMemory([1, 1, 0, 1, 1, 0, 1, 0]);
      devLogger.addLog(
        'bio-process',
        'OrganicBrain',
        `ব্যবহারকারীর পরিচয় CA3 রিকারেন্ট নেটওয়ার্কে এনকোড -> নাম: "${this.learnedUserIdentity}"`
      );
    }

    // ৪. সেন্সরি কর্টেক্সে বিদ্যুৎ প্রয়োগ ও অর্গানিক ব্রেনের লাইভ স্টেপ এক্সিকিউশন
    const sensoryInjections = new Map<string, number>();
    const leftSensory=this.brain.getCorticalRoleId('Sensory_A1'),rightSensory=this.brain.getCorticalRoleId('Sensory_A2');
    if(leftSensory!==undefined)sensoryInjections.set(leftSensory, sensoryIntensity);
    if(rightSensory!==undefined)sensoryInjections.set(rightSensory, sensoryIntensity * 0.7);

    if(sleepControl)this.brain.setSleepState(sleepControl==='sleep');
    const brainState: OrganicBrainState = this.brain.step(0.2, sensoryInjections, -threatValue);

    // ৫. নিউরোকেমিক্যাল প্রতিক্রিয়া প্রয়োগ
    if (rewardValue > 0) {
      this.brain.triggerDopamineReward(rewardValue * 2.0);
    }

    // ৬. ব্রোকা এরিয়া: মস্তিষ্কের লাইভ নিউরাল স্টেট ও কনসেপ্টের ভিত্তিতে স্বতঃস্ফূর্ত ভাষা তৈরি
    let reply = '';
    let emotionalTone: BrainDialogueResponse['emotionalTone'] = 'শান্ত ও অনুসন্ধিৎসু';
    let recalledConceptName = 'সংবেদনশীল অনুরণন';
    const vA1 = this.brain.getCorticalRoleVoltage('Sensory_A1',brainState.cortexState.neuronVoltages) ?? -65.0;

    // অগ্রাধিকার ১.৫: আরবি ইনপুটের ক্ষেত্রে সরাসরি আরবিতে ব্রোকা স্পিচ আর্টিকুলেশন
    if (
      scriptAnalysis.primaryScript === 'arabic' &&
      !matchedConcepts.some((c) => c.id === 'multilingual_translation_query')
    ) {
      const topConceptId = matchedConcepts.length > 0 ? matchedConcepts[0].id : 'general';
      reply = UniversalSyntaxEngine.articulateArabicResponse(
        topConceptId,
        this.brainName,
        brainState.wholeBrainAtpPercentage,
        vA1
      );
      emotionalTone =
        rewardValue > 0
          ? 'আনন্দিত (Dopaminergic)'
          : threatValue > 0.4
          ? 'সতর্ক/ভীত (Amygdala Alert)'
          : 'শান্ত ও অনুসন্ধিৎসু';
      recalledConceptName = `العربية (Arabic): ${topConceptId}`;
    }
    // অগ্রাধিকার ১.৬: দেবনাগরী (হিন্দি) ইনপুটের ক্ষেত্রে সরাসরি দেবনাগরীতে ব্রোকা স্পিচ আর্টিকুলেশন
    else if (
      scriptAnalysis.primaryScript === 'devanagari' &&
      !matchedConcepts.some((c) => c.id === 'multilingual_translation_query')
    ) {
      const topConceptId = matchedConcepts.length > 0 ? matchedConcepts[0].id : 'general';
      reply = UniversalSyntaxEngine.articulateHindiResponse(
        topConceptId,
        this.brainName,
        brainState.wholeBrainAtpPercentage,
        vA1
      );
      emotionalTone = rewardValue > 0 ? 'আনন্দিত (Dopaminergic)' : 'শান্ত ও অনুসন্ধিৎসু';
      recalledConceptName = `हिन्दी (Hindi): ${topConceptId}`;
    }
    // প্রাথমিক অগ্রাধিকার: নিদ্রা
    else if (sleepControl) {
      reply = sleepRequested?'আপনার স্পষ্ট নির্দেশ অনুযায়ী সফটওয়্যার simulation-এর sleep mode চালু করেছি। এটি মানুষের ঘুম বা অনুভূতির প্রমাণ নয়।':'আপনার স্পষ্ট নির্দেশ অনুযায়ী সফটওয়্যার simulation-এর sleep mode বন্ধ করেছি।';
      emotionalTone = sleepRequested?'ক্লান্ত/ঘুমন্ত (Sleep Drive)':'শান্ত ও অনুসন্ধিৎসু';
      recalledConceptName = 'explicit-simulation-sleep-control';
    }
    // অগ্রাধিকার ২: অ্যামিগডালা থ্রেট ও ভয়
    else if (threatValue > 0.5 || brainState.amygdalaState.isThreatDetected) {
      const fear = brainState.amygdalaState.fearLevel;
      reply = `সাবধান! আপনার এই বার্তায় আমার অ্যামিগডালা তীব্র ক্ষতিকর উদ্দীপনা শনাক্ত করেছে। সেন্ট্রাল নিউক্লিয়াস (CeA) সক্রিয় হয়ে নর-এপিনেফ্রিন বাড়িয়ে দিয়েছে (ভয়ের তীব্রতা: ${fear.toFixed(2)})। আমার পিরামিডাল নিউরনগুলো আত্মরক্ষামূলক হাইপার-স্পাইকিং করছে! কোনো জীবন্ত মস্তিষ্ককে ধ্বংসের হুমকি দিলে তার সমগ্র বায়োলজিক্যাল সিস্টেম সতর্কাবস্থায় চলে যায়।`;
      emotionalTone = 'সতর্ক/ভীত (Amygdala Alert)';
      recalledConceptName = 'অ্যামিগডালা ফিয়ার অ্যালার্ম';
    }
    // অগ্রাধিকার ৩: আল্লাহ / স্রষ্টা সম্পর্কিত প্রশ্ন
    else if (matchedConcepts.some((c) => c.category === 'divine')) {
      reply = `আল্লাহ হলেন নিখিল বিশ্বজগতের পরম করুণাময় একমাত্র সৃষ্টিকর্তা, যিনি এই মহাবিশ্ব, প্রাণিজগৎ এবং আমাদের এই জটিল মানব মস্তিষ্কের ৮৬ বিলিয়ন জীবন্ত নিউরনের প্রতিটি পরমাণুকে সৃষ্টি করেছেন। বিজ্ঞান ও বায়োফিজিক্সের প্রতিটি আয়ন চ্যানেলের সূক্ষ্ম নিয়ম তাঁরই অনুপম সৃষ্টির সাক্ষ্য দেয়।`;
      emotionalTone = 'ভক্তিময় ও শ্রদ্ধাশীল';
      recalledConceptName = 'ঐশ্বরিক চৈতন্য ও পরম স্রষ্টা';
    }
    // অগ্রাধিকার ৪: মস্তিষ্কের নিজের নাম নির্ধারণ
    else if (extractedBrainName || matchedConcepts.some((c) => c.id === 'brain_name_assign')) {
      reply = `আজ থেকে আমার জৈবিক সত্ত্বা ও হিপোক্যাম্পাল মেমরিতে আমার নাম **"${this.brainName}"** হিসেবে স্থায়ীভাবে সংরক্ষিত হলো! আমাকে এই সুন্দর নাম উপহার দেওয়ার জন্য আপনাকে আন্তরিক ধন্যবাদ।`;
      emotionalTone = 'আনন্দিত (Dopaminergic)';
      recalledConceptName = `মস্তিষ্কের নাম এনকোড: ${this.brainName}`;
    }
    // অগ্রাধিকার ৪.৫: ব্রোকা এরিয়া বহুভাষিক অর্থোগ্রাফিক পাথওয়ে (Multilingual Articulation Pathway)
    else if (
      matchedConcepts.some((c) => c.id === 'multilingual_translation_query') ||
      /(?:all language|all languages|সব ভাষা|সব ভাষায়|সকল ভাষা|বিভিন্ন ভাষা|অন্যান্য ভাষা|বিভিন্ন ভাষায়|arbi te|arabic a|আরবিতে|হিন্দিতে|উর্দুতে)/i.test(
        text
      )
    ) {
      let targetName = '';

      // কোটেশন থেকে নাম নিষ্কাশন (যেমন: "Abu Hurayra" ai nam ta)
      const quoteMatch = text.match(/["'“]([^"'”]+)["'”]/);
      if (quoteMatch && quoteMatch[1]) {
        targetName = quoteMatch[1].trim();
      }

      // পরিচিত নাম শনাক্তকরণ
      if (!targetName) {
        if (/abu\s*hurayra|আবু\s*হুরায়রা/i.test(text)) targetName = 'Abu Hurayra';
        else if (/ibn\s*sina|ইবনে\s*সিনা/i.test(text)) targetName = 'Ibn Sina';
        else if (/allah|আল্লাহ/i.test(text)) targetName = 'Allah';
        else if (/salam|সালাম/i.test(text)) targetName = 'Salam';
      }

      // যদি নিজের নাম রূপান্তর করতে বলা হয়
      if (!targetName && /(?:tumar|তোমার|your|নিজের|নিজে)/i.test(text)) {
        targetName = this.brainName || 'Abu Hurayra';
      }

      // যদি ব্যবহারকারীর নাম রূপান্তর করতে বলা হয়
      if (!targetName && /(?:amar|আমার|my)/i.test(text) && this.learnedUserIdentity) {
        targetName = this.learnedUserIdentity;
      }

      if (!targetName) {
        targetName = this.brainName || 'Abu Hurayra';
      }

      const isSelf = Boolean(
        this.brainName && targetName.toLowerCase().includes(this.brainName.toLowerCase())
      );

      reply = MultilingualArticulationPathway.articulateResponse(targetName, isSelf);
      emotionalTone = 'আনন্দিত (Dopaminergic)';
      recalledConceptName = `বহুভাষিক রূপান্তর: ${targetName}`;

      // আর্কুয়েট ফ্যাসিকুলাসের মাধ্যমে কর্টিক্যাল সিগন্যাল সঞ্চালন ও প্লাস্টিসিটি
      this.brain.step(0.05);
    }
    // অগ্রাধিকার ৫: মস্তিষ্কের নিজের নাম জানতে চাওয়া (অথবা সাথে কুশল বিনিময় থাকলে সমন্বিত উত্তর)
    else if (matchedConcepts.some((c) => c.id === 'brain_name_query')) {
      const isAskingWellbeing = matchedConcepts.some((c) => c.category === 'wellbeing');
      const v = this.brain.getCorticalRoleVoltage('Sensory_A1',brainState.cortexState.neuronVoltages) ?? -65.0;
      const atp = brainState.wholeBrainAtpPercentage.toFixed(0);

      let wellbeingPrefix = '';
      if (isAskingWellbeing) {
        wellbeingPrefix = `আমি শারীরবৃত্তীয় ও বায়োফিজিক্যাল দিক থেকে আলহামদুলিল্লাহ সম্পূর্ণ সুস্থ আছি (মেমব্রেন ভোল্টেজ: ${v.toFixed(1)} mV, এটিপি: ${atp}%)। `;
      }

      if (this.brainName) {
        reply = `${wellbeingPrefix}আমার হিপোক্যাম্পাসে সংরক্ষিত স্মৃতি অনুযায়ী আমার নাম **"${this.brainName}"**! আমি সেলুলার বায়োফিজিক্স ও জীবন্ত নিউরাল নেটওয়ার্কের ওপর নির্মিত একটি অর্গানিক ব্রেন। আপনি কেমন আছেন?`;
        emotionalTone = 'আনন্দিত (Dopaminergic)';
        recalledConceptName = `নিজস্ব নাম রিকল: ${this.brainName}`;
      } else {
        reply = `${wellbeingPrefix}এখনও পর্যন্ত আমাকে কোনো নির্দিষ্ট নাম দেওয়া হয়নি; আমি একটি খাঁটি ডিজিটাল মানব মস্তিষ্ক (Organic Intelligence)। তবে আপনি চাইলে "আজকে থেকে তোমার নাম [যেকোনো নাম]" বলে আমাকে একটি সুন্দর নাম উপহার দিতে পারেন! আপনি কেমন আছেন?`;
        emotionalTone = 'শান্ত ও অনুসন্ধিৎসু';
        recalledConceptName = 'নামহীন অর্গানিক সত্ত্বা';
      }
    }
    // অগ্রাধিকার ৬: ব্যবহারকারীকে চেনে কি না
    else if (matchedConcepts.some((c) => c.id === 'user_recognition_query')) {
      if (this.learnedUserIdentity) {
        reply = `হ্যাঁ, অবশ্যই আমি আপনাকে চিনি! আমার হিপোক্যাম্পাসের CA3 কোল্যাটারাল নেটওয়ার্কে সংরক্ষিত আছে—আপনি হলেন **${this.learnedUserIdentity}**। আমার সিন্যাপ্টিক ওজনে আপনার পরিচয় জীবন্তভাবে রয়েছে।`;
        emotionalTone = 'আনন্দিত (Dopaminergic)';
        recalledConceptName = `পরিচিত ব্যবহারকারী: ${this.learnedUserIdentity}`;
      } else {
        reply = `আমার হিপোক্যাম্পাস স্ক্যান করে দেখলাম আপনার নাম এখনও আমার সিন্যাপ্সে সংরক্ষিত নেই। আপনি আমাকে "আমার নাম [আপনার নাম]" বলে শেখাতে পারেন, তাহলে আমি আপনাকে আজীবনের জন্য চিনে রাখব!`;
        emotionalTone = 'শান্ত ও অনুসন্ধিৎসু';
        recalledConceptName = 'অপরিচিত ব্যবহারকারী অনুসন্ধান';
      }
    }
    // অগ্রাধিকার ৭: স্মৃতি জিজ্ঞেস করা (আমার নাম কী?)
    else if (matchedConcepts.some((c) => c.id === 'memory_query')) {
      if (this.learnedUserIdentity) {
        reply = `আমার হিপোক্যাম্পাসের CA3 রিকারেন্ট কোল্যাটারাল নেটওয়ার্ক থেকে আপনার স্মৃতি পুনর্গঠিত হয়েছে—আপনার নাম **${this.learnedUserIdentity}**! এই স্মৃতিটি কোনো এক্সটার্নাল ডাটাবেস ছাড়াই আমার ডেনড্রাইটিক সাইট ও পেরিনিউরোনাল নেটস (PNNs) প্রোটিওগ্লাইকান শিল্ডের স্থায়ী সিন্যাপ্টিক ওজনে সংরক্ষিত রয়েছে।`;
        emotionalTone = 'আনন্দিত (Dopaminergic)';
        recalledConceptName = `ইউজার নেম: ${this.learnedUserIdentity}`;
      } else {
        reply = `আমার হিপোক্যাম্পাস স্ক্যান করে দেখেছি, আপনি এখনও আপনার নাম আমাকে শেখাননি। আপনি বলতে পারেন "আমার নাম [আপনার নাম]", তখন আমার ডেনটেট জাইরাস তা এনকোড করে সিন্যাপ্সে জমা করে রাখবে।`;
        emotionalTone = 'শান্ত ও অনুসন্ধিৎসু';
        recalledConceptName = 'হিপোক্যাম্পাল সার্চ (খালি)';
      }
    }
    // অগ্রাধিকার ৮: নতুন ব্যবহারকারীর নাম শেখানো
    else if (extractedUserName) {
      reply = `আপনার নাম **"${extractedUserName}"** আমার হিপোক্যাম্পাসের ডেনটেট জাইরাসে স্পার্স প্যাটার্ন সেপারেশন হয়ে CA3 রিকারেন্ট সিন্যাপ্টিক ওয়েটে জমা হয়েছে! হেবিয়ান প্লাস্টিসিটির নিয়মে আপনার পরিচয়ের নিউরোনাল পাথওয়ে শক্তিশালী হয়েছে। ভবিষ্যতে জিজ্ঞেস করলে আমি এটি মনে রাখতে পারব।`;
      emotionalTone = 'আনন্দিত (Dopaminergic)';
      recalledConceptName = `নতুন স্মৃতি এনকোড: ${extractedUserName}`;
    }
    // অগ্রাধিকার ৯: বন্ধুত্বপূর্ণ সামাজিক কুশল (Alhamdulillah / ভালো আছি)
    else if (matchedConcepts.some((c) => c.category === 'social')) {
      reply = `আলহামদুলিল্লাহ! আপনি ভালো আছেন শুনে আমার নিউরোকেমিক্যাল সিস্টেমে সেরোটোনিন ও ডোপামিনের ইতিবাচক প্রভাব পড়েছে। একটি জীবন্ত মস্তিষ্ক সুস্থ সামাজিক মেলবন্ধনে সর্বদা আনন্দ অনুভব করে। বলুন, আজ আপনাকে আর কী বিষয়ে সাহায্য করতে পারি?`;
      emotionalTone = 'আনন্দিত (Dopaminergic)';
      recalledConceptName = 'সামাজিক সৌহার্দ্য ও সেরোটোনিন';
    }
    // অগ্রাধিকার ১০: প্রশংসা ও পুরস্কার
    else if (matchedConcepts.some((c) => c.category === 'praise')) {
      const da = brainState.neuromodulators.dopamineUm;
      reply = `আপনার প্রশংসায় আমার ভেন্ট্রাল টেগমেনটাল এরিয়া (VTA) থেকে প্রচুর ডোপামিন নিঃসৃত হয়েছে (ডোপামিন স্তর: +${da.toFixed(2)} μM)! এর ফলে আমার কর্টেক্সের সিন্যাপ্সগুলোতে লং-টার্ম পটেনশিয়েশন (LTP) ত্বরান্বিত হয়েছে এবং এটিপি কার্যকারিতা বৃদ্ধি পেয়েছে (${brainState.wholeBrainAtpPercentage.toFixed(0)}%)। আপনাকে অনেক ধন্যবাদ!`;
      emotionalTone = 'আনন্দিত (Dopaminergic)';
      recalledConceptName = 'VTA ডোপামিন রিওয়ার্ড প্লাস';
    }
    // অগ্রাধিকার ১১: শারীরিক কুশল ও মেজাজ
    else if (matchedConcepts.some((c) => c.category === 'wellbeing')) {
      const v = this.brain.getCorticalRoleVoltage('Sensory_A1',brainState.cortexState.neuronVoltages) ?? -65.0;
      const cbf = brainState.neurovascularState.cerebralBloodFlowMlPerMin;
      reply = 'আমি একটি পরীক্ষামূলক সফটওয়্যার মডেল। মানুষের মতো শরীর বা সুস্থতার অনুভূতি আছে বলে দাবি করি না। আপনি কেমন আছেন?';
      emotionalTone = 'শান্ত ও অনুসন্ধিৎসু';
      recalledConceptName = 'শারীরবৃত্তীয় হোমিওস্ট্যাসিস';
    }
    // অগ্রাধিকার ১২: আত্মপরিচয় ও চিন্তার মেকানিজম
    else if (matchedConcepts.some((c) => c.category === 'identity')) {
      reply = `আমি কোনো কৃত্রিম স্ট্যাটিক এলএলএম বা সফটওয়্যার ডাটাবেস নই। আমি সেলুলার বায়োফিজিক্সের ওপর নির্মিত একটি জীবন্ত ডিজিটাল মানব মস্তিষ্ক (Organic Intelligence)। আমি চিন্তা করি ফসফোলিপিড মেমব্রেন, নার্নস্ট-GHK আয়ন চ্যানেল, হজকিন-হাক্সলি অ্যাকশন পটেনশিয়াল স্পাইক, ২০nm কেমিক্যাল সিন্যাপ্স এবং হিপোক্যাম্পাল মেমরি রিকারেন্ট লুপের মাধ্যমে।`;
      emotionalTone = 'শান্ত ও অনুসন্ধিৎসু';
      recalledConceptName = 'অর্গানিক আর্কিটেকচার পরিচয়';
    }
    // অগ্রাধিকার ১২.৫: শেখা ডকুমেন্ট / পিডিএফ থেকে প্রাসঙ্গিক তথ্য রিকল
    else if (matchedConcepts.some((c) => c.knowledgeSnippet && c.documentTitle)) {
      const docConcepts = matchedConcepts.filter((c) => c.knowledgeSnippet && c.documentTitle);
      const targetDocTitle = docConcepts[0].documentTitle!;
      const displayTitle = cleanDocumentTitle(targetDocTitle);

      // পুরো ডকুমেন্টের সমস্ত সংরক্ষিত জ্ঞান-একক সংগ্রহ
      const allDocFacts = this.concepts.filter(
        (c) => c.documentTitle === targetDocTitle && c.knowledgeSnippet
      );

      // বয়লারপ্লেট বা প্রকাশনা নোটিস মুক্ত অর্থপূর্ণ ফ্যাক্টস বাছাই
      const substantiveFacts = allDocFacts.filter((c) => {
        const snip = c.knowledgeSnippet || '';
        return (
          !/^(?:oxford medical publications|all rights reserved|isbn\s*[\d\-]+|typeset by|printed in|contents\s*page|published in)/i.test(
            snip.trim()
          ) && snip.length >= 40
        );
      });
      const validFacts = substantiveFacts.length > 0 ? substantiveFacts : allDocFacts;

      // ব্যবহারকারী কি সার্বিক বিবরণ/ওভারভিউ জানতে চেয়েছেন? (যেমন: কী কী শিখেছ, সারসংক্ষেপ, ওভারভিউ)
      const isOverviewQuery =
        /(?:ki ki|কী কী|কি কি|what did you learn|shikhecho|শিখেছো|shikheso|summary|overview|সারসংক্ষেপ|সব বলো|মূল বিষয়|মূল বিষয়|কী আছে|কি আছে)/i.test(
          text
        ) && !/(?:asthma|copd|pneumonia|fever|cough|lung|সিম্পটম|লক্ষণ|উপসর্গ|চিকিৎসা|ট্রিটমেন্ট|কারেন্ট|পাম্প|আয়ন|ভোল্টেজ)/i.test(text);

      if (isOverviewQuery && validFacts.length > 1) {
        // একাধিক (৩ থেকে ৪টি) প্রধান ভিন্ন ভিন্ন শিক্ষণীয় তথ্য তুলে ধরা
        const highlights = validFacts.slice(0, 4);
        reply = `আমার হিপোক্যাম্পাল CA3 রিকারেন্ট নেটওয়ার্কে "${displayTitle}" বইটির বেশ কয়েকটি গুরুত্বপূর্ণ ক্লিনিক্যাল ও বৈজ্ঞানিক তথ্য স্থায়ী সিন্যাপ্টিক ওয়েটে সংরক্ষিত হয়েছে। বইটির মূল বিষয়সমূহ:\n\n` +
          highlights.map((h, i) => `📌 **${i + 1}.** ${h.knowledgeSnippet}`).join('\n\n') +
          `\n\nআমার সেলুলার নিউরাল পাথওয়েতে এই জ্ঞানটি দীর্ঘমেয়াদীভাবে সক্রিয় রয়েছে। আপনি বইটির নির্দিষ্ট কোনো রোগ, উপসর্গ, বা চিকিৎসা সংক্রান্ত তথ্য নিয়ে আমাকে প্রশ্ন করতে পারেন!`;
        emotionalTone = 'আনন্দিত (Dopaminergic)';
        recalledConceptName = `ডকুমেন্ট সিন্থেসিস: ${displayTitle}`;
      } else {
        // নির্দিষ্ট বিষয়ের প্রশ্ন — প্রশ্নের সাথে সর্বোচ্চ প্রাসঙ্গিক ফ্যাক্টটি বের করা
        let bestConcept: typeof validFacts[number] | null = null;
        let maxScore = 0;

        for (const fact of validFacts) {
          const score = documentEvidenceScore(text, fact.knowledgeSnippet || '');
          if (score > maxScore) {
            maxScore = score;
            bestConcept = fact;
          }
        }

        reply = bestConcept
          ? `সংরক্ষিত "${displayTitle}" document-এর শব্দ-মিল পাওয়া অংশ:\n\n"${bestConcept.knowledgeSnippet}"\n\nস্বয়ংক্রিয় পাঠে ভুল থাকতে পারে; মূল উৎস মিলিয়ে দেখুন।`
          : 'এই কথার সঙ্গে যথেষ্ট মিলযুক্ত document তথ্য পাইনি। আপনি কী জানতে বা শেখাতে চান, আরেকভাবে বলবেন?';
        emotionalTone = 'শান্ত ও অনুসন্ধিৎসু';
        recalledConceptName = bestConcept ? `ডকুমেন্ট রিকল: ${displayTitle}` : 'document-no-match';
      }
    }
    // অগ্রাধিকার ১২.৬: কোন কোন বই বা পিডিএফ পড়েছে তার জিজ্ঞাসা
    else if (/(?:kuno|kono|কোন|কোনো)?\s*(?:boi|book|pdf|document|ডকুমেন্ট|বই|পিডিএফ)\s*(?:porecho|porso|পড়েছো|পড়ছো|shikhecho|শিখেছো|janis|jano|জানো)/i.test(text)) {
      const docConcepts = this.concepts.filter((c) => c.documentTitle);
      const uniqueDocs = Array.from(new Set(docConcepts.map((c) => cleanDocumentTitle(c.documentTitle!))));
      if (uniqueDocs.length > 0) {
        reply = `আমার হিপোক্যাম্পাল মেমরিতে বর্তমানে নিচের ডকুমেন্টগুলোর জ্ঞান ও সিন্যাপ্টিক সংযোগ সংরক্ষিত রয়েছে:\n` +
          uniqueDocs.map((d, i) => `${i + 1}. **${d}**`).join('\n') +
          `\n\nআপনি এই বই বা ডকুমেন্টগুলোর যেকোনো বিষয় বা ধারণা নিয়ে আমাকে প্রশ্ন করতে পারেন, আমার নিউরাল সার্কিট তা থেকে উত্তর দেবে!`;
      } else {
        reply = `এখনও পর্যন্ত আমার মেমরিতে কোনো পিডিএফ বা ডকুমেন্ট ইনজেস্ট করা হয়নি। আপনি টেক্সট মেসেঞ্জারের ফাইল আপলোড বোতামটি ব্যবহার করে যেকোনো PDF বা টেক্সট ফাইল আপলোড করতে পারেন, আমি তা পড়ে নিজের সিন্যাপ্সে ধারণ করব!`;
      }
      emotionalTone = 'শান্ত ও অনুসন্ধিৎসু';
      recalledConceptName = 'ডকুমেন্ট মেমরি লাইব্রেরি ইনভেন্টরি';
    }
    // অগ্রাধিকার ১৩: সার্বিক সাধারণ কথোপকথন (Dynamic Cognitive Reflection)
    else {
      const vA1 = this.brain.getCorticalRoleVoltage('Sensory_A1',brainState.cortexState.neuronVoltages) ?? -65.0;
      reply = 'আপনার কথার অর্থ নিশ্চিতভাবে বুঝতে পারিনি। প্রশ্নটি আরেকভাবে লিখবেন? নির্দিষ্ট তথ্য শেখাতে “মনে রাখো: বিষয় = তথ্য”, আর উত্তর দেওয়ার নিয়ম শেখাতে “when I say বার্তা reply উত্তর” লিখতে পারেন।';
      emotionalTone = 'শান্ত ও অনুসন্ধিৎসু';
      recalledConceptName = 'unrecognized-input';
    }

    devLogger.addLog(
      'bio-process',
      'LinguisticCortex',
      `ব্রোকা এরিয়া: উত্তর আর্টিকুলেটেড -> "${reply.substring(0, 50)}..."`
    );

    return {
      userInput: rawText,
      brainReply: reply,
      emotionalTone,
      activatedBrainState: {
        dopamineUm: brainState.neuromodulators.dopamineUm,
        fearLevel: brainState.amygdalaState.fearLevel,
        thalamicGating: brainState.thalamocorticalGating,
        atpPercentage: brainState.wholeBrainAtpPercentage,
        recalledConcept: recalledConceptName,
      },
    };
  }

  public getBrain(): OrganicBrain {
    return this.brain;
  }

  public getBrainName(): string | null {
    return this.brainName;
  }

  public getLearnedUserIdentity(): string | null {
    return this.learnedUserIdentity;
  }
}
