import type { DocumentLearningReport } from '../biophysics/DocumentLearningEngine';
import { devLogger } from './devLogger';
import { sha256 } from './sha256';

export interface DocumentProgress { id: string; status: string; stage: string; completed: number; total: number; persisted: boolean; error?: string; report?: DocumentLearningReport }
async function jsonRequest(url: string, body?: unknown) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20_000);
  try {
    const response = await fetch(url, { method: body === undefined ? 'GET' : 'POST',
      credentials: 'same-origin', cache: 'no-store', signal: controller.signal,
      ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }) });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
    return data;
  } finally { clearTimeout(timer); }
}
export function describeDocumentProgress(job: DocumentProgress) {
  if (job.stage === 'uploading') return `ফাইল আপলোড: ${(job.completed / 1024 ** 2).toFixed(1)} / ${(job.total / 1024 ** 2).toFixed(1)} MiB। ছোট অংশে পাঠানো হচ্ছে…`;
  if (job.stage === 'hashing') return `ফাইলের অংশ যাচাই: ${job.completed}/${job.total}। পুরো ফাইল RAM-এ নেওয়া হচ্ছে না।`;
  if (job.stage === 'staging-parts') return `${job.completed}টি অংশ প্রস্তুত। সব অংশ শেষে ব্যক্তিগত স্মৃতিতে সংরক্ষণ হবে…`;
  if (job.stage === 'extracting') return 'PDF খোলা হচ্ছে; প্রতিটি পৃষ্ঠা ছবি ও লেখা হিসেবে পড়া হবে…';
  if (job.stage === 'loading-local-ocr') return 'ল্যাপটপের স্থানীয় OCR model প্রস্তুত হচ্ছে…';
  if (job.stage === 'rendering-page') return `পৃষ্ঠার ছবি তৈরি হচ্ছে: ${job.completed + 1}/${job.total}`;
  if (job.stage === 'ocr-page') return `ছবি থেকে লেখা পড়া হচ্ছে: পৃষ্ঠা ${job.completed + 1}/${job.total}`;
  if (job.stage === 'reading-pages') return `পড়া পৃষ্ঠা: ${job.completed}/${job.total}। অনিশ্চিত লেখা আলাদা রাখা হচ্ছে।`;
  if (job.stage === 'encoding') return `টেক্সট অংশ প্রক্রিয়াকরণ: ${job.completed}/${job.total}। এরপর disk-এ সংরক্ষণ হবে।`;
  if (job.stage === 'persisting') return 'ফল তৈরি হয়েছে; ব্যক্তিগত স্মৃতি disk-এ সংরক্ষণ হচ্ছে…';
  if (job.status === 'completed') return 'ডকুমেন্টের নির্বাচিত তথ্য ব্যক্তিগত স্মৃতিতে সংরক্ষিত হয়েছে।';
  return 'ডকুমেন্ট worker প্রস্তুত হচ্ছে…';
}
export async function watchDocumentJob(id: string, onProgress: (job: DocumentProgress) => void): Promise<DocumentLearningReport> {
  const deadline = Date.now() + 24 * 3600_000;
  let last = '';
  while (Date.now() < deadline) {
    const { job } = await jsonRequest('/api/brain/document-jobs/' + encodeURIComponent(id));
    onProgress(job);
    const signature = `${job.status}:${job.stage}:${job.completed}:${job.total}`;
    if (signature !== last) {
      devLogger.addLog(job.status === 'failed' || job.status === 'interrupted' ? 'error' : 'info', 'DocumentJob', 'PDF job progress', job);
      last = signature;
    }
    if (job.status === 'failed' || job.status === 'interrupted') throw new Error(job.error || 'Document processing failed.');
    if (job.status === 'completed') {
      if (!job.persisted || !job.report) throw new Error('Server did not confirm durable document storage.');
      devLogger.addLog('success', 'DocumentJob', 'Document result persisted', { id, report: job.report });
      return job.report;
    }
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  throw new Error(`Progress monitoring timed out. Job ${id} may still be running; check saved documents before retrying.`);
}
export async function resumeDocumentJob(id: string, onProgress: (job: DocumentProgress) => void) {
  const { job } = await jsonRequest('/api/brain/document-jobs/' + encodeURIComponent(id) + '/resume', {});
  return watchDocumentJob(job.id, onProgress);
}
export async function learnFileRemotely(file: File, onProgress: (job: DocumentProgress) => void, ocrLanguageCodes?: string[]) {
  if (!/\.(pdf|png|jpe?g|txt|md|json|csv|tsv|log)$/i.test(file.name)) throw new Error('এই ফরম্যাট এখন সমর্থিত নয়। PDF, PNG/JPEG বা UTF-8 text ফাইল দিন; audio/video/Office অর্থ বোঝা এখনো যুক্ত হয়নি।');
  if (!file.size || file.size > 1024 ** 3) throw new Error('বর্তমানে সর্বোচ্চ 1 GiB upload। RAM, পৃষ্ঠা, disk ও OCR সীমা আলাদাভাবে প্রযোজ্য।');
  const chunkSize = 1024 ** 2, hashes: string[] = [];
  const progress = (stage: string, completed: number, total: number) => onProgress({ id: '', status: 'uploading', stage, completed, total, persisted: false });
  for (let start = 0; start < file.size; start += chunkSize) {
    hashes.push(sha256(new Uint8Array(await file.slice(start, start + chunkSize).arrayBuffer())));
    progress('hashing', hashes.length, Math.ceil(file.size / chunkSize));
    await new Promise(resolve => setTimeout(resolve, 0));
  }
  const fingerprint = sha256(new TextEncoder().encode(JSON.stringify({ name: file.name, size: file.size, hashes, ocrLanguageCodes })));
  const key = 'oi-upload-v1:' + fingerprint;
  let upload: any;
  let saved: string | null = null;
  try { saved = localStorage.getItem(key); } catch { /* Private browsers may disallow storage. */ }
  if (saved) {
    // Do not abandon a valid upload on transient failures: only 404 allows a new one.
    const response = await fetch('/api/brain/document-uploads/' + encodeURIComponent(saved), { credentials: 'same-origin', cache: 'no-store' });
    if (response.ok) upload = (await response.json()).upload;
    else if (response.status !== 404) throw new Error('Upload status unavailable; retry when server/login is restored.');
  }
  if (!upload) {
    upload = (await jsonRequest('/api/brain/document-uploads', { name: file.name, size: file.size })).upload;
    try { localStorage.setItem(key, upload.id); } catch { /* Upload still works; reselection resume unavailable. */ }
  }
  if (upload.name !== file.name || upload.size !== file.size) throw new Error('Saved upload does not match selected file.');
  devLogger.addLog('info', 'DocumentJob', 'Chunked upload accepted/resumed (contents omitted)', { id: upload.id, bytes: file.size, offset: upload.offset });
  while (upload.offset < file.size) {
    const offset = upload.offset, end = Math.min(file.size, offset + chunkSize);
    let sent = false;
    for (let retry = 0; retry < 3 && !sent; retry++) {
      const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 60_000);
      try {
        const response = await fetch('/api/brain/document-uploads/' + upload.id, { method: 'PUT', credentials: 'same-origin', signal: controller.signal,
          headers: { 'Content-Type': 'application/octet-stream', 'X-Upload-Offset': String(offset), 'X-Chunk-Sha256': hashes[Math.floor(offset / chunkSize)] }, body: file.slice(offset, end) });
        if (response.ok) { upload = (await response.json()).upload; sent = true; }
        else if ([401,403].includes(response.status)) throw new Error('Login expired; sign in and select the same file to resume.');
      } catch (error) { if (retry === 2) throw error; }
      finally { clearTimeout(timer); }
      if (!sent) {
        upload = (await jsonRequest('/api/brain/document-uploads/' + upload.id)).upload;
        if (upload.offset === end) sent = true;
        else if (upload.offset !== offset) throw new Error('Unexpected durable upload offset; refusing overlapping chunks.');
      }
    }
    if (!sent) throw new Error('Chunk upload failed; choose this same file again to resume without starting over.');
    progress('uploading', upload.offset, file.size);
  }
  const { job } = await jsonRequest('/api/brain/document-uploads/' + upload.id + '/finish', { ocrLanguageCodes });
  devLogger.addLog('info', 'DocumentJob', 'Disk upload finalized; processing checkpoint handle', { uploadId: upload.id, jobId: job.id });
  if (job.status === 'failed' || job.status === 'interrupted') return resumeDocumentJob(job.id, onProgress);
  return watchDocumentJob(job.id, onProgress);
}
export async function learnDocumentRemotely(input: { title: string; text: string; pdfBase64?: string | null; imageBase64?: string; fileType: string; ocrLanguageCodes?: string[] }, onProgress: (job: DocumentProgress) => void) {
  devLogger.addLog('network', 'DocumentJob', 'Submitting document (file contents omitted)', { title: input.title, fileType: input.fileType, characters: input.text.length });
  const data = await jsonRequest('/api/brain/learn-document', input);
  if (!data.job?.id) throw new Error('Server did not return a document job ID.');
  devLogger.addLog('info', 'DocumentJob', 'Document job accepted', { id: data.job.id });
  return watchDocumentJob(data.job.id, onProgress);
}
