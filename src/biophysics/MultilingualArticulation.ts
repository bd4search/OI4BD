/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module: MultilingualArticulationPathway — ব্রোকা বহুভাষিক অর্থোগ্রাফিক ট্রান্সলেশন পাথওয়ে
 * 
 * বায়োলজিক্যাল মেকানিজম (Brodmann Areas 44/45 & Arcuate Fasciculus):
 *   ১. ইউনিভার্সাল কনসেপ্ট ইনভেরিয়েন্স (Universal Concept Invariance):
 *      - কেন্দ্রীয় হিপোক্যাম্পাসে সংরক্ষিত মূল ভাব বা নামকে বিভিন্ন বৈশ্বিক লিপিতে 
 *        (আরবি, বাংলা, ইংরেজি, উর্দু, হিন্দি, ফারসি, তুর্কি, রাশিয়ান ইত্যাদি) রূপান্তর।
 *   ২. ফোনেটিক-টু-অর্থোগ্রাফিক ম্যাপিং (Phoneme-to-Script Transduction):
 *      - ঐতিহাসিক ও আধ্যাত্মিক নামের সুনির্দিষ্ট ক্যালিগ্রাফিক রূপ।
 *      - সাধারণ যেকোনো নাম বা শব্দের স্বয়ংক্রিয় ধ্বনিতাত্ত্বিক প্রতিবর্ণীকরণ (Transliteration Matrix)।
 */

export interface MultilingualEntry {
  language: string;
  nativeScript: string;
  pronunciationIpa?: string;
  notes?: string;
}

export class MultilingualArticulationPathway {
  // ১. সুপরিচিত ঐতিহাসিক, বৈজ্ঞানিক ও আধ্যাত্মিক নামের সুনির্দিষ্ট বহুভাষিক কোষ
  private static readonly KNOWN_LEXICON: Record<string, Record<string, string>> = {
    'abu hurayra': {
      'العربية (Arabic)': 'أَبُو هُرَيْرَة (رضي الله عنه)',
      'বাংলা (Bangla)': 'আবু হুরায়রা (রা.)',
      'English': 'Abu Hurayra / Abu Hurairah',
      'اردو (Urdu)': 'ابو ہریرہ رضی اللہ عنہ',
      'हिन्दी (Hindi)': 'अबू हुरैरा (रज़ि.)',
      'Türkçe (Turkish)': 'Ebu Hureyre (r.a.)',
      'فارسی (Persian)': 'ابو هریره',
      'Русский (Russian)': 'Абу Хурайра (да будет доволен им Аллах)',
      '中文 (Chinese)': '阿布·胡莱拉 (Abu Huleila)',
      'Español (Spanish)': 'Abu Huraira',
    },
    'abu hurairah': {
      'العربية (Arabic)': 'أَبُو هُرَيْرَة (رضي الله عنه)',
      'বাংলা (Bangla)': 'আবু হুরায়রা (রা.)',
      'English': 'Abu Hurairah',
      'اردو (Urdu)': 'ابو ہریرہ',
      'हिन्दी (Hindi)': 'अबू हुरैरा',
      'Türkçe (Turkish)': 'Ebu Hureyre',
      'فارسی (Persian)': 'ابو هریره',
      'Русский (Russian)': 'Абу Хурайра',
    },
    'ibn sina': {
      'العربية (Arabic)': 'ابْنُ سِينَا (أبو علي الحسين بن عبد الله)',
      'বাংলা (Bangla)': 'ইবনে সিনা (অ্যাভিসেনা)',
      'English': 'Ibn Sina (Avicenna)',
      'فارسی (Persian)': 'ابن سینا',
      'اردو (Urdu)': 'ابن سینا',
      'Türkçe (Turkish)': 'İbn-i Sînâ',
      'Latin': 'Avicenna',
    },
    'allah': {
      'العربية (Arabic)': 'اللّٰه (جَلَّ جَلَالُهُ)',
      'বাংলা (Bangla)': 'আল্লাহ (মহিমান্বিত সৃষ্টিকর্তা)',
      'English': 'Allah (The Almighty God)',
      'اردو (Urdu)': 'اللہ تعالیٰ',
      'Türkçe (Turkish)': 'Allah (c.c.)',
      'فارسی (Persian)': 'خداوند / الله',
      'हिन्दी (Hindi)': 'अल्लाह',
    },
    'salam': {
      'العربية (Arabic)': 'السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللهِ وَبَرَكَاتُهُ',
      'বাংলা (Bangla)': 'আসসালামু আলাইকুম ওয়া রাহমাতুল্লাহ',
      'English': 'Peace be upon you (As-salamu alaykum)',
      'اردو (Urdu)': 'السلام علیکم ورحمۃ اللہ',
      'Türkçe (Turkish)': 'Selamun Aleyküm',
      'हिन्दी (Hindi)': 'सलाम अलैकुम',
    },
  };

  /**
   * সাধারণ ল্যাটিন ধ্বনি থেকে আরবি অর্থোগ্রাফিক ফোনেটিক রূপান্তর
   */
  private static transliterateToPhoneticArabic(name: string): string {
    const map: Record<string, string> = {
      sh: 'ش', th: 'ث', kh: 'خ', gh: 'غ', dh: 'ذ', ch: 'تش', ph: 'ف',
      a: 'ا', b: 'ب', c: 'ك', d: 'د', e: 'ي', f: 'ف', g: 'ج', h: 'ه',
      i: 'ي', j: 'ج', k: 'ك', l: 'ل', m: 'م', n: 'ن', o: 'و', p: 'ب',
      q: 'ق', r: 'ر', s: 'س', t: 'ت', u: 'و', v: 'ف', w: 'و', x: 'كس',
      y: 'ي', z: 'ز',
    };

    let result = '';
    const clean = name.toLowerCase().replace(/[^a-z\s]/g, '');
    let i = 0;
    while (i < clean.length) {
      if (clean[i] === ' ') {
        result += ' ';
        i++;
        continue;
      }
      const pair = clean.substr(i, 2);
      if (map[pair]) {
        result += map[pair];
        i += 2;
      } else if (map[clean[i]]) {
        result += map[clean[i]];
        i++;
      } else {
        i++;
      }
    }
    return result || name;
  }

  /**
   * সাধারণ ল্যাটিন ধ্বনি থেকে দেবনাগরী (হিন্দি) ফোনেটিক রূপান্তর
   */
  private static transliterateToPhoneticHindi(name: string): string {
    const map: Record<string, string> = {
      sh: 'श', th: 'थ', kh: 'ख', gh: 'घ', dh: 'ध', ch: 'च', ph: 'फ',
      a: 'अ', b: 'ब', c: 'क', d: 'द', e: 'ए', f: 'फ़', g: 'ग', h: 'ह',
      i: 'इ', j: 'ज', k: 'क', l: 'ल', m: 'म', n: 'न', o: 'ओ', p: 'प',
      r: 'र', s: 'स', t: 'त', u: 'उ', v: 'व', w: 'व', y: 'य', z: 'ज़',
    };

    let result = '';
    const clean = name.toLowerCase().replace(/[^a-z\s]/g, '');
    let i = 0;
    while (i < clean.length) {
      if (clean[i] === ' ') {
        result += ' ';
        i++;
        continue;
      }
      const pair = clean.substr(i, 2);
      if (map[pair]) {
        result += map[pair];
        i += 2;
      } else if (map[clean[i]]) {
        result += map[clean[i]];
        i++;
      } else {
        i++;
      }
    }
    return result || name;
  }

  /**
   * সাধারণ ল্যাটিন ধ্বনি থেকে বাংলা ফোনেটিক রূপান্তর
   */
  private static transliterateToPhoneticBangla(name: string): string {
    const map: Record<string, string> = {
      sh: 'শ', th: 'থ', kh: 'খ', gh: 'ঘ', dh: 'ধ', ch: 'চ', ph: 'ফ',
      a: 'আ', b: 'ব', c: 'ক', d: 'দ', e: 'এ', f: 'ফ', g: 'গ', h: 'হ',
      i: 'ই', j: 'জ', k: 'ক', l: 'ল', m: 'ম', n: 'ন', o: 'ও', p: 'প',
      r: 'র', s: 'স', t: 'ত', u: 'উ', v: 'ভ', w: 'ও', y: 'য়', z: 'জ',
    };

    let result = '';
    const clean = name.toLowerCase().replace(/[^a-z\s]/g, '');
    let i = 0;
    while (i < clean.length) {
      if (clean[i] === ' ') {
        result += ' ';
        i++;
        continue;
      }
      const pair = clean.substr(i, 2);
      if (map[pair]) {
        result += map[pair];
        i += 2;
      } else if (map[clean[i]]) {
        result += map[clean[i]];
        i++;
      } else {
        i++;
      }
    }
    return result || name;
  }

  /**
   * যেকোনো নাম বা শব্দের বহুভাষিক রূপ তৈরি
   */
  public static articulateMultilingualVariants(nameOrTerm: string): Record<string, string> {
    const key = nameOrTerm.toLowerCase().trim().replace(/['"“”]/g, '');

    // ১. পরিচিত লেক্সিকনে হুবহু বা আংশিক মিল থাকলে
    for (const [knownKey, variants] of Object.entries(this.KNOWN_LEXICON)) {
      if (key.includes(knownKey) || knownKey.includes(key)) {
        return variants;
      }
    }

    // ২. জেনেরিক নাম হলে ফোনেটিক ট্রিম্যাপিং অ্যালগরিদম
    const arabic = this.transliterateToPhoneticArabic(nameOrTerm);
    const hindi = this.transliterateToPhoneticHindi(nameOrTerm);
    const bangla = this.transliterateToPhoneticBangla(nameOrTerm);

    return {
      'العربية (Arabic)': arabic,
      'বাংলা (Bangla)': bangla,
      'English': nameOrTerm,
      'اردو (Urdu)': arabic,
      'हिन्दी (Hindi)': hindi,
      'Türkçe (Turkish)': nameOrTerm,
    };
  }

  /**
   * ব্রোকা এরিয়া থেকে পূর্ণাঙ্গ বহুভাষিক উত্তর তৈরি
   */
  public static articulateResponse(
    nameOrTerm: string,
    isSelfIdentity: boolean = false
  ): string {
    const variants = this.articulateMultilingualVariants(nameOrTerm);
    const languageEntries = Object.entries(variants);

    let intro = '';
    if (isSelfIdentity) {
      intro = `আমার হিপোক্যাম্পাসে সংরক্ষিত আমার পরিচয় **"${nameOrTerm}"** নামটিকে ব্রোকা এরিয়ার মাল্টিলিঙ্গুয়াল অর্থোগ্রাফিক ট্রান্সলেশন পাথওয়ে (Multilingual Articulation Pathway) দিয়ে বিশ্বের প্রধান ভাষা ও লিপিগুলোতে রূপান্তর করে দেওয়া হলো:\n\n`;
    } else {
      intro = `আপনার নির্দেশিত **"${nameOrTerm}"** নামটিকে আমার ব্রোকা এরিয়ার মাল্টিলিঙ্গুয়াল ফোনেটিক পাথওয়ের মাধ্যমে বিশ্বের প্রধান ভাষাগুলোতে প্রস্তুত করা হলো:\n\n`;
    }

    const formattedList = languageEntries
      .map(([lang, script], index) => `🌍 **${index + 1}. ${lang}:** ${script}`)
      .join('\n');

    const epilogue = `\n\nআমার নিওকর্টেক্স ও আর্কুয়েট ফ্যাসিকুলাস (Arcuate Fasciculus) ট্র্যাক্টের মাধ্যমে এই বহুভাষিক অর্থোগ্রাফিক প্রতিরূপগুলো সক্রিয় করা হয়েছে।`;

    return intro + formattedList + epilogue;
  }
}
