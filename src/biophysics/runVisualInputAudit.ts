import fs from 'node:fs';
import { readVisualPdf } from './LocalVisualInput';
const [source, destination] = process.argv.slice(2);
if (!source || !destination) throw new Error('Usage: runVisualInputAudit.ts <local PDF> <private artifact directory>');
const result = await readVisualPdf(fs.readFileSync(source), destination, undefined,
  (stage, completed, total) => console.log(stage, completed, total));
console.log(JSON.stringify(result.pages.map(page => ({ page: page.page, method: page.method,
  confidence: page.confidence, text: page.ocrText, regions: page.regions })), null, 2));
