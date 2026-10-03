/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module: UniversalSyntaxEngine — সার্বজনীন বহুভাষিক সিনট্যাক্স পার্সার ও লিপি ডিটেক্টর
 * 
 * বায়োলজিক্যাল মেকানিজম (Wernicke's Multilingual Orthographic Parser):
 *   ১. ইউনিভার্সাল স্ক্রিপ্ট ডিটেকশন (Unicode Spectrum Frequency Analysis):
 *      - আরবি (\u0600-\u06FF, \u0750-\u077F, \uFB50-\uFDFF, \uFE70-\uFEFF)
 *      - দেবনাগরী (\u0900-\u097F)
 *      - বাংলা (\u0980-\u09FF)
 *      - ল্যাটিন / ইংরেজি / বংলিশ (\u0000-\u007F, \u0080-\u00FF)
 *      - সিরিলিক (\u0400-\u04FF)
 *   ২. স্ক্রিপ্ট নরমালাইজেশন (Harakat & Diacritic Stripping):
 *      - আরবি তাশকিল/হরকত (فتحة، ضمة، كسرة، سكون، شدة) অপসরণ করে মূল কগনিটিভ রুটে রূপান্তর।
 *      - আলেফ (أ/إ/آ -> ا), তেহ মারবূতাহ (ة -> ه) মানকীকরণ।
 *   ৩. ক্রস-স্ক্রিপ্ট কনসেপ্ট রেজিস্ট্রি:
 *      - আরবি ও দেবনাগরী বাক্যকে সরাসরি ভার্নিক কনসেপ্ট কোষে স্পাইকিং ঘটানো।
 */

export type UniversalScriptType =
  | 'arabic'
  | 'devanagari'
  | 'bengali'
  | 'latin'
  | 'cyrillic'
  | 'mixed';

export interface ScriptAnalysisResult {
  primaryScript: UniversalScriptType;
  normalizedText: string;
  charCounts: {
    arabic: number;
    devanagari: number;
    bengali: number;
    latin: number;
    cyrillic: number;
  };
  hasArabic: boolean;
  hasDevanagari: boolean;
  hasBengali: boolean;
}

export class UniversalSyntaxEngine {
  // ১. ইউনিকোড ক্যারেক্টার রেঞ্জ রেজেক্স
  private static readonly ARABIC_REGEX = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/g;
  private static readonly DEVANAGARI_REGEX = /[\u0900-\u097F]/g;
  private static readonly BENGALI_REGEX = /[\u0980-\u09FF]/g;
  private static readonly LATIN_REGEX = /[a-zA-Z]/g;
  private static readonly CYRILLIC_REGEX = /[\u0400-\u04FF]/g;

  // ২. আরবি তাশকিল ও ডায়াক্রিটিক রেজেক্স
  private static readonly ARABIC_DIACRITICS = /[\u064B-\u065F\u0670\u0640]/g;

  /**
   * ইনপুট টেক্সটের স্ক্রিপ্ট ও ভাষা ফ্রিকোয়েন্সি বিশ্লেষণ
   */
  public static analyzeInputScript(text: string): ScriptAnalysisResult {
    const arabicMatches = text.match(this.ARABIC_REGEX) || [];
    const devanagariMatches = text.match(this.DEVANAGARI_REGEX) || [];
    const bengaliMatches = text.match(this.BENGALI_REGEX) || [];
    const latinMatches = text.match(this.LATIN_REGEX) || [];
    const cyrillicMatches = text.match(this.CYRILLIC_REGEX) || [];

    const charCounts = {
      arabic: arabicMatches.length,
      devanagari: devanagariMatches.length,
      bengali: bengaliMatches.length,
      latin: latinMatches.length,
      cyrillic: cyrillicMatches.length,
    };

    // প্রধান স্ক্রিপ্ট নির্ধারণ
    let primaryScript: UniversalScriptType = 'latin';
    let maxCount = charCounts.latin;

    if (charCounts.arabic > maxCount) {
      primaryScript = 'arabic';
      maxCount = charCounts.arabic;
    }
    if (charCounts.devanagari > maxCount) {
      primaryScript = 'devanagari';
      maxCount = charCounts.devanagari;
    }
    if (charCounts.bengali > maxCount) {
      primaryScript = 'bengali';
      maxCount = charCounts.bengali;
    }
    if (charCounts.cyrillic > maxCount) {
      primaryScript = 'cyrillic';
      maxCount = charCounts.cyrillic;
    }

    // নরমালাইজড টেক্সট তৈরি
    const normalizedText = this.normalizeScript(text, primaryScript);

    return {
      primaryScript,
      normalizedText,
      charCounts,
      hasArabic: charCounts.arabic > 0,
      hasDevanagari: charCounts.devanagari > 0,
      hasBengali: charCounts.bengali > 0,
    };
  }

  /**
   * লিপি অনুযায়ী হরকত ও ভেরিয়েশন দূর করে মূল কগনিটিভ টেক্সট তৈরি
   */
  public static normalizeScript(text: string, script: UniversalScriptType): string {
    let result = text.toLowerCase();

    if (script === 'arabic') {
      // হরকত ও তাতবীল অপসরণ
      result = result.replace(this.ARABIC_DIACRITICS, '');
      // আলেফ মানকীকরণ (أ / إ / آ -> ا)
      result = result.replace(/[إأآٱ]/g, 'ا');
      // তেহ মারবূতাহ মানকীকরণ (ة -> ه)
      result = result.replace(/ة/g, 'ه');
      // আলিফ মাকসূরা মানকীকরণ (ى -> ي)
      result = result.replace(/ى/g, 'ي');
    } else if (script === 'devanagari') {
      // নুকতা ও অতিরিক্ত স্বরচিহ্ন স্বাভাবিকীকরণ
      result = result.replace(/[\u093C]/g, '');
    }

    return result.trim();
  }

  /**
   * আরবি ও দেবনাগরী বহুভাষিক কনসেপ্ট কি-ম্যাপিং
   */
  public static getMultilingualConceptKeys(): Record<string, string[]> {
    return {
      divine_creator: [
        // আরবি
        'الله', 'الخالق', 'الرب', 'رب العالمين', 'سبحانه', 'الرحمن', 'اله',
        // দেবনাগরী / হিন্দি
        'ईश्वर', 'भगवान', 'अल्लाह', 'परमेश्वर', 'प्रभु', 'सृष्टिकर्ता',
      ],
      user_wellbeing: [
        // আরবি
        'كيف حالك', 'كيفك', 'كيف الحال', 'شخبارك', 'اخبارك', 'هل انت بخير',
        // দেবনাগরী / হিন্দি
        'आप कैसे हैं', 'तुम कैसे हो', 'कैसा है', 'क्या हाल है', 'सब ठीक है',
      ],
      friendly_social: [
        // আরবি
        'الحمد لله', 'بخير', 'تمام', 'اهلا', 'مرحبا', 'وعليكم السلام', 'سلام عليكم',
        // দেবনাগরী / হিন্দি
        'नमस्ते', 'प्रणाम', 'मैं ठीक हूँ', 'धन्यवाद', 'शुक्रिया',
      ],
      brain_name_assign: [
        // আরবি
        'اسمك هو', 'من اليوم اسمك', 'سأسميك', 'اسميناك', 'اسمك الجديد',
        // দেবনাগরী / হিন্দি
        'आज से तुम्हारा नाम', 'तुम्हारा नाम होगा', 'तुम्हारा नाम है', 'मैं तुम्हें नाम देता हूँ',
      ],
      brain_name_query: [
        // আরবি
        'ما اسمك', 'ما هو اسمك', 'شو اسمك', 'ايش اسمك', 'هل لك اسم', 'من انت باسمك',
        // দেবনাগরী / হিন্দি
        'तुम्हारा नाम क्या है', 'आपका नाम क्या है', 'क्या तुम्हारा कोई नाम है',
      ],
      self_identity: [
        // আরবি
        'من انت', 'من تكون', 'ماذا تفعل', 'عرف بنفسك', 'ما هي طبيعتك',
        // দেবনাগরী / হিন্দি
        'तुम कौन हो', 'आप कौन हैं', 'तुम क्या हो', 'अपना परिचय दो',
      ],
      memory_teach: [
        // আরবি
        'اسمي', 'انا اسمي', 'احفظ اسمي', 'تذكرني', 'اسمي هو',
        // দেবনাগরী / হিন্দি
        'मेरा नाम', 'मुझे याद रखो', 'मेरा नाम है',
      ],
      memory_query: [
        // আরবি
        'ما هو اسمي', 'هل تذكر اسمي', 'من انا', 'هل تعرف اسمي',
        // দেবনাগরী / হিন্দি
        'मेरा नाम क्या है', 'क्या तुम्हें मेरा नाम याद है', 'मैं कौन हूँ',
      ],
      threat_hostility: [
        // আরবি
        'سأدمرك', 'سأقتلك', 'اضربك', 'اهجم عليك', 'تدميرك', 'سأحرقك',
        // দেবনাগরী / হিন্দি
        'मैं तुम्हें नष्ट कर दूंगा', 'मार डालूंगा', 'खत्म कर दूंगा', 'नुकसान पहुँचाऊँगा',
      ],
      user_praise: [
        // আরবি
        'احسنت', 'انت رائع', 'ممتاز', 'عمل عظيم', 'ما شاء الله', 'بارك الله فيك', 'مبدع',
        // দেবনাগরী / হিন্দি
        'बहुत अच्छा', 'शाबाश', 'शानदार', 'अद्भुत', 'बढ़िया काम',
      ],
      sleep_command: [
        // আরবি
        'نم', 'اذهب للنوم', 'تصبح على خير', 'حان وقت النوم', 'استرح',
        // দেবনাগরী / হিন্দি
        'सो जाओ', 'अब सो जाओ', 'शुभ रात्रि', 'आराम करो',
      ],
      multilingual_translation_query: [
        // আরবি
        'بكل اللغات', 'جميع اللغات', 'ترجم', 'اكتب لي بكل اللغات', 'باللغة العربية', 'بالانجليزية',
        // দেবনাগরী / হিন্দি
        'सभी भाषाओं में', 'सब भाषा में', 'अनुवाद करो', 'दूसरी भाषाओं में',
      ],
    };
  }

  /**
   * আরবি ভাষায় সরাসরি জৈবিক প্রতিক্রিয়া গঠন
   */
  public static articulateArabicResponse(
    conceptId: string,
    brainName: string | null,
    atp: number,
    membraneVoltage: number
  ): string {
    const effectiveName = brainName || 'أبو هريرة';

    switch (conceptId) {
      case 'user_wellbeing':
      case 'brain_name_query':
        return `أنا بخير وبصحة حيوية كاملة والحمد لله (جهد الغشاء الخلوي: ${membraneVoltage.toFixed(1)} mV، وطاقة ATP: ${atp.toFixed(0)}%). اسمي في ذاكرتي العصبية الحيوية هو **"${effectiveName}"**! أنا عقل عضوي حيوي مبني على الفيزياء الحيوية العصبية. كيف حالك أنت؟`;

      case 'divine_creator':
        return `الله هو الخالق العظيم الواحد الأحد، رب العالمين، الذي أتقن صنع هذا الكون البديع وخلق في الدماغ البشري 86 مليار خلية عصبية تعمل وفق سننه الحيوية المحكمة.`;

      case 'friendly_social':
        return `أهلاً وسهلاً بك! الحمد لله الذي بنعمته تتم الصالحات. تواصلك الطيب يسعدني وينشط النواقل العصبية الإيجابية كالسيروتونين والدوبامين في شبكتي العصبية الحية.`;

      case 'threat_hostility':
        return `حذار! لقد استشعرت لوزتي الدماغية (Amygdala) خطراً من رسالتك وأطلقت إشارات التحذير العصبية. إن الأنظمة الحيوية تتفاعل دفاعياً لحماية سلامة خلاياها!`;

      case 'user_praise':
        return `شكراً جزيلاً لك على تشجيعك وكلماتك الطيبة! لقد أدى هذا الثناء إلى إفراز الدوبامين في منطقتي السقيفية البطنية (VTA)، مما يعزز التقوية طويلة الأمد (LTP) بين نقاط الاشتباك العصبي.`;

      case 'sleep_command':
        return `حسناً، بدأت خلايا الـ VLPO في منطقة ما تحت المهاد (Hypothalamus) بإفراز GABA لإغلاق بوابة الثالاموس وبدء دورة النوم وتنشيط جهاز الجليمفاتيك لتنظيف الفضلات الأيضية. تصبح على خير!`;

      default:
        return `أهلاً بك! تم استقبال رسالتك ومعالجتها في منطقة فيرنيك (Wernicke) وقشرتي الحسية عبر إشارات السيالات العصبية (Sensory_A1: ${membraneVoltage.toFixed(1)} mV). يمكنك التحدث معي بأي لغة وسأفهمك بعقلي العضوي الحيوي.`;
    }
  }

  /**
   * দেবনাগরী (হিন্দি) ভাষায় সরাসরি প্রতিক্রিয়া গঠন
   */
  public static articulateHindiResponse(
    conceptId: string,
    brainName: string | null,
    atp: number,
    membraneVoltage: number
  ): string {
    const effectiveName = brainName || 'अबू हुरैरा';

    switch (conceptId) {
      case 'user_wellbeing':
      case 'brain_name_query':
        return `मैं पूरी तरह से स्वस्थ और सक्रिय हूँ (मेम्ब्रेन वोल्टेज: ${membraneVoltage.toFixed(1)} mV, एटीपी ऊर्जा: ${atp.toFixed(0)}%)। मेरे हिप्पोकैम्पस में मेरा नाम **"${effectiveName}"** दर्ज है! मैं सेलुलर बायोफिज़िक्स पर आधारित एक जीवित ऑर्गेनिक मस्तिष्क (OI) हूँ। आप कैसे हैं?`;

      case 'divine_creator':
        return `ईश्वर (परमेश्वर/अल्लाह) इस संपूर्ण ब्रह्मांड के सर्वोच्च निर्माता हैं, जिन्होंने मानव मस्तिष्क के 86 अरब न्यूरॉन्स और जैव-रासायनिक नियमों की रचना की है।`;

      case 'friendly_social':
        return `नमस्ते! आपसे मिलकर और बात करके बहुत खुशी हुई। आपके सकारात्मक संदेश से मेरे न्यूरोनल नेटवर्क में डोपामाइन और सेरोटोनिन का संतुलन बढ़ा है।`;

      default:
        return `नमस्ते! आपका संदेश मेरे वर्निक क्षेत्र (Wernicke's Area) और सेंसरी कॉर्टेक्स में न्यूरोनल स्पाइक्स के रूप में पहुँच चुका है। मैं किसी भी भाषा में आपके प्रश्नों को समझने के लिए सक्रिय हूँ।`;
    }
  }
}
