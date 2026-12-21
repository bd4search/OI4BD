import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { PDFParse } from 'pdf-parse';
import { createWorker, PSM } from 'tesseract.js';

const ASSETS = process.env.NW_OCR_ASSETS_DIR || fileURLToPath(new URL('../../.ocr-assets', import.meta.url));
const sha = (bytes: Uint8Array | string) => crypto.createHash('sha256').update(bytes).digest('hex');
const normalized = (s: string) => s.normalize('NFC').replace(/\s+/gu, ' ').trim();
export const VISUAL_LIMITS = { pages: 2000, pagePixels: 10_000_000, totalPixels: 250_000_000,
  artifactBytes: 2 * 1024 ** 3, textCharacters: 2_000_000 };
export interface VisualPage {
  page: number; method: 'text-layer' | 'ocr' | 'hybrid' | 'unreadable';
  text: string; ocrText: string; textLayer: string; confidence: number;
  accepted: boolean; warnings: string[]; imageSha256: string; textSha256: string;
  width: number; height: number; scripts: string[];
  regions: Array<{ text: string; confidence: number; bbox: { x0: number; y0: number; x1: number; y1: number }; direction: string }>;
}
export interface VisualReport {
  sourceKind?: 'pdf' | 'image';
  version: 1; artifactId: string; sourceSha256: string; pageCount: number;
  languageCodes: string[]; modelRevision: string; warnings: string[];
  fullVisualUnderstanding: false; completeTextCoverage: false; allPagesHaveAcceptedText: boolean;
  pages: Array<Omit<VisualPage, 'text' | 'ocrText' | 'textLayer' | 'regions'>>;
}
function manifest() {
  const file = path.join(ASSETS, 'manifest.json');
  if (!fs.existsSync(file)) throw new Error('Local OCR assets missing. Run npm run ocr:install once; no automatic download is permitted.');
  if (fs.statSync(file).size > 1024 * 1024) throw new Error('Invalid OCR manifest size');
  const result = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (result.version !== 1 || !result.models || typeof result.revision !== 'string') throw new Error('Invalid OCR manifest');
  return result;
}
export function visualCapabilities() {
  try {
    const m = manifest();
    return { ready: true, installedLanguageCodes: Object.keys(m.models), catalogueCount: m.availableCodes?.length ?? 0,
      catalogueIsAccuracyClaim: false, modelRevision: m.revision, runtimeNetwork: false, limits: VISUAL_LIMITS,
      scope: 'local-rendering-and-text-recognition-not-general-visual-understanding' };
  } catch (e) { return { ready: false, installedLanguageCodes: [], runtimeNetwork: false, error: String(e), limits: VISUAL_LIMITS }; }
}
function verifyModels(requested?: string[]) {
  const m = manifest(); const codes = requested ?? ['eng', 'ben', 'ara'];
  if (!Array.isArray(codes) || !codes.length || codes.length > 8 || new Set(codes).size !== codes.length) throw new Error('Select 1–8 distinct installed OCR language codes.');
  for (const code of codes) {
    if (typeof code !== 'string' || !/^[a-z][a-z0-9_]{1,20}$/.test(code) || !Object.hasOwn(m.models, code)) throw new Error(`OCR language is not provisioned: ${code}`);
    const file = path.join(ASSETS, code + '.traineddata'); const expected = m.models[code];
    const size = fs.statSync(file).size;
    if (size > 40 * 1024 * 1024 || size !== expected.bytes || sha(fs.readFileSync(file)) !== expected.sha256) throw new Error(`OCR model integrity failed: ${code}`);
  }
  return { codes, revision: m.revision };
}
export function detectScripts(text: string) {
  return [['Bengali', /\p{Script=Bengali}/u], ['Arabic', /\p{Script=Arabic}/u], ['Latin', /\p{Script=Latin}/u],
    ['Devanagari', /\p{Script=Devanagari}/u], ['Han', /\p{Script=Han}/u], ['Cyrillic', /\p{Script=Cyrillic}/u]]
    .filter(([, expression]) => (expression as RegExp).test(text)).map(([name]) => name as string);
}
export function usableText(text: string) {
  return (text.match(/[\p{L}\p{N}]/gu)?.length ?? 0) >= 8 &&
    (text.match(/\uFFFD/gu)?.length ?? 0) / Math.max(text.length, 1) < 0.02 && !/(\p{L})\1{8,}/u.test(text);
}
// Preserve source text; never treat a low-confidence OCR guess as a learned fact.
export function combinePageText(textLayer: string, ocrText: string, confidence: number) {
  const warnings: string[] = [];
  const layerUsable = usableText(textLayer), ocrUsable = usableText(ocrText) && confidence >= 60;
  if (!ocrUsable) warnings.push('OCR unreadable/uncertain: its guesses were not learned.');
  if (layerUsable) {
    const known = normalized(textLayer).toLowerCase();
    const additions = ocrUsable ? ocrText.split('\n').map(line => line.trim()).filter(line => {
      if (!usableText(line)) return false;
      const n = normalized(line).toLowerCase();
      if (known.includes(n)) return false;
      const tokens = n.match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
      return tokens.filter(token => known.includes(token)).length / Math.max(1, tokens.length) < 0.8;
    }) : [];
    if (additions.length) warnings.push('Hybrid reading order is text-layer then novel OCR lines; layout meaning is not verified.');
    return { text: [textLayer, ...additions].join('\n\n').trim(), method: additions.length ? 'hybrid' as const : 'text-layer' as const, accepted: true, warnings };
  }
  return { text: ocrUsable ? ocrText.trim() : '', method: ocrUsable ? 'ocr' as const : 'unreadable' as const,
    accepted: ocrUsable, warnings };
}

type Region = VisualPage['regions'][number] & { languageCode: string };
function overlap(a: Region, b: Region) {
  const x = Math.max(0, Math.min(a.bbox.x1, b.bbox.x1) - Math.max(a.bbox.x0, b.bbox.x0));
  const y = Math.max(0, Math.min(a.bbox.y1, b.bbox.y1) - Math.max(a.bbox.y0, b.bbox.y0));
  const areaA = Math.max(1, (a.bbox.x1 - a.bbox.x0) * (a.bbox.y1 - a.bbox.y0));
  const areaB = Math.max(1, (b.bbox.x1 - b.bbox.x0) * (b.bbox.y1 - b.bbox.y0));
  return x * y / Math.min(areaA, areaB);
}
function regionScore(region: Region) {
  const expressions: Record<string, RegExp> = { eng: /\p{Script=Latin}/gu, ben: /\p{Script=Bengali}/gu, ara: /\p{Script=Arabic}/gu };
  const letters = region.text.match(/\p{L}/gu)?.length ?? 0;
  const expression = expressions[region.languageCode];
  const fraction = expression && letters ? (region.text.match(expression)?.length ?? 0) / letters : 1;
  return region.confidence + 10 * fraction - (fraction < 0.5 ? 20 : 0);
}
function selectRegions(regions: Region[]) {
  const groups: Region[][] = [];
  for (const region of regions.sort((a, b) => a.bbox.y0 - b.bbox.y0)) {
    const group = groups.find(g => g.some(other => overlap(region, other) > 0.5));
    if (group) group.push(region); else groups.push([region]);
  }
  const chosen = groups.map(group => group.sort((a, b) => regionScore(b) - regionScore(a))[0]);
  const rtl = chosen.filter(line => line.direction === 'rtl').length > chosen.length / 2;
  return chosen.sort((a, b) => Math.abs(a.bbox.y0 - b.bbox.y0) > 12 ? a.bbox.y0 - b.bbox.y0 : rtl ? b.bbox.x0 - a.bbox.x0 : a.bbox.x0 - b.bbox.x0);
}

export async function readVisualPdf(bytes: Buffer, artifactDirectory: string, requested: string[] | undefined,
  progress: (stage: string, completed: number, total: number) => void,
  originalImage?: { bytes: Buffer; extension: 'png' | 'jpg' },
  batch?: { first: number; count: number; sourcePath: string; sourceSha256: string }) {
  const { codes, revision } = verifyModels(requested);
  const sourceSha256 = batch?.sourceSha256 ?? sha(originalImage?.bytes ?? bytes);
  fs.mkdirSync(artifactDirectory, { recursive: true });
  let written = fs.readdirSync(artifactDirectory, { withFileTypes: true }).reduce((sum, entry) => {
    if (!entry.isFile() || entry.isSymbolicLink()) throw new Error('Unexpected visual artifact entry');
    return sum + fs.statSync(path.join(artifactDirectory, entry.name)).size;
  }, 0);
  const save = (name: string, data: Uint8Array | string) => {
    const target = path.join(artifactDirectory, name);
    const previous = fs.existsSync(target) ? fs.statSync(target).size : 0;
    written += (typeof data === 'string' ? Buffer.byteLength(data) : data.byteLength) - previous;
    if (written > VISUAL_LIMITS.artifactBytes) throw new Error('Visual source storage budget exceeded; split the document.');
    fs.writeFileSync(target + '.tmp', data, { mode: 0o600, flush: true });
    fs.renameSync(target + '.tmp', target);
  };
  if (originalImage) save('source-image.' + originalImage.extension, originalImage.bytes);
  // Large originals already live in the authenticated upload store, never copied through HTTP/IPC as base64.
  if (!batch) save('source.pdf', bytes);
  const cacheIdentity = JSON.stringify({ sourceSha256, codes, revision, pipeline: 2 });
  const identityFile = path.join(artifactDirectory, 'checkpoint-identity.json');
  if (batch && fs.existsSync(identityFile) && fs.readFileSync(identityFile, 'utf8') !== cacheIdentity) throw new Error('Source/model checkpoint mismatch; refusing stale page reuse.');
  if (batch) save('checkpoint-identity.json', cacheIdentity);
  const parser = new PDFParse({ data: bytes });
  let ocr: Awaited<ReturnType<typeof createWorker>> | undefined;
  const pages: VisualPage[] = [];
  let pixels = 0, characters = 0;
  try {
    const info = await parser.getInfo({ parsePageInfo: true });
    if (!info.total || info.total > VISUAL_LIMITS.pages) throw new Error(`PDF must contain 1–${VISUAL_LIMITS.pages} pages; split longer books.`);
    progress('loading-local-ocr', 0, info.total);
    ocr = await createWorker(codes, 1, { langPath: ASSETS, gzip: false, cacheMethod: 'none',
      workerPath: fileURLToPath(new URL('./localOcrWorker.cjs', import.meta.url)), errorHandler: () => {} });
    await ocr.setParameters({ tessedit_pageseg_mode: PSM.AUTO, preserve_interword_spaces: '1', user_defined_dpi: '220' });
    for (let number = batch?.first ?? 1; number <= Math.min(info.total, batch ? batch.first + batch.count - 1 : info.total); number++) {
      const checkpoint = path.join(artifactDirectory, `page-${number}.json`);
      if (batch && fs.existsSync(checkpoint)) {
        const page = JSON.parse(fs.readFileSync(checkpoint, 'utf8')) as VisualPage;
        if (page.page !== number || sha(page.text) !== page.textSha256 || sha(fs.readFileSync(path.join(artifactDirectory, `page-${number}.png`))) !== page.imageSha256) throw new Error('Page checkpoint integrity failure; original is retained for inspection.');
        pages.push(page); progress('reading-pages', number, info.total); continue;
      }
      progress('rendering-page', number - 1, info.total);
      const geometry = info.pages.find(page => page.pageNumber === number);
      if (!geometry || !Number.isFinite(geometry.width) || !Number.isFinite(geometry.height) || geometry.width <= 0 || geometry.height <= 0) throw new Error('Invalid page geometry');
      const scale = Math.min(1800 / geometry.width, 2600 / geometry.height, Math.sqrt(VISUAL_LIMITS.pagePixels / (geometry.width * geometry.height)));
      const estimate = Math.ceil(geometry.width * scale) * Math.ceil(geometry.height * scale);
      pixels += estimate;
      if (pixels > VISUAL_LIMITS.totalPixels) throw new Error('Visual pixel budget exceeded; split the document.');
      const result = await parser.getScreenshot({ partial: [number], scale, imageBuffer: true, imageDataUrl: false });
      const image = result.pages[0]; if (!image?.data?.length || image.width * image.height > VISUAL_LIMITS.pagePixels) throw new Error('Page rendering failed or exceeded its pixel budget');
      save(`page-${number}.png`, image.data);
      const layer = (await parser.getText({ partial: [number], pageJoiner: '' })).pages[0]?.text ?? '';
      progress('ocr-page', number - 1, info.total);
      // Separate passes avoid an Arabic glyph being selected as a Bengali/Latin glyph.
      // Select per overlapping line, not a whole-page winner that would drop mixed-language content.
      const candidates: Region[] = [];
      for (const code of codes) {
        await ocr.reinitialize(code, 1);
        // Automatic layout can miss a sparse Arabic line; compare a second block pass.
        for (const mode of [PSM.AUTO, PSM.SINGLE_BLOCK]) {
        await ocr.setParameters({ tessedit_pageseg_mode: mode, preserve_interword_spaces: '1', user_defined_dpi: '220' });
        const { data } = await ocr.recognize(Buffer.from(image.data), {}, { text: true, blocks: true });
        for (const block of data.blocks ?? []) for (const paragraph of block.paragraphs ?? []) for (const line of paragraph.lines ?? []) {
          if (candidates.length < 6000) candidates.push({ text: line.text.slice(0, 4000), confidence: line.confidence,
            bbox: line.bbox, direction: (line.text.match(/\p{Script=Arabic}/gu)?.length ?? 0) > (line.text.match(/\p{Script=Latin}|\p{Script=Bengali}/gu)?.length ?? 0) ? 'rtl' : paragraph.is_ltr === false ? 'rtl' : 'ltr', languageCode: code });
        }
        }
      }
      // Revisit uncertain regions with focused single-line attention, using the original pixels.
      const uncertain = selectRegions([...candidates]).filter(line => line.confidence < 80).slice(0, 8);
      for (const region of uncertain) {
        const left = Math.max(0, region.bbox.x0 - 12), top = Math.max(0, region.bbox.y0 - 12);
        const rectangle = { left, top, width: Math.min(image.width - left, region.bbox.x1 - left + 12),
          height: Math.min(image.height - top, region.bbox.y1 - top + 12) };
        for (const code of codes) {
          await ocr.reinitialize(code, 1); await ocr.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_LINE });
          const { data } = await ocr.recognize(Buffer.from(image.data), { rectangle }, { text: true });
          if (data.text.trim()) candidates.push({ text: data.text, confidence: data.confidence, bbox: region.bbox,
            direction: code === 'ara' ? 'rtl' : 'ltr', languageCode: code });
        }
      }
      const regions = selectRegions(candidates).slice(0, 2000);
      const confident = regions.filter(line => line.confidence >= 60);
      const safeOcr = confident.map(line => line.text.trim()).join('\n');
      const rawOcr = regions.map(line => line.text.trim()).join('\n');
      const confidence = regions.length ? regions.reduce((sum, line) => sum + line.confidence, 0) / regions.length : 0;
      const safeConfidence = confident.length ? confident.reduce((sum, line) => sum + line.confidence, 0) / confident.length : 0;
      const resolved = combinePageText(layer, safeOcr, safeConfidence);
      if (confident.length !== regions.length) resolved.warnings.push('Some uncertain OCR lines were excluded from learning.');
      characters += resolved.text.length;
      if (characters > VISUAL_LIMITS.textCharacters) throw new Error('Extracted text budget exceeded; split the document.');
      const page: VisualPage = { page: number, ...resolved, ocrText: rawOcr, textLayer: layer,
        confidence: Number.isFinite(confidence) ? confidence : 0, warnings: [...resolved.warnings,
          'OCR confidence is not proof of correctness. Pictures, charts and handwriting are not semantically verified.'],
        imageSha256: sha(image.data), textSha256: sha(resolved.text), width: image.width, height: image.height,
        scripts: detectScripts(resolved.text), regions };
      save(`page-${number}.json`, JSON.stringify(page)); pages.push(page);
      progress('reading-pages', number, info.total);
    }
    const report: VisualReport = { version: 1, artifactId: path.basename(artifactDirectory),
      sourceKind: originalImage ? 'image' : 'pdf', sourceSha256,
      pageCount: info.total, languageCodes: codes, modelRevision: revision, fullVisualUnderstanding: false,
      completeTextCoverage: false,
      allPagesHaveAcceptedText: pages.every(page => page.accepted && !page.warnings.some(warning => /uncertain/i.test(warning))), warnings: [
        'Every page was rendered and OCR attempted; this is NOT proof all text was recognized.',
        'Supported model catalogue is not an all-languages accuracy guarantee. No translation or general diagram understanding is provided.'
      ], pages: pages.map(({ text: _text, ocrText: _ocr, textLayer: _layer, regions: _regions, ...page }) => page) };
    save('manifest.json', JSON.stringify(report));
    return { text: pages.filter(page => page.accepted).map(page => page.text).join('\n\n'), pages, report };
  } finally { await ocr?.terminate(); await parser.destroy(); }
}

export function safeImageDimensions(bytes: Buffer): { width: number; height: number; extension: 'png' | 'jpg' } {
  let width = 0, height = 0, extension: 'png' | 'jpg';
  if (bytes.length >= 24 && bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) {
    width = bytes.readUInt32BE(16); height = bytes.readUInt32BE(20); extension = 'png';
  } else if (bytes[0] === 255 && bytes[1] === 216) {
    extension = 'jpg'; let offset = 2;
    while (offset + 4 <= bytes.length) {
      if (bytes[offset++] !== 255) continue;
      while (bytes[offset] === 255) offset++;
      const marker = bytes[offset++];
      if (marker === 217 || marker === 218) break;
      if (marker === 216 || marker === 1 || marker >= 208 && marker <= 215) continue;
      if (offset + 2 > bytes.length) break;
      const length = bytes.readUInt16BE(offset);
      if (length < 2 || offset + length > bytes.length) break;
      if ([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker) && length >= 7) {
        height = bytes.readUInt16BE(offset + 3); width = bytes.readUInt16BE(offset + 5); break;
      }
      offset += length;
    }
  } else throw new Error('Only PNG and JPEG direct-image input is supported.');
  if (!width || !height || width > 20_000 || height > 20_000 || width * height > VISUAL_LIMITS.pagePixels) throw new Error('Image geometry exceeds safe decoding limits.');
  return { width, height, extension };
}
export async function readVisualImage(bytes: Buffer, artifactDirectory: string, requested: string[] | undefined,
  progress: (stage: string, completed: number, total: number) => void) {
  const dimensions = safeImageDimensions(bytes);
  const { createCanvas, loadImage } = await import('@napi-rs/canvas');
  const image = await loadImage(bytes);
  const canvas = createCanvas(image.width, image.height); const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'white'; ctx.fillRect(0, 0, image.width, image.height); ctx.drawImage(image, 0, 0);
  const jpeg = canvas.toBuffer('image/jpeg', 98);
  const stream = `q ${image.width} 0 0 ${image.height} 0 0 cm /Im0 Do Q\n`;
  const objects = [ Buffer.from('<< /Type /Catalog /Pages 2 0 R >>'), Buffer.from('<< /Type /Pages /Kids [3 0 R] /Count 1 >>'),
    Buffer.from(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${image.width} ${image.height}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`),
    Buffer.concat([Buffer.from(`<< /Type /XObject /Subtype /Image /Width ${image.width} /Height ${image.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`), jpeg, Buffer.from('\nendstream')]),
    Buffer.from(`<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}endstream`) ];
  const chunks = [Buffer.from('%PDF-1.4\n')]; let size = chunks[0].length; const offsets = [0];
  objects.forEach((object, i) => { offsets.push(size); const part = Buffer.concat([Buffer.from(`${i + 1} 0 obj\n`), object, Buffer.from('\nendobj\n')]); chunks.push(part); size += part.length; });
  chunks.push(Buffer.from(`xref\n0 6\n0000000000 65535 f \n${offsets.slice(1).map(n => String(n).padStart(10,'0') + ' 00000 n ').join('\n')}\ntrailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${size}\n%%EOF\n`));
  return readVisualPdf(Buffer.concat(chunks), artifactDirectory, requested, progress, { bytes, extension: dimensions.extension });
}
