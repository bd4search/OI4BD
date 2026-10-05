/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * DocumentLearningHub — অর্গানিক ব্রেন ডকুমেন্ট ও পিডিএফ লার্নিং হাব
 * ব্যবহারকারী যেকোনো PDF বা টেক্সট ফাইল আপলোড করে মস্তিষ্কে নিউরোবায়োলজিক্যাল উপায়ে জ্ঞান ইনজেস্ট করতে পারবেন।
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  FileText,
  Upload,
  Sparkles,
  Brain,
  CheckCircle,
  RefreshCw,
  Zap,
  BookOpen,
  Layers,
  Award,
  AlertCircle,
  ArrowRight,
  Play,
  Database,
  ShieldCheck,
  Search,
  MessageSquare,
  FileCheck,
  Flame,
  ChevronDown,
  ChevronUp,
  HardDrive,
} from 'lucide-react';
import { devLogger } from '../utils/devLogger';
import {
  DocumentLearningEngine,
  type DocumentLearningReport,
  type DocumentDetail,
  type LearnedConceptFact,
  cleanDocumentTitle,
} from '../biophysics/DocumentLearningEngine';
import { OrganicBrain } from '../biophysics/OrganicBrain';
import { LinguisticCortex } from '../biophysics/LinguisticCortex';

interface DocumentLearningHubProps {
  onNavigateToChat?: (initialPrompt?: string) => void;
  localBrain?: OrganicBrain;
  localLinguistic?: LinguisticCortex;
}

// ৪টি সমৃদ্ধ নমুনা বৈজ্ঞানিক ডকুমেন্ট (ব্যবহারকারী যাতে ফাইল খোঁজা ছাড়াই তৎক্ষণাৎ ১-ক্লিকে পরীক্ষা করতে পারেন)
const PRELOADED_DOCUMENTS = [
  {
    id: 'neurobiology',
    title: 'হিউম্যান নিউরোবায়োলজি ও ব্রেন ফিজিক্স (Human_Neurobiology.pdf)',
    fileType: 'application/pdf',
    description: '৮৬ বিলিয়ন নিউরন, নার্নস্ট সমীকরণ, অ্যাকশন পটেনশিয়াল, সোডিয়াম-পটাশিয়াম পাম্প ও হিপোক্যাম্পাসের গঠন।',
    rawText: `মানব মস্তিষ্কে প্রায় ৮৬ বিলিয়ন জীবন্ত নিউরন এবং সমপরিমাণ গ্লিয়াল কোষ রয়েছে। প্রতিটি নিউরনের সেল মেমব্রেন ফসফোলিপিড বাইলেয়ার দিয়ে গঠিত এবং এর বিশ্রামরত বিভব মাইনাস ৭০ মিলিভোল্ট (-70 mV)।
ভোল্টেজ-গেটেড সোডিয়াম চ্যানেলগুলো ডিপোলারাইজেশনের সময় দ্রুত খুলে গিয়ে প্লাস ৩০ মিলিভোল্ট (+30 mV) পর্যন্ত স্পাইক সৃষ্টি করে।
সোডিয়াম-পটাশিয়াম ATPase পাম্প তিনটি সোডিয়াম আয়ন বাইরে বের করে এবং দুটি পটাশিয়াম আয়ন ভেতরে প্রবেশ করায়, যা কোষের বিশ্রামরত আয়নিক ভারসাম্য বজায় রাখে।
অ্যাস্ট্রোসাইট কোষগুলো রক্ত-মস্তিষ্ক প্রাচীর বা ব্লাড-ব্রেন ব্যারিয়ার (BBB) রক্ষা করে এবং সাইন্যাপ্টিক ক্লেফটে অতিরিক্ত পটাশিয়াম আয়ন বাফার করে।
হিপোক্যাম্পাস মস্তিষ্কের মেডিয়াল টেম্পোরাল লোবে অবস্থিত যা স্বল্পমেয়াদী স্মৃতিকে দীর্ঘমেয়াদী স্মৃতিতে রূপান্তর বা কনসোলিডেশনের জন্য দায়ী।
লং-টার্ম পটেনশিয়েশন বা এলটিপি (LTP) হলো সাইন্যাপটিক প্লাস্টিসিটির প্রধান ভিত্তি, যার মাধ্যমে একই সাথে উদ্দীপিত নিউরনগুলোর সংযোগ স্থায়ীভাবে শক্তিশালী হয়।`,
  },
  {
    id: 'astrophysics',
    title: 'জ্যোতির্বিজ্ঞান ও মহাবিশ্ব (Astrophysics_Cosmology.pdf)',
    fileType: 'application/pdf',
    description: 'সূর্য, সৌরজগতের গ্রহসমূহ, কৃষ্ণগহ্বর (Black Holes), এবং আলোর বেগ সংক্রান্ত পদার্থবিজ্ঞান।',
    rawText: `আমাদের সৌরজগতের কেন্দ্রবিন্দু হলো সূর্য, যা সমগ্র সৌরজগতের মোট ভরের ৯৯.৮৬ শতাংশ ধারণ করে। সূর্যের অভ্যন্তরে ক্রমাগত পারমাণবিক ফিউশন প্রক্রিয়ায় হাইড্রোজেন হিলিয়ামে রূপান্তরিত হয়।
সৌরজগতের সবচেয়ে বড় গ্রহ হলো বৃহস্পতি, যা একটি গ্যাস দানব এবং এর বিশাল মহাকর্ষীয় টান অনেক ধূমকেতু থেকে পৃথিবীকে রক্ষা করে।
শূন্য মাধ্যমে আলোর বেগ প্রতি সেকেন্ডে প্রায় ২,৯৯,৭৯২ কিলোমিটার। কোনো বস্তুর বেগই আলোর বেগকে অতিক্রম করতে পারে না।
কৃষ্ণগহ্বর বা ব্ল্যাক হোল হলো মহাবিশ্বের এমন স্থান যেখানে মহাকর্ষের টান এতোই তীব্র যে আলোসহ কোনো কিছুই এর ঘটনা দিগন্ত বা ইভেন্ট হরাইজন থেকে বের হতে পারে না।
আলবার্ট আইনস্টাইনের সাধারণ আপেক্ষিকতা তত্ত্ব ভবিষ্যদ্বাণী করেছিল যে মহাকর্ষ স্থান-কালকে বাঁকিয়ে দেয়, যা ২০১৫ সালে মহাকর্ষীয় তরঙ্গ আবিষ্কারের মাধ্যমে প্রমাণিত হয়েছে।`,
  },
  {
    id: 'history_medicine',
    title: 'ইসলামের স্বর্ণযুগ ও চিকিৎসাবিজ্ঞান (Islamic_Medicine_History.pdf)',
    fileType: 'application/pdf',
    description: 'ইবনে সিনা (Avicenna), আল-রাজি, বাগদাদের বাইতুল হিকমাহ এবং প্রারম্ভিক শারীরস্থানবিদ্যা।',
    rawText: `ইসলামের স্বর্ণযুগে মুসলিম বিজ্ঞানীরা আধুনিক চিকিৎসাবিজ্ঞানের ভিত্তিস্থাপন করেছিলেন।
বিখ্যাত চিকিৎসক ও দার্শনিক ইবনে সিনা (পশ্চিমে অভিসিনা নামে পরিচিত) 'আল-কানুন ফিত-তিব্ব' (The Canon of Medicine) রচনা করেছিলেন, যা শত শত বছর ধরে ইউরোপীয় বিশ্ববিদ্যালয়গুলোতে প্রধান পাঠ্যবই ছিল।
আল-রাজি ছিলেন প্রথম বিজ্ঞানী যিনি গুটিবসন্ত এবং হামের মধ্যে পার্থক্য সুনির্দিষ্ট করেছিলেন এবং তিনি অ্যালকোহলকে চিকিৎসা জীবাণুনাশক হিসেবে ব্যবহার করেছিলেন।
বাগদাদের 'বাইতুল হিকমাহ' বা জ্ঞানের আলয় ছিল তৎকালীন বিশ্বের বৃহত্তম জ্ঞানচর্চা কেন্দ্র যেখানে বিশ্বের সমস্ত চিকিৎসা ও বৈজ্ঞানিক পাণ্ডুলিপি অনুবাদ ও গবেষণা করা হতো।
ইবনে আল-হাইসাম তাঁর 'কিতাবুল মানাজির' বা বুক অব অপটিক্সে চোখের দৃষ্টির সঠিক বায়োলজিক্যাল ব্যাখ্যা দেন যে বাহ্যিক আলো চোখে প্রবেশ করলেই দর্শন ঘটে।`,
  },
  {
    id: 'oi_vs_ai',
    title: 'জৈব প্রজ্ঞা বনাম কৃত্রিম বুদ্ধিমত্তা (OI_vs_Artificial_AI.pdf)',
    fileType: 'application/pdf',
    description: 'স্ট্যাটিক এলএলএম ডাটাবেস বনাম ক্রমাগত বায়োকেমিক্যাল তরল ও আয়ন চ্যানেলে পরিচালিত অর্গানিক ব্রেন।',
    rawText: `প্রথাগত কৃত্রিম বুদ্ধিমত্তা বা এলএলএম মূলত স্ট্যাটিক ডিজিটাল ম্যাট্রিক্স ও বিশাল স্ট্যাটিক ওজনের ওপর নির্ভরশীল যেখানে কোনো শারীরবৃত্তীয় পরিবর্তন বা জৈব তরল নেই।
অন্যদিকে অর্গানিক ইন্টেলিজেন্স বা ওআই (OI) হলো সেলুলার বায়োফিজিক্সের ওপর নির্মিত জীবন্ত স্থাপত্য, যেখানে স্মৃতি রক্ষিত হয় রাসায়নিক ঘনত্ব, নিউরোট্রান্সমিটার নিঃসরণ ও আয়নিক প্রবাহে।
মানব মস্তিষ্ক মাত্র ২০ ওয়াট শক্তিতে কাজ করে, যেখানে বিশালাকার ডিজিটাল ডাটা সেন্টারগুলো মেগাওয়াট বিদ্যুৎ গ্রাস করে।
অর্গানিক মস্তিষ্কে কোনো বহিরাগত ডাটাবেস থাকে না; তথ্য ডেনড্রাইটিক স্পাইন ও সিন্যাপ্টিক ওয়েট হিসেবে স্বয়ংক্রিয়ভাবে জীবন্ত নেটওয়ার্কে সিল হয়ে যায়।
পেরিনিউরোনাল নেটস বা পিএনএন (PNN) নামক প্রোটিন স্তর গুরুত্বপূর্ণ স্মৃতিগুলোকে সারাজীবন অক্ষত ও সুরক্ষিত রাখে।`,
  },
];

export const DocumentLearningHub: React.FC<DocumentLearningHubProps> = ({
  onNavigateToChat,
  localBrain,
  localLinguistic,
}) => {
  // লোকাল ফলব্যাক ইঞ্জিন
  const fallbackBrainRef = useRef<OrganicBrain>(localBrain || new OrganicBrain());
  const fallbackLinguisticRef = useRef<LinguisticCortex>(
    localLinguistic || new LinguisticCortex(fallbackBrainRef.current)
  );
  const localDocEngineRef = useRef<DocumentLearningEngine>(
    new DocumentLearningEngine(fallbackBrainRef.current, fallbackLinguisticRef.current)
  );

  // স্টেট
  const [learnedDocs, setLearnedDocs] = useState<DocumentDetail[]>([]);
  const [isLearning, setIsLearning] = useState<boolean>(false);
  const [learningStep, setLearningStep] = useState<string>('');
  const [learningProgress, setLearningProgress] = useState<number>(0);
  const [lastReport, setLastReport] = useState<DocumentLearningReport | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // ম্যানুয়াল টেক্সট ইনপুট ও ড্র্যাগ-ড্রপ
  const [customTitle, setCustomTitle] = useState<string>('');
  const [customText, setCustomText] = useState<string>('');
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [pdfBase64, setPdfBase64] = useState<string | null>(null);

  // দ্রুত নলেজ সার্চ / স্মৃতি পরীক্ষা
  const [testQuery, setTestQuery] = useState<string>('');
  const [testResult, setTestResult] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState<boolean>(false);

  // বিস্তারিত ভিউ
  const [expandedDocTitle, setExpandedDocTitle] = useState<string | null>(null);

  // স্থায়ী এংগ্রাম স্ন্যাপশট স্ট্যাটাস
  const [engramStatus, setEngramStatus] = useState<any>(null);
  const [isSavingEngram, setIsSavingEngram] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // এংগ্রাম স্ট্যাটাস সংগ্রহ
  const fetchEngramStatus = async () => {
    try {
      const res = await fetch('/api/brain/engram/status');
      if (res.ok) {
        const data = await res.json();
        setEngramStatus(data.status);
      }
    } catch {
      // offline
    }
  };

  // শুরুতে ব্যাকএন্ড ও লোকাল হতে ডকুমেন্টের তালিকা লোড করা
  const fetchLearnedDocuments = async () => {
    try {
      const res = await fetch('/api/brain/learned-documents-detailed');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.documents) && data.documents.length > 0) {
          setLearnedDocs(data.documents);
          return;
        }
      }
    } catch {
      // ব্যাকএন্ড অফলাইন হলে লোকাল
    }
    const localList = localDocEngineRef.current.getDetailedDocuments();
    setLearnedDocs(localList);
  };

  useEffect(() => {
    fetchLearnedDocuments();
    fetchEngramStatus();
  }, []);

  const handleManualEngramSave = async () => {
    setIsSavingEngram(true);
    try {
      const res = await fetch('/api/brain/engram/save', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setEngramStatus(data.status);
      }
    } catch {
      // offline
    } finally {
      setIsSavingEngram(false);
    }
  };

  // ফাইল হ্যান্ডলার (PDF, TXT, MD, JSON)
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg(null);
    setSelectedFileName(file.name);
    setCustomTitle(file.name.replace(/\.[^/.]+$/, ''));
    setCustomText('');
    setPdfBase64(null);

    if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
      setIsLearning(true);
      setLearningProgress(5);
      setLearningStep('PDF প্রস্তুত করা হচ্ছে...');

      try {
        devLogger.addLog(
          'info',
          'DocumentLearning',
          `পিডিএফ ফাইল প্রস্তুত: "${file.name}" (${(file.size / 1024).toFixed(1)} KB)`
        );

        setLearningProgress(15);
        setLearningStep('PDF-এর আসল লেখা ব্রাউজারেই নিরাপদভাবে বের করা হচ্ছে...');

        // pdf-parse v2 browser build ব্যবহার করা হচ্ছে। এতে ১০+ MB PDF-ও
        // Cloudflare Worker-এ base64 পাঠানোর দরকার নেই; extraction ডিভাইসেই হয়।
        const pdfModule = await import('pdf-parse') as {
          PDFParse: {
            setWorker: (workerSrc: string) => void;
            new (options: { data: Uint8Array }): {
              getText: () => Promise<{ text?: string; total?: number }>;
              destroy: () => Promise<void>;
            };
          };
        };

        pdfModule.PDFParse.setWorker(
          'https://cdn.jsdelivr.net/npm/pdf-parse@2.4.5/dist/pdf-parse/web/pdf.worker.mjs'
        );

        const fileBytes = new Uint8Array(await file.arrayBuffer());
        devLogger.addLog(
          'info',
          'DocumentLearning',
          `PDF bytes memory-তে প্রস্তুত: ${fileBytes.byteLength.toLocaleString()} bytes; browser extraction শুরু হচ্ছে...`
        );

        const parser = new pdfModule.PDFParse({ data: fileBytes });

        try {
          const extractionPromise = parser.getText();
          const timeoutPromise = new Promise<never>((_, reject) => {
            window.setTimeout(
              () => reject(new Error('PDF text extraction 45 সেকেন্ডের মধ্যে শেষ হয়নি। মোবাইল ব্রাউজারের memory/worker সীমার কারণে বড় PDF আটকে যেতে পারে।')),
              45000
            );
          });

          const result = await Promise.race([extractionPromise, timeoutPromise]);
          const extractedText = String(result?.text || '').trim();

          if (extractedText.length < 15) {
            throw new Error(
              'এই PDF-এ পর্যাপ্ত selectable text পাওয়া যায়নি। এটি সম্ভবত scanned/image-only PDF; OCR pipeline প্রয়োজন।'
            );
          }

          setCustomText(extractedText);
          setPdfBase64(null);
          setLearningProgress(100);
          setLearningStep(
            `✓ PDF থেকে ${extractedText.length.toLocaleString()} অক্ষরের লেখা পাওয়া গেছে${result?.total ? ` (${result.total} পৃষ্ঠা)` : ''}। এখন “মস্তিষ্কে জ্ঞান ইনজেক্ট করুন” চাপুন।`
          );

          devLogger.addLog(
            'success',
            'DocumentLearning',
            `✓ PDF text extraction সম্পন্ন: "${file.name}" | ${extractedText.length} characters`,
            {
              fileSizeBytes: file.size,
              extractedCharacters: extractedText.length,
              pages: result?.total || null,
            }
          );
        } finally {
          await parser.destroy().catch(() => undefined);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        setErrorMsg(`PDF পড়তে ব্যর্থ: ${message}`);
        setSelectedFileName(null);
        setCustomText('');
        devLogger.addLog(
          'error',
          'DocumentLearning',
          `PDF extraction ব্যর্থ: ${message}`,
          { fileName: file.name, fileSizeBytes: file.size, stack: err instanceof Error ? err.stack : null }
        );
      } finally {
        setIsLearning(false);
        setTimeout(() => setLearningStep(''), 8000);
      }
    } else {
      const textReader = new FileReader();
      textReader.onload = () => {
        const text = textReader.result as string;
        setCustomText(text);
        setPdfBase64(null);
        devLogger.addLog(
          'info',
          'DocumentLearning',
          `টেক্সট ফাইল পাঠ করা হয়েছে: "${file.name}" (${text.length} অক্ষর)`
        );
      };
      textReader.onerror = () => {
        const message = textReader.error?.message || 'ফাইল পড়া যায়নি';
        setErrorMsg(message);
        devLogger.addLog('error', 'DocumentLearning', `টেক্সট ফাইল পড়া ব্যর্থ: ${message}`);
      };
      textReader.readAsText(file);
    }
  };


  // শিখন শুরু করা (Learning Pipeline)
  const handleExecuteLearning = async (
    titleOverride?: string,
    textOverride?: string,
    fileTypeOverride?: string,
    pdfBase64Override?: string
  ) => {
    const title = titleOverride || customTitle.trim() || 'অজ্ঞাত ডকুমেন্ট';
    const text = textOverride || customText.trim();
    const b64 = pdfBase64Override !== undefined ? pdfBase64Override : pdfBase64;
    const fileType = fileTypeOverride || (b64 ? 'application/pdf' : 'text/plain');

    if (!text && !b64) {
      setErrorMsg('অনুগ্রহ করে কোনো টেক্সট লিখুন অথবা একটি PDF/টেক্সট ফাইল আপলোড করুন।');
      return;
    }

    setIsLearning(true);
    setErrorMsg(null);
    setLastReport(null);
    setLearningProgress(10);
    setLearningStep('১. ভার্নিক এরিয়া: টেক্সট ব্যবচ্ছেদ ও ধারণাগত এনসেম্বল প্রস্তুতি...');

    try {
      // অ্যানিমেশন স্টেপস
      await new Promise((r) => setTimeout(r, 400));
      setLearningProgress(35);
      setLearningStep('২. নিওকর্টেক্স: সেন্সরি নিউরনে স্পাইক ইনজেকশন (Sensory_A1 ও A2)...');

      await new Promise((r) => setTimeout(r, 500));
      setLearningProgress(65);
      setLearningStep('৩. হিপোক্যাম্পাস: ডেনটেট জাইরাস সেপারেশন ও CA3 Hebbian LTP সিন্যাপ্টিক ওয়েট আপগ্রেড...');

      // Cloudflare Free runtime-এ বড় PDF/text payload আবার Worker-এ পাঠানো হয় না।
      // PDF-এর লেখা ইতোমধ্যে browser-এ extract হয়েছে; এখানেই live local OI learning engine-এ
      // hippocampal/LTP learning চালানো হবে। এতে ১০+ MB PDF-এর base64 request hang হওয়ার ঝুঁকি নেই।
      let report: DocumentLearningReport | null = null;

      devLogger.addLog(
        'bio-process',
        'DocumentLearning',
        `[পঠন শুরু] "${title}" (${fileType}) লোকাল OI cortex + hippocampus learning pipeline-এ প্রবেশ করছে...`,
        { characters: text.length }
      );

      report = await localDocEngineRef.current.learnDocument(
        title,
        text || 'PDF টেক্সট',
        fileType
      );

      // Local biological learning-এর compact engram Kosh-এ persist করা হয়।
      // পুরো PDF আবার Worker-এ পাঠানো হয় না; শুধু compact semantic micro-engram set পাঠানো হয়।
      try {
        const learnedDetail = localDocEngineRef.current
          .getDetailedDocuments()
          .find((doc) => doc.title === title);

        if (learnedDetail) {
          const persistResponse = await fetch('/api/brain/learn-document-facts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify({ document: learnedDetail }),
          });

          if (!persistResponse.ok) {
            const persistText = await persistResponse.text();
            throw new Error(`persistent engram save failed (HTTP ${persistResponse.status}): ${persistText.slice(0, 300)}`);
          }

          devLogger.addLog(
            'success',
            'DocumentLearning',
            `✓ Phase 141–148 biological engram projection persistent করা হয়েছে: "${title}"`,
            { factCount: learnedDetail.factCount }
          );
        }
      } catch (persistError) {
        const message = persistError instanceof Error ? persistError.message : String(persistError);
        devLogger.addLog('warn', 'DocumentLearning', `জৈবিক learning সফল, কিন্তু runtime engram persistence ব্যর্থ: ${message}`);
      }

      setLearningProgress(90);
      setLearningStep('৪. পেরিনিউরোনাল নেট (PNN): স্মৃতি সিলিং ও ডোপামিন রিওয়ার্ড প্লাস্টিসিটি...');
      await new Promise((r) => setTimeout(r, 400));

      setLearningProgress(100);
      setLearningStep('✓ সম্পূর্ণ নিউরোবায়োলজিক্যাল শিখন সম্পন্ন!');
      setLastReport(report);

      // তালিকা রিফ্রেশ
      await fetchLearnedDocuments();

      // ইনপুট রিসেট
      setCustomText('');
      setCustomTitle('');
      setSelectedFileName(null);
      setPdfBase64(null);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'শিখন প্রক্রিয়া সম্পন্ন হতে ব্যর্থ হয়েছে।');
    } finally {
      setIsLearning(false);
    }
  };

  // নমুনা ডকুমেন্ট ১-ক্লিক শিখন
  const handleLearnPreset = (preset: (typeof PRELOADED_DOCUMENTS)[0]) => {
    handleExecuteLearning(preset.title, preset.rawText, preset.fileType);
  };

  // লাইভ মেমরি টেস্ট / সার্চ
  const handleTestRecall = async () => {
    if (!testQuery.trim()) return;
    setIsSearching(true);
    setTestResult(null);

    try {
      const res = await fetch('/api/brain/query-knowledge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: testQuery }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.recalledSnippet) {
          setTestResult(data.recalledSnippet);
          setIsSearching(false);
          return;
        }
      }
    } catch {
      // লোকাল ফলব্যাক
    }

    const localMatch = localDocEngineRef.current.searchKnowledge(testQuery);
    setTestResult(localMatch || 'মস্তিষ্কে এই বিষয়ে নির্দিষ্ট কোনো সিন্যাপ্টিক স্মৃতি পাওয়া যায়নি।');
    setIsSearching(false);
  };

  return (
    <div className="space-y-6 text-slate-200">
      {/* প্রধান শিরোনাম ও মেকানিজম ইন্ট্রো */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950/70 to-slate-900 border border-indigo-800/40 rounded-2xl p-5 sm:p-6 shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="p-2 rounded-xl bg-indigo-600/30 text-indigo-400 border border-indigo-500/40">
                <BookOpen className="w-5 h-5" />
              </span>
              <h2 className="text-lg sm:text-xl font-bold text-white tracking-wide">
                অর্গানিক মস্তিষ্ক ডকুমেন্ট ও পিডিএফ লার্নিং হাব (PDF & Document Learning Hub)
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">
              এখানে যেকোনো PDF, রিসার্চ পেপার বা টেক্সট ফাইল আপলোড করলে অর্গানিক মস্তিষ্ক কোনো বহিরাগত ডাটাবেস ছাড়াই
              মানুষের মতো তথ্য পড়ে <span className="text-cyan-300 font-medium">নিওকর্টেক্স ও হিপোক্যাম্পাসের CA3 রিকারেন্ট সিন্যাপ্টিক ওয়েটে</span> স্থায়ী স্মৃতি হিসেবে গেঁথে নেয়।
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="bg-slate-950/80 border border-slate-800 rounded-xl px-4 py-2.5 text-center">
              <span className="text-xs text-slate-400 block font-medium">সংরক্ষিত ডকুমেন্ট</span>
              <span className="text-lg font-bold text-cyan-400 font-mono">{learnedDocs.length} টি</span>
            </div>
            <div className="bg-slate-950/80 border border-slate-800 rounded-xl px-4 py-2.5 text-center">
              <span className="text-xs text-slate-400 block font-medium">মোট সিন্যাপ্টিক ফ্যাক্ট</span>
              <span className="text-lg font-bold text-emerald-400 font-mono">
                {learnedDocs.reduce((acc, d) => acc + d.factCount, 0)} টি
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ত্রুটি বা অ্যালার্ট */}
      {errorMsg && (
        <div className="p-3.5 bg-rose-950/80 border border-rose-800 text-rose-200 rounded-xl text-xs sm:text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* আপলোড সেকশন ও প্রিলোডেড ডকুমেন্টস */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* বাম পাশ: কাস্টম PDF / টেক্সট ফাইল আপলোডার (৭ কলাম) */}
        <div className="lg:col-span-7 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-lg flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Upload className="w-4 h-4 text-cyan-400" />
                আপনার নিজস্ব PDF বা টেক্সট আপলোড করুন
              </h3>
              <span className="text-[10px] text-slate-400 font-mono uppercase bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                PDF / TXT / MD / JSON
              </span>
            </div>

            {/* ফাইল ইনপুট বক্স */}
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-slate-700 hover:border-cyan-500 rounded-xl p-5 text-center cursor-pointer bg-slate-950/60 hover:bg-slate-950 transition duration-200 mb-4"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.txt,.md,.json,application/pdf,text/plain"
                onChange={handleFileUpload}
                className="hidden"
              />
              <div className="w-11 h-11 mx-auto mb-2 rounded-xl bg-cyan-950/80 border border-cyan-800/60 flex items-center justify-center text-cyan-400">
                <FileText className="w-6 h-6" />
              </div>
              <p className="text-xs sm:text-sm font-medium text-slate-200">
                {selectedFileName ? (
                  <span className="text-cyan-400 font-semibold flex items-center justify-center gap-1.5">
                    <FileCheck className="w-4 h-4 text-emerald-400" /> {selectedFileName}
                  </span>
                ) : (
                  'এখানে ক্লিক করে আপনার ডিভাইস থেকে যেকোনো PDF বা টেক্সট ফাইল নির্বাচন করুন'
                )}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                মোবাইল বা পিসি থেকে ড্র্যাগ-ড্রপ অথবা ব্রাউজ করুন (সর্বোচ্চ ২৫ এমবি)
              </p>
            </div>

            {/* ডকুমেন্টের শিরোনাম */}
            <div className="mb-3">
              <label className="block text-xs font-medium text-slate-400 mb-1">
                ডকুমেন্টের নাম / বিষয় (মস্তিষ্ক এই শিরোনামের স্মৃতি মনে রাখবে):
              </label>
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="যেমন: নিউক্লিয়ার ফিজিক্স পেপার, কিংবা বাংলাদেশের সংবিধান..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
              />
            </div>

            {/* ম্যানুয়াল টেক্সট পেস্ট করার ফিল্ড */}
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">
                অথবা সরাসরি লেখা পেস্ট করুন (ঐচ্ছিক):
              </label>
              <textarea
                rows={4}
                value={customText}
                onChange={(e) => setCustomText(e.target.value)}
                placeholder="কোনো নিবন্ধ, বইয়ের অনুচ্ছেদ, বা নোট এখানে পেস্ট করে মস্তিষ্ককে শিখাতে পারেন..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 font-sans"
              />
            </div>
          </div>

          {/* লার্নিং ট্রিগার বাটন */}
          <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between">
            <span className="text-[11px] text-slate-400">
              {pdfBase64 ? '✓ পিডিএফ এনকোডেড' : customText ? `✓ ${customText.length} অক্ষর প্রস্তুত` : 'ফাইল বা লেখা দিন'}
            </span>
            <button
              onClick={() => handleExecuteLearning()}
              disabled={isLearning || (!customText.trim() && !pdfBase64)}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white font-medium text-xs sm:text-sm transition flex items-center gap-2 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {isLearning ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-white" />
                  <span>জৈব মস্তিষ্কে ইনজেস্ট হচ্ছে...</span>
                </>
              ) : (
                <>
                  <Brain className="w-4 h-4" />
                  <span>মস্তিষ্কে জ্ঞান ইনজেক্ট করুন (Learn)</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* ডান পাশ: ১-ক্লিক প্রিলোডেড বৈজ্ঞানিক ও ইসলামিক জ্ঞান ভান্ডার (৫ কলাম) */}
        <div className="lg:col-span-5 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-lg flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              ১-ক্লিক নমুনা জ্ঞান ভান্ডার (Instant Testing)
            </h3>
            <span className="text-[10px] text-amber-400/90 bg-amber-950/60 px-2 py-0.5 rounded border border-amber-800/40">
              ফাইল খোঁজা ছাড়া টেস্ট
            </span>
          </div>
          <p className="text-xs text-slate-400 mb-3 leading-relaxed">
            যদি আপনার ডিভাইসে তাৎক্ষণিক কোনো PDF না থাকে, তবে নিচের যেকোনো পূর্ণাঙ্গ বৈজ্ঞানিক ডকু ১-ক্লিক করে অর্গানিক মস্তিষ্কে শিখাতে পারেন:
          </p>

          <div className="space-y-2.5 flex-1 overflow-y-auto max-h-[340px] pr-1">
            {PRELOADED_DOCUMENTS.map((preset) => {
              const isAlreadyLearned = learnedDocs.some((d) => d.title === preset.title);
              return (
                <div
                  key={preset.id}
                  className={`p-3 rounded-xl border transition flex flex-col justify-between gap-2 ${
                    isAlreadyLearned
                      ? 'bg-slate-950/80 border-emerald-900/50'
                      : 'bg-slate-950/60 border-slate-800/80 hover:border-indigo-700/60'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-100 flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                        {preset.title.split('(')[0]}
                      </span>
                      {isAlreadyLearned && (
                        <span className="text-[10px] text-emerald-400 bg-emerald-950/80 px-1.5 py-0.5 rounded border border-emerald-800/60 font-mono">
                          ✓ সংরক্ষিত
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1 leading-snug line-clamp-2">
                      {preset.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[10px] text-slate-500 font-mono">
                      {preset.rawText.split('\n').length}টি অনুচ্ছেদ
                    </span>
                    <button
                      onClick={() => handleLearnPreset(preset)}
                      disabled={isLearning}
                      className="px-2.5 py-1 rounded-lg bg-indigo-600/80 hover:bg-indigo-600 text-white text-[11px] font-medium transition flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <Zap className="w-3 h-3 text-amber-300" />
                      <span>{isAlreadyLearned ? 'পুনরায় শিখন' : '১-ক্লিকে ইনজেস্ট'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* লাইভ বায়োলজিক্যাল লার্নিং প্রগ্রেস অ্যানিমেশন বার */}
      {isLearning && (
        <div className="bg-slate-900 border border-cyan-700/60 rounded-2xl p-5 shadow-2xl animate-pulse space-y-3">
          <div className="flex items-center justify-between text-xs sm:text-sm">
            <span className="font-semibold text-cyan-400 flex items-center gap-2">
              <RefreshCw className="w-4 h-4 animate-spin text-cyan-400" />
              {learningStep}
            </span>
            <span className="font-mono text-cyan-300 font-bold">{learningProgress}%</span>
          </div>

          <div className="w-full bg-slate-950 rounded-full h-2.5 overflow-hidden border border-slate-800">
            <div
              className="bg-gradient-to-r from-cyan-500 via-indigo-500 to-emerald-400 h-2.5 rounded-full transition-all duration-300 shadow-lg"
              style={{ width: `${learningProgress}%` }}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-[11px] font-mono text-slate-400">
            <div className="bg-slate-950 p-2 rounded-lg border border-slate-800 text-center">
              <span className="block text-[10px] text-slate-500">নিওকর্টেক্স স্টিমুলাস</span>
              <span className="text-cyan-400">+16 nA অ্যাকশন কারেন্ট</span>
            </div>
            <div className="bg-slate-950 p-2 rounded-lg border border-slate-800 text-center">
              <span className="block text-[10px] text-slate-500">DG প্যাটার্ন সেপারেশন</span>
              <span className="text-emerald-400">সংঘর্ষ মুক্ত এনকোডিং</span>
            </div>
            <div className="bg-slate-950 p-2 rounded-lg border border-slate-800 text-center">
              <span className="block text-[10px] text-slate-500">CA3 রিকারেন্ট প্লাস্টিসিটি</span>
              <span className="text-amber-400">Hebbian LTP সক্রিয়</span>
            </div>
            <div className="bg-slate-950 p-2 rounded-lg border border-slate-800 text-center">
              <span className="block text-[10px] text-slate-500">ডোপামিন পুরস্কার</span>
              <span className="text-purple-400">VTA ডোপামিন নিঃসরণ</span>
            </div>
          </div>
        </div>
      )}

      {/* সর্বশেষ লার্নিং রিপোর্ট কার্ড */}
      {lastReport && (
        <div className="bg-gradient-to-br from-emerald-950/60 via-slate-900 to-slate-900 border border-emerald-700/60 rounded-2xl p-5 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-emerald-800/40 pb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-emerald-600/30 text-emerald-400 border border-emerald-500/40 flex items-center justify-center">
                <CheckCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">
                  ডকুমেন্ট সফলভাবে মস্তিষ্কে আত্তীকৃত: "{cleanDocumentTitle(lastReport.documentTitle)}"
                </h3>
                <p className="text-[11px] text-emerald-300">
                  নিউরোনাল প্লাস্টিসিটি ও পেরিনিউরোনাল নেট (PNN) দ্বারা কর্টেক্সে স্থায়ী মেমরি ট্রেস প্রতিষ্ঠিত হয়েছে।
                </p>
              </div>
            </div>

            {onNavigateToChat && (
              <button
                onClick={() =>
                  onNavigateToChat(
                    `আমি মাত্র "${cleanDocumentTitle(lastReport.documentTitle)}" বইটি আপলোড করেছি। এই বই থেকে প্রধান কী কী বিষয় শিখেছ বলো?`
                  )
                }
                className="px-3 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-medium transition flex items-center gap-1.5 cursor-pointer shadow shrink-0 self-start sm:self-auto"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>মস্তিষ্ককে এই বিষয়ে প্রশ্ন করুন</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
            <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800">
              <span className="text-[10px] text-slate-400 block">নতুন কনসেপ্ট তৈরি</span>
              <span className="text-base font-bold text-cyan-400">{lastReport.newConceptsLearned} টি</span>
            </div>
            <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800">
              <span className="text-[10px] text-slate-400 block">CA3 সিন্যাপ্স আপডেট</span>
              <span className="text-base font-bold text-emerald-400">
                {lastReport.synapticConnectionsUpdated} সংযোগ
              </span>
            </div>
            <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800">
              <span className="text-[10px] text-slate-400 block">মেটাবলিক এটিপি খরচ</span>
              <span className="text-base font-bold text-amber-400">
                -{lastReport.atpConsumedUnits.toFixed(1)}% (অবশিষ্ট: {lastReport.finalBrainAtp.toFixed(0)}%)
              </span>
            </div>
            <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800">
              <span className="text-[10px] text-slate-400 block">মোট অক্ষর ও অনুচ্ছেদ</span>
              <span className="text-base font-bold text-indigo-400">
                {lastReport.totalCharacters} বর্ণ / {lastReport.totalParagraphs} প্যারা
              </span>
            </div>
          </div>

          <div>
            <span className="text-xs font-semibold text-slate-300 block mb-2">
              শেখা তথ্যের কিছু মূল অংশ (Synaptic Highlights):
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-300">
              {lastReport.learnedHighlights.map((hl, idx) => (
                <div key={idx} className="bg-slate-950/70 p-2.5 rounded-lg border border-slate-800/80 flex gap-2">
                  <span className="text-cyan-400 font-mono font-bold shrink-0">{idx + 1}.</span>
                  <p className="line-clamp-2">{hl}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* দ্রুত স্মৃতি যাচাইকারী বক্স (Direct Recall Tester) */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-lg">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3">
          <div className="flex items-center gap-2">
            <Search className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-bold text-white">
              হিপোক্যাম্পাল মেমরি রিকল টেস্ট (Query Biological Knowledge)
            </h3>
          </div>
          <span className="text-[10px] text-cyan-400 bg-cyan-950/80 px-2 py-0.5 rounded border border-cyan-800/40 font-mono">
            DIRECT SYNAPSE PROBE
          </span>
        </div>
        <p className="text-xs text-slate-400 mb-3">
          যেকোনো শব্দ বা বাক্য লিখে পরীক্ষা করুন মস্তিষ্ক তা তার হিপোক্যাম্পাল সিন্যাপ্টিক ওয়েট থেকে সরাসরি বের করতে পারে কি না:
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleTestRecall();
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={testQuery}
            onChange={(e) => setTestQuery(e.target.value)}
            placeholder="যেমন: সোডিয়াম পটাশিয়াম পাম্প কী করে? অথবা ইবনে সিনা কে ছিলেন? কিংবা ব্ল্যাক হোল..."
            className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
          />
          <button
            type="submit"
            disabled={isSearching || !testQuery.trim()}
            className="px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-medium text-xs sm:text-sm transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {isSearching ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            <span>স্মৃতি অনুসন্ধান</span>
          </button>
        </form>

        {testResult && (
          <div className="mt-3 p-3.5 bg-slate-950 rounded-xl border border-cyan-800/60 text-xs sm:text-sm text-slate-200 space-y-1.5 animate-fadeIn">
            <span className="text-[11px] font-mono text-cyan-400 font-bold block flex items-center gap-1.5">
              <Brain className="w-3.5 h-3.5 text-cyan-400" /> হিপোক্যাম্পাল রিকল ফলাফল:
            </span>
            <p className="leading-relaxed bg-slate-900/60 p-2.5 rounded-lg border border-slate-800/80 text-emerald-300">
              "{testResult}"
            </p>
          </div>
        )}
      </div>

      {/* স্থায়ী বায়োলজিক্যাল এংগ্রাম স্ট্যাটাস কার্ড (Persistent Synaptic Engram Card) */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-indigo-800/60 rounded-2xl p-5 shadow-xl space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-indigo-800/40 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-600/30 text-indigo-400 border border-indigo-500/40 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <span>স্থায়ী সেলুলার এংগ্রাম প্রটেকশন (Persistent Synaptic Engram)</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800 font-mono">
                  {engramStatus?.exists ? 'সক্রিয় ও সংরক্ষিত' : 'লাইভ রানিং'}
                </span>
              </h3>
              <p className="text-[11px] text-slate-400">
                সার্ভার রিস্টার্ট বা ক্লাউড ড্রেন হলেও হিপোক্যাম্পাল সিন্যাপ্স ও শেখা নাম ডিস্ক স্ন্যাপশটে সুরক্ষিত থাকে।
              </p>
            </div>
          </div>

          <button
            onClick={handleManualEngramSave}
            disabled={isSavingEngram}
            className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition flex items-center gap-1.5 cursor-pointer shadow disabled:opacity-50 shrink-0 self-start sm:self-auto"
          >
            {isSavingEngram ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <HardDrive className="w-3.5 h-3.5" />}
            <span>ম্যানুয়াল এংগ্রাম ব্যাকআপ</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-mono">
          <div className="bg-slate-950/80 p-2.5 rounded-xl border border-slate-800">
            <span className="text-[10px] text-slate-400 block">স্মৃতি ট্রেস ফাইল</span>
            <span className="text-cyan-400 text-[11px] truncate block">
              organic_engram_snapshot.json
            </span>
          </div>
          <div className="bg-slate-950/80 p-2.5 rounded-xl border border-slate-800">
            <span className="text-[10px] text-slate-400 block">সংরক্ষিত ডকুমেন্ট</span>
            <span className="text-emerald-400 text-sm font-bold">
              {engramStatus?.stats?.totalDocuments ?? learnedDocs.length}টি
            </span>
          </div>
          <div className="bg-slate-950/80 p-2.5 rounded-xl border border-slate-800">
            <span className="text-[10px] text-slate-400 block">ক্লিনিক্যাল ও বিজ্ঞানের ফ্যাক্টস</span>
            <span className="text-amber-400 text-sm font-bold">
              {engramStatus?.stats?.totalFacts ?? 0}টি
            </span>
          </div>
          <div className="bg-slate-950/80 p-2.5 rounded-xl border border-slate-800">
            <span className="text-[10px] text-slate-400 block">সর্বশেষ কনসোলিডেশন</span>
            <span className="text-purple-400 text-[11px] truncate block">
              {engramStatus?.lastSaved ? new Date(engramStatus.lastSaved).toLocaleTimeString() : 'স্বয়ংক্রিয় (৩০ সে.)'}
            </span>
          </div>
        </div>
      </div>

      {/* সংরক্ষিত সমস্ত ডকুমেন্টের আর্কাইভ তালিকা (Learned Documents Archive) */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-bold text-white">
              মস্তিষ্কে সংরক্ষিত জ্ঞানের আর্কাইভ (Learned Documents & Synaptic Archive)
            </h3>
          </div>
          <span className="text-xs font-mono text-slate-400">
            মোট সংগৃহীত: {learnedDocs.length}টি ডকুমেন্ট
          </span>
        </div>

        {learnedDocs.length === 0 ? (
          <div className="p-8 text-center bg-slate-950/60 rounded-xl border border-slate-800/60 text-slate-400 text-xs sm:text-sm">
            <BookOpen className="w-8 h-8 mx-auto mb-2 text-slate-600" />
            <p>এখনও পর্যন্ত মস্তিষ্কে কোনো ডকুমেন্ট আত্তীকরণ করা হয়নি।</p>
            <p className="text-[11px] text-slate-500 mt-1">
              উপরের আপলোড বক্স বা ১-ক্লিক নমুনা থেকে যেকোনো একটি নথি ইনজেস্ট করুন।
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {learnedDocs.map((doc, idx) => {
              const isExpanded = expandedDocTitle === doc.title;
              return (
                <div
                  key={idx}
                  className="bg-slate-950/90 border border-slate-800 hover:border-slate-700 rounded-xl p-4 transition space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-indigo-950 border border-indigo-800/60 flex items-center justify-center text-indigo-400 shrink-0">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-xs sm:text-sm font-bold text-slate-100">
                          {cleanDocumentTitle(doc.title)}
                        </h4>
                        <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono text-slate-400 mt-0.5">
                          <span className="text-cyan-400">টাইপ: {doc.fileType}</span>
                          <span>•</span>
                          <span className="text-emerald-400">ফ্যাক্টস: {doc.factCount}টি</span>
                          <span>•</span>
                          <span className="text-slate-500">সময়: {doc.learnedAt}</span>
                          {doc.title !== cleanDocumentTitle(doc.title) && (
                            <span className="text-[9px] text-slate-500 truncate max-w-[200px]" title={doc.title}>
                              ({doc.title})
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                      {onNavigateToChat && (
                        <button
                          onClick={() =>
                            onNavigateToChat(
                              `"${cleanDocumentTitle(doc.title)}" বইটি থেকে প্রধান প্রধান বিষয়গুলো বিশ্লেষণ করো`
                            )
                          }
                          className="px-3 py-1.5 rounded-lg bg-indigo-600/80 hover:bg-indigo-600 text-white text-[11px] font-medium transition flex items-center gap-1 cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>প্রশ্ন করুন</span>
                        </button>
                      )}

                      <button
                        onClick={() => setExpandedDocTitle(isExpanded ? null : doc.title)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 text-[11px] transition flex items-center gap-1 cursor-pointer"
                      >
                        <span>{isExpanded ? 'লুকান' : 'ফ্যাক্টস দেখুন'}</span>
                        {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  {/* বিস্তারিত ফ্যাক্টস ড্রপডাউন */}
                  {isExpanded && doc.facts && (
                    <div className="pt-3 border-t border-slate-800/80 space-y-2">
                      <span className="text-[11px] font-medium text-slate-400 block">
                        এই ডকুমেন্ট থেকে গঠিত সিন্যাপ্টিক পাথওয়ে ও তথ্যসমূহ:
                      </span>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                        {doc.facts.map((fact, fIdx) => (
                          <div
                            key={fIdx}
                            className="p-3 bg-slate-900/80 rounded-lg border border-slate-800 space-y-1.5"
                          >
                            <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                              <span className="text-cyan-400 font-bold">ফ্যাক্ট #{fIdx + 1}</span>
                              <span className="text-emerald-400">
                                সিন্যাপ্টিক ওয়েট: {fact.synapticWeight.toFixed(2)}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-200 leading-relaxed">{fact.statement}</p>
                            <div className="flex flex-wrap gap-1 pt-1">
                              {fact.keywords.slice(0, 5).map((kw, kIdx) => (
                                <span
                                  key={kIdx}
                                  className="text-[9px] px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800 text-indigo-300 font-mono"
                                >
                                  #{kw}
                                </span>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
