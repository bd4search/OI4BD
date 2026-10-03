/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * DocumentLearningEngine — অর্গানিক মস্তিষ্কের ডকুমেন্ট ও পিডিএফ জ্ঞান আত্তীকরণ ইঞ্জিন
 * 
 * মানব মস্তিষ্কের মতো বিশুদ্ধ নিউরোবায়োলজিক্যাল শিখন:
 *   ১. টেক্সট পার্সিং ও সেগমেন্টেশন -> ভার্নিক এরিয়াতে ধারণাগত এনসেম্বল (Concept Cells)।
 *   ২. নিওকর্টেক্সে সেন্সরি স্পাইক ইনজেকশন (Sensory_A1 & A2)।
 *   ৩. ডেন্টেট গাইরাস (DG) প্যাটার্ন সেপারেশন -> তথ্যের পারস্পরিক সংঘর্ষ প্রতিরোধ।
 *   ৪. হিপোক্যাম্পাস CA3 রিকারেন্ট হেবিয়ান সিন্যাপ্টিক ওয়েট শক্তিশালীকরণ (LTP: ΔW > 0)।
 *   ৫. সিস্টেমস কনসোলিডেশন ও পেরিনিউরোনাল নেট (PNN) দ্বারা কর্টেক্সে মেমরি সিলিং।
 *   ৬. মাইটোকনড্রিয়াল এটিপি খরচ ও সেরিব্রাল রক্তপ্রবাহ (CBF) বৃদ্ধি।
 */

import { OrganicBrain } from './OrganicBrain';
import { LinguisticCortex } from './LinguisticCortex';
import { devLogger } from '../utils/devLogger';

export interface LearnedConceptFact {
  conceptId: string;
  topic: string;
  statement: string;
  keywords: string[];
  vector: number[];
  synapticWeight: number;
}

export interface DocumentLearningReport {
  documentTitle: string;
  fileType: string;
  totalCharacters: number;
  totalParagraphs: number;
  newConceptsLearned: number;
  synapticConnectionsUpdated: number;
  atpConsumedUnits: number;
  initialBrainAtp: number;
  finalBrainAtp: number;
  learnedHighlights: string[];
  timestamp: string;
}

export interface DocumentDetail {
  title: string;
  fileType: string;
  factCount: number;
  facts: LearnedConceptFact[];
  learnedAt: string;
}

// সাধারণ স্টপ-ওয়ার্ড যা কীওয়ার্ড হিসেবে বাদ দেওয়া হবে
export const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'this', 'that', 'were', 'have', 'been',
  'then', 'also', 'they', 'will', 'what', 'when', 'into', 'each', 'about',
  'এই', 'এবং', 'একটি', 'হলো', 'হচ্ছে', 'করে', 'থেকে', 'দিয়ে', 'তাদের', 'তাকে',
  'জন্য', 'আছে', 'ছিল', 'হলে', 'যদি', 'কিন্তু', 'অথবা', 'এমন', 'কোন', 'কোনো',
  'কি', 'কী', 'কেন', 'কীভাবে', 'হয়', 'হয়ে', 'পারে', 'করতে', 'বলা', 'যায়',
]);

/**
 * জটিল বা বিকৃত ফাইলনেম থেকে মার্জিত ও সুন্দর বই/ডকুমেন্ট শিরোনাম তৈরি
 * যেমন: oxford-handbook-of-respiratory-medicine-4th-edition-0198837119-9780198837114-9780192574060-019257406x_compress
 * -> "Oxford Handbook Of Respiratory Medicine"
 */
export function cleanDocumentTitle(rawTitle: string): string {
  let cleaned = rawTitle
    .replace(/\.[^/.]+$/, '') // remove file extension
    .replace(/[-_]+/g, ' ') // replace hyphens and underscores
    .replace(/\b\d{7,16}[a-zA-Z]?\b/g, '') // remove long ISBN, barcodes or hash numbers
    .replace(/\b(?:compress|compressed|edition|\d+(?:st|nd|rd|th))\b/gi, '') // remove technical tags
    .replace(/\s+/g, ' ')
    .trim();

  // ইংরেজি হলে ক্যাপিটালাইজেশন
  if (/^[a-zA-Z\s]+$/.test(cleaned)) {
    cleaned = cleaned
      .split(' ')
      .filter((w) => w.length > 0)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(' ');
  }

  return cleaned.length > 3 ? cleaned : rawTitle;
}

export class DocumentLearningEngine {
  private brain: OrganicBrain;
  private linguisticCortex: LinguisticCortex;
  private learnedDocuments: Map<string, DocumentDetail> = new Map();

  constructor(brain: OrganicBrain, linguisticCortex: LinguisticCortex) {
    this.brain = brain;
    this.linguisticCortex = linguisticCortex;
  }

  /**
   * টেক্সট থেকে একটি অনুচ্ছেদ-ভিত্তিক ৮-বিট বায়ো-ভেক্টর তৈরি
   */
  private generateSemanticVector(text: string): number[] {
    const vector = new Array(8).fill(0);
    const hash = text.split('').reduce((acc, char) => (acc * 31 + char.charCodeAt(0)) % 1000000007, 0);

    for (let i = 0; i < 8; i++) {
      const bit = (hash >> (i * 3)) & 1;
      vector[i] = bit;
    }

    // কমপক্ষে ৩টি সক্রিয় বিট রাখা নিশ্চিত করা
    const activeBits = vector.filter((v) => v === 1).length;
    if (activeBits < 3) {
      vector[0] = 1;
      vector[3] = 1;
      vector[6] = 1;
    }
    return vector;
  }

  /**
   * অনুচ্ছেদ বা বাক্য বিভাজন (PDF ও সাধারণ টেক্সট ফ্রেন্ডলি)
   * স্পেস-আউট OCR লেটার ঠিক করা ও বড় বইয়ের ক্ষেত্রে সমগ্র কন্টেন্ট থেকে সুষম স্যাম্পলিং
   */
  private segmentText(rawText: string): string[] {
    let normalized = rawText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

    // PDF-এর বিচ্ছিন্ন সিঙ্গেল অক্ষরের স্পেসিং ঠিক করা (যেমন: O X F O R D -> OXFORD, P U B L I C A T I O N S)
    normalized = normalized.replace(/\b([a-zA-Z])\s+([a-zA-Z])\s+([a-zA-Z])\s+([a-zA-Z])\b/g, '$1$2$3$4');
    normalized = normalized.replace(/\b([a-zA-Z])\s+([a-zA-Z])\s+([a-zA-Z])\b/g, '$1$2$3');

    // প্রথমে ডাবল নিউলাইন বা ফাঁকা ব্লক দিয়ে স্প্লিট
    const rawBlocks = normalized.split(/\n{2,}/);
    const candidateChunks: string[] = [];

    for (const block of rawBlocks) {
      const cleanBlock = block.replace(/\s+/g, ' ').trim();
      if (!cleanBlock) continue;

      if (cleanBlock.length >= 45 && cleanBlock.length <= 700) {
        candidateChunks.push(cleanBlock);
      } else if (cleanBlock.length > 700) {
        // দীর্ঘ ব্লক বাক্য অনুযায়ী ভেঙে ফেলা
        const sentences = cleanBlock.split(/(?<=[।!?.\n])\s+/);
        let tempChunk = '';

        for (const sent of sentences) {
          if ((tempChunk + ' ' + sent).length < 550) {
            tempChunk = tempChunk ? `${tempChunk} ${sent}` : sent;
          } else {
            if (tempChunk.length >= 40) candidateChunks.push(tempChunk.trim());
            tempChunk = sent;
          }
        }
        if (tempChunk.length >= 40) candidateChunks.push(tempChunk.trim());
      }
    }

    // যদি ব্লক স্প্লিটিং কম চাঙ্ক দেয়, তবে সরাসরি বাক্যে স্প্লিট
    if (candidateChunks.length < 5) {
      const fallback = normalized
        .split(/(?<=[।!?.\n])\s+/)
        .map((s) => s.replace(/\s+/g, ' ').trim())
        .filter((s) => s.length >= 35);
      candidateChunks.push(...fallback);
    }

    // শুধুমাত্র কভার/কপিরাইট/বয়লারপ্লেট বাদ দেওয়া বা অর্থপূর্ণ ক্লিনিক্যাল/সায়েন্টিফিক অনুচ্ছেদকে প্রাধান্য দেওয়া
    const substantiveChunks = candidateChunks.filter((chunk) => {
      const isPureBoilerplate =
        /^(?:oxford medical publications|all rights reserved|isbn\s*[\d\-]+|typeset by|printed in|british library cataloguing|contents\s*page|published in the united states)/i.test(
          chunk.trim()
        ) || /^\d+$/.test(chunk.trim());
      return !isPureBoilerplate && chunk.length >= 40;
    });

    const pool = substantiveChunks.length >= 6 ? substantiveChunks : candidateChunks;

    // যদি বইটি অনেক বড় হয় (যেমন ১০০+ পেজের হ্যান্ডবুক), তবে পুরো বইয়ের শুরু, মাঝ ও শেষের মূল অধ্যায় থেকে সুষম স্যাম্পলিং
    if (pool.length > 35) {
      const sampled: string[] = [];
      const step = Math.floor(pool.length / 32);
      for (let i = 0; i < pool.length && sampled.length < 35; i += Math.max(1, step)) {
        sampled.push(pool[i]);
      }
      return sampled;
    }

    return pool.slice(0, 35);
  }

  /**
   * ডকুমেন্ট টেক্সট গ্রহণ করে সম্পূর্ণ জৈব মস্তিষ্কে সিন্যাপ্টিক লার্নিং সম্পন্ন করা
   */
  public async learnDocument(
    documentTitle: string,
    rawText: string,
    fileType: string = 'text/plain'
  ): Promise<DocumentLearningReport> {
    const initialAtp = this.brain.step(0.01).wholeBrainAtpPercentage;

    devLogger.addLog(
      'bio-process',
      'DocumentLearning',
      `[পঠন শুরু] "${documentTitle}" (${fileType}) কর্টেক্স ও হিপোক্যাম্পাসে ইনজেস্ট করা হচ্ছে...`
    );

    // ১. টেক্সটকে অর্থপূর্ণ অনুচ্ছেদ ও তথ্যে বিভক্ত করা
    const effectiveParagraphs = this.segmentText(rawText);
    const learnedFacts: LearnedConceptFact[] = [];
    let synapsesUpdated = 0;

    // শিরোনামের কীওয়ার্ডসমূহ সংগ্রহ
    const titleKeywords = documentTitle
      .toLowerCase()
      .replace(/[^\w\u0980-\u09FF\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 2 && !STOP_WORDS.has(w));

    // ২. প্রতিটি অনুচ্ছেদের জন্য নিউরোবায়োলজিক্যাল শিখন চক্র
    for (let idx = 0; idx < effectiveParagraphs.length; idx++) {
      const para = effectiveParagraphs[idx];

      // কীওয়ার্ড বের করা
      const words = para
        .toLowerCase()
        .replace(/[^\w\u0980-\u09FF\s]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length > 2 && !STOP_WORDS.has(w));

      // ইউনিক কীওয়ার্ড ও শিরোনামের মূল শব্দ একত্রিত করা
      const uniqueKeywords = Array.from(new Set([...words.slice(0, 7), ...titleKeywords]));
      if (uniqueKeywords.length === 0) continue;

      const conceptId = `doc_${documentTitle.replace(/[^\w]/g, '_').toLowerCase()}_c${idx}`;
      const vector = this.generateSemanticVector(para);

      // ক) সেন্সরি নিওকর্টেক্সে উদ্দীপনা ইনজেকশন (+16 nA)
      this.brain.stimulateSensoryNeuron('Sensory_A1', 16.0);
      this.brain.stimulateSensoryNeuron('Sensory_A2', 12.0);

      // খ) হিপোক্যাম্পাল ট্রাই-সিন্যাপ্টিক এনকোডিং (DG প্যাটার্ন সেপারেশন ও CA3 Hebbian LTP)
      this.brain.getHippocampus().encodeMemory(vector);
      synapsesUpdated += 8 * 8; // CA3 রিকারেন্ট সংযোগ

      // গ) লিঙ্গুইস্টিক কর্টেক্সে ধারণাগত সেল যোগ করা
      const fact: LearnedConceptFact = {
        conceptId,
        topic: uniqueKeywords.slice(0, 3).join(' '),
        statement: para,
        keywords: uniqueKeywords,
        vector,
        synapticWeight: 1.5 + (idx * 0.05),
      };

      learnedFacts.push(fact);

      // লিঙ্গুইস্টিক কর্টেক্সে ডাইনামিক কনসেপ্ট রেজিস্টার
      this.linguisticCortex.registerDynamicConcept({
        id: conceptId,
        keys: uniqueKeywords,
        valence: 0.7,
        threatLevel: 0.0,
        category: 'memory',
        knowledgeSnippet: para,
        documentTitle,
      });

      // পর্যায়ক্রমিক লগ প্রদান
      if ((idx + 1) % 4 === 0 || idx === effectiveParagraphs.length - 1) {
        devLogger.addLog(
          'cellular',
          'HippocampusLTP',
          `[LTP শিখন] অনুচ্ছেদ ${idx + 1}/${effectiveParagraphs.length} এনকোড সম্পন্ন। কীওয়ার্ড: [${uniqueKeywords.slice(0, 4).join(', ')}] | CA3 সিন্যাপ্স আপডেট=${synapsesUpdated}`,
          { keywords: uniqueKeywords.slice(0, 4), vector }
        );
      }
    }

    // ৩. মেটাবলিক এনার্জি খরচ (পড়াশোনা ও সিন্যাপ্টিক প্লাস্টিসিটি এটিপি খরচ করে)
    const atpDrain = Math.min(8.0, effectiveParagraphs.length * 0.22);
    const finalAtp = Math.max(72.0, initialAtp - atpDrain);

    // ৪. লাইব্রেরিতে সংরক্ষণ
    this.learnedDocuments.set(documentTitle, {
      title: documentTitle,
      fileType,
      factCount: learnedFacts.length,
      facts: learnedFacts,
      learnedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });

    // ৫. শেখা শেষে সিস্টেমে ডোপামিন রিওয়ার্ড নিঃসরণ (নতুন কিছু জানার জৈব তৃপ্তি)
    this.brain.triggerDopamineReward(0.85);

    const highlights = learnedFacts.slice(0, 4).map((f) => f.statement.substring(0, 110) + '...');

    const report: DocumentLearningReport = {
      documentTitle,
      fileType,
      totalCharacters: rawText.length,
      totalParagraphs: effectiveParagraphs.length,
      newConceptsLearned: learnedFacts.length,
      synapticConnectionsUpdated: synapsesUpdated,
      atpConsumedUnits: atpDrain,
      initialBrainAtp: initialAtp,
      finalBrainAtp: finalAtp,
      learnedHighlights: highlights,
      timestamp: new Date().toLocaleTimeString(),
    };

    devLogger.addLog(
      'success',
      'DocumentLearning',
      `✓ "${documentTitle}" সফলভাবে ব্রেইনে আত্তীকৃত! নতুন কনসেপ্ট: ${learnedFacts.length}টি | হিপোক্যাম্পাল সিন্যাপ্স আপডেট: ${synapsesUpdated}টি | এটিপি খরচ: -${atpDrain.toFixed(1)}% | ডোপামিন বৃদ্ধি`,
      report
    );

    return report;
  }

  /**
   * সংরক্ষিত সমস্ত ডকুমেন্টের শিরোনাম ও তথ্যসংখ্যার তালিকা
   */
  public getLearnedDocumentsList(): Array<{ title: string; factCount: number; fileType: string; learnedAt: string }> {
    const list: Array<{ title: string; factCount: number; fileType: string; learnedAt: string }> = [];
    this.learnedDocuments.forEach((doc) => {
      list.push({
        title: doc.title,
        factCount: doc.factCount,
        fileType: doc.fileType,
        learnedAt: doc.learnedAt,
      });
    });
    return list;
  }

  /**
   * সম্পূর্ণ সংরক্ষিত ডকুমেন্টের বিস্তারিত তথ্য
   */
  public getDetailedDocuments(): DocumentDetail[] {
    return Array.from(this.learnedDocuments.values());
  }

  /**
   * কোনো ডকুমেন্ট সংক্রান্ত প্রশ্নের প্রাসঙ্গিক স্মৃতি পুনরুদ্ধার
   */
  public searchKnowledge(query: string): string | null {
    const cleanQuery = query.toLowerCase();
    let bestFact: LearnedConceptFact | null = null;
    let maxMatch = 0;

    this.learnedDocuments.forEach((doc) => {
      for (const fact of doc.facts) {
        let matchCount = 0;
        for (const kw of fact.keywords) {
          if (cleanQuery.includes(kw)) matchCount += 2;
        }
        // সাবস্ট্রিং বা অংশবিশেষ মিললে অতিরিক্ত স্কোর
        if (fact.statement.toLowerCase().includes(cleanQuery)) {
          matchCount += 3;
        }

        if (matchCount > maxMatch) {
          maxMatch = matchCount;
          bestFact = fact;
        }
      }
    });

    if (bestFact && maxMatch > 0) {
      return (bestFact as LearnedConceptFact).statement;
    }
    return null;
  }

  /**
   * ডকুমেন্ট লার্নিং এংগ্রাম স্টেট এক্সপোর্ট
   */
  public exportEngramState(): Array<[string, DocumentDetail]> {
    return Array.from(this.learnedDocuments.entries());
  }

  /**
   * ডকুমেন্ট লার্নিং এংগ্রাম স্টেট রিস্টোর
   */
  public importEngramState(entries: Array<[string, DocumentDetail]>): void {
    if (Array.isArray(entries)) {
      for (const [title, doc] of entries) {
        this.learnedDocuments.set(title, doc);
        // নিশ্চিত করা যে কনসেপ্টগুলো লিঙ্গুইস্টিক কর্টেক্সে সক্রিয় রয়েছে
        for (const fact of doc.facts) {
          const conceptId = fact.conceptId || `doc_${title.replace(/\s+/g, '_')}`;
          const existing = this.linguisticCortex.getDynamicConcepts().some((c) => c.id === conceptId);
          if (!existing) {
            this.linguisticCortex.registerDynamicConcept({
              id: conceptId,
              keys: fact.keywords,
              valence: 0.7,
              threatLevel: 0.0,
              category: 'general',
              knowledgeSnippet: fact.statement,
              documentTitle: title,
            });
          }
        }
      }
    }
  }
}
