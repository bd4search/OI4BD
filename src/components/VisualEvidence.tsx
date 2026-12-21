import React, { useEffect, useState } from 'react';
import type { VisualPage, VisualReport } from '../biophysics/LocalVisualInput';

export function VisualEvidence({ report }: { report: VisualReport }) {
  const [open, setOpen] = useState(false);
  const [pageNumber, setPageNumber] = useState(report.pages[0]?.page ?? 1);
  useEffect(() => { setPageNumber(report.pages[0]?.page ?? 1); }, [report]);
  const [page, setPage] = useState<VisualPage | null>(null);
  const [error, setError] = useState('');
  const [boxes, setBoxes] = useState(true);
  const base = `/api/brain/document-jobs/${encodeURIComponent(report.artifactId)}/pages/${pageNumber}`;
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController(); setPage(null); setError('');
    fetch(base, { credentials: 'same-origin', cache: 'no-store', signal: controller.signal })
      .then(async response => { if (!response.ok) throw new Error('পৃষ্ঠা পাওয়া যায়নি বা সেশন শেষ হয়েছে।'); return response.json(); })
      .then(setPage).catch(e => { if (!controller.signal.aborted) setError(String(e)); });
    return () => controller.abort();
  }, [open, base]);
  return <details className="mt-2 text-xs border border-slate-700 rounded-lg p-2" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary className="cursor-pointer text-cyan-300">মূল পৃষ্ঠা ও OCR মিলিয়ে দেখুন ({report.pages.length}/{report.pageCount} পৃষ্ঠা)</summary>
    {open && <div className="space-y-2 pt-2">
      <p>স্থানীয় OCR: {report.languageCodes.join(' + ')}। অক্ষর শনাক্ত করা মানেই অর্থ বোঝা নয়।</p>
      {!report.allPagesHaveAcceptedText && <p className="text-amber-300">কিছু পৃষ্ঠা/লাইনে নির্ভরযোগ্য লেখা পাওয়া যায়নি; অনিশ্চিত অংশ স্মৃতিতে নেওয়া হয়নি।</p>}
      <label>পৃষ্ঠা <select aria-label="উৎস পৃষ্ঠা" className="bg-slate-800" value={pageNumber} onChange={event => setPageNumber(Number(event.target.value))}>
        {report.pages.map(p => <option key={p.page} value={p.page}>{p.page} · {p.method} · OCR {p.confidence.toFixed(0)}</option>)}
      </select></label>
      <label className="block"><input type="checkbox" checked={boxes} onChange={event => setBoxes(event.target.checked)} /> শনাক্ত লেখার অঞ্চল দেখান</label>
      <div className="relative bg-white">
        <img src={base + '/image'} alt={`মূল নথির পৃষ্ঠা ${pageNumber}`} className="w-full h-auto" />
        {boxes && page && <svg viewBox={`0 0 ${page.width} ${page.height}`} className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
          {page.regions.map((region, i) => <rect key={i} x={region.bbox.x0} y={region.bbox.y0}
            width={Math.max(0, region.bbox.x1 - region.bbox.x0)} height={Math.max(0, region.bbox.y1 - region.bbox.y0)}
            fill="none" stroke={region.confidence < 60 ? '#e11d48' : '#0284c7'} strokeWidth="2" />)}
        </svg>}
      </div>
      {error && <p role="alert">{error}</p>}
      {page && <>
        <p>পদ্ধতি: {page.method} · OCR confidence: {page.confidence.toFixed(1)}/100 (সঠিকতার নিশ্চয়তা নয়)</p>
        <p>{page.accepted ? 'ফল থেকে তথ্য নির্বাচন করা হয়েছে।' : 'অনিশ্চিত ফল; স্মৃতিতে সত্য হিসেবে নেওয়া হয়নি।'}</p>
        <pre dir="auto" className="whitespace-pre-wrap max-h-48 overflow-y-auto bg-slate-950 p-2">{page.text || page.ocrText || 'পাঠযোগ্য লেখা পাওয়া যায়নি।'}</pre>
        <p className="text-amber-300">Diagram-এর অর্থ, হাতের লেখা ও জটিল table এখনো যাচাইকৃত নয়।</p>
      </>}
    </div>}
  </details>;
}
