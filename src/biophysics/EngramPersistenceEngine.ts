/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module: EngramPersistenceEngine — স্থায়ী বায়োলজিক্যাল এংগ্রাম প্রটেকশন ইঞ্জিন
 * 
 * বায়োলজিক্যাল মেকানিজম (Synaptic Engram & Perineuronal Net Consolidation):
 *   ১. সিন্যাপ্টিক এংগ্রাম ট্রেস (Synaptic Engram Trace — Tonegawa et al. 2012):
 *      - হিপোক্যাম্পাসের CA3 রিকারেন্ট সংযোগ, ডেন্টেট জাইরাস প্যাটার্ন ভেক্টর,
 *        এবং পেরিনিউরোনাল নেট (PNN) সুরক্ষিত দীর্ঘমেয়াদী স্মৃতি সংরক্ষণ।
 *   ২. স্থায়ী স্ন্যাপশট সিরিয়ালাইজেশন (Persistent Cellular Snapshot):
 *      - সার্ভার রিস্টার্ট বা ক্লাউড ড্রেন হলেও মস্তিষ্কের শেখা পরিচয়, বই ও জ্ঞান
 *        ডিস্কের সুরক্ষিত এংগ্রাম ফাইলে অবিকল ধরে রাখা।
 *   ৩. স্বয়ংক্রিয় কনসোলিডেশন লুপ (Circadian Memory Consolidation):
 *      - নিদ্রা বা বিরতির সময় নতুন তথ্যকে স্থায়ী এংগ্রামে রূপান্তরিত করা।
 */

import fs from 'fs';
import path from 'path';
import { DATA_DIRECTORY } from '../utils/dataDirectory';
import { atomicWriteFileSync } from '../utils/atomicWriteFile';
import { OrganicBrain } from './OrganicBrain';
import { LinguisticCortex } from './LinguisticCortex';
import { DocumentLearningEngine, type DocumentDetail } from './DocumentLearningEngine';
import { devLogger } from '../utils/devLogger';

export interface EngramSnapshotData {
  version: string;
  savedAt: string;
  brainIdentity: {
    name: string | null;
    learnedUserIdentity: string | null;
  };
  hippocampus: {
    ca3Weights: number[][];
    memoryLibrary: number[][];
    lastAccuracy: number;
  };
  cortex: {
    dynamicConcepts: any[];
  };
  documents: Array<[string, DocumentDetail]>;
  stats: {
    totalDocuments: number;
    totalFacts: number;
    totalMemories: number;
  };
}

export class EngramPersistenceEngine {
  private static readonly DATA_DIR = DATA_DIRECTORY;
  private static readonly ENGRAM_FILE = path.join(DATA_DIRECTORY, 'organic_engram_snapshot.json');
  private static isInitialized = false;

  /**
   * এংগ্রাম ডিরেক্টরি নিশ্চিত করা
   */
  private static ensureDataDir(): void {
    if (!fs.existsSync(this.DATA_DIR)) {
      try {
        fs.mkdirSync(this.DATA_DIR, { recursive: true });
      } catch (err) {
        console.error('Failed to create engram directory:', err);
      }
    }
  }

  /**
   * জীবন্ত মস্তিষ্কের সমস্ত সিন্যাপ্টিক ওজন ও মেমরি এংগ্রাম ফাইলে সংরক্ষণ (Save Snapshot)
   */
  public static saveSnapshot(
    brain: OrganicBrain,
    cortex: LinguisticCortex,
    docEngine: DocumentLearningEngine
  ): boolean {
    try {
      this.ensureDataDir();

      const hippoState = brain.getHippocampus().exportEngramState();
      const cortexState = cortex.exportEngramState();
      const docEntries = docEngine.exportEngramState();

      let totalFacts = 0;
      docEntries.forEach(([_, doc]) => {
        totalFacts += doc.factCount || 0;
      });

      const snapshot: EngramSnapshotData = {
        version: '1.0-biological-engram',
        savedAt: new Date().toISOString(),
        brainIdentity: {
          name: cortex.getBrainName(),
          learnedUserIdentity: cortex.getUserIdentity(),
        },
        hippocampus: hippoState,
        cortex: {
          dynamicConcepts: cortexState.dynamicConcepts,
        },
        documents: docEntries,
        stats: {
          totalDocuments: docEntries.length,
          totalFacts,
          totalMemories: hippoState.memoryLibrary.length,
        },
      };

      const jsonStr = JSON.stringify(snapshot, null, 2);
      atomicWriteFileSync(this.ENGRAM_FILE, jsonStr);

      devLogger.addLog(
        'success',
        'EngramPersistenceEngine',
        `✓ [এংগ্রাম কনসোলিডেশন] মস্তিষ্কের স্থায়ী মেমরি ট্রেস ডিস্কে সিল করা হয়েছে (${snapshot.stats.totalDocuments}টি ডকু, ${snapshot.stats.totalFacts}টি ফ্যাক্ট, ${snapshot.stats.totalMemories}টি হিপোক্যাম্পাল ভেক্টর)।`
      );

      return true;
    } catch (err: any) {
      console.error('Failed to save engram snapshot:', err);
      devLogger.addLog(
        'warn',
        'EngramPersistenceEngine',
        `এংগ্রাম সংরক্ষণে ত্রুটি: ${err.message}`
      );
      return false;
    }
  }

  /**
   * সার্ভার বুট হলে সংরক্ষিত এংগ্রাম থেকে স্মৃতি পুনরুদ্ধার (Rehydrate Snapshot)
   */
  public static loadSnapshot(
    brain: OrganicBrain,
    cortex: LinguisticCortex,
    docEngine: DocumentLearningEngine
  ): boolean {
    try {
      if (!fs.existsSync(this.ENGRAM_FILE)) {
        return false;
      }

      const fileContent = fs.readFileSync(this.ENGRAM_FILE, 'utf-8');
      if (!fileContent || fileContent.trim().length === 0) {
        throw new Error('Engram snapshot exists but is empty; refusing fresh initialization.');
      }

      const snapshot: EngramSnapshotData = JSON.parse(fileContent);

      // ১. ব্রেনের নাম ও ব্যবহারকারীর পরিচয় পুনরুজ্জীবিত
      if (snapshot.brainIdentity) {
        if (snapshot.brainIdentity.name) {
          cortex.setBrainName(snapshot.brainIdentity.name);
        }
        if (snapshot.brainIdentity.learnedUserIdentity) {
          cortex.setUserIdentity(snapshot.brainIdentity.learnedUserIdentity);
        }
      }

      // ২. হিপোক্যাম্পাল CA3 রিকারেন্ট সিন্যাপ্টিক ওয়েট ও মেমরি লাইব্রেরি রিস্টোর
      if (snapshot.hippocampus) {
        brain.getHippocampus().importEngramState(snapshot.hippocampus);
      }

      // ৩. ডাইনামিক কনসেপ্ট ও লিঙ্গুইস্টিক কর্টেক্স রিস্টোর
      if (snapshot.cortex && snapshot.cortex.dynamicConcepts) {
        cortex.importEngramState({
          dynamicConcepts: snapshot.cortex.dynamicConcepts,
          brainName: snapshot.brainIdentity?.name,
          learnedUserIdentity: snapshot.brainIdentity?.learnedUserIdentity,
        });
      }

      // ৪. ডকুমেন্ট লার্নিং আর্কাইভ রিস্টোর
      if (snapshot.documents && Array.isArray(snapshot.documents)) {
        docEngine.importEngramState(snapshot.documents);
      }

      this.isInitialized = true;

      devLogger.addLog(
        'success',
        'EngramPersistenceEngine',
        `★ [এংগ্রাম রিকভারি] স্থায়ী স্ন্যাপশট থেকে স্মৃতি সফলভাবে পুনরুজ্জীবিত! ব্রেনের নাম: "${snapshot.brainIdentity?.name || 'অজ্ঞাত'}" | সংরক্ষিত ডকু: ${snapshot.stats.totalDocuments}টি | হিপোক্যাম্পাল মেমরি: ${snapshot.stats.totalMemories}টি।`
      );

      return true;
    } catch (err: any) {
      console.error('Failed to load engram snapshot:', err);
      devLogger.addLog(
        'warn',
        'EngramPersistenceEngine',
        `এংগ্রাম লোড করতে ত্রুটি: ${err.message}`
      );
      throw new Error(
        `Engram snapshot recovery failed; refusing fresh initialization: ${err.message}`,
        { cause: err },
      );
    }
  }

  /**
   * এংগ্রাম ফাইলের বর্তমান স্থিতি যাচাই
   */
  public static getStatus(): {
    exists: boolean;
    filePath: string;
    sizeBytes: number;
    lastSaved?: string;
    stats?: EngramSnapshotData['stats'];
    brainName?: string | null;
  } {
    const exists = fs.existsSync(this.ENGRAM_FILE);
    if (!exists) {
      return {
        exists: false,
        filePath: this.ENGRAM_FILE,
        sizeBytes: 0,
      };
    }

    try {
      const stat = fs.statSync(this.ENGRAM_FILE);
      const content = fs.readFileSync(this.ENGRAM_FILE, 'utf-8');
      const data: EngramSnapshotData = JSON.parse(content);
      return {
        exists: true,
        filePath: this.ENGRAM_FILE,
        sizeBytes: stat.size,
        lastSaved: data.savedAt,
        stats: data.stats,
        brainName: data.brainIdentity?.name,
      };
    } catch {
      return {
        exists: true,
        filePath: this.ENGRAM_FILE,
        sizeBytes: 0,
      };
    }
  }
}
