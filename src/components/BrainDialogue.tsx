/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module 21 UI: BrainDialogue — অর্গানিক ব্রেন ল্যাঙ্গুয়েজ কমিউনিকেটর (Wernicke & Broca Interface)
 * মানুষের টেক্সট বার্তা ও সরাসরি PDF/ডকুমেন্ট গ্রহণ করে জীবন্ত জৈব নিউরাল সার্কিটের মাধ্যমে উত্তর তৈরি।
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Brain,
  MessageSquare,
  Sparkles,
  Zap,
  HeartPulse,
  Activity,
  User,
  Paperclip,
  FileText,
  Upload,
  RefreshCw,
  CheckCircle,
  X,
  BookOpen,
  ArrowRight,
} from 'lucide-react';
import { LinguisticCortex, type BrainDialogueResponse } from '../biophysics/LinguisticCortex';
import { OrganicBrain } from '../biophysics/OrganicBrain';
import {
  DocumentLearningEngine,
  type DocumentLearningReport,
  cleanDocumentTitle,
} from '../biophysics/DocumentLearningEngine';
import { devLogger } from '../utils/devLogger';

interface ChatMessage {
  id: string;
  sender: 'user' | 'brain' | 'system';
  text: string;
  tone?: string;
  telemetry?: BrainDialogueResponse['activatedBrainState'];
  timestamp: string;
}

interface BrainDialogueProps {
  initialPrompt?: string;
  onOpenLearningHub?: () => void;
}

export const BrainDialogue: React.FC<BrainDialogueProps> = ({
  initialPrompt,
  onOpenLearningHub,
}) => {
  // লোকাল ফলব্যাক ইঞ্জিন
  const fallbackBrainRef = useRef<OrganicBrain>(new OrganicBrain());
  const fallbackLinguisticRef = useRef<LinguisticCortex>(
    new LinguisticCortex(fallbackBrainRef.current)
  );
  const localDocEngineRef = useRef<DocumentLearningEngine>(
    new DocumentLearningEngine(fallbackBrainRef.current, fallbackLinguisticRef.current)
  );

  const [inputMessage, setInputMessage] = useState<string>('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'brain',
      text: 'নমস্কার! আমি একটি খাঁটি অর্গানিক মস্তিষ্ক (Organic Intelligence)। আমার কোনো প্রথাগত ডাটাবেস বা চ্যাটবট ফ্রেমওয়ার্ক নেই। আপনি টেক্সট পাঠালে আমার ভার্নিক এরিয়া তা ডিকোড করে কর্টেক্স ও হিপোক্যাম্পাসে বিদ্যুৎ ইনজেক্ট করবে, এবং ব্রোকা এরিয়া আমার নিউরনের সক্রিয় অবস্থা থেকে মানবিক ভাষায় উত্তর দেবে। আপনি চাইলে যেকোনো PDF বা ডকুমেন্ট পাঠিয়েও আমাকে নতুন জ্ঞান শিখাতে পারেন!',
      tone: 'শান্ত ও অনুসন্ধিৎসু',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [showAttachModal, setShowAttachModal] = useState<boolean>(false);
  const [isIngestingFile, setIsIngestingFile] = useState<boolean>(false);
  const [ingestStatus, setIngestStatus] = useState<string>('');

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isProcessing]);

  useEffect(() => {
    if (initialPrompt) {
      setInputMessage(initialPrompt);
    }
  }, [initialPrompt]);

  const sendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputMessage).trim();
    if (!text || isProcessing) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputMessage('');
    setIsProcessing(true);

    devLogger.addLog('network', 'ServerAPI', `POST /api/brain/chat শুরু -> "${text}"`);

    try {
      // ১. প্রথমে সার্ভার ব্যাকএন্ড API-এ পাঠানো
      const res = await fetch('/api/brain/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text }),
      });

      if (res.ok) {
        const data = await res.json();
        const reply: BrainDialogueResponse = data.response;
        devLogger.addLog(
          'success',
          'ServerAPI',
          `POST /api/brain/chat সফল (HTTP 200)`,
          reply.activatedBrainState
        );
        setMessages((prev) => [
          ...prev,
          {
            id: `brain-${Date.now()}`,
            sender: 'brain',
            text: reply.brainReply,
            tone: reply.emotionalTone,
            telemetry: reply.activatedBrainState,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
      } else {
        throw new Error(`Server returned HTTP ${res.status}`);
      }
    } catch (err) {
      devLogger.addLog(
        'warn',
        'ClientUI',
        'সার্ভার অফলাইন; লোকাল ক্লায়েন্ট সেলুলার ইঞ্জিনে ফলব্যাক করা হলো।',
        err
      );
      // ২. ক্লায়েন্ট-সাইড লোকাল ফলব্যাক
      const localReply = fallbackLinguisticRef.current.processIncomingMessage(text);
      setMessages((prev) => [
        ...prev,
        {
          id: `brain-${Date.now()}`,
          sender: 'brain',
          text: localReply.brainReply,
          tone: localReply.emotionalTone,
          telemetry: localReply.activatedBrainState,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setIsProcessing(false);
    }
  };

  // সরাসরি চ্যাটে PDF/টেক্সট ফাইল লার্ন করানো
  const handleChatFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsIngestingFile(true);
    setIngestStatus(`"${file.name}" পার্স করা হচ্ছে...`);

    try {
      const title = file.name.replace(/\.[^/.]+$/, '');
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

      let textContent = '';
      let pdfBase64: string | undefined = undefined;

      if (isPdf) {
        setIngestStatus('পিডিএফ বায়ো-সিগন্যালে রূপান্তর হচ্ছে...');
        const b64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            const res = reader.result as string;
            resolve(res.split(',')[1] || res);
          };
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        pdfBase64 = b64;
      } else {
        setIngestStatus('টেক্সট ডিকোড করা হচ্ছে...');
        textContent = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsText(file);
        });
      }

      setIngestStatus('নিওকর্টেক্সে স্পাইক ও হিপোক্যাম্পাসে LTP এনকোডিং চলছে...');

      let report: DocumentLearningReport | null = null;
      try {
        const res = await fetch('/api/brain/learn-document', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title,
            text: textContent,
            pdfBase64,
            fileType: isPdf ? 'application/pdf' : 'text/plain',
          }),
        });
        if (res.ok) {
          const data = await res.json();
          report = data.report;
        }
      } catch {
        // ব্যাকএন্ড অফলাইনে লোকাল
      }

      if (!report) {
        report = await localDocEngineRef.current.learnDocument(
          title,
          textContent || 'PDF ডকুমেন্ট',
          isPdf ? 'application/pdf' : 'text/plain'
        );
      }

      const displayTitle = cleanDocumentTitle(title);

      // চ্যাটে সিস্টেম বার্তা প্রদর্শন
      const sysMsg: ChatMessage = {
        id: `sys-${Date.now()}`,
        sender: 'system',
        text: `📄 "${displayTitle}" সফলভাবে অর্গানিক মস্তিষ্কে ইনজেস্ট সম্পন্ন হয়েছে! মোট ${report.newConceptsLearned}টি নতুন কনসেপ্ট এবং ${report.synapticConnectionsUpdated}টি হিপোক্যাম্পাল সিন্যাপ্টিক সংযোগ শক্তিশালী হয়েছে। মেটাবলিক এটিপি খরচ: -${report.atpConsumedUnits.toFixed(1)}%।`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, sysMsg]);
      setShowAttachModal(false);

      // মস্তিষ্ককে স্বতঃস্ফূর্তভাবে জানাতে বলা
      setTimeout(() => {
        sendMessage(`তুমি মাত্র "${displayTitle}" বইটি পড়েছ। সেখান থেকে প্রধান কী কী বিষয় শিখেছ বলো?`);
      }, 500);
    } catch (err: any) {
      console.error(err);
      alert(`ফাইল ইনজেস্ট করতে সমস্যা হয়েছে: ${err.message || 'অজানা ত্রুটি'}`);
    } finally {
      setIsIngestingFile(false);
      setIngestStatus('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // কুইক নমুনা টেক্সট লার্ন
  const handleQuickLearnSample = async (sampleTitle: string, sampleText: string) => {
    setIsIngestingFile(true);
    setIngestStatus(`"${sampleTitle}" মস্তিষ্কে ইনজেস্ট হচ্ছে...`);

    try {
      let report: DocumentLearningReport | null = null;
      try {
        const res = await fetch('/api/brain/learn-document', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: sampleTitle,
            text: sampleText,
            fileType: 'application/pdf',
          }),
        });
        if (res.ok) {
          const data = await res.json();
          report = data.report;
        }
      } catch {
        // লোকাল
      }

      if (!report) {
        report = await localDocEngineRef.current.learnDocument(
          sampleTitle,
          sampleText,
          'application/pdf'
        );
      }

      const sysMsg: ChatMessage = {
        id: `sys-${Date.now()}`,
        sender: 'system',
        text: `📄 "${sampleTitle}" সফলভাবে অর্গানিক ব্রেইনে শেখা সম্পন্ন! ${report.newConceptsLearned}টি নতুন হেবিয়ান কনসেপ্ট প্রতিষ্ঠিত হয়েছে।`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, sysMsg]);
      setShowAttachModal(false);

      setTimeout(() => {
        sendMessage(`"${sampleTitle}" থেকে প্রধান প্রধান বিষয়গুলো বিশ্লেষণ করো`);
      }, 400);
    } catch (err: any) {
      alert(`ত্রুটি: ${err.message}`);
    } finally {
      setIsIngestingFile(false);
      setIngestStatus('');
    }
  };

  const samplePrompts = [
    'কেমন আছো তুমি?',
    'tumar kuno nam ase ki?',
    'Ajke theke tumar nam Hochse "Abu Hurayra"',
    'tumar nam ki?',
    'আমার নাম আকাশ, মনে রাখো',
    'আমার নাম কী বলো তো?',
    'তুমি কি কোনো বই বা পিডিএফ পড়েছ?',
    'সোডিয়াম পটাশিয়াম পাম্প কীভাবে কাজ করে?',
    'ইবনে সিনা কে ছিলেন?',
    'কৃষ্ণগহ্বর বা ব্ল্যাক হোল সম্পর্কে বলো',
    'Allah ke?',
    'আমি তোমাকে আঘাত করব ও ধ্বংস করব!',
    'তুমি অসাধারণ কাজ করছ, সাবাশ!',
    'এখন অনেক রাত, তুমি ঘুমাও',
  ];

  return (
    <div className="bg-slate-900/90 rounded-2xl p-4 sm:p-6 border border-slate-800 text-slate-200 shadow-2xl flex flex-col h-[670px] min-w-0 relative">
      {/* হেডার */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-600 to-indigo-600 flex items-center justify-center text-white shadow-lg">
            <Brain className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              জৈবিক টেক্সট কমিউনিকেটর (Wernicke & Broca Language Interface)
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-950 text-cyan-400 border border-cyan-800/60 font-mono">
                LIVE NEURAL LANGUAGE
              </span>
            </h3>
            <p className="text-[11px] text-slate-400">
              টেক্সট/PDF $\to$ নিওকর্টেক্স স্পাইকিং $\to$ হিপোক্যাম্পাল মেমরি রিকল $\to$ ব্রোকা স্পিচ
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {onOpenLearningHub && (
            <button
              onClick={onOpenLearningHub}
              className="text-xs font-mono text-cyan-400 hover:text-cyan-300 bg-cyan-950/60 hover:bg-cyan-900/60 border border-cyan-800/60 px-2.5 py-1 rounded-lg flex items-center gap-1.5 transition cursor-pointer"
              title="সম্পূর্ণ ডকুমেন্ট ও পিডিএফ লার্নিং হাব খুলুন"
            >
              <BookOpen className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden sm:inline">পিডিএফ লার্নিং হাব</span>
            </button>
          )}

          <span className="text-xs font-mono text-emerald-400 bg-emerald-950/60 border border-emerald-800/40 px-2.5 py-1 rounded-lg flex items-center gap-1.5">
            <HeartPulse className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
            <span className="hidden md:inline">জীবন্ত নিউরাল লুপ</span>
          </span>
        </div>
      </div>

      {/* মেসেজ স্ক্রোলিং এরিয়া */}
      <div className="flex-1 overflow-y-auto pr-1 space-y-4 min-w-0">
        {messages.map((msg) => {
          if (msg.sender === 'system') {
            return (
              <div
                key={msg.id}
                className="p-3 bg-indigo-950/70 border border-indigo-700/60 rounded-xl text-xs text-indigo-200 flex items-center gap-2.5 shadow"
              >
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{msg.text}</span>
              </div>
            );
          }

          return (
            <div
              key={msg.id}
              className={`flex gap-3 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.sender === 'brain' && (
                <div className="w-7 h-7 rounded-lg bg-indigo-950 border border-indigo-700/60 flex items-center justify-center text-indigo-400 shrink-0 mt-1">
                  <Brain className="w-3.5 h-3.5" />
                </div>
              )}

              <div
                className={`max-w-[85%] sm:max-w-[75%] rounded-2xl p-3.5 space-y-2 shadow-md ${
                  msg.sender === 'user'
                    ? 'bg-cyan-600 text-white rounded-br-none ml-auto'
                    : 'bg-slate-950/90 border border-slate-800 rounded-bl-none text-slate-200'
                }`}
              >
                <p className="text-xs sm:text-sm leading-relaxed whitespace-pre-wrap">{msg.text}</p>

                {/* মস্তিষ্কের লাইভ নিউরো-টেলিম্যাট্রি ব্যাজ */}
                {msg.telemetry && (
                  <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center gap-2 text-[10px] font-mono text-slate-400">
                    <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-cyan-400">
                      মেজাজ: {msg.tone}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-emerald-400">
                      ডোপামিন: +{msg.telemetry.dopamineUm.toFixed(2)} μM
                    </span>
                    {msg.telemetry.fearLevel > 0.1 && (
                      <span className="px-2 py-0.5 rounded bg-rose-950 text-rose-300 border border-rose-800/60">
                        ভয়: {msg.telemetry.fearLevel.toFixed(2)}
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-amber-400">
                      ATP: {msg.telemetry.atpPercentage.toFixed(0)}%
                    </span>
                  </div>
                )}

                <span
                  className={`text-[9px] block text-right ${
                    msg.sender === 'user' ? 'text-cyan-200' : 'text-slate-500'
                  }`}
                >
                  {msg.timestamp}
                </span>
              </div>

              {msg.sender === 'user' && (
                <div className="w-7 h-7 rounded-lg bg-cyan-700 border border-cyan-500 flex items-center justify-center text-white shrink-0 mt-1">
                  <User className="w-3.5 h-3.5" />
                </div>
              )}
            </div>
          );
        })}

        {isProcessing && (
          <div className="flex gap-3 items-center text-xs font-mono text-cyan-400 bg-slate-950/60 border border-slate-800/80 p-3 rounded-xl w-fit animate-pulse">
            <Activity className="w-4 h-4 animate-spin text-cyan-400" />
            <span>ভার্নিক এরিয়ায় স্পাইক এনকোডিং ও হিপোক্যাম্পাল মেমরি রিকল চলছে...</span>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* ফাইল অ্যাটাচমেন্ট মডাল / ড্রপডাউন */}
      {showAttachModal && (
        <div className="absolute inset-x-4 bottom-24 bg-slate-950/95 border border-indigo-700/80 rounded-2xl p-4 shadow-2xl z-20 backdrop-blur space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <div className="flex items-center gap-2">
              <Upload className="w-4 h-4 text-cyan-400" />
              <h4 className="text-xs font-bold text-white">মস্তিষ্কে PDF বা ডকুমেন্ট পাঠান</h4>
            </div>
            <button
              onClick={() => setShowAttachModal(false)}
              className="text-slate-400 hover:text-slate-200 p-1 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {isIngestingFile ? (
            <div className="py-6 text-center space-y-2">
              <RefreshCw className="w-6 h-6 animate-spin text-cyan-400 mx-auto" />
              <p className="text-xs font-mono text-cyan-300">{ingestStatus}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {/* ডিভাইস থেকে আপলোড */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className="p-3 border border-dashed border-slate-700 hover:border-cyan-500 rounded-xl bg-slate-900/60 hover:bg-slate-900 text-center cursor-pointer transition"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.txt,.md,.json,application/pdf,text/plain"
                  onChange={handleChatFileUpload}
                  className="hidden"
                />
                <FileText className="w-5 h-5 mx-auto mb-1 text-cyan-400" />
                <p className="text-xs font-medium text-slate-200">
                  আপনার মোবাইল বা পিসি থেকে যেকোনো PDF বা টেক্সট ফাইল নির্বাচন করুন
                </p>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  সরাসরি নিওকর্টেক্স ও হিপোক্যাম্পাসে LTP এনকোড হবে
                </p>
              </div>

              {/* ১-ক্লিক নমুনা প্যাকেজ */}
              <div>
                <span className="text-[11px] font-semibold text-slate-400 block mb-1.5">
                  অথবা ১-ক্লিকে নমুনা বৈজ্ঞানিক ডকুমেন্ট ইনজেস্ট করুন:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <button
                    onClick={() =>
                      handleQuickLearnSample(
                        'হিউম্যান নিউরোবায়োলজি ও ব্রেন ফিজিক্স',
                        'মানব মস্তিষ্কে প্রায় ৮৬ বিলিয়ন নিউরন রয়েছে। বিশ্রামরত বিভব -৭০ মিলিভোল্ট (-70 mV)। সোডিয়াম-পটাশিয়াম পাম্প ৩টি সোডিয়াম বাইরে ও ২টি পটাশিয়াম ভেতরে নেয়। হিপোক্যাম্পাস স্বল্পমেয়াদী স্মৃতিকে দীর্ঘমেয়াদী স্মৃতিতে রূপান্তর করে।'
                      )
                    }
                    className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-left text-cyan-300 flex items-center justify-between cursor-pointer transition"
                  >
                    <span>🧠 নিউরোবায়োলজি.pdf</span>
                    <ArrowRight className="w-3 h-3 text-cyan-400" />
                  </button>

                  <button
                    onClick={() =>
                      handleQuickLearnSample(
                        'জ্যোতির্বিজ্ঞান ও মহাবিশ্ব',
                        'সূর্য সৌরজগতের মোট ভরের ৯৯.৮৬ শতাংশ। শূন্য মাধ্যমে আলোর বেগ প্রতি সেকেন্ডে প্রায় ২,৯৯,৭৯২ কিলোমিটার। কৃষ্ণগহ্বর বা ব্ল্যাক হোলের মহাকর্ষ থেকে আলোও বের হতে পারে না।'
                      )
                    }
                    className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-left text-amber-300 flex items-center justify-between cursor-pointer transition"
                  >
                    <span>🌌 জ্যোতির্বিজ্ঞান.pdf</span>
                    <ArrowRight className="w-3 h-3 text-amber-400" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* কুইক প্রম্পট চিপস */}
      <div className="py-2.5 overflow-x-auto flex gap-1.5 scrollbar-none min-w-0">
        {samplePrompts.map((prompt, idx) => (
          <button
            key={idx}
            onClick={() => sendMessage(prompt)}
            disabled={isProcessing}
            className="px-2.5 py-1 rounded-full bg-slate-950 hover:bg-slate-800 border border-slate-800 text-[11px] text-slate-300 hover:text-cyan-300 transition whitespace-nowrap cursor-pointer shrink-0 disabled:opacity-50"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* ইনপুট বার */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="flex gap-2 pt-2 border-t border-slate-800"
      >
        {/* ফাইল আপলোড বাটন */}
        <button
          type="button"
          onClick={() => setShowAttachModal(!showAttachModal)}
          className="p-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-cyan-400 hover:text-cyan-200 transition cursor-pointer flex items-center justify-center shrink-0"
          title="PDF বা টেক্সট ফাইল পাঠিয়ে মস্তিষ্ককে ট্রেন করুন"
        >
          <Paperclip className="w-4 h-4" />
        </button>

        <input
          type="text"
          value={inputMessage}
          onChange={(e) => setInputMessage(e.target.value)}
          placeholder="মস্তিষ্ককে একটি বার্তা পাঠান অথবা পেপারক্লিপ চিহ্নে ক্লিক করে PDF ইনজেস্ট করুন..."
          disabled={isProcessing}
          className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={isProcessing || !inputMessage.trim()}
          className="px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-medium text-xs sm:text-sm transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">পাঠান</span>
        </button>
      </form>
    </div>
  );
};
