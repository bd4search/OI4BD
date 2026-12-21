/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * ভ্যালিডেশন কনসোল (Live Verification & Test Suite Console)
 * সেলুলার মেমব্রেন, আয়ন ফিজিক্স, সিন্যাপ্স, গ্লিয়া, STDP ও হিপোক্যাম্পাসের লাইভ টেস্ট ও বৈজ্ঞানিক প্রুফ।
 */

import React, { useState } from 'react';
import { CheckCircle2, XCircle, PlayCircle, ShieldCheck, ChevronDown, ChevronUp, Filter, Sparkles, RefreshCw } from 'lucide-react';
import { runMembraneVerificationSuite, type VerificationResult } from '../biophysics/tests/verification';
import { devLogger } from '../utils/devLogger';

export const VerificationConsole: React.FC = () => {
  const [results, setResults] = useState<VerificationResult[]>(() => runMembraneVerificationSuite());
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [actionToast, setActionToast] = useState<string | null>(null);

  const handleRunTests = () => {
    setIsRunning(true);
    setActionToast('বায়োফিজিক্স ভ্যালিডেশন টেস্ট স্যুট চলমান (মডিউল ১-১২)...');

    setTimeout(() => {
      const updated = runMembraneVerificationSuite();
      setResults(updated);
      setIsRunning(false);

      const passed = updated.filter((r) => r.passed).length;
      setActionToast(`${passed === updated.length ? '✓' : '⚠'} পরীক্ষা সম্পন্ন: ${passed}/${updated.length} পাস, ${updated.length - passed} ব্যর্থ। এটি পূর্ণ biological validation নয়।`);

      devLogger.addLog(
        'cellular',
        'VerificationSuite',
        `বায়োফিজিক্স স্যুট: ${passed}/${updated.length} পাস, ${updated.length - passed} ব্যর্থ। ফল শুধু চালানো checks-এর জন্য; সম্পূর্ণ মস্তিষ্ক যাচাই নয়।`,
        {
          axonProfile: 'cortical-geometry-hh-hybrid-v1',
          biologicalValidationPassed: false,
          total: updated.length,
          passed,
          failed: updated.length - passed,
        }
      );

      setTimeout(() => setActionToast(null), 4000);
    }, 450);
  };

  const categories = ['All', ...Array.from(new Set(results.map((r) => r.category)))];
  const filteredResults = selectedCategory === 'All' ? results : results.filter((r) => r.category === selectedCategory);

  const allPassed = results.every((r) => r.passed);
  const passedCount = results.filter((r) => r.passed).length;

  return (
    <div className="bg-slate-900/90 rounded-2xl p-4 sm:p-5 border border-slate-800 text-slate-200 shadow-xl space-y-4 w-full min-w-0 overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-cyan-950 border border-cyan-700/60 flex items-center justify-center text-cyan-400 shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">
              সীমিত বায়োফিজিক্স মডেল পরীক্ষাস্যুট (Modules 1 - 12)
            </h3>
            <p className="text-[11px] text-slate-400">
              সীমিত software/model checks; পূর্ণ biological validation বা মানব মস্তিষ্কের প্রমাণ নয়
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`text-xs font-mono px-2.5 py-1 rounded-lg border font-semibold ${
              allPassed
                ? 'bg-emerald-950/60 text-emerald-300 border-emerald-800/40'
                : 'bg-rose-950/60 text-rose-300 border-rose-800/40'
            }`}
          >
            {passedCount}/{results.length} টেস্ট উত্তীর্ণ
          </span>
          <button
            onClick={handleRunTests}
            disabled={isRunning}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-white text-xs font-semibold transition cursor-pointer ${
              isRunning ? 'bg-cyan-800 opacity-60 cursor-not-allowed' : 'bg-cyan-600 hover:bg-cyan-500'
            }`}
          >
            {isRunning ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <PlayCircle className="w-3.5 h-3.5" />
            )}
            {isRunning ? 'টেস্ট চলছে...' : 'পুনরায় চালান'}
          </button>
        </div>
      </div>

      {/* লাইভ টোস্ট অ্যালার্ট */}
      {actionToast && (
        <div className="flex items-center gap-2 p-2.5 rounded-lg bg-cyan-950/80 border border-cyan-700/60 text-cyan-200 text-xs font-medium animate-pulse">
          <Sparkles className="w-4 h-4 text-cyan-400 shrink-0" />
          <span>{actionToast}</span>
        </div>
      )}

      {/* ক্যাটাগরি ফিল্টার চিপস */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
        <span className="text-[11px] text-slate-400 flex items-center gap-1 shrink-0 mr-1">
          <Filter className="w-3 h-3 text-cyan-400" /> ফিল্টার:
        </span>
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition cursor-pointer shrink-0 ${
              selectedCategory === cat
                ? 'bg-cyan-600 text-white font-semibold shadow-sm'
                : 'bg-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-700'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* টেস্ট রেজাল্ট তালিকা */}
      <div className="space-y-2 max-h-[480px] overflow-y-auto pr-1">
        {filteredResults.map((res, idx) => (
          <div
            key={idx}
            className="p-3 bg-slate-950/80 rounded-xl border border-slate-800/80 text-xs transition hover:border-slate-700"
          >
            <div
              className="flex items-center justify-between cursor-pointer"
              onClick={() => setExpandedIndex(expandedIndex === idx ? null : idx)}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {res.passed ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-white truncate">{res.testName}</span>
                    <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-800 text-slate-400">
                      {res.category}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">{res.details}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 ml-2">
                <span
                  className={`font-mono font-bold text-xs ${
                    res.passed ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {res.passed ? 'PASSED' : 'FAILED'}
                </span>
                {expandedIndex === idx ? (
                  <ChevronUp className="w-4 h-4 text-slate-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                )}
              </div>
            </div>

            {/* বিস্তারিত মেট্রিক্স ভিউ */}
            {expandedIndex === idx && (
              <div className="mt-3 pt-2.5 border-t border-slate-800/80 space-y-2">
                <div className="text-[11px] font-mono bg-slate-900 p-2.5 rounded-lg border border-slate-800 text-slate-300 space-y-1">
                  <div><span className="text-slate-400">প্রত্যাশিত মান:</span> <span className="text-cyan-300 font-bold">{res.expected}</span></div>
                  <div><span className="text-slate-400">প্রাপ্ত বায়োফিজিক্যাল আউটপুট:</span> <span className="text-emerald-400 font-bold">{res.actual}</span></div>
                  <div><span className="text-slate-400">বিশ্লেষণ বিবরণ:</span> <span className="text-slate-300">{res.details}</span></div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
