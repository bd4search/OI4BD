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
import { diagnosticErrorCategory } from '../utils/testDiagnostics';
import { learnDocumentRemotely, learnFileRemotely, resumeDocumentJob, watchDocumentJob, describeDocumentProgress } from '../utils/documentJobsClient';
import { VisualEvidence } from './VisualEvidence';
import type { VisualReport } from '../biophysics/LocalVisualInput';
import { chatModelAtp } from './ChatTelemetryBadges';
import {ChatAudioUpload} from './ChatAudioUpload';
import {ChatAudioTranscriptTeacher} from './ChatAudioTranscriptTeacher';
import {archiveRetryBinding,archiveRetryEligible,postArchiveChat,uncertainArchiveResponse,type ArchiveChatRetry} from '../utils/archiveChatRetry';

interface ChatMessage {
  archiveRetry?:ArchiveChatRetry;
  teachingObservationId?:string;
  audioId?:number;
  inquiryId?: string;
  sourceEvidence?: Array<{ title: string; artifactId: string; pages: number[] }>;
  visualInput?: VisualReport;
  id: string;
  sender: 'user' | 'brain' | 'system';
  text: string;
  tone?: string;
  telemetry?: BrainDialogueResponse['activatedBrainState'];
  modelAtp?: number | null;
  timestamp: string;
}

interface BrainDialogueProps {
  initialPrompt?: string;
  onOpenLearningHub?: () => void;
  canTrain?: boolean;
}

export const BrainDialogue: React.FC<BrainDialogueProps> = ({
  initialPrompt,
  onOpenLearningHub,
  canTrain = true,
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
  const [replyInquiry,setReplyInquiry]=useState<{id:string;question:string}|null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'brain',
      text: 'আসসালামু আলাইকুম। আমি Organic Brain, একটি পরীক্ষামূলক সফটওয়্যার মডেল। আপনি লিখে বা অডিও পাঠিয়ে শুরু করতে পারেন। বুঝতে না পারলে জানাব।',
      tone: 'শান্ত ও অনুসন্ধিৎসু',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const chatInFlight=useRef(false);
  const [showAttachModal, setShowAttachModal] = useState<boolean>(false);
  const [audioUpload,setAudioUpload]=useState<{file:File;id:number}|null>(null);
  const audioSelection=useRef(0);
  const [isIngestingFile, setIsIngestingFile] = useState<boolean>(false);
  const [ingestStatus, setIngestStatus] = useState<string>('');
  const [ocrCodes, setOcrCodes] = useState('eng+ben+ara');
  const [installedOcr, setInstalledOcr] = useState<string[]>([]);
  const [recoverableJobs, setRecoverableJobs] = useState<Array<{ id: string; title: string; error?: string }>>([]);

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active=true,busy=false;
    const seen=new Set<string>();
    const poll=async()=>{
      if(busy)return;busy=true;
      try{
        const response=await fetch('/api/brain/inquiries',{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(8000)});
        if(!response.ok)return;
        const data=await response.json();
        if(!active||!Array.isArray(data.questions))return;
        const fresh=data.questions.slice(0,64).filter((q:any)=>typeof q.id==='string'&&typeof q.question==='string'&&q.question.length<=800&&!seen.has(q.id)).slice(0,3);
        fresh.forEach((q:any)=>seen.add(q.id));
        if(fresh.length)devLogger.recordTestEvent({kind:'inquiry-ready',inquiry:{ready:data.questions.length,newlyDisplayed:fresh.length}});
        if(fresh.length)setMessages(previous=>[...previous,...fresh.map((q:any)=>({
          id:'inquiry-'+q.id,inquiryId:q.id,sender:'system' as const,
          text:q.question,
          timestamp:new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}),
        }))]);
      }catch{/* Keep local inquiry failure separate from chat success; no raw content logging. */}
      finally{busy=false;}
    };
    void poll();const timer=setInterval(()=>void poll(),30000);
    return()=>{active=false;clearInterval(timer);};
  },[]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isProcessing]);

  useEffect(() => {
    if (initialPrompt) {
      setInputMessage(initialPrompt);
    }
  }, [initialPrompt]);

  useEffect(() => {
    let mounted = true;
    fetch('/api/brain/visual-capabilities', { credentials: 'same-origin' }).then(r => r.ok ? r.json() : null)
      .then(data => { if (mounted) setInstalledOcr(data?.installedLanguageCodes ?? []); }).catch(() => {});
    fetch('/api/brain/document-jobs', { credentials: 'same-origin', cache: 'no-store' })
      .then(r => r.ok ? r.json() : null).then(async data => {
        if (mounted) setRecoverableJobs((data?.jobs ?? []).filter((job: { status: string }) => job.status === 'interrupted' || job.status === 'failed'));
        const active = data?.jobs?.find((job: { status: string }) => job.status === 'running');
        if (!active || !mounted) return;
        setShowAttachModal(true); setIsIngestingFile(true);
        try {
          const report = await watchDocumentJob(active.id, job => { if (mounted) setIngestStatus(describeDocumentProgress(job)); });
          if (mounted) setMessages(previous => [...previous, { id: `resumed-${Date.now()}`, sender: 'system',
            text: `আগের upload সংরক্ষিত হয়েছে: ${report.documentTitle} · ${report.newConceptsLearned} তথ্য।`, visualInput: report.visualInput, timestamp: new Date().toLocaleTimeString() }]);
        } catch (error) { if (mounted) setMessages(previous => [...previous, { id: `resume-error-${Date.now()}`, sender: 'system',
          text: String(error), timestamp: new Date().toLocaleTimeString() }]); }
        finally { if (mounted) { setIsIngestingFile(false); setShowAttachModal(false); } }
      }).catch(() => {});
    return () => { mounted = false; };
  }, []);

  const sendMessage = async (textToSend?: string,retry?:ArchiveChatRetry) => {
    const text = retry?.message??(textToSend || inputMessage).trim();
    if (!text || isProcessing||chatInFlight.current) return;
    chatInFlight.current=true;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    if(!retry){setMessages((prev) => [...prev, userMsg]);setInputMessage('');}
    setIsProcessing(true);

    const clientRequestId = retry?.operationId??globalThis.crypto?.randomUUID?.() ?? '00000000-0000-4000-8000-' + Math.floor(Math.random() * 2 ** 48).toString(16).padStart(12, '0');
    let archiveRequest=retry;
    const requestStartedAt = performance.now();
    let httpStatus = 0;
    let serverRequestId: string | null = null;
    devLogger.recordTestEvent({ kind: 'chat-start', clientRequestId, inputCharacters: text.length });
    devLogger.addLog('network', 'ServerAPI', 'POST /api/brain/chat শুরু (চ্যাটের লেখা report-এ বাদ)', { clientRequestId, inputCharacters: text.length });

    try {
      if(!archiveRequest&&archiveRetryEligible(text,!textToSend?replyInquiry?.id:undefined)){
        try{archiveRequest={operationId:clientRequestId,message:text,...await archiveRetryBinding()};}catch{/* No contract means no automatic or manual replay promise. */}
      }
      // ১. প্রথমে সার্ভার ব্যাকএন্ড API-এ পাঠানো
      const res = archiveRequest?await postArchiveChat(archiveRequest,!!retry):await fetch('/api/brain/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json','x-idempotency-key':clientRequestId },
        credentials: 'same-origin',
        cache: 'no-store',
        body: JSON.stringify({ message: text, ...(!textToSend&&replyInquiry?{inquiryId:replyInquiry.id}:{}) }),
      });
      httpStatus = res.status;
      serverRequestId = res.headers.get('X-OI-Request-ID');

      if (res.ok) {
        setReplyInquiry(null);
        const data = await res.json();
        const reply: BrainDialogueResponse = data.response;
        devLogger.addLog(
          'success',
          'ServerAPI',
          `POST /api/brain/chat সফল (HTTP 200)`,
          { httpStatus, serverRequestId, diagnosticsAvailable: !!data.response.testDiagnostics }
        );
        devLogger.recordTestEvent({ kind: 'chat-result', clientRequestId, serverRequestId, httpStatus,
          durationMs: performance.now() - requestStartedAt, trace: data.response.testDiagnostics });
        setMessages((prev) => [
          ...prev.filter(m=>m.archiveRetry?.operationId!==clientRequestId),
          {
            id: `brain-${Date.now()}`,
            sender: 'brain',
            text: reply.brainReply + (data.response.knowledgeRecall?.evidence?.length
              ? '\n\nস্মৃতির উৎস: ' + data.response.knowledgeRecall.evidence.map((e: { episodeId: string; revision: number }) => `${e.episodeId} (revision ${e.revision})`).join(', ')
              : ''),
            tone: reply.emotionalTone,
            telemetry: reply.activatedBrainState,
            modelAtp: chatModelAtp(data.response.testDiagnostics),
            sourceEvidence: data.response.biologicalRecall?.sourceEvidence ?? [],
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
      } else {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || `Server returned HTTP ${res.status}`);
      }
    } catch (err) {
      devLogger.recordTestEvent({ kind: 'chat-failed', clientRequestId, serverRequestId, httpStatus,
        durationMs: performance.now() - requestStartedAt, errorCategory: httpStatus === 401 ? 'authentication-required' : httpStatus === 403 ? 'forbidden' : diagnosticErrorCategory(err) });
      devLogger.addLog('warn','ClientUI','সার্ভার Organic Brain উত্তর দিতে পারেনি; অনিরাপদ লোকাল fallback বন্ধ রাখা হয়েছে।',{httpStatus,errorCategory:diagnosticErrorCategory(err)});
      const pending=archiveRequest&&(retry||uncertainArchiveResponse(httpStatus))?archiveRequest:undefined;
      setMessages((prev) => [...prev.filter(m=>m.id!==`uncertain-${clientRequestId}`),{id:`uncertain-${clientRequestId}`,sender:'brain',
        text:pending?'উত্তর নিশ্চিতভাবে পাইনি; স্মৃতি সংরক্ষিত হয়ে থাকতে পারে। একই account ও brain-এ একই অনুরোধ আবার চেষ্টা করতে পারেন। পৃষ্ঠা reload করলে এই retry রাখা হবে না।':'এই মুহূর্তে Brain-এর নিরাপদ সার্ভার সেশন থেকে উত্তর পাওয়া যাচ্ছে না। account/সংযোগ যাচাই করুন; অনুরোধ নিজে থেকে আবার পাঠাইনি।',
        archiveRetry:pending,timestamp:new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}]);
    } finally {
      chatInFlight.current=false;
      setIsProcessing(false);
    }
  };

  // সরাসরি চ্যাটে PDF/টেক্সট ফাইল লার্ন করানো
  const handleChatFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if(/\.(mp3|wav)$/iu.test(file.name)){
      const id=++audioSelection.current;
      setAudioUpload({file,id});setMessages(previous=>[...previous,{id:`audio-user-${id}`,audioId:id,sender:'user',text:`🎧 অডিও: ${file.name}`,timestamp:new Date().toLocaleTimeString()}]);
      setShowAttachModal(false);e.target.value='';return;
    }

    setIsIngestingFile(true);
    setIngestStatus(`"${file.name}" পার্স করা হচ্ছে...`);

    try {
      const title = file.name.replace(/\.[^/.]+$/, '');
      setIngestStatus('সার্ভারে upload পাঠানো হচ্ছে…');

      let report: DocumentLearningReport | null = null;
      try {
        report = await learnFileRemotely(file, job => setIngestStatus(describeDocumentProgress(job)),
          ocrCodes.split('+').map(code => code.trim()).filter(Boolean));
      } catch (error) {
        devLogger.addLog('error', 'DocumentJob', 'Document upload/processing failed', error);
        throw error;
      }

      if (!report) {
        throw new Error('Admin authorization or Brain server is required for document learning.');
      }

      const displayTitle = cleanDocumentTitle(title);

      // চ্যাটে সিস্টেম বার্তা প্রদর্শন
      const sysMsg: ChatMessage = {
        visualInput: report.visualInput,
        id: `sys-${Date.now()}`,
        sender: 'system',
        text: `📄 "${displayTitle}" থেকে ${report.newConceptsLearned}টি নির্বাচিত তথ্য ব্যক্তিগত স্মৃতিতে সংরক্ষিত হয়েছে। ${report.totalCharacters} অক্ষর টেক্সট পাওয়া গেছে। এটি পুরো বই বোঝা বা মানবসম শেখার প্রমাণ নয়।`,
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
        report = await learnDocumentRemotely({
            title: sampleTitle,
            text: sampleText,
            fileType: 'application/pdf',
          }, job => setIngestStatus(describeDocumentProgress(job)));
      } catch (error) {
        devLogger.addLog('error', 'DocumentJob', 'Sample learning failed', error);
        throw error;
      }

      if (!report) {
        throw new Error('Admin authorization or Brain server is required for document learning.');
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
    'আমার নাম কী বলো তো?',
    'কি শুনলে?',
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
              লিখুন অথবা 📎 দিয়ে লেখা, ছবি বা অডিও পাঠান।
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {canTrain && onOpenLearningHub && (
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
                <div className="min-w-0 flex-1"><span>{msg.text}</span>{msg.inquiryId&&<button type="button" disabled={isProcessing} onClick={()=>setReplyInquiry({id:msg.inquiryId!,question:msg.text})} className="block mt-2 underline text-cyan-300">এই প্রশ্নের উত্তর দেব</button>}{msg.visualInput && <VisualEvidence report={msg.visualInput} />}</div>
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
                {msg.archiveRetry&&<button type="button" disabled={isProcessing} onClick={()=>void sendMessage(undefined,msg.archiveRetry)}
                  className="text-xs underline text-cyan-300 disabled:opacity-50">একই অনুরোধ আবার চেষ্টা করুন</button>}
                {canTrain&&audioUpload&&msg.audioId===audioUpload.id&&<ChatAudioUpload key={audioUpload.id} file={audioUpload.file} onResult={report=>{
                  const r=report as {dialogue?:{schema?:string;textReply?:string;teachingObservationId?:string}};
                  const reply=r.dialogue?.schema==='oi.audio-dialogue.v1'&&typeof r.dialogue.textReply==='string'&&r.dialogue.textReply.length<=4000?r.dialogue.textReply:'অডিও বিশ্লেষণের ফল পাওয়া গেছে; কথার transcript বা অর্থ উদ্ধার নিশ্চিত হয়নি।';
                  setMessages(previous=>[...previous,{id:`audio-brain-${Date.now()}-${audioSelection.current}`,sender:'brain',text:reply,
                    teachingObservationId:typeof r.dialogue?.teachingObservationId==='string'?r.dialogue.teachingObservationId:undefined,timestamp:new Date().toLocaleTimeString()}]);
                }}/>}
                {canTrain&&msg.teachingObservationId&&<ChatAudioTranscriptTeacher observationId={msg.teachingObservationId} onConfirmed={text=>{
                  setMessages(previous=>[...previous,{id:`audio-teacher-${Date.now()}`,sender:'brain',text,timestamp:new Date().toLocaleTimeString()}]);
                }}/>}
                {msg.sourceEvidence?.map((source, i) => <p key={i} className="text-xs text-cyan-300">
                  উৎস (স্বয়ংক্রিয় পাঠ; যাচাই প্রয়োজন): {source.title} · {source.pages.slice(0, 4).map(number => <a className="underline mr-2" key={number}
                    href={`/api/brain/document-jobs/${encodeURIComponent(source.artifactId)}/pages/${number}/image`} target="_blank" rel="noopener noreferrer">পৃষ্ঠা {number}</a>)}
                </p>)}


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
            <span>সার্ভারে বার্তা প্রক্রিয়াকরণ হচ্ছে…</span>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* ফাইল অ্যাটাচমেন্ট মডাল / ড্রপডাউন */}
      {canTrain && showAttachModal && (
        <div className="absolute inset-x-4 bottom-24 bg-slate-950/95 border border-indigo-700/80 rounded-2xl p-4 shadow-2xl z-20 backdrop-blur space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <div className="flex items-center gap-2">
              <Upload className="w-4 h-4 text-cyan-400" />
              <h4 className="text-xs font-bold text-white">ফাইল পাঠান — লেখা, ছবি বা অডিও</h4>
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
              <p className="text-xs text-slate-400">একই বোতাম দিয়ে ফাইল বাছুন। ডকুমেন্ট সর্বোচ্চ 1 GiB; অডিও MP3/WAV সর্বোচ্চ 8 MiB, প্রথম ২০ সেকেন্ড পরীক্ষা হয়। Video/Office ও ফাইলের পূর্ণ অর্থ বোঝা সমর্থিত নয়।</p>
              {recoverableJobs.map(job => <button key={job.id} className="block text-xs text-amber-300" onClick={async () => {
                setIsIngestingFile(true);
                try {
                  const report = await resumeDocumentJob(job.id, progress => setIngestStatus(describeDocumentProgress(progress)));
                  setMessages(previous => [...previous, { id: `retry-${Date.now()}`, sender: 'system', text: `সংরক্ষণ সম্পন্ন: ${report.documentTitle} · ${report.newConceptsLearned} তথ্য।`, visualInput: report.visualInput, timestamp: new Date().toLocaleTimeString() }]);
                  setRecoverableJobs(previous => previous.filter(row => row.id !== job.id));
                } catch (error) { alert(String(error)); }
                finally { setIsIngestingFile(false); }
              }}>অসমাপ্ত কাজ আবার চালান: {job.title}</button>)}
              <details><summary className="text-xs text-slate-400 cursor-pointer">ডকুমেন্টের অতিরিক্ত সেটিংস (ঐচ্ছিক)</summary>
              <label className="block text-xs text-slate-300">OCR ভাষা (ঐচ্ছিক; ছবি/text আলাদা করে বাছতে হবে না)
                <input value={ocrCodes} onChange={event => setOcrCodes(event.target.value)} className="block w-full bg-slate-900 border border-slate-700 rounded p-2" aria-label="OCR ভাষার code" />
                <span>স্থানীয় model: {installedOcr.join(', ') || 'অবস্থা পাওয়া যায়নি'}। অতিরিক্ত ভাষার model আগে ইনস্টল করতে হবে।</span>
              </label>
              </details>
              {/* ডিভাইস থেকে আপলোড */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className="p-3 border border-dashed border-slate-700 hover:border-cyan-500 rounded-xl bg-slate-900/60 hover:bg-slate-900 text-center cursor-pointer transition"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.txt,.md,.json,.csv,.tsv,.log,.png,.jpg,.jpeg,.mp3,.wav,application/pdf,text/plain,image/png,image/jpeg,audio/mpeg,audio/wav"
                  onChange={handleChatFileUpload}
                  className="hidden"
                />
                <FileText className="w-5 h-5 mx-auto mb-1 text-cyan-400" />
                <p className="text-xs font-medium text-slate-200">
                  আপনার মোবাইল বা পিসি থেকে PDF, ছবি, টেক্সট বা অডিও নির্বাচন করুন
                </p>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  ফাইলের ধরন অনুযায়ী পরবর্তী ধাপ ও সীমা দেখাবে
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
      {replyInquiry&&<div className="text-xs text-cyan-200 p-2 border border-cyan-800 rounded-lg">উত্তর দিচ্ছেন: {replyInquiry.question}<button type="button" onClick={()=>setReplyInquiry(null)} className="ml-2 underline">বাতিল</button></div>}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="flex gap-2 pt-2 border-t border-slate-800"
      >
        {/* ফাইল আপলোড বাটন */}
        {canTrain && <button
          type="button"
          onClick={() => setShowAttachModal(!showAttachModal)}
          className="p-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-cyan-400 hover:text-cyan-200 transition cursor-pointer flex items-center justify-center shrink-0"
          title="ফাইল পাঠান — লেখা, ছবি বা অডিও"
        >
          <Paperclip className="w-4 h-4" />
        </button>}

        <input
          type="text"
          value={inputMessage}
          onChange={(e) => setInputMessage(e.target.value)}
          placeholder="বার্তা লিখুন অথবা 📎 দিয়ে অডিও পাঠান…"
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
