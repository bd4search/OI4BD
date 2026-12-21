import { createWorker, PSM } from 'tesseract.js';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = fileURLToPath(new URL('../', import.meta.url));
const worker = await createWorker(['eng','ben','ara'], 1, { langPath: path.join(root, '.ocr-assets'), gzip: false, cacheMethod: 'none',
  workerPath: path.join(root, 'src/biophysics/localOcrWorker.cjs'), errorHandler: () => {} });
try {
  for (const code of ['ara','ben','eng']) {
    await worker.reinitialize(code, 1);
    for (const mode of [PSM.AUTO, PSM.SINGLE_BLOCK]) {
      await worker.setParameters({ tessedit_pageseg_mode: mode });
      const {data} = await worker.recognize(process.argv[2], {}, {text:true,blocks:true});
      console.log(JSON.stringify({code,mode,confidence:data.confidence,text:data.text,lines:data.blocks?.flatMap(b=>b.paragraphs.flatMap(p=>p.lines.map(l=>({text:l.text,confidence:l.confidence}))))}));
    }
  }
} finally { await worker.terminate(); }
