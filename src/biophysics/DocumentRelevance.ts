/** Conservative lexical evidence gate; not semantic verification or OCR correctness. */
const stop = new Set(('what is are was how why the a an of to in on and please tell me you your my do does about ' +
  'ami amito apni apnake apnakei amar amake tumi tumar tomar ki keno kivabe bolen bolo den jobab shikhaitesi ' +
  'আমি আমার আমাকে আপনি আপনার আপনাকে তুমি তোমার কি কী কেন কিভাবে কীভাবে বলুন বলো দিন সম্পর্কে এবং একটি').split(/\s+/u));
export function documentQueryTerms(query: string): string[] {
  return [...new Set((query.normalize('NFKC').toLowerCase().match(/[\p{L}\p{M}\p{N}_-]+/gu) ?? [])
    .filter(word => !stop.has(word) && Array.from(word).length >= 2))];
}
export function documentEvidenceScore(query: string, snippet: string): number {
  const terms = documentQueryTerms(query);
  if (!terms.length || !snippet.trim()) return 0;
  const content = new Set(snippet.normalize('NFKC').toLowerCase().match(/[\p{L}\p{M}\p{N}_-]+/gu) ?? []);
  const matches = terms.filter(term => content.has(term));
  if (!matches.some(term => /\p{L}/u.test(term))) return 0;
  if (terms.length === 1 && Array.from(terms[0]).length < 4) return 0;
  return matches.length >= Math.min(2, terms.length) && matches.length / terms.length >= .5 ? matches.length : 0;
}
