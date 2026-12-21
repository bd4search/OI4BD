import fs from 'node:fs';
import path from 'node:path';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
export const fixtureText = {
  eng: ['GREEN LANTERNS SHINE AT NIGHT.', 'Cobalt lighthouse keeps all records.'],
  ben: ['বাংলা ভাষায় লেখা পড়ার পরীক্ষা।', 'আমরা বই পড়ে নতুন জ্ঞান শিখি।'],
  ara: ['اللغة العربية جميلة والقراءة مفيدة', 'هذا اختبار قراءة النص من صورة'],
  mixed: ['BURIED IMAGE CAPTION: SILVER MOON.'],
};
export function buildVisualFixture(directory) {
  fs.mkdirSync(directory, { recursive: true });
  const bengali = process.env.NW_TEST_BENGALI_FONT || 'C:/Windows/Fonts/Nirmala.ttc';
  const arabic = process.env.NW_TEST_ARABIC_FONT || 'C:/Windows/Fonts/arial.ttf';
  if (!GlobalFonts.registerFromPath(bengali, 'VisualBengali') || !GlobalFonts.registerFromPath(arabic, 'VisualArabic')) throw new Error('Install/provide Bengali and Arabic fixture fonts; do not test missing-glyph boxes.');
  const images = {};
  for (const [code, lines] of Object.entries(fixtureText)) {
    const canvas = createCanvas(1400, 300); const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'white'; ctx.fillRect(0, 0, 1400, 300); ctx.fillStyle = 'black';
    const family = code === 'ben' ? 'VisualBengali' : code === 'ara' ? 'VisualArabic' : 'Arial';
    let size = 54; ctx.font = `${size}px ${family}`;
    while (Math.max(...lines.map(line => ctx.measureText(line).width)) > 1300 && size > 28) ctx.font = `${--size}px ${family}`;
    if (code === 'ara') { ctx.direction = 'rtl'; ctx.textAlign = 'right'; }
    lines.forEach((line, i) => ctx.fillText(line, code === 'ara' ? 1360 : 40, 95 + i * 100));
    fs.writeFileSync(path.join(directory, code + '.png'), canvas.toBuffer('image/png'));
    images[code] = canvas.toBuffer('image/jpeg', 95);
  }
  const objects = [null, null, Buffer.from('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>')];
  const add = value => { objects.push(Buffer.isBuffer(value) ? value : Buffer.from(value)); return objects.length; };
  const pages = [];
  const inputs = [ { text: 'The northern tower keeps green lanterns safe for sailors.' }, { image: 'eng' },
    { image: 'ben' }, { image: 'ara' }, { text: 'Text layer title: Moon observation notes.', image: 'mixed' },
    { images: ['eng','ben','ara'] }, { diagram: true } ];
  for (const item of inputs) {
    let content = ''; let resource = ' /Font << /F1 3 0 R >>';
    if (item.text) content += `BT /F1 18 Tf 26 330 Td (${item.text}) Tj ET\n`;
    const imageCodes = item.images ?? (item.image ? [item.image] : []);
    const xObjects = [];
    for (const [index, code] of imageCodes.entries()) {
      const image = images[code];
      const imageId = add(Buffer.concat([Buffer.from(`<< /Type /XObject /Subtype /Image /Width 1400 /Height 300 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.length} >>\nstream\n`), image, Buffer.from('\nendstream')]));
      // Single image fixture uses Im0; mixed page has distinct image resources.
      xObjects.push(`/Im${index} ${imageId} 0 R`);
      content += `q 560 0 0 120 26 ${item.images ? 520 - index * 170 : 140} cm /Im${index} Do Q\n`;
    }
    if (xObjects.length) resource += ` /XObject << ${xObjects.join(' ')} >>`;
    if (item.diagram) content += 'q 0 0 1 RG 3 w 100 100 200 200 re S Q\n';
    const contentId = add(`<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}endstream`);
    pages.push(add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 ${item.images ? 700 : 400}] /Resources <<${resource} >> /Contents ${contentId} 0 R >>`));
  }
  objects[0] = Buffer.from('<< /Type /Catalog /Pages 2 0 R >>');
  objects[1] = Buffer.from(`<< /Type /Pages /Kids [${pages.map(id => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>`);
  const chunks = [Buffer.from('%PDF-1.4\n')]; const offsets = [0]; let bytes = chunks[0].length;
  objects.forEach((object, i) => { offsets.push(bytes); const chunk = Buffer.concat([Buffer.from(`${i + 1} 0 obj\n`), object, Buffer.from('\nendobj\n')]); chunks.push(chunk); bytes += chunk.length; });
  chunks.push(Buffer.from(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.slice(1).map(n => String(n).padStart(10, '0') + ' 00000 n ').join('\n')}\ntrailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${bytes}\n%%EOF\n`));
  const pdf = Buffer.concat(chunks); fs.writeFileSync(path.join(directory, 'multilingual-mixed.pdf'), pdf);
  return pdf;
}
