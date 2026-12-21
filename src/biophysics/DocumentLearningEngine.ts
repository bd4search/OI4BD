/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * DocumentLearningEngine — ডকুমেন্ট → হিপোক্যাম্পাল এংগ্রাম → সেমান্টিক রিকল
 *
 * এই ইঞ্জিন বড় ডকুমেন্টকে অন্ধভাবে ৩৫টি ব্লকে কেটে ফেলে না।
 * ডকুমেন্টের বিস্তৃত অংশ থেকে তথ্যসমৃদ্ধ মাইক্রো-এংগ্রাম তৈরি করে,
 * প্রতিটি এংগ্রামে ধারণাগত কীওয়ার্ড, intent, bio-vector এবং local association রাখে।
 */

import { OrganicBrain } from './OrganicBrain';
import { LinguisticCortex } from './LinguisticCortex';
import { ConceptNeuronAssemblyEngine } from './ConceptNeuronAssemblyEngine';
import { HippocampalPlasticityEngine } from './HippocampalPlasticityEngine';
import { devLogger } from '../utils/devLogger';
import type { VisualPage, VisualReport } from './LocalVisualInput';

export interface LearnedConceptFact {
  conceptId: string;
  topic: string;
  statement: string;
  keywords: string[];
  vector: number[];
  synapticWeight: number;
  intent?: string;
  associations?: string[];
  sourceIndex?: number;
  sourceArtifactId?: string;
  sourcePages?: number[];
  sourceVerification?: 'machine-extracted-unverified';
}

export interface DocumentBiologicalPathState {
  ingestionProgress: number;
  fullCoverage: number;
  hierarchicalCoherence: number;
  bookRecall: number;
  knowledgeConsolidation: number;
  learningEfficiency: number;
  wholePdfLearningStability: number;
  semanticConsolidation: number;
  longTermKnowledge: number;
  sourceCompleteness: number;
  chapterIntegration: number;
  timeMs: number;
}

export interface BiologicalRecallResult {
  query: string;
  reconstructedText: string;
  conceptIds: string[];
  activations: Array<{
    conceptId: string;
    activation: number;
    consolidationStrength: number;
    corticalCoverage: number;
    regionActivations: Record<string, number>;
  }>;
  pathway: string[];
}

export interface CellularConsolidationState {
  distributedEngramCount: number;
  repeatedExposureConcepts: number;
  meanConsolidation: number;
  meanStability: number;
  totalReplayCount: number;
}

export interface DocumentLearningReport {
  visualInput?: VisualReport;
  processingScope?: string;
  neuralSimulationSamples?: number;
  materializedAssemblies?: number;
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
  engramVersion?: number;
  sourceFingerprint?: string;
  biologicalPath?: DocumentBiologicalPathState;
  cellularConsolidation?: CellularConsolidationState;
}

export interface DocumentDetail {
  visualInput?: VisualReport;
  title: string;
  fileType: string;
  factCount: number;
  facts: LearnedConceptFact[];
  learnedAt: string;
  engramVersion?: number;
  sourceCharacterCount?: number;
  sourceFingerprint?: string;
  biologicalPath?: DocumentBiologicalPathState;
  cellularConsolidation?: CellularConsolidationState;
}

export const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'this', 'that', 'were', 'have', 'been',
  'then', 'also', 'they', 'will', 'what', 'when', 'into', 'each', 'about',
  'are', 'was', 'has', 'had', 'not', 'but', 'than', 'their', 'there',
  'which', 'where', 'while', 'using', 'used', 'use', 'may', 'can', 'could',
  'এই', 'এবং', 'একটি', 'হলো', 'হচ্ছে', 'করে', 'থেকে', 'দিয়ে', 'তাদের',
  'তাকে', 'জন্য', 'আছে', 'ছিল', 'হলে', 'যদি', 'কিন্তু', 'অথবা', 'এমন',
  'কোন', 'কোনো', 'কি', 'কী', 'কেন', 'কীভাবে', 'হয়', 'হয়ে', 'পারে',
  'করতে', 'বলা', 'যায়', 'এর', 'আর', 'এ', 'ও', 'সে', 'তা', 'যে', 'সব',
  'এক', 'অন্যান্য',
]);

const QUERY_SYNONYMS: Record<string, string[]> = {
  keno: ['cause', 'causes', 'etiology', 'reason', 'trigger', 'risk', 'factor', 'due'],
  why: ['cause', 'causes', 'etiology', 'reason', 'trigger', 'risk', 'factor', 'due'],
  কেন: ['cause', 'causes', 'etiology', 'reason', 'trigger', 'risk', 'factor', 'due'],
  cause: ['cause', 'causes', 'etiology', 'reason', 'trigger', 'risk', 'factor', 'due'],
  causes: ['cause', 'causes', 'etiology', 'reason', 'trigger', 'risk', 'factor', 'due'],
  defination: ['definition', 'defined', 'characterized', 'refers', 'means', 'what'],
  definition: ['definition', 'defined', 'characterized', 'refers'],
  সংজ্ঞা: ['definition', 'defined', 'characterized'],
  medicine: ['treatment', 'therapy', 'medication', 'drug', 'management', 'inhaler', 'dose'],
  medication: ['treatment', 'therapy', 'medication', 'drug', 'management', 'dose'],
  treatment: ['treatment', 'therapy', 'medication', 'drug', 'management', 'inhaler', 'dose'],
  therapy: ['treatment', 'therapy', 'management', 'drug'],
  disease: ['disease', 'condition', 'disorder', 'syndrome'],
  symptom: ['symptom', 'symptoms', 'clinical', 'feature', 'presentation', 'sign'],
  diagnosis: ['diagnosis', 'diagnostic', 'investigation', 'test', 'spirometry', 'imaging'],
  diagnostic: ['diagnosis', 'diagnostic', 'investigation', 'test', 'spirometry', 'imaging'],
  complication: ['complication', 'exacerbation', 'adverse', 'mortality', 'outcome'],
  prevention: ['prevention', 'prevent', 'prophylaxis', 'avoidance'],
  asthma: ['asthma', 'airway', 'bronchial', 'wheeze', 'wheezing', 'bronchoconstriction', 'inflammation'],
};

const INTENT_TERMS: Record<string, string[]> = {
  definition: ['definition', 'defined', 'refers', 'characterized', 'means', 'is a', 'is an', 'সংজ্ঞা', 'মানে'],
  cause: ['cause', 'causes', 'etiology', 'reason', 'trigger', 'risk factor', 'due to', 'why', 'keno', 'কেন', 'কারণ', 'ঝুঁকি'],
  treatment: ['treatment', 'therapy', 'medication', 'medicine', 'drug', 'management', 'inhaler', 'dose', 'treat', 'চিকিৎসা', 'ওষুধ', 'ব্যবস্থাপনা'],
  symptom: ['symptom', 'symptoms', 'clinical feature', 'presentation', 'sign', 'wheeze', 'cough', 'breathless', 'উপসর্গ', 'লক্ষণ'],
  diagnosis: ['diagnosis', 'diagnostic', 'investigation', 'test', 'spirometry', 'radiological', 'imaging', 'diagnose', 'নির্ণয়', 'পরীক্ষা'],
  complication: ['complication', 'exacerbation', 'adverse', 'mortality', 'outcome', 'জটিলতা'],
  prevention: ['prevention', 'prevent', 'prophylaxis', 'avoidance', 'প্রতিরোধ'],
};

const MAX_ENGRAM_FACTS = 12000;
const MAX_STATEMENT_LENGTH = 700;

function normalizeTokens(value: string): string[] {
  return String(value || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .split(/\s+/u)
    .map((token) => token.trim())
    .filter((token) => token.length > 2 && !STOP_WORDS.has(token));
}

function stem(token: string): string {
  if (token.length <= 4) return token;
  return token
    .replace(/(ization|isation|ations|ation|ments|ment|ingly|edly|ness|ing|ers|ies|es|s)$/i, '')
    .replace(/ed$/i, '');
}

function expandQuery(query: string): string[] {
  const base = normalizeTokens(query);
  const expanded = new Set(base);
  for (const token of base) {
    for (const synonym of QUERY_SYNONYMS[token] || []) expanded.add(synonym);
  }
  return Array.from(expanded);
}

function inferIntent(text: string): string {
  const lower = String(text || '').toLowerCase();
  let bestIntent = 'general';
  let bestScore = 0;

  for (const [intent, terms] of Object.entries(INTENT_TERMS)) {
    let score = 0;
    for (const term of terms) {
      if (lower.includes(term)) score += term.includes(' ') ? 2 : 1;
    }
    if (score > bestScore) {
      bestScore = score;
      bestIntent = intent;
    }
  }

  return bestIntent;
}

function hash32(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function fingerprintText(value: string): string {
  const text = String(value || '');
  const sample = text.length > 12000
    ? text.slice(0, 6000)
      + text.slice(Math.floor(text.length / 2) - 3000, Math.floor(text.length / 2) + 3000)
      + text.slice(-6000)
    : text;
  return hash32(sample + ':' + text.length).toString(16).padStart(8, '0');
}

function cosine(a: number[], b: number[]): number {
  if (!a.length || !b.length) return 0;
  const n = Math.min(a.length, b.length);
  let dot = 0;
  let na = 0;
  let nb = 0;

  for (let i = 0; i < n; i += 1) {
    const x = Number(a[i]) || 0;
    const y = Number(b[i]) || 0;
    dot += x * y;
    na += x * x;
    nb += y * y;
  }

  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}

function semanticQueryVector(tokens: string[], dimensions = 8): number[] {
  const vector = new Array(dimensions).fill(0) as number[];

  for (const token of tokens.slice(0, 32)) {
    const hash = hash32(token);
    const index = hash % dimensions;
    vector[index] += (hash & 1) ? 1 : -1;
  }

  const norm = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0)) || 1;
  return vector.map((value) => Number((value / norm).toFixed(4)));
}

function informationScore(text: string): number {
  const tokens = normalizeTokens(text);
  const unique = new Set(tokens);
  const intent = inferIntent(text);

  let score = Math.min(unique.size, 24) * 1.5 + Math.min(text.length, 700) / 140;

  if (intent !== 'general') score += 4;
  if (/^(chapter|section|part|appendix|abstract|introduction|definition|treatment|diagnosis)\b/i.test(text)) {
    score += 3;
  }
  if (/\b(?:is a|is an|caused by|treatment|diagnosis|symptoms?|management|risk factors?)\b/i.test(text)) {
    score += 2;
  }
  if (/^[0-9 .,:;/-]+$/.test(text)) score -= 10;

  return score;
}

function compactStatement(text: string): string {
  return String(text || '').replace(/\s+/g, ' ').trim();
}

function buildAssociations(facts: LearnedConceptFact[]): void {
  for (let index = 0; index < facts.length; index += 1) {
    const current = new Set(facts[index].keywords);
    const candidates: Array<{ id: string; score: number }> = [];

    for (
      let otherIndex = Math.max(0, index - 5);
      otherIndex <= Math.min(facts.length - 1, index + 5);
      otherIndex += 1
    ) {
      if (otherIndex === index) continue;

      const other = facts[otherIndex];
      let overlap = 0;

      for (const keyword of other.keywords) {
        if (current.has(keyword)) overlap += 1;
      }

      if (facts[index].intent && facts[index].intent === other.intent) overlap += 1;
      if (overlap > 0) candidates.push({ id: other.conceptId, score: overlap });
    }

    facts[index].associations = candidates
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((item) => item.id);
  }
}

function generateSemanticVector(text: string): number[] {
  const tokens = normalizeTokens(text);
  const vector = new Array(8).fill(0) as number[];

  for (const token of tokens.slice(0, 32)) {
    const hash = hash32(token);
    vector[hash % 8] += (hash & 1) ? 1 : -1;
  }

  const active = vector.filter((value) => value !== 0).length;
  if (active < 3) {
    vector[0] += 1;
    vector[3] += 1;
    vector[6] += 1;
  }

  const norm = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0)) || 1;
  return vector.map((value) => Number((value / norm).toFixed(4)));
}

export function cleanDocumentTitle(rawTitle: string): string {
  let cleaned = rawTitle
    .replace(/\.[^/.]+$/, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\b\d{7,16}[a-zA-Z]?\b/g, '')
    .replace(/\b(?:compress|compressed|edition|\d+(?:st|nd|rd|th))\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (/^[a-zA-Z\s]+$/.test(cleaned)) {
    cleaned = cleaned
      .split(' ')
      .filter(Boolean)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
  }

  return cleaned.length > 3 ? cleaned : rawTitle;
}

export class DocumentLearningEngine {
  private brain: OrganicBrain;
  private linguisticCortex: LinguisticCortex;
  private learnedDocuments: Map<string, DocumentDetail> = new Map();
  private conceptAssemblies = new ConceptNeuronAssemblyEngine();
  private hippocampalLearning = new HippocampalPlasticityEngine(this.conceptAssemblies);

  constructor(brain: OrganicBrain, linguisticCortex: LinguisticCortex) {
    this.brain = brain;
    this.linguisticCortex = linguisticCortex;
  }

  /**
   * Phase 141–148 is the authoritative document-learning biological path.
   * The PDF is treated as sensory/document input; its progress drives the
   * already-wired WholeDocument → PDF book → consolidation → whole-PDF
   * engines inside NeuralCircuit141to148 and its downstream circuits.
   */
  private stepAuthoritativeDocumentPath(
    dtMs: number,
    progress: number,
    sectionProgress: number,
    chapterProgress: number,
    novelty: number,
    semanticConsistency: number,
    crossReference: number,
    sleepConsolidation: number,
    sourceConfidence: number,
  ): DocumentBiologicalPathState {
    const state = this.brain.step(
      Math.max(0.1, dtMs),
      new Map<string, number>([
        ['Document_Afferent', Math.max(0, Math.min(16, 4 + progress * 12))],
      ]),
      0,
      0.35,
      {},
      {},
      {},
      {},
      {
        documentChunkProgress: progress,
        documentSectionProgress: sectionProgress,
        documentNovelty: novelty,
        documentSemanticConsistency: semanticConsistency,
        documentCrossReference: crossReference,
        documentSleepConsolidation: sleepConsolidation,
        pageProgress: progress,
        chapterProgress,
        tableFigureSignal: semanticConsistency,
        crossPageCue: crossReference,
        sourceConfidence,
        webContentCoverage: progress,
        webNovelty: novelty,
        webSemanticQuality: semanticConsistency,
        sourceAgreement: sourceConfidence,
        sourceConflict: Math.max(0, 1 - sourceConfidence),
        sourceDiversity: Math.max(0.25, Math.min(1, 0.5 + crossReference * 0.5)),
        worldUncertainty: Math.max(0, 1 - semanticConsistency),
      },
    );

    const path = state.cortexState;
    const wholeDocument = path.wholeDocumentLearning;
    const pdfBook = path.pdfWholeBookIntegration;
    const consolidation = path.documentKnowledgeConsolidation;
    const wholePdf = path.wholePdfLearningIntegration;

    return {
      ingestionProgress: wholePdf.ingestionProgress,
      fullCoverage: wholePdf.fullCoverage,
      hierarchicalCoherence: wholePdf.hierarchicalCoherence,
      bookRecall: wholePdf.bookRecall,
      knowledgeConsolidation: wholePdf.knowledgeConsolidation,
      learningEfficiency: wholePdf.learningEfficiency,
      wholePdfLearningStability: wholePdf.wholePdfLearningStability,
      semanticConsolidation: consolidation.semanticConsolidation,
      longTermKnowledge: consolidation.longTermKnowledge,
      sourceCompleteness: wholeDocument.sourceCompleteness,
      chapterIntegration: wholeDocument.chapterIntegration,
      timeMs: path.timeMs,
    };
  }

  private segmentText(rawText: string): string[] {
    let normalized = rawText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

    normalized = normalized
      .replace(/\b([a-zA-Z])\s+([a-zA-Z])\s+([a-zA-Z])\s+([a-zA-Z])\b/g, '$1$2$3$4')
      .replace(/\b([a-zA-Z])\s+([a-zA-Z])\s+([a-zA-Z])\b/g, '$1$2$3');

    const rawBlocks = normalized.split(/\n{2,}/);
    const candidates: string[] = [];

    for (const block of rawBlocks) {
      const cleanBlock = block.replace(/\s+/g, ' ').trim();
      if (!cleanBlock) continue;

      if (cleanBlock.length <= 1400 && cleanBlock.length >= 30) {
        candidates.push(cleanBlock);
        continue;
      }

      if (cleanBlock.length > 700) {
        const sentences = cleanBlock.split(/(?<=[.!?।])\s+/);
        let current = '';

        for (const sentence of sentences) {
          const next = (current + ' ' + sentence).trim();

          if (next.length <= 1300) {
            current = next;
          } else {
            if (current.length >= 40) candidates.push(current);
            current = sentence;
          }
        }

        if (current.length >= 40) candidates.push(current);
      }
    }

    const substantive = candidates.filter((chunk) => {
      const boilerplate =
        /^(?:oxford medical publications|all rights reserved|isbn\s*[\d-]+|typeset by|printed in|british library cataloguing|contents|published in the united states)\b/i;

      return !boilerplate.test(chunk.trim()) && !/^\d+$/.test(chunk.trim());
    });

    const pool = substantive.length >= 8 ? substantive : candidates;

    if (pool.length <= MAX_ENGRAM_FACTS) return pool;

    const selected: string[] = [];
    const windowSize = Math.ceil(pool.length / MAX_ENGRAM_FACTS);

    for (let start = 0; start < pool.length && selected.length < MAX_ENGRAM_FACTS; start += windowSize) {
      const window = pool.slice(start, start + windowSize);
      window.sort((a, b) => informationScore(b) - informationScore(a));
      if (window[0]) selected.push(window[0]);
    }

    return selected;
  }

  public async learnDocument(
    documentTitle: string,
    rawText: string,
    fileType: string = 'text/plain',
    onProgress?: (completed: number, total: number) => void,
    visualSource?: { pages: VisualPage[]; report: VisualReport },
  ): Promise<DocumentLearningReport> {
    const initialAtp = this.brain.step(0.01).wholeBrainAtpPercentage;

    devLogger.addLog(
      'bio-process',
      'DocumentLearning',
      '[পঠন শুরু] "' + documentTitle + '" (' + fileType + ') লোকাল cortex + hippocampus learning pipeline-এ প্রবেশ করছে...',
      { characters: rawText.length }
    );

    const effectiveParagraphs = this.segmentText(rawText);
    onProgress?.(0, effectiveParagraphs.length);
    let neuralSimulationSamples = 0;
    let materializedAssemblies = 0;
    // Store every selected textual fact, but sample the expensive electrical model.
    // This is not a claim of simulating every word/paragraph as a complete human brain.
    const sampleStride = Math.max(1, Math.ceil(effectiveParagraphs.length / 16));
    const learnedFacts: LearnedConceptFact[] = [];
    let synapsesUpdated = 0;
    let biologicalPath: DocumentBiologicalPathState = {
      ingestionProgress: 0,
      fullCoverage: 0,
      hierarchicalCoherence: 0,
      bookRecall: 0,
      knowledgeConsolidation: 0,
      learningEfficiency: 0,
      wholePdfLearningStability: 0,
      semanticConsolidation: 0,
      longTermKnowledge: 0,
      sourceCompleteness: 0,
      chapterIntegration: 0,
      timeMs: 0,
    };

    for (let index = 0; index < effectiveParagraphs.length; index += 1) {
      const paragraph = effectiveParagraphs[index];
      const statement = compactStatement(paragraph);
      const progress = effectiveParagraphs.length > 0
        ? (index + 1) / effectiveParagraphs.length
        : 1;
      const sectionProgress = Math.min(1, (index + 1) / Math.max(1, Math.ceil(effectiveParagraphs.length / 4)));
      const chapterProgress = Math.min(1, (index + 1) / Math.max(1, Math.ceil(effectiveParagraphs.length / 12)));
      const novelty = Math.min(1, informationScore(statement) / 45);
      const semanticConsistency = Math.min(1, 0.35 + normalizeTokens(statement).length / 40);
      const crossReference = index === 0
        ? 0.25
        : Math.min(1, learnedFacts.length > 0
          ? learnedFacts[learnedFacts.length - 1].keywords.filter((keyword) => statement.toLowerCase().includes(keyword)).length / 3
          : 0.25);
      const sleepConsolidation = 0.35;
      if (index % sampleStride === 0 || index === effectiveParagraphs.length - 1) {
      biologicalPath = this.stepAuthoritativeDocumentPath(
        0.5,
        progress,
        sectionProgress,
        chapterProgress,
        novelty,
        semanticConsistency,
        crossReference,
        sleepConsolidation,
        Math.min(1, 0.65 + semanticConsistency * 0.3),
      );
      neuralSimulationSamples++;
      }
      const tokens = normalizeTokens(statement);
      const frequency = new Map<string, number>();

      for (const token of tokens) {
        frequency.set(token, (frequency.get(token) || 0) + 1);
      }

      const keywords = Array.from(new Set(tokens))
        .sort((a, b) => (frequency.get(b)! - frequency.get(a)!) || (a.length - b.length))
        .slice(0, 10);

      if (!keywords.length) continue;

      const intent = inferIntent(statement);
      const vector = generateSemanticVector(statement);
      const conceptId = 'doc_' + fingerprintText(documentTitle) + '_c' + index;

      this.brain.stimulateSensoryNeuron('Sensory_A1', 16.0);
      this.brain.stimulateSensoryNeuron('Sensory_A2', 12.0);
      this.brain.getHippocampus().encodeMemory(vector);
      const assembly = this.conceptAssemblies.encode(conceptId, vector, Math.min(1, 0.45 + keywords.length * 0.025), intent === 'general' ? 0.55 : 0.82);
      const hippocampalAssembly = this.hippocampalLearning.encode(conceptId, vector, intent === 'general' ? 0.55 : 0.82);

      // Phase 1: materialize the sparse concept assembly in the live cortical substrate.
      const cortex = this.brain.getNeocortex();
      if (materializedAssemblies < 8) {
      for (const neuronId of assembly.neuronIds) {
        if (!cortex.getNeuron(neuronId)) cortex.addNeuron(neuronId, true);
      }
      for (let n = 1; n < assembly.neuronIds.length; n += 1) {
        // Re-exposure strengthens existing assemblies elsewhere; it must not
        // replace a live contact's junction, axon or plasticity history.
        const forward=`${assembly.neuronIds[n - 1]}->${assembly.neuronIds[n]}`;
        const reverse=`${assembly.neuronIds[n]}->${assembly.neuronIds[n - 1]}`;
        if(!cortex.getConnection(forward))cortex.connect(assembly.neuronIds[n - 1], assembly.neuronIds[n], 'Excitatory', 0.32, 'basal');
        if(!cortex.getConnection(reverse))cortex.connect(assembly.neuronIds[n], assembly.neuronIds[n - 1], 'Excitatory', 0.32, 'basal');
      }
      materializedAssemblies++;
      }

      const fact: LearnedConceptFact = {
        ...(visualSource ? { sourceArtifactId: visualSource.report.artifactId, sourceVerification: 'machine-extracted-unverified' as const,
          sourcePages: visualSource.pages.filter(page => page.accepted &&
            compactStatement(page.text).normalize('NFC').includes(statement.normalize('NFC'))).map(page => page.page) } : {}),
        conceptId,
        topic: keywords.slice(0, 3).join(' '),
        statement,
        keywords,
        vector,
        synapticWeight: Number((assembly.strength + hippocampalAssembly.completionStrength + Math.min(1.5, keywords.length * 0.12)).toFixed(3)),
        intent,
        associations: [],
        sourceIndex: index,
      };

      learnedFacts.push(fact);

      this.linguisticCortex.registerDynamicConcept({
        id: conceptId,
        keys: keywords,
        valence: 0.7,
        threatLevel: 0.0,
        category: 'memory',
        knowledgeSnippet: statement,
        documentTitle,
      });

      synapsesUpdated += Math.max(8, keywords.length * 6);
      onProgress?.(index + 1, effectiveParagraphs.length);

      if ((index + 1) % 8 === 0 || index === effectiveParagraphs.length - 1) {
        devLogger.addLog(
          'cellular',
          'HippocampusLTP',
          '[LTP শিখন] এংগ্রাম ' + (index + 1) + '/' + effectiveParagraphs.length + ' এনকোড সম্পন্ন। intent=' + intent + ' | কীওয়ার্ড: [' + keywords.slice(0, 4).join(', ') + '] | CA3 synapses=' + synapsesUpdated,
          { keywords: keywords.slice(0, 4), vector, intent }
        );
      }
    }

    buildAssociations(learnedFacts);
    for (let i = 1; i < learnedFacts.length; i += 1) {
      const previous = learnedFacts[i - 1];
      const current = learnedFacts[i];
      const overlap = previous.keywords.filter((keyword) => current.keywords.includes(keyword)).length;
      this.hippocampalLearning.associate(previous.conceptId, current.conceptId, Math.min(1, overlap / 3 + 0.35), current.intent === 'general' ? 0.4 : 0.8);
    }
    synapsesUpdated += learnedFacts.reduce(
      (sum, fact) => sum + (fact.associations?.length || 0) * 4,
      0
    );

    // B2: hippocampal traces are explicitly consolidated into distributed cortical
    // engrams after the document exposure. Re-reading the same concept IDs
    // strengthens the existing trace instead of creating a second memory.
    this.hippocampalLearning.consolidate(Math.max(100, learnedFacts.length * 4), false);
    const cellularState = this.hippocampalLearning.getState();
    const learnedConceptIds = new Set(learnedFacts.map((fact) => fact.conceptId));
    const distributed = cellularState.distributedEngrams.filter((trace) => learnedConceptIds.has(trace.conceptId));
    const cellularConsolidation: CellularConsolidationState = {
      distributedEngramCount: distributed.length,
      repeatedExposureConcepts: distributed.filter((trace) => trace.exposureCount > 1).length,
      meanConsolidation: distributed.length
        ? distributed.reduce((sum, trace) => sum + trace.consolidationStrength, 0) / distributed.length
        : 0,
      meanStability: distributed.length
        ? distributed.reduce((sum, trace) => sum + trace.stability, 0) / distributed.length
        : 0,
      totalReplayCount: distributed.reduce((sum, trace) => sum + trace.replayCount, 0),
    };

    const atpDrain = Math.min(8.0, Math.max(0.5, learnedFacts.length * 0.035));
    const finalAtp = Math.max(72.0, initialAtp - atpDrain);
    const sourceFingerprint = fingerprintText(rawText);

    const detail: DocumentDetail = {
      ...(visualSource ? { visualInput: visualSource.report } : {}),
      title: documentTitle,
      fileType,
      factCount: learnedFacts.length,
      facts: learnedFacts,
      learnedAt: new Date().toISOString(),
      engramVersion: 3,
      sourceCharacterCount: rawText.length,
      sourceFingerprint,
      biologicalPath,
      cellularConsolidation,
    };

    this.learnedDocuments.set(documentTitle, detail);
    this.brain.triggerDopamineReward(Math.min(0.85, 0.25 + learnedFacts.length * 0.004));

    const report: DocumentLearningReport = {
      ...(visualSource ? { visualInput: visualSource.report } : {}),
      processingScope: 'textual-facts-with-bounded-neural-sampling-not-full-human-learning',
      neuralSimulationSamples,
      materializedAssemblies,
      documentTitle,
      fileType,
      totalCharacters: rawText.length,
      totalParagraphs: effectiveParagraphs.length,
      newConceptsLearned: learnedFacts.length,
      synapticConnectionsUpdated: synapsesUpdated,
      atpConsumedUnits: atpDrain,
      initialBrainAtp: initialAtp,
      finalBrainAtp: finalAtp,
      learnedHighlights: learnedFacts.slice(0, 4).map((fact) => fact.statement.slice(0, 110) + '...'),
      timestamp: new Date().toLocaleTimeString(),
      engramVersion: 4,
      sourceFingerprint,
      biologicalPath,
      cellularConsolidation,
    };

    devLogger.addLog(
      'success',
      'DocumentLearning',
      '[Phase141-148 | CellularDocumentLearning] "' + documentTitle + '" জৈবিক ডকুমেন্ট-পাথে আত্তীকৃত। micro-engrams=' + learnedFacts.length + ' | wholePDFCoverage=' + biologicalPath.fullCoverage.toFixed(3) + ' | consolidation=' + biologicalPath.knowledgeConsolidation.toFixed(3) + ' | synapses=' + synapsesUpdated + ' | ATP=-' + atpDrain.toFixed(1) + '%',
      report
    );

    return report;
  }

  public getConceptAssemblyState() {
    return this.conceptAssemblies.getState();
  }

  public getHippocampalLearningState() {
    return this.hippocampalLearning.getState();
  }

  public exportCellularLearningState() {
    return {
      version: 2,
      concepts: this.conceptAssemblies.getState(),
      hippocampus: this.hippocampalLearning.getState(),
    };
  }

  public importCellularLearningState(state: {
    version?: number;
    concepts?: ReturnType<ConceptNeuronAssemblyEngine['getState']>;
    hippocampus?: ReturnType<HippocampalPlasticityEngine['getState']>;
  }): void {
    if (!state || typeof state !== 'object') return;
    this.conceptAssemblies.importState(Array.isArray(state.concepts) ? state.concepts : []);
    this.hippocampalLearning.importState(state.hippocampus || {});
  }

  /** Full organic runtime: advances the complete OrganicBrain graph. */
  public advanceBiologicalRuntime(dtMs:number, sleeping:boolean=false) {
    if(!Number.isFinite(dtMs) || dtMs < 0) throw new Error('dtMs must be finite and non-negative');
    this.brain.setSleepState(sleeping);
    const MAX_BRAIN_HEARTBEATS=10;
    const heartbeatCount=dtMs>0 ? Math.min(MAX_BRAIN_HEARTBEATS,Math.max(1,Math.ceil(dtMs/1000))) : 0;
    const startedAt=Date.now();
    if(heartbeatCount>0){
      const heartbeatDtMs=dtMs/heartbeatCount;
      for(let i=0;i<heartbeatCount;i++) this.brain.step(heartbeatDtMs);
    }
    const consolidationStartedAt=Date.now();
    this.hippocampalLearning.consolidate(dtMs, sleeping);
    const consolidationMs=Date.now()-consolidationStartedAt;
    const state=this.hippocampalLearning.getSystemsConsolidationState();
    return {
      ...state,
      sleeping,
      biologicalTimeMs:this.hippocampalLearning.getState().timeMs,
      runtimeTiming:{mode:'full-organic-brain',heartbeatCount,requestedDtMs:dtMs,brainStepMs:consolidationStartedAt-startedAt,consolidationMs,totalRuntimeMs:Date.now()-startedAt},
    };
  }

  /** Slow memory runtime: advances hippocampal systems consolidation at its own timescale. */
  public advanceSystemsConsolidationRuntime(dtMs:number, sleeping:boolean=false) {
    if(!Number.isFinite(dtMs) || dtMs < 0) throw new Error('dtMs must be finite and non-negative');
    const startedAt=Date.now();
    this.brain.setSleepState(sleeping);
    const consolidationStartedAt=Date.now();
    this.hippocampalLearning.consolidate(dtMs, sleeping);
    const consolidationMs=Date.now()-consolidationStartedAt;
    const state=this.hippocampalLearning.getSystemsConsolidationState();
    return {
      ...state,
      sleeping,
      biologicalTimeMs:this.hippocampalLearning.getState().timeMs,
      runtimeTiming:{mode:'systems-consolidation-only',heartbeatCount:0,requestedDtMs:dtMs,brainStepMs:0,consolidationMs,totalRuntimeMs:Date.now()-startedAt},
    };
  }

  public getSystemsConsolidationState() {
    return this.hippocampalLearning.getSystemsConsolidationState();
  }

  public recallBiological(vector:number[], topK=6) {
    return this.hippocampalLearning.recall(vector, topK);
  }

  public reconstructKnowledge(query:string, topK=4): BiologicalRecallResult | null {
    const cleanQuery=String(query||'').trim();
    if(!cleanQuery) return null;

    const queryTokens = new Set(normalizeTokens(cleanQuery).map(stem));
    if (!queryTokens.size) return null;

    const cue=generateSemanticVector(cleanQuery);
    const traces=this.hippocampalLearning.reconstructFromCue(cue,Math.max(1,topK));
    const factByConcept=new Map<string,LearnedConceptFact>();
    for(const doc of this.learnedDocuments.values()){
      for(const fact of doc.facts||[]) factByConcept.set(fact.conceptId,fact);
    }

    const usable=traces
      .filter(trace=>{
        if(trace.activation<0.18) return false;
        const fact=factByConcept.get(trace.conceptId);
        if(!fact) return false;

        const factTokens=new Set([
          ...(fact.keywords||[]),
          ...normalizeTokens(fact.statement||''),
        ].map(stem));

        // Activation alone is not evidence that a memory answers this query.
        // Require at least one normalized lexical match before articulating it.
        return [...queryTokens].some(token=>factTokens.has(token));
      })
      .map(trace=>({trace,fact:factByConcept.get(trace.conceptId)!}));
    if(!usable.length) return null;

    const uniqueStatements:Array<string>=[];
    for(const item of usable){
      if(!uniqueStatements.includes(item.fact.statement)) uniqueStatements.push(item.fact.statement);
    }

    const lead=uniqueStatements[0]||'';
    const supporting=uniqueStatements.slice(1,Math.min(3,uniqueStatements.length));
    const reconstructedText=supporting.length
      ? lead+'\n\nসম্পর্কিত কর্টিক্যাল স্মৃতি: '+supporting.join(' ')
      : lead;

    this.brain.step(0.08);
    return {
      query:cleanQuery,
      reconstructedText,
      conceptIds:usable.map(item=>item.trace.conceptId),
      activations:usable.map(item=>({
        conceptId:item.trace.conceptId,
        activation:item.trace.activation,
        consolidationStrength:item.trace.consolidationStrength,
        corticalCoverage:item.trace.corticalCoverage,
        regionActivations:item.trace.regionActivations,
      })),
      pathway:[
        'linguistic cue encoding',
        'dentate gyrus pattern separation',
        'CA3 pattern completion',
        'distributed cortical engram spreading',
        'association-cortex reconstruction',
        'Broca-style language articulation',
      ],
    };
  }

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

  public getDetailedDocuments(): DocumentDetail[] {
    return Array.from(this.learnedDocuments.values());
  }

  public getSourceEvidence(conceptIds: string[]) {
    const wanted = new Set(conceptIds.slice(0, 32));
    const evidence: Array<{ conceptId: string; title: string; artifactId: string; pages: number[] }> = [];
    for (const document of this.learnedDocuments.values()) for (const fact of document.facts) {
      if (wanted.has(fact.conceptId) && fact.sourceArtifactId && fact.sourcePages?.length && evidence.length < 16) {
        evidence.push({ conceptId: fact.conceptId, title: document.title, artifactId: fact.sourceArtifactId, pages: fact.sourcePages });
      }
    }
    return evidence;
  }

  public searchKnowledge(query: string): string | null {
    const cleanQuery = String(query || '').trim();
    if (!cleanQuery) return null;

    const queryTokens = normalizeTokens(cleanQuery);
    const expanded = expandQuery(cleanQuery);
    const expandedStems = new Set(expanded.map(stem));
    const intent = inferIntent(cleanQuery);
    const phrase = cleanQuery.toLowerCase();
    const broad = /(?:what did you learn|what have you learned|main topics|major topics|key topics|summary|summarize|প্রধান বিষয়|কি কি শিখেছ|কী কী শিখেছ|মূল বিষয়|সারাংশ)/i.test(cleanQuery);

    const ranked: Array<{ fact: LearnedConceptFact; score: number }> = [];

    this.learnedDocuments.forEach((doc) => {
      for (const fact of doc.facts) {
        const statement = fact.statement.toLowerCase();
        const keywordSet = new Set(fact.keywords);
        const factStems = new Set(fact.keywords.map(stem));
        let score = 0;

        for (const token of queryTokens) {
          if (keywordSet.has(token)) score += 9;
          else if (statement.includes(token)) score += 3;
        }

        for (const term of expanded) {
          if (keywordSet.has(term)) score += 2.5;
          else if (statement.includes(term)) score += 1;
        }

        for (const expandedStem of expandedStems) {
          if (factStems.has(expandedStem)) score += 2;
        }

        if (phrase.length > 8 && statement.includes(phrase)) score += 14;

        const factIntent = fact.intent || inferIntent(fact.statement);
        if (intent !== 'general' && factIntent === intent) score += 9;
        if (intent !== 'general' && factIntent !== intent && queryTokens.length <= 4) score -= 1.5;

        const topicTokens = normalizeTokens(fact.topic);
        for (const token of queryTokens) {
          if (topicTokens.includes(token)) score += 3;
        }

        score += Math.min(2, fact.synapticWeight * 0.25);
        ranked.push({ fact, score });
      }
    });

    ranked.sort((a, b) => b.score - a.score);
    const floor = broad ? 0.5 : (intent === 'general' ? 3.5 : 6.5);
    const matches = ranked.filter((item) => item.score >= floor).slice(0, broad ? 8 : 6);

    return matches.length ? matches[0].fact.statement : null;
  }


  /**
   * Rebuild missing per-document cellular traces from validated persisted facts.
   * Never resets or merges into an existing cellular state.
   */
  public rebuildCellularTracesFromFactsIfEmpty(): { rebuilt: boolean; concepts: number } {
    const hippocampus = this.hippocampalLearning.getState();
    const conceptState = this.conceptAssemblies.getState();

    if (
      hippocampus.assemblies.length ||
      hippocampus.distributedEngrams.length ||
      hippocampus.synapses.length ||
      conceptState.length
    ) {
      return { rebuilt: false, concepts: 0 };
    }

    const facts = new Map<string, LearnedConceptFact>();
    for (const doc of this.learnedDocuments.values()) {
      if (!doc || !Array.isArray(doc.facts)) return { rebuilt: false, concepts: 0 };
      for (const fact of doc.facts) {
        if (
          !fact ||
          typeof fact.conceptId !== 'string' ||
          !fact.conceptId.trim() ||
          !Array.isArray(fact.vector) ||
          fact.vector.length !== 8 ||
          !fact.vector.every((value) => Number.isFinite(value)) ||
          !fact.vector.some((value) => value !== 0)
        ) {
          return { rebuilt: false, concepts: 0 };
        }
        if (!facts.has(fact.conceptId)) facts.set(fact.conceptId, fact);
      }
    }

    if (!facts.size) return { rebuilt: false, concepts: 0 };

    const conceptSnapshot = this.conceptAssemblies.getState();
    const hippocampusSnapshot = this.hippocampalLearning.getState();

    try {
      for (const fact of facts.values()) {
        this.conceptAssemblies.encode(fact.conceptId, fact.vector);
        this.hippocampalLearning.encode(fact.conceptId, fact.vector, 0.7);
      }

      this.hippocampalLearning.consolidate(Math.max(100, facts.size * 4), false);
      const rebuiltState = this.hippocampalLearning.getState();
      if (
        rebuiltState.assemblies.length !== facts.size ||
        rebuiltState.distributedEngrams.length !== facts.size
      ) {
        throw new Error('Cellular trace migration did not produce the expected trace count.');
      }
    } catch (error) {
      const rollbackErrors: string[] = [];

      try {
        this.conceptAssemblies.importState(conceptSnapshot);
      } catch (rollbackError) {
        rollbackErrors.push(
          'concept state: ' +
          (rollbackError instanceof Error ? rollbackError.message : String(rollbackError))
        );
      }

      try {
        this.hippocampalLearning.importState(hippocampusSnapshot);
      } catch (rollbackError) {
        rollbackErrors.push(
          'hippocampal state: ' +
          (rollbackError instanceof Error ? rollbackError.message : String(rollbackError))
        );
      }

      if (rollbackErrors.length) {
        throw new Error(
          'Cellular trace migration failed; rollback was incomplete. Original error: ' +
          (error instanceof Error ? error.message : String(error)) +
          '. Rollback errors: ' + rollbackErrors.join('; ')
        );
      }

      throw error;
    }

    return { rebuilt: true, concepts: facts.size };
  }

  public exportEngramState(): Array<[string, DocumentDetail]> {
    return Array.from(this.learnedDocuments.entries());
  }

  public importEngramState(entries: Array<[string, DocumentDetail]>): void {
    if (!Array.isArray(entries)) return;
    const existingIds = new Set(this.linguisticCortex.getDynamicConcepts().map(c => c.id));

    for (const [title, doc] of entries) {
      this.learnedDocuments.set(title, doc);

      for (const fact of doc.facts || []) {
        const conceptId = fact.conceptId || 'doc_' + title.replace(/\s+/g, '_');
        const existing = existingIds.has(conceptId);

        if (!existing) {
          existingIds.add(conceptId);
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
