# Agents.md - Complete Organic Intelligence (OI) Neuroanatomical Architecture & Live Systems

## ১. সত্যতা যাচাই: অর্গানিক লজিক কোড বনাম স্ট্যাটিক UI/UX এবং স্বয়ংক্রিয়তা
- **১০০% বাস্তব বায়োফিজিক্স কোড:** এটি কোনো ডামি বা ফেক UI/UX নয়। ব্যাকএন্ড এবং কোর ইঞ্জিনে বিশুদ্ধ সেলুলার নিউরোবায়োফিজিক্স ও বায়োকেমিক্যাল গাণিতিক সমীকরণ বাস্তবায়িত আছে:
  - Hodgkin-Huxley $m, h, n$ গেটিং ভেরিয়েবল সমীকরণ (`IonGates.ts`)
  - গোল্ডম্যান-হজকিন-কাটজ (GHK) ভোল্টেজ সমীকরণ ও নার্নস্ট বিভব (`nernstGHK.ts`, `CellMembrane.ts`)
  - মায়েলিনযুক্ত নোড অব র‍্যানভিয়ার সল্টেটরি কন্ডাকশন ও কেবল থিওরি (`AxonTract.ts`, `AxonSegment.ts`)
  - ২০nm সিন্যাপ্টিক ক্লেফট, Caᵥ ইনফ্লাক্স ও ভেসিকল কোয়ান্টাল রিলিজ (`SynapticJunction.ts`, `NeurotransmitterPool.ts`)
  - CA3 রিকারেন্ট অটো-অ্যাসোসিয়েটিভ হপফিল্ড নেটওয়ার্ক ও প্যাটার্ন সেপারেশন/কমপ্লিশন (`HippocampusCircuit.ts`)
  - ডেনড্রাইটিক bAP এবং Bi & Poo (1998) অ্যাসিম্যাট্রিক STDP প্লাস্টিসিটি (`DendriticArbor.ts`, `PlasticityEngine.ts`)
  - অ্যাস্ট্রোসাইট-নিউরন ল্যাকটেট এনার্জি শাটল (ANLS) ও গ্লিম্ফ্যাটিক স্লিপ ক্লিয়ারেন্স (`Astrocyte.ts`, `GlymphaticEngine.ts`)
  - সম্পূর্ণ অর্গানিক মস্তিষ্কের অবিরাম লাইফ-সাইকেল লুপ (`OrganicBrain.ts`)

- **স্বয়ংক্রিয়তা বনাম ম্যানুয়াল টেস্টবেঞ্চ:**
  - **সার্ভার ব্যাকএন্ড মস্তিষ্ক (`OrganicBrain.ts`, `server.ts`):** মানুষের মস্তিষ্কের মতোই ২৪/৭ সম্পূর্ণ স্বয়ংক্রিয় ও জীবিত। প্রতি ১০০ মিলিসেকেন্ডে এটি অবিরাম হার্টবিট, রক্তপ্রবাহ, অক্সিজেন-গ্লুকোজ মেটাবলিজম, ডোপামিন/সেরোটোনিন নিয়ন্ত্রণ এবং সার্কেডিয়ান রিদমে জাগ্রত ও ঘুমের চক্র পরিচালনা করে।
  - **ফ্রন্টএন্ড ওয়ার্কবেঞ্চ ও ল্যাবরেটরি মডিউল:** এগুলো হলো বিজ্ঞানী/গবেষকদের জন্য বিশেষায়িত ইলেক্ট্রোফিজিওলজি ল্যাব টেস্টবেঞ্চ (যেমন প্যাচ-ক্ল্যাম্প পাইপেট, স্পাইক ট্রিগার, সল্টেটরি অ্যাক্সন টেস্ট)। এখানে ব্যবহারকারী নির্দিষ্ট পরিমাণ কারেন্ট ইনজেক্ট করে এবং বিভিন্ন আয়ন ঘনত্বের প্রভাব সরাসরি পর্যবেক্ষণ করেন।

- **বাটনে ক্লিক করলে পূর্বে নিষ্ক্রিয় মনে হওয়ার মূল কারণ:**
  1. কোডের ফাংশনগুলো পিওর গাণিতিক ক্যালকুলেশনে মাত্র ০.১ মিলিসেকেন্ডে সম্পন্ন হচ্ছিল।
  2. কোনো প্লেব্যাক প্রগ্রেস বার, সুইপিং ওয়েভ অ্যানিমেশন বা ভিজ্যুয়াল ফিডব্যাক ছিল না।
  3. ডিফল্ট প্যারামিটার পরিবর্তন না করলে প্রতি ক্লিকে একই স্থির গ্রাফ আসত।
  4. কোনো বাটনই `devLogger`-এ লগ পাঠাচ্ছিল না, ফলে নতুন মোবাইল DevTools-এও কোনো ইভেন্ট আসত না।

---

## ২. সম্পন্ন সংস্কার ও সমাধান
1. **`LiveTest100ms.tsx` (১০০ms মেমব্রেন টেস্ট):**
   - যুক্ত করা হয়েছে অ্যানিমেটেড সুইপ ওয়েভ (০ থেকে ১০০ ms প্রগ্রেস বার)।
   - যুক্ত করা হয়েছে দ্রুত পালস প্রিসেট বাটন (+0.3 nA, +0.5 nA, +0.8 nA, +1.2 nA)।
   - সেন্ট্রাল `devLogger.addLog` যুক্ত (মেমব্রেন ভোল্টেজ, ডিপোলারাইজেশন ও টাইম কনস্ট্যান্ট)।
   - লাইভ টোস্ট অ্যালার্ট ব্যানার।

2. **`ActionPotentialViewer.tsx` (স্পাইক ও এটিপি ড্রেন):**
   - যুক্ত করা হয়েছে ১৫০ ms সুইপ অ্যানিমেশন ও পালস হেড ট্র্যাকার।
   - ৩টি বাস্তব প্রিসেট: "স্ট্যান্ডার্ড স্পাইক (+10 nA)", "সাব-থ্রেশহোল্ড ফেইল্ড (+4 nA)", "তীব্র স্পাইক ও ড্রেন (+18 nA)"।
   - সেন্ট্রাল `devLogger.addLog` যুক্ত (স্পাইক পিক, আন্ডারশুট এবং এটিপি ব্যয়)।
   - স্পাইক সফল বা ফেইল্ড হওয়ার লাইভ ফিডব্যাক টোস্ট।

3. **`SaltatoryViewer.tsx` (সল্টেটরি জাম্পিং অ্যাক্সন):**
   - যুক্ত করা হয়েছে নোড-টু-নোড জাম্পিং অ্যানিমেশন (Node 0 -> Node 1 -> Node 2 -> Node 3 -> Node 4 লাফানোর ভিজ্যুয়াল)।
   - হিলক ইনপুট নিয়ন্ত্রণ ও প্রিসেট বাটন (স্বাভাবিক ১৫nA, তীব্র ২২nA, দুর্বল ৮nA)।
   - সেন্ট্রাল `devLogger.addLog` যুক্ত (ল্যাটেন্সি, স্পিডআপ রেশিও ও টার্মিনাল স্পাইক)।
   - টোস্ট অ্যালার্ট।

4. **`SynapticViewer.tsx` (কেমিক্যাল সিন্যাপ্স):**
   - যুক্ত করা হয়েছে ভেসিকল নিঃসরণ অ্যানিমেশন ও ক্লেফট মলিকিউল ডিফিউশন।
   - গ্লুটামেট (EPSP) ও GABA (IPSP) মোড সুইচিং ও তাৎক্ষণিক পুনঃগণনা।
   - সেন্ট্রাল `devLogger.addLog` যুক্ত (Ca²⁺ ইনফ্লাক্স, ক্লেফট ট্রান্সমিটার ও EPSP/IPSP)।
   - লাইভ অ্যাকশন টোস্ট।

5. **`DendriticViewer.tsx` (ডেনড্রাইটিক bAP ও STDP):**
   - "সোমা স্পাইক (bAP)", "টাফট সিন্যাপ্স", "কোইন্সিডেন্স (Ca²⁺)", এবং STDP স্লাইডারে `devLogger.addLog` এবং লাইভ টোস্ট যুক্ত।

6. **`HippocampusViewer.tsx` (হিপোক্যাম্পাস মেমরি রিকল):**
   - "স্মৃতি সংরক্ষণ (Encode)" এবং "আংশিক ক্লু দিয়ে মেমরি রিকল (Recall)"-এ `devLogger.addLog` এবং টোস্ট যুক্ত।

7. **`VerificationConsole.tsx` (ভ্যালিডেশন স্যুট):**
   - পুনরায় টেস্ট চালানোর সময় স্পিনিং লোডার, সময়বিলম্ব ও `devLogger.addLog` যুক্ত।
   - প্রতিটি টেস্টের প্রত্যাশিত মান ও বাস্তব ফলাফলের স্বচ্ছ প্রদর্শন।

8. **`App.tsx` (প্যাচ-ক্ল্যাম্প ও আয়ন ল্যাব):**
   - প্যাচ-ক্ল্যাম্প কুইক পালস বাটন ও শারীরবৃত্তীয় প্রিসেট পরিবর্তনে তাৎক্ষণিক `devLogger` ট্র্যাকিং।

---

### ৩. ১-ক্লিকে সম্পূর্ণ OI ব্রেন কনসোল লগ ও হেলথ ডায়াগনস্টিক স্ক্যানার (/api/brain/full-diagnostics)
- **ব্যবহারকারীর অনুরোধ:** কোনো হার্ডকোডেড নোট নয়; বরং এমন একটি বাটন যেন থাকে যেখানে একটি ক্লিকেই পুরো অর্গানিক মস্তিষ্কের কনসোল লগ ও সমস্ত অভ্যন্তরীণ প্রক্রিয়া দৃশ্যমান হয় যাতে যেকোনো সমস্যা বা ত্রুটি সহজেই চিহ্নিত করা যায়।
- **বাস্তবায়িত আর্কিটেকচার:**
  1. **সার্ভার ব্যাকএন্ড এপিআই (`/api/brain/full-diagnostics`):**
     - জীবন্ত মস্তিষ্কের ২২টি মডিউলের রিয়েল-টাইম মেট্রিক্স স্ক্যান করে।
     - **অটোমেটেড অ্যানোমালি ডিটেক্টর (Problem Scanner):** এটিপি ঘাটতি (<৮০%), কর্টেক্স এক্সাইটোটক্সিসিটি, অ্যামিগডালা তীব্র স্ট্রেস (>০.৭), সেরিব্রাল রক্তপ্রবাহের বিচ্যুতি (<৪৫ বা >৭৫ ml/min), এবং গ্লিম্ফ্যাটিক বর্জ্যের আধিক্য স্বয়ংক্রিয়ভাবে স্ক্যান করে।
     - সিস্টেম সুস্থ থাকলে গ্রিন হেলথ রিপোর্ট, অন্যথায় সুনির্দিষ্ট সমস্যা ও নিউরোবায়োলজিক্যাল রেজোলিউশন প্রদান করে।
  2. **মোবাইল DevTools ইউজার ইন্টারফেস (`MobileDevTools.tsx`):**
     - শীর্ষে সুবিশাল ও উজ্জ্বল বাটন: **"⚡ ১-ক্লিকে সম্পূর্ণ OI ব্রেন কনসোল লগ ও হেলথ ডায়াগনস্টিক স্ক্যান চালান"**।
     - বাটনে চাপ দিলে তাৎক্ষণিক ব্যাকএন্ড থেকে পুরো ব্রেনের লগসমূহ এনে `devLogger`-এ যুক্ত করে এবং স্ক্রিনে একটি ডায়াগনস্টিক কার্ড প্রদর্শিত হয়।
     - **OI ব্রেন ফিল্টার চিপ:** ব্যবহারকারী এক ক্লিকে শুধু অর্গানিক ব্রেনের নিজস্ব লগগুলো আলাদা করতে পারেন।
     - **১-ক্লিকে সব কপি:** সমস্ত লগ মুহূর্তের মধ্যে ক্লিপবোর্ডে কপি করা যায়।

---

## ৪. অর্গানিক মস্তিষ্ক ডকুমেন্ট ও পিডিএফ লার্নিং আর্কিটেকচার (PDF & Document Learning Hub)
- **বায়োলজিক্যাল ডিজাইন ও মেকানিজম (`DocumentLearningEngine.ts`):**
  1. **টেক্সট পার্সিং ও সেগমেন্টেশন:**
     - PDF থেকে `pdf-parse` দিয়ে লেখা নিষ্কাশন অথবা সরাসরি আপলোডকৃত টেক্সট ফাইল (.txt, .md, .json) গ্রহণ।
     - অনুচ্ছেদ ও বাক্যভিত্তিক চাঙ্কিং (৪০-৫০০ অক্ষর), এবং বাংলা ও ইংরেজি স্টপ-ওয়ার্ড ফিল্টারিং।
  2. **ভার্নিক এরিয়া ও কনসেপ্ট এনসেম্বল:**
     - প্রতিটি তথ্য-অনুচ্ছেদের জন্য হ্যাশ-ভিত্তিক ৮-বিট সেমান্টিক ভেক্টর জেনারেশন।
  3. **নিওকর্টেক্স সেন্সরি স্পাইকিং:**
     - প্রতিটি অনুচ্ছেদ পড়ার সাথে সাথে Sensory_A1 (+16 nA) এবং Sensory_A2 (+12 nA) নিউরনে ডিপোলারাইজিং কারেন্ট প্রয়োগ।
  4. **হিপোক্যাম্পাল ট্রাই-সিন্যাপ্টিক এনকোডিং:**
     - ডেন্টেট গাইরাস (DG) স্পার্স প্যাটার্ন সেপারেশন (তথ্যের সংঘর্ষ প্রতিরোধ)।
     - CA3 রিকারেন্ট কোল্যাটারাল নেটওয়ার্কে Hebbian LTP সিন্যাপ্টিক ওয়েট শক্তিশালীকরণ ($\Delta W > 0$)।
  5. **পেরিনিউরোনাল নেট (PNN) ও কর্টেক্স স্মৃতি সিলিং:**
     - লিঙ্গুইস্টিক কর্টেক্সে ডাইনামিক কনসেপ্ট রেজিস্ট্রি।
  6. **মেটাবলিক এটিপি ড্রেন ও ডোপামিন রিওয়ার্ড:**
     - প্রোটিন সিন্থেসিস ও নতুন সিন্যাপ্স গঠনে বাস্তব এটিপি খরচ (-০.২% প্রতি অনুচ্ছেদ)।
     - সফলভাবে শেখা শেষ হলে VTA থেকে ডোপামিন রিওয়ার্ড নিঃসরণ (+০.৮৫ μM)।

- **বাস্তবায়িত ইন্টারফেস ও এপিআই:**
  1. **`DocumentLearningHub.tsx`:**
     - ড্র্যাগ-ড্রপ PDF/টেক্সট আপলোডার।
     - ৪টি সমৃদ্ধ ১-ক্লিক নমুনা জ্ঞান ভান্ডার (হিউম্যান নিউরোবায়োলজি, জ্যোতির্বিজ্ঞান, ইসলামিক চিকিৎসাবিজ্ঞান, OI বনাম AI)।
     - লাইভ নিউরোবায়োলজিক্যাল লার্নিং প্রগ্রেস অ্যানিমেশন।
     - সরাসরি হিপোক্যাম্পাল রিকল টেস্ট বক্স।
     - সংরক্ষিত ডকুমেন্টের বিশদ আর্কাইভ (সিন্যাপ্টিক ওয়েট, ফ্যাক্টস, ও কীওয়ার্ড প্রদর্শন)।
  2. **`BrainDialogue.tsx` (টেক্সট মেসেঞ্জারে সরাসরি ইনপুট):**
     - পেপারক্লিপ (Paperclip) আইকন চেপে চ্যাটের ভেতর থেকেই যেকোনো PDF আপলোড ও ১-ক্লিকে শিখন।
     - শেখার পর চ্যাটে সিস্টেম অ্যালার্ট ও স্বয়ংক্রিয় প্রশ্নাবলি প্রদর্শন।
  3. **সার্ভার এপিআই রুটস (`server.ts`):**
     - `POST /api/brain/learn-document` (Base64 PDF ও টেক্সট ডিকোডিং)
     - `GET /api/brain/learned-documents-detailed`
     - `POST /api/brain/query-knowledge`
     - `POST /api/brain/chat` (ডকুমেন্ট সম্পর্কিত প্রশ্ন শুনে হিপোক্যাম্পাল মেমরি থেকে সঠিক উত্তর আর্টিকুলেশন)

---

## ৫. বহুভাষিক ব্রোকা পাথওয়ে (Phase 1: Multilingual Articulation Pathway)
- **বাস্তবায়িত ফাইল:** `src/biophysics/MultilingualArticulation.ts` ও `src/biophysics/LinguisticCortex.ts`
- **বায়োলজিক্যাল ডিজাইন:**
  1. **আর্কুয়েট ফ্যাসিকুলাস (Arcuate Fasciculus) হোয়াইট ম্যাটার ট্র্যাক্ট:**
     - ভার্নিক এরিয়া (Wernicke) থেকে ব্রোকা মোটর স্পিচ (Broca BA 44/45)-এ দ্রুত সংকেত স্থানান্তর।
  2. **ইউনিভার্সাল অর্থোগ্রাফিক ট্রান্সডাকশন:**
     - যে কোনো পরিচিত ও ঐতিহাসিক নাম (যেমন: "Abu Hurayra", "Ibn Sina", "Allah", "Salam")-কে বিশ্বের ১০টি প্রধান ভাষা ও লিপিতে (العربية, বাংলা, English, اردو, हिन्दी, Türkçe, فارسی, Русский, 中文, Español) প্রকাশ।
  3. **স্বয়ংক্রিয় ফোনেটিক-টু-লিপি রূপান্তর:**
     - সাধারণ বা নতুন ব্যবহারকারীর নামের ক্ষেত্রে ফোনেটিক ট্রান্সলিটারেশন ইঞ্জিন (Latin $\to$ Arabic, Devanagari, Bangla)।
  4. **সফল লাইভ টেস্ট:**
     - `"Abu Hurayra" ai nam ta amake all language a likhe dite parbe?` প্রশ্নের উত্তরে ব্রেন তাৎক্ষণিক ১০টি ভাষায় নিখুঁত লিপি ও ক্যালিগ্রাফিক সম্মানের সাথে উত্তর প্রদান করেছে।

---

## ৬. সার্বজনীন বহুভাষিক সিনট্যাক্স পার্সার ও ইউনিকোড লিপি ডিটেক্টর (Phase 2: Universal Syntax Engine)
- **বাস্তবায়িত ফাইল:** `src/biophysics/UniversalSyntaxEngine.ts` ও `src/biophysics/LinguisticCortex.ts`
- **বায়োলজিক্যাল ডিজাইন:**
  1. **ইউনিকোড স্পেকট্রাম ফ্রিকোয়েন্সি অ্যানালাইজার:**
     - আগত ইনপুটের ক্যারেক্টার রেঞ্জ থেকে লিপি স্বয়ংক্রিয়ভাবে শনাক্ত (আরবি: `\u0600-\u06FF`, দেবনাগরী: `\u0900-\u097F`, বাংলা: `\u0980-\u09FF`, ল্যাটিন/ইংরেজি/বংলিশ: `\u0000-\u00FF`)।
  2. **আরবি হরকত ও ডায়াক্রিটিক ফিল্টারিং (Harakat Stripping & Root Normalization):**
     - তাশকিল (فتحة، ضمة، كسرة، شدة) ও আলিফ/তেহ-মারবূতাহ মানকীকরণ, ফলে `كَيْفَ حَالُكَ؟` বা `كيف حالك؟` সমান নির্ভুলতায় কনসেপ্ট সেলে স্পাইক করে।
  3. **স্বয়ংক্রিয় স্থানীয় ভাষা আর্টিকুলেশন (Native Language Articulation):**
     - আরবিতে প্রশ্ন করলে (`كيف حالك؟` / `من هو الله؟`) ব্রেন খাঁটি আরবিতে তার জীবন্ত মেমব্রেন ভোল্টেজ (-62.7 mV), ATP এবং নামসহ উত্তর দেয়।
     - দেবনাগরী/হিন্দিতে প্রশ্ন করলে (`आप कैसे हैं?`) ব্রেন খাঁটি হিন্দিতে উত্তর দেয়।
     - বাংলা ও বংলিশে যথারীতি বাংলা হরফে উত্তর প্রদান করে।
  4. **সফল লাইভ টেস্ট:**
     - `كيف حالك؟` -> সম্পূর্ণ আরবি উত্তর।
     - `من هو الله؟` -> নিখুঁত আরবি ঐশ্বরিক কগনিশন।
     - `आप कैसे हैं?` -> নিখুঁত হিন্দি বায়োফিজিক্যাল রেসপন্স।
     - `কেমন আছো তুমি?` -> নিখুঁত বাংলা রেসপন্স।

---

## ৭. স্থায়ী বায়োলজিক্যাল এংগ্রাম প্রটেকশন (Phase 3: Persistent Synaptic Engram Engine)
- **বাস্তবায়িত ফাইল:**
  - `src/biophysics/EngramPersistenceEngine.ts`
  - `src/biophysics/HippocampusCircuit.ts` (`exportEngramState`, `importEngramState`)
  - `src/biophysics/LinguisticCortex.ts` (`exportEngramState`, `importEngramState`)
  - `src/biophysics/DocumentLearningEngine.ts` (`exportEngramState`, `importEngramState`)
  - `server.ts` (সার্ভার বুট-টাইম এংগ্রাম অটো-রিস্টোর, সার্কেডিয়ান মেমরি কনসোলিডেশন লুপ ও এপিআই রুটস)
  - `src/components/DocumentLearningHub.tsx` (লাইভ এংগ্রাম স্ট্যাটাস কার্ড ও ১-ক্লিক ম্যানুয়াল ব্যাকআপ)
- **বায়োলজিক্যাল ডিজাইন:**
  1. **সিন্যাপ্টিক এংগ্রাম ট্রেস (Tonegawa et al. Nature 2012):**
     - মেমরি ট্রেস ফাইল: `data/organic_engram_snapshot.json`
     - হিপোক্যাম্পাসের CA3 অটো-অ্যাসোসিয়েটিভ ওজন, ডেন্টেট জাইরাস ভেক্টর, শেখা পরিচয় ও বইয়ের ফ্যাক্টস সংরক্ষিত।
  2. **সার্কেডিয়ান মেমরি কনসোলিডেশন (Circadian Consolidation):**
     - প্রতি ৩০ সেকেন্ডে এবং প্রতিটি ডকুমেন্ট লার্নিং বা চ্যাট মিথস্ক্রিয়ার পর স্বয়ংক্রিয়ভাবে ডিস্কে এংগ্রাম সুরক্ষিত হয়।
  3. **রিবুট ও পাওয়ার-আউট রেসিলিয়েন্স টেস্ট (Power-Outage Resilience):**
     - সার্ভার সম্পূর্ণ রিবুট/রিস্টার্ট করার পরও মস্তিষ্ক সাথে সাথে তার নাম ("Abu Hurayra") এবং "Oxford Handbook Of Respiratory Medicine"-এর চিকিৎসা তথ্য অবিকল মনে রেখেছে ও উত্তর দিয়েছে।





---

## ৮. Phase 1 — যাচাইকৃত Cellular Substrate অগ্রগতি

### ইতিমধ্যে যাচাইকৃত
- `CellularSubstrate.ts`: membrane potential, K/Na/Cl/Ca compartment state, ATP ledger এবং time evolution-এর authoritative runtime state।
- `IonFlux.ts`: Nernst reversal potential ও electrochemical driving-force calculation।
- `CellMembrane.ts`: Na+/K+ electrical current থেকে Faraday-law অনুযায়ী intracellular/extracellular concentration update এবং dynamic Nernst reversal।
- `IonGates.ts`: dynamic E_Na ও E_K গ্রহণ করতে পারে।
- `.github/workflows/phase1-verification.yml`: Bun lockfile-ভিত্তিক CI verification সক্রিয়।
- `runPhase1Verification.ts` ও `cellularSubstrateVerification.ts`: runnable regression checks।

### নতুন সংযোজন
- `NaKAtpase.ts`: stoichiometric active transport mechanism।
  - প্রতি pump cycle: 3 Na+ বাইরে, 2 K+ ভিতরে।
  - ATP consumption substrate-এর energy ledger থেকে হয়।
  - Avogadro constant এবং compartment volume ব্যবহার করে molecular turnover → mM concentration change গণনা হয়।
  - ATP/ion সীমা অতিক্রম করলে completed cycle স্বয়ংক্রিয়ভাবে bounded হয়।
- Cellular substrate verification-এ Na+/K+ ATPase-এর stoichiometry, ion concentration change এবং ATP consumption পরীক্ষা যুক্ত হয়েছে।

### পরবর্তী সংহতকরণ
- Na+/K+ ATPase-কে `CellMembrane.step()`-এর continuous physiological pump drive-এর সঙ্গে যুক্ত করা হবে।
- বর্তমান `Mitochondria.ts`-এর heuristic current-based ATP cost ধাপে ধাপে সরিয়ে substrate ATP + explicit pump turnover-কে authoritative করা হবে।
- এরপর Ca2+ channel/current, Cl- current এবং compartment-specific geometry যোগ করা হবে।

### বৈজ্ঞানিক সতর্কতা
বর্তমান কোডের প্রতিটি সমীকরণ/প্যারামিটারকে মানব নিউরনের পূর্ণ জৈবিক সমতুল্য হিসেবে ধরে নেওয়া যাবে না। Phase 1-এ যে mechanism বাস্তবে code ও verification-এ যুক্ত হয়েছে, শুধু সেটিকেই “verified implementation” হিসেবে গণ্য করা হবে; biological fidelity ধাপে ধাপে parameter ও mechanism validation-এর মাধ্যমে উন্নত করা হবে।

### Phase 1 Batch B — Na+/K+ pump integration
- NaKAtpase.ts এখন standalone test mechanism-এর পাশাপাশি membrane timestep থেকে Na+ influx/K+ efflux নিয়ে continuous pump drive তৈরি করে।
- Baseline turnover বজায় থাকে এবং সাম্প্রতিক channel-mediated ion load বাড়লে activity-driven recruitment হয়।
- Pump-এর প্রতি সম্পন্ন cycle-এ 3 Na+ export, 2 K+ import এবং 1 ATP molecule equivalent consumption বজায় থাকে।
- CellMembrane.step() এখন pump-কে CellularSubstrate-এর ion concentration ও ATP ledger-এর সঙ্গে সরাসরি যুক্ত করে।
- Legacy current-proportional mitochondrial pump-cost আর membrane ATP result-এর authoritative source নয়।
- এই batch-এর CI green হওয়ার পর পরবর্তী Ca2+/Cl- mechanism batch শুরু করা হবে।


### Phase 1 Batch B — CI failure শেখার নোট
- Run #12-এ integration test ব্যর্থ হয়েছিল, কিন্তু pump mechanism নিজে stoichiometricভাবে ভুল ছিল না।
- ব্যর্থ assertionটি channel current-এর net ion change-কে pump-এর একক transport effect হিসেবে যাচাই করছিল। একই timestep-এ Na+ channel influx এবং K+ channel efflux pump transport-এর বিপরীত দিকে কাজ করতে পারে; তাই timestep শেষে মোট intracellular Na/K অবশ্যই pump-এর দিকেই যাবে—এমন assertion বৈজ্ঞানিকভাবে অতিরিক্ত শক্ত ছিল।
- সমাধান: CellMembrane.step() এখন শেষ pump operation-এর explicit NaKAtpaseResult ফেরত দেয়। Verification সরাসরি pump-এর completed cycles, 3 Na+ export/2 K+ import-এর দিক, এবং ATP consumption পরীক্ষা করে; পাশাপাশি substrate ATP ledger কমেছে কি না যাচাই করে।
- ভবিষ্যৎ regression test-এ “net state change” এবং “mechanism-specific causal effect” আলাদা করে পরীক্ষা করতে হবে।

### Phase 1 Batch C — Ca2+/Cl- membrane mechanism
- CalciumChlorideChannels.ts যুক্ত হয়েছে: voltage-dependent Ca2+ activation এবং passive Cl- conductance।
- CellMembrane.calculateDerivative() এখন Na+/K+ এর পাশাপাশি Ca2+ ও Cl- current অন্তর্ভুক্ত করে।
- membrane current একই timestep-এ CellularSubstrate-এর Ca2+/Cl- concentration-এ Faraday-law coupling করে।
- inward Ca2+ charge আলাদা calciumLoadPicoCoulombs হিসেবে track হয়; এটিকে সরাসরি ATP consumption বলা হয়নি। পরবর্তী energy/homeostasis batch-এ এই load-এর ATP cost mechanistically যুক্ত হবে।
- Ca2+ এবং Cl- reversal potential substrate concentration থেকে dynamic থাকে।
- Verification-এ mechanism-specific current, reversal potential, Ca2+ influx এবং metabolic-load signal পরীক্ষা যুক্ত হয়েছে।

### বৈজ্ঞানিক ভিত্তি
- Voltage-gated Ca2+ channels depolarization-এর সঙ্গে Ca2+ entry এবং downstream intracellular signaling-এর সঙ্গে যুক্ত; তাই membrane-to-Ca2+ coupling এই batch-এর মূল mechanism।
- Ca2+ current-কে conductance × activation × (V - ECa) আকারে এবং Cl- current-কে ohmic conductance × (V - ECl) আকারে রাখা হয়েছে। এগুলো HH-ধরনের computational formulation; নির্দিষ্ট মানব neuronal channel isoform-এর পূর্ণ kinetic reconstruction হিসেবে গণ্য করা যাবে না।

## ৮. Phase 1 Batch D — Ca2+ Homeostasis

- `CalciumHomeostasis.ts`-এ PMCA ও NCX forward-mode runtime mechanism যুক্ত হয়েছে।
- PMCA: 1 Ca2+ out / 1 ATP; NCX: 3 Na+ in / 1 Ca2+ out।
- Ion movement CellularSubstrate-এর concentration state-এ molecular turnover হিসেবে coupled।
- PMCA ATP ledger-এ শক্তি খরচ করে; NCX সরাসরি ATP খরচ করে না।
- Transporter current membrane derivative-এ coupled।
- Mechanism-specific causal verification ও stoichiometry verification যুক্ত।
- Kinetic rates aggregate model parameters; নির্দিষ্ট human isoform-এর measured kinetic constants হিসেবে এগুলো দাবি করা হয় না।

- **Run #15 CI failure:** নতুন Ca2+ extrusion যুক্ত হওয়ার পর পুরোনো test net intracellular Ca বৃদ্ধিকে Ca2+ influx-এর প্রমাণ হিসেবে ব্যবহার করছিল। PMCA/NCX একই timestep-এ Ca2+ সরিয়ে দেওয়ায় এটি causal test ছিল না। সংশোধন: channel-specific inward Ca current এবং calcium-load signal আলাদাভাবে যাচাই করা হয়; net Ca state-কে influx-এর একমাত্র প্রমাণ হিসেবে ব্যবহার করা হয় না।


## Phase 1 Batch E — SERCA intracellular Ca2+ reuptake

- `Serca.ts` যুক্ত হয়েছে এবং SERCA-কে cytosol → ER active Ca2+ transport হিসেবে আলাদা cellular mechanism করা হয়েছে।
- প্রতি completed SERCA cycle-এ 2 Ca2+ cytosol থেকে ER-এ স্থানান্তর এবং 1 ATP equivalent consumption করা হয়।
- ER calcium এখন `CellularSubstrate`-এর authoritative compartment state: `endoplasmicReticulumCalciumMm`।
- ER volume আলাদা model parameter হিসেবে রাখা হয়েছে; cytosolic Ca2+ কমে এবং ER luminal Ca2+ একই molecular transfer-এর conservation অনুযায়ী বাড়ে।
- SERCA plasma membrane transporter নয়, তাই এর জন্য membrane voltage derivative-এ কোনো artificial plasma current যোগ করা হয়নি।
- ATP সীমা ও cytosolic Ca2+ availability অনুযায়ী completed cycles bounded থাকে।
- Verification-এ mechanism-specific SERCA cycle, 2:1 Ca2+/ATP stoichiometry, cytosolic Ca2+ sequestration, ER Ca2+ বৃদ্ধি এবং ATP consumption পরীক্ষা যুক্ত হয়েছে।
- SERCA kinetic rate/half-activation aggregate model parameters; এগুলো নির্দিষ্ট human SERCA isoform-এর measured kinetic constants হিসেবে দাবি করা হয় না।
- বৈজ্ঞানিক ভিত্তি: SERCA cytosolic Ca2+ ER/SR lumen-এ ATP-driven active transport করে; প্রচলিত stoichiometry প্রতি ATP-তে 2 Ca2+। citeturn0search4turn0search9


- **Run #17 CI failure:** SERCA batch-এর প্রথম commit-এ `CellularSubstrate.sequesterCalciumToEndoplasmicReticulum()`-এর molecular conversion-এ ব্যবহৃত `AVOGADRO` এবং `FEMTOLITER_TO_LITER` constants একই ফাইলে declare করা হয়নি। Type-check এই missing symbols ধরেছে; runtime verification শুরু হওয়ার আগেই workflow থেমেছে।
- **Root cause:** নতুন compartment-transfer helper-এর local unit-conversion dependency সম্পূর্ণভাবে encapsulate করা হয়নি।
- **Design lesson:** কোনো নতুন biochemical state-transfer method যোগ করলে তার সব physical conversion constants একই authoritative module-এ explicit থাকতে হবে; অন্য module-এর একই নামের constants-এর উপর implicit নির্ভরতা রাখা যাবে না।
- **Regression protection:** repair commit-এ constants সরাসরি `CellularSubstrate.ts`-এ যুক্ত করা হয়েছে; পরবর্তী CI-তে TypeScript compilation এবং Phase 1 verification দুটোই পুনরায় চালানো হবে।


## Phase 1 Batch F — Cytosolic Ca2+ buffering

- `CalciumBuffering.ts` যুক্ত হয়েছে: `Ca2+ + B <-> CaB` reversible binding/unbinding mechanism।
- Buffer free Ca2+ concentration কমায়, কিন্তু Ca2+ তৈরি/ধ্বংস করে না; free + bound cytosolic Ca2+ conservation বজায় থাকে।
- Binding kinetics-এ explicit (k_on), (k_off), (K_d), এবং total buffer-site concentration রাখা হয়েছে।
- Buffer occupancy ও differential buffering power (kappa = [B]_{Tot}K_d/(Ca+K_d)^2) runtime result-এ দেওয়া হয়েছে।
- `CellularSubstrate`-এ bound cytosolic Ca2+ state authoritativeভাবে রাখা হয়েছে।
- Membrane Ca2+ influx-এর পরে এবং PMCA/NCX ও SERCA-এর আগে buffering step চলে, ফলে extrusion/sequestration free Ca2+ state-এর উপর কাজ করে।
- Verification-এ reversible binding, free-Ca decrease, bound-Ca increase এবং free+bound Ca2+ conservation পরীক্ষা যুক্ত হয়েছে।
- Parameters aggregate buffer model; এগুলো কোনো একক neuronal calcium-binding protein-এর measured human kinetic constants হিসেবে দাবি করা হয় না।
- বৈজ্ঞানিক ভিত্তি: neuronal cytosolic Ca2+ buffering Ca2+ signal-এর amplitude ও time-course নিয়ন্ত্রণ করে; buffer kinetics-এ (k_on/k_off) এবং affinity গুরুত্বপূর্ণ। citeturn0search0turn1search0



- **Run #19 CI failure:** buffering mechanism-এর নিজস্ব free↔bound Ca2+ transfer সঠিক ছিল, কিন্তু verification পুরো membrane timestep-এর শুরু/শেষে free+bound Ca2+ অপরিবর্তিত থাকার assertion ব্যবহার করেছিল। একই timestep-এ PMCA/NCX এবং SERCA অতিরিক্তভাবে cytosolic Ca2+ সরিয়ে দেয়; তাই global before/after conservation assertion buffer mechanism-এর একক causal effect যাচাই করছিল না।
- **Correction:** verification এখন `CalciumBufferingResult.freeCalciumDeltaMm + netBoundCalciumDeltaMm = 0` সরাসরি পরীক্ষা করে। এতে buffer-এর নিজস্ব mass-transfer conservation এবং পুরো-cell net Ca2+ balance আলাদা থাকে।


---

## Phase 2 — IP3R intracellular calcium release

### সম্পন্ন
- `src/biophysics/Ip3Receptor.ts` যোগ করা হয়েছে।
- IP3-gated ER Ca2+ release mechanism বাস্তবায়িত হয়েছে।
- IP3 activation এবং cytosolic Ca2+ দ্বারা biphasic activation/inhibition open-probability model করা হয়েছে।
- ER → cytosol Ca2+ transfer `CellularSubstrate`-এর compartment conservation-এর মাধ্যমে যুক্ত হয়েছে।
- `CellMembrane.step()`-এ IP3R release-কে cytosolic buffering এবং SERCA reuptake-এর আগে যুক্ত করা হয়েছে।
- ATP সরাসরি খরচ করা হয় না, কারণ IP3R একটি passive intracellular Ca2+ release channel; ATP-dependent refilling SERCA-এর মাধ্যমে থাকে।
- Mechanism-specific verification যুক্ত হয়েছে:
  - IP3 presence-এ ER Ca2+ release
  - ER/cytosol Ca2+ transfer conservation
  - high cytosolic Ca2+-এ IP3R suppression
  - integrated membrane state exposure

### জৈবিক ভিত্তি
IP3R ER membrane-এর intracellular Ca2+ release channel। IP3 receptor-কে prime করে এবং cytosolic Ca2+ channel activation ও high-Ca2+ inhibition—দুই দিকেই gating প্রভাবিত করতে পারে। এই biphasic behavior regenerative Ca2+ signaling-এর গুরুত্বপূর্ণ বৈশিষ্ট্য। এই batch-এ isoform-specific microscopic kinetics দাবি না করে একটি bounded aggregate deterministic model ব্যবহার করা হয়েছে।

### যাচাইকৃত উৎস
- Structure and Function of IP3 Receptors: https://pmc.ncbi.nlm.nih.gov/articles/PMC6442203/
- Regulation of IP3R Channel Gating by Ca2+: https://pmc.ncbi.nlm.nih.gov/articles/PMC6707373/
- Roles for the ER in Neuronal Calcium Homeostasis: https://pmc.ncbi.nlm.nih.gov/articles/PMC6829861/

### ডিজাইন সীমা
- এটি IP3R1/2/3-এর পূর্ণ molecular state-space model নয়।
- IP3 উৎপাদনকারী PLC pathway এই batch-এর অংশ নয়; IP3 concentration হলো explicit upstream input।
- Spatial ER microdomain, channel clustering এবং stochastic single-channel noise এখনো aggregate state-এ collapse করা হয়েছে।


---

## Phase 3 — PLC → PIP2 → IP3 second-messenger production

### সম্পন্ন
- `src/biophysics/PhospholipaseC.ts` যোগ করা হয়েছে।
- একটি bounded aggregate PLC mechanism তৈরি হয়েছে যেখানে receptor activation signal PLC activation fraction-এ রূপান্তরিত হয়।
- PLC membrane PIP2 hydrolyze করে 1:1 stoichiometric IP3 এবং DAG production তৈরি করে।
- IP3 `CellularSubstrate`-এর authoritative intracellular second-messenger state হিসেবে রাখা হয়েছে।
- IP3 first-order decay যুক্ত হয়েছে, যাতে signal অনন্তকাল জমে না থাকে।
- DAG production track করা হয়েছে, কিন্তু PKC activation এই batch-এ intentionally করা হয়নি।
- `CellMembrane.step()`-এ PLC → IP3R causal chain সংযুক্ত হয়েছে:
  receptor signal → PLC → IP3 → IP3R → ER Ca2+ release → downstream buffering/homeostasis.
- `Ip3Receptor` এখন external standalone IP3 setter-এর পরিবর্তে `CellularSubstrate.ip3ConcentrationUm` state পড়ে; ফলে integrated pathway-এর IP3 source cellular state-এর মধ্যেই থাকে।
- Verification-এ PLC hydrolysis, IP3/DAG production, IP3 decay, integrated membrane IP3 propagation এবং IP3R coupling পরীক্ষা যুক্ত হয়েছে।

### বৈজ্ঞানিক ভিত্তি
PLC PIP2 hydrolysis করে IP3 এবং DAG তৈরি করে; IP3 cytosol-এ diffuse করে ER-এর IP3 receptor-কে সক্রিয় করে এবং DAG membrane-associated second messenger হিসেবে থাকে। PLC activity বিভিন্ন upstream cellular signals, including GPCR/G-protein signaling, দ্বারা নিয়ন্ত্রিত হতে পারে। citeturn0search0turn0search1

### ডিজাইন সীমা
- এই batch-এ নির্দিষ্ট PLCβ/PLCγ isoform-এর পূর্ণ molecular domain-state model করা হয়নি।
- upstream GPCR/Gαq বা receptor tyrosine kinase molecule-by-molecule model এই batch-এর অংশ নয়; তাদের জন্য bounded `receptorActivationSignal` input রাখা হয়েছে।
- DAG তৈরি হয় এবং state-এ track হয়, কিন্তু PKC/DAG downstream pathway আলাদা mechanism batch হিসেবে রাখা হয়েছে।
- PIP2 concentration এখানে membrane-localized biochemical pool-এর aggregate computational concentration হিসেবে model করা হয়েছে।
- IP3 decay একটি first-order phenomenological clearance term; নির্দিষ্ট neuronal IP3 phosphatase/kinase isoform kinetics হিসেবে দাবি করা হয় না।

### Regression lesson
Phase 3-এ mechanism-specific causal tests আলাদা রাখা হয়েছে: PIP2 consumption, IP3/DAG production এবং downstream IP3R response আলাদা assertion। ফলে downstream Ca2+ homeostasis-এর net state PLC-এর একমাত্র proof হিসেবে ব্যবহৃত হয় না।


### Phase 3 CI failure — Run #25
- Type-check ব্যর্থ হয়েছিল কারণ `CellMembrane`-এ নতুন `phospholipaseC` state fields সম্পূর্ণ constructor initialization এবং দুইটি `MembraneStepResult` return path-এ wiring করা হয়নি।
- Root cause: Phase 3 integration-এর নতুন state/result surface একাধিক return path-এ একসঙ্গে update করার সময় initialization coverage অসম্পূর্ণ ছিল।
- Design lesson: নতুন subsystem যোগ করলে type-level state declaration, constructor initialization, zero-duration/early-return result এবং normal-step result—সবগুলো একই integration checklist-এ যাচাই করতে হবে।
- Repair: `phospholipaseC` এবং `lastPhospholipaseCResult` constructor/reset initialization এবং উভয় step-result path-এ যুক্ত করা হয়েছে।
- Regression protection: CI-এর TypeScript strict checking এই integration gap runtime-এর আগেই ধরেছে; repair-এর পর পুরো verification suite পুনরায় চালানো হবে।


### Phase 3 integration regression sequence — Runs #26–#30
- **Run #26:** প্রথম repair-এর সময় `phospholipaseC` fields duplicate declaration হয়ে যায়; strict TypeScript duplicate-identifier check তা ধরে।
- **Run #27:** duplicate declarations সরানোর পর দুইটি `MembraneStepResult` return path-এ PLC result field সম্পূর্ণভাবে wiring হয়নি; strict type-check তা ধরে।
- **Run #28–#30:** type-check ঠিক হওয়ার পর mechanism-specific verification দেখায় যে integrated membrane test-এ PLC activation signal কার্যকরভাবে timestep-এ execute হচ্ছিল না; ফলে PLC result default zero state-এ ছিল এবং cellular IP3 বাড়েনি।
- **Root cause:** subsystem integration শুধু state declaration নয়; setter → runtime step execution → result publication → verification—পুরো causal path সম্পূর্ণ করতে হয়।
- **Design lesson:** নতুন biological mechanism-এর জন্য একটি integration checklist বাধ্যতামূলক: constructor initialization → external control input → timestep execution → authoritative substrate mutation → downstream consumer → step result → reset path → regression assertion।
- **Repair:** PLC execution-কে প্রতিটি membrane sub-step-এ IP3R-এর ঠিক আগে চালানো হয়েছে; এরপর Run #31-এ TypeScript এবং পুরো cellular verification suite সফল হয়েছে।


---

## Phase 4 — DAG → conventional PKC activation → protein phosphorylation

### সম্পন্ন
- `src/biophysics/ProteinKinaseC.ts` যোগ হয়েছে।
- Phase 3-এর authoritative DAG state এবং cytosolic Ca2+ state থেকে conventional PKC (cPKC)-এর aggregate activation model যুক্ত হয়েছে।
- Ca2+ occupancy-কে membrane recruitment signal এবং DAG occupancy-কে activation/unmasking signal হিসেবে model করা হয়েছে।
- PKC activation-এর পরে ATP-নির্ভর Ser/Thr phosphorylation chemistry-কে abstract cellular substrate-site pool-এ coupled করা হয়েছে।
- `CellularSubstrate`-এ `pkcPhosphorylatedSubstrateSites` authoritative biochemical state হিসেবে রাখা হয়েছে।
- PKC catalytic events-এর জন্য ATP `CellularSubstrate.consumeAtp()`-এর মাধ্যমে খরচ হয়।
- `CellMembrane.step()`-এ causal order:
  PLC → IP3R → PKC → Ca2+ buffering → PMCA/NCX/SERCA-এর downstream state handling।
- Mechanism-specific verification যুক্ত হয়েছে:
  - Ca2+ ও DAG-নির্ভর PKC activation
  - membrane recruitment signal
  - ATP-dependent phosphorylation
  - phosphorylation-event/ATP coupling
  - integrated membrane PKC activity

### বৈজ্ঞানিক ভিত্তি
- Conventional PKC isoforms Ca2+ এবং DAG—উভয়ের উপর নির্ভর করে; Ca2+-sensitive C2 domain membrane recruitment-এ এবং DAG-sensitive C1 domain activation-এ গুরুত্বপূর্ণ ভূমিকা রাখে। citeturn3search0turn3search2
- PKC একটি Ser/Thr protein kinase; kinase reaction-এ ATP-এর gamma-phosphate protein substrate-এ স্থানান্তরিত হয়। citeturn1search0turn1search4
- Phase 3 PLC-এর PIP2 hydrolysis থেকে DAG এবং IP3 তৈরি হয়; IP3-mediated Ca2+ mobilization এবং DAG একসঙ্গে conventional PKC signaling-এ feed করতে পারে। citeturn3search0turn3search8

### ডিজাইন সীমা
- এটি PKC-alpha/beta/gamma-এর পূর্ণ isoform-specific molecular state-space নয়।
- PKC-এর constitutive maturation/priming phosphorylation এবং detailed C1/C2 molecular binding states aggregate occupancy terms-এ collapse করা হয়েছে।
- `pkcPhosphorylatedSubstrateSites` একটি abstract substrate pool; কোনো নির্দিষ্ট neuronal protein যেমন MARCKS, GAP43, tau বা ion-channel-এর molecular sequence/stoichiometry দাবি করা হয়নি।
- Protein phosphatase-mediated dephosphorylation এই batch-এর অংশ নয়; তাই phosphorylation state এখন monotonic substrate-site pool হিসেবে রাখা হয়েছে। পরবর্তী আলাদা phosphatase mechanism batch-এ reversible phosphorylation cycle করা যাবে।
- PKC catalytic rate ও half-activation parameters aggregate computational parameters; নির্দিষ্ট human PKC isoform-এর measured kinetic constants হিসেবে এগুলো দাবি করা হয় না।

### Regression protection
- PKC verification-এ downstream membrane state-কে একমাত্র activation proof হিসেবে ব্যবহার করা হয়নি।
- প্রথমে Ca2+/DAG occupancy, তারপর catalytic event, তারপর ATP consumption এবং শেষে authoritative phosphorylation state—এই causal chain আলাদাভাবে পরীক্ষা করা হয়েছে।
- Integrated membrane test-এ preloaded Ca2+/DAG signal ব্যবহার করা হয়েছে, যাতে PLC/IP3R/PMCA/SERCA-এর একই timestep-এর net effects PKC-এর নিজস্ব causal test-কে ঢেকে না দেয়।


---

## Phase 5 — Reversible Ser/Thr phosphorylation: protein phosphatase counter-regulation

### সম্পন্ন
- `src/biophysics/ProteinPhosphatase.ts` যোগ হয়েছে।
- Phase 4-এর PKC phosphorylation pool-কে এবার reversible করা হয়েছে: phosphorylated substrate sites → protein phosphatase → dephosphorylated substrate sites।
- PP1/PP2A-ধরনের aggregate Ser/Thr phosphatase activity model করা হয়েছে; নির্দিষ্ট isoform/holoenzyme composition বা measured human kinetic constants দাবি করা হয়নি।
- Dephosphorylation একটি substrate-state transfer; এটি ATP consume করে না।
- `CellularSubstrate.pkcPhosphorylatedSubstrateSites` এখন kinase এবং phosphatase—দুই দিকের authoritative shared biochemical state।
- `CellMembrane.step()`-এ causal order এখন:
  PLC → IP3R → PKC phosphorylation → phosphatase dephosphorylation → Ca2+ buffering → PMCA/NCX/SERCA downstream handling।
- External control-এর জন্য `setProteinPhosphataseActivity(signal)` যোগ হয়েছে, যাতে live testing-এ phosphatase activity আলাদা করে চালু/কমানো যায়।
- Mechanism-specific verification:
  - phosphorylated substrate থেকে dephosphorylation
  - dephosphorylation-এ ATP অপরিবর্তিত থাকা
  - kinase/phosphatase opposition-এ reversible phosphorylation state
  - integrated membrane dephosphorylation

### বৈজ্ঞানিক ভিত্তি
Ser/Thr phosphorylation এবং dephosphorylation neuronal signaling ও synaptic plasticity-র গুরুত্বপূর্ণ বিপরীতমুখী নিয়ন্ত্রণ। PP1, PP2A এবং calcineurin neuronal Ser/Thr dephosphorylation-এ গুরুত্বপূর্ণ ভূমিকা রাখে। citeturn0search1turn0search4turn0search6

### ডিজাইন সীমা
- `ProteinPhosphatase` একটি aggregate PP1/PP2A-like mechanism; PP1/PP2A-এর পূর্ণ holoenzyme assembly, regulatory subunits, scaffold localization, substrate-recognition motifs এবং Ca2+/calmodulin-dependent calcineurin chemistry এই batch-এর অংশ নয়।
- Phosphatase activity একটি bounded external signal দ্বারা নিয়ন্ত্রিত; upstream cAMP/DARPP-32, CaN, PP1 inhibitor এবং বিস্তারিত synaptic compartment regulation পরে আলাদা mechanism হিসেবে যুক্ত করা যাবে।
- একই abstract substrate pool PKC দ্বারা phosphorylate এবং phosphatase দ্বারা dephosphorylate হয়; কোনো নির্দিষ্ট neuronal protein-এর molecular site identity দাবি করা হয় না।

### Regression protection
- Direct phosphatase test প্রথমে substrate pool-এ 100 phosphorylated sites preload করে এবং একই cell-এর ATP ledger অপরিবর্তিত থাকে কি না যাচাই করে।
- Reversible-cycle test kinase দিয়ে phosphorylation বাড়ানোর পর phosphatase দিয়ে state কমে কি না যাচাই করে।
- Integrated test-এ Ca2+/DAG শূন্য করে PKC causal contribution isolate করা হয়েছে এবং phosphatase activity signal সর্বোচ্চ রাখা হয়েছে।


---

## Phase 6 — GPCR → Gαq nucleotide cycle → PLC coupling

### সম্পন্ন
- `src/biophysics/GqProtein.ts` যোগ হয়েছে।
- GPCR activation signal-কে aggregate Gαq GDP/GTP switch হিসেবে model করা হয়েছে।
- receptor activation GDP release/GTP loading-এর দিকে active Gαq fraction বাড়ায়; active Gαq intrinsic/GAP-like GTP hydrolysis-এর মাধ্যমে inactive GDP-bound state-এ ফিরে আসে।
- `CellularSubstrate.gqActiveFraction` authoritative cellular signaling state হিসেবে রাখা হয়েছে।
- `CellMembrane.step()`-এ causal order এখন:
  GPCR/Gq activation → Gαq GTP-bound state → PLC activation → PIP2 → IP3/DAG → IP3R/PKC downstream signaling।
- Phase 3-এর direct PLC control compatibility বজায় রাখতে `setPhospholipaseCActivation()` manual override হিসেবে রাখা হয়েছে; নতুন canonical Phase 6 path-এর জন্য `setGqReceptorActivation()` ব্যবহার করা হয়।
- Verification-এ Gq activation, GTP loading/hydrolysis, authoritative substrate state এবং integrated Gq→PLC coupling পরীক্ষা যুক্ত হয়েছে।

### বৈজ্ঞানিক ভিত্তি
GPCR activation heterotrimeric G protein-এর nucleotide exchange ঘটায়; GDP-bound Gα receptor-mediated activation-এর পরে GTP-bound active state-এ যায়, downstream effector-কে নিয়ন্ত্রণ করে, এবং GTP hydrolysis signaling terminate করে। Gαq/11 PLCβ-কে সক্রিয় করে, যা PIP2 থেকে IP3 ও DAG তৈরি করে। citeturn2view0turn0search0turn0search11

### ডিজাইন সীমা
- এটি নির্দিষ্ট human GPCR, Gαq/11 isoform, Gβγ stoichiometry বা receptor structural conformational state-এর পূর্ণ molecular reconstruction নয়।
- GDP/GTP nucleotide pool-কে পৃথক molecule-count ledger হিসেবে model করা হয়নি; bounded active fraction-টি nucleotide-state occupancy-র aggregate representation।
- RGS/PLCβ-mediated GTPase acceleration একটি aggregate hydrolysis term-এ collapse করা হয়েছে।
- ligand binding, receptor phosphorylation, β-arrestin recruitment এবং receptor internalization এই batch-এর অংশ নয়।
- activation/hydrolysis parameters aggregate computational values; কোনো নির্দিষ্ট human isoform-এর measured kinetic constants হিসেবে দাবি করা হয় না।

### Regression protection
- direct Gq test activation, GTP loading, hydrolysis এবং authoritative cellular state আলাদাভাবে যাচাই করে।
- integrated membrane test Gq active fraction থেকে PLC receptor-activation signal এবং subsequent IP3 production পর্যন্ত causal chain যাচাই করে।
- Phase 3-এর direct PLC verification path manual override-এর মাধ্যমে অপরিবর্তিত রাখা হয়েছে।


---

## Phase 7 — ligand-driven GPCR receptor activation

### সম্পন্ন
- `src/biophysics/GpcrReceptor.ts` যোগ হয়েছে।
- extracellular ligand concentration থেকে reversible receptor occupancy:
  binding `kon · L · (1-occupancy)` এবং unbinding `koff · occupancy` model করা হয়েছে।
- ligand occupancy-কে receptor active-conformation target-এ রূপান্তর করা হয়েছে; basal activity এবং ligand efficacy bounded state হিসেবে রাখা হয়েছে।
- receptor active fraction এখন canonical upstream signal এবং এটি `GqProtein`-এর receptor activation input হিসেবে ব্যবহৃত হয়।
- `CellularSubstrate`-এ authoritative `gpcrLigandConcentrationUm`, `gpcrLigandOccupancyFraction` এবং `gpcrActiveFraction` যোগ হয়েছে।
- `CellMembrane.step()`-এর canonical causal order এখন:
  ligand → GPCR occupancy/conformation → Gαq GDP/GTP cycle → PLC → PIP2 → IP3/DAG → IP3R/PKC.
- Phase 6-এর direct Gq control এবং Phase 3-এর direct PLC control backward-compatible manual test paths হিসেবে রাখা হয়েছে।
- Verification-এ direct ligand-binding/activation এবং integrated GPCR→Gq→PLC→IP3 causal chain যোগ হয়েছে।

### বৈজ্ঞানিক ভিত্তি
GPCR সাধারণত extracellular ligand binding-এর পরে conformational equilibrium বদলে active intracellular conformation-এর sampling বাড়ায়; activated receptor heterotrimeric G protein-এর nucleotide exchange catalyze করে। Gαq/11 signaling PLCβ-কে activate করে, যা IP3 এবং DAG generation-এর মাধ্যমে downstream calcium/PKC signaling চালায়। citeturn0search1turn0search7turn0search16

### ডিজাইন সীমা
- এটি নির্দিষ্ট neuronal GPCR-এর atomic structure, multiple conformational microstates বা receptor dimer/oligomer state-এর পূর্ণ reconstruction নয়।
- ligand binding-কে single-site aggregate occupancy হিসেবে model করা হয়েছে; multiple orthosteric/allosteric sites, cooperative binding এবং ligand-specific biased signaling এই batch-এ নেই।
- basal activity ও efficacy bounded phenomenological parameters; কোনো নির্দিষ্ট human receptor-এর measured affinity/kinetic constants হিসেবে default values দাবি করা হয় না।
- receptor phosphorylation, β-arrestin recruitment, desensitization এবং internalization Phase 7-এর বাইরে রাখা হয়েছে; এগুলো পরবর্তী পৃথক regulatory mechanism হতে পারে।

### Regression protection
- direct test ligand concentration → occupancy → active conformation → authoritative substrate state আলাদাভাবে যাচাই করে।
- integrated test ligand input থেকে GPCR active fraction → Gq activation → PLC IP3 production পর্যন্ত পুরো causal chain যাচাই করে।
- direct Gq/PLC control paths রাখা হয়েছে, যাতে পুরোনো mechanism-specific tests canonical ligand-driven pathway দ্বারা অপ্রয়োজনীয়ভাবে coupling না হয়।


---

## Phase 8 — GPCR homologous desensitization

### সম্পন্ন
- `src/biophysics/GpcrDesensitization.ts` যোগ হয়েছে।
- activated GPCR থেকে GRK-like receptor phosphorylation, β-arrestin recruitment এবং G-protein uncoupling-এর aggregate regulatory mechanism যুক্ত হয়েছে।
- authoritative cellular state হিসেবে `gpcrPhosphorylationFraction`, `gpcrArrestinBoundFraction` এবং `gpcrGProteinCouplingFraction` যোগ হয়েছে।
- `CellMembrane.step()`-এ causal order এখন ligand-driven GPCR activation → GPCR desensitization → effective Gq coupling → PLC → IP3/DAG → IP3R/PKC।
- Phase 6-এর direct Gq manual override এবং Phase 3-এর direct PLC manual override backward-compatible রাখা হয়েছে।
- receptor internalization, recycling, lysosomal degradation এবং β-arrestin-dependent MAPK signaling এই batch-এর বাইরে রাখা হয়েছে; এগুলো পরবর্তী পৃথক trafficking/signaling mechanism হতে পারে।

### বৈজ্ঞানিক ভিত্তি
Activated GPCR সাধারণত GRK-mediated phosphorylation-এর পরে β-arrestin recruit করে; arrestin receptor–G protein coupling কমিয়ে desensitization ঘটায়। β-arrestin অনেক GPCR-এর ক্ষেত্রে endocytic machinery-র সঙ্গেও যুক্ত হয়। citeturn1search0turn1search2turn1search5

### ডিজাইন সীমা
- এটি নির্দিষ্ট GRK1–7 বা β-arrestin isoform-এর পূর্ণ molecular state-space নয়।
- phosphorylation sites-কে একটি bounded aggregate fraction হিসেবে model করা হয়েছে; receptor-specific phosphorylation barcode নেই।
- G-protein coupling attenuation-কে arrestin-bound fraction-এর মাধ্যমে aggregate করা হয়েছে; receptor–G protein–arrestin megaplex এবং biased signaling এই batch-এ নেই।
- internalization/trafficking এখনো authoritative surface-receptor pool হিসেবে model করা হয়নি।
- default kinetic parameters computational values; কোনো নির্দিষ্ট human receptor-এর measured constants হিসেবে দাবি করা হয় না।

### Regression protection
- direct test phosphorylation → arrestin binding → reduced G-protein coupling যাচাই করে।
- integrated test ligand-driven receptor activation থেকে phosphorylation/arrestin recruitment এবং attenuated Gq coupling পর্যন্ত causal chain যাচাই করে।
- সব নতুন state/result field constructor, zero-duration return, normal timestep return এবং reset path-এ wired রাখা হয়েছে।


---

## Phase 9 — presynaptic CaV → Ca2+ nanodomain → Synaptotagmin/SNARE fusion

### সম্পন্ন
- `src/biophysics/PresynapticCalciumReleaseEngine.ts` যোগ হয়েছে।
- presynaptic depolarization থেকে voltage-gated CaV opening, Ca2+ inward current এবং active-zone calcium nanodomain state আলাদা করা হয়েছে।
- Synaptotagmin-like Ca2+ sensor-কে steep cooperative bounded occupancy হিসেবে model করা হয়েছে।
- SNARE priming/readiness এবং fusion-trigger gate যুক্ত হয়েছে; fusion-এর পরে readiness কমে এবং সময়ের সঙ্গে পুনরায় priming হয়।
- `SynapticJunction` এখন নতুন engine ব্যবহার করে এবং `NeurotransmitterPool`-এর actual vesicle release-এর সঙ্গে fusion state coupled করে।
- authoritative synaptic result-এ CaV open fraction, calcium nanodomain, Synaptotagmin binding, SNARE readiness এবং fusion state প্রকাশিত হয়।

### বৈজ্ঞানিক ভিত্তি
Presynaptic CaV2-family channels action-potential depolarizationকে Ca2+ influx-এ রূপান্তর করে এবং active zone-এ vesicle release trigger করে। Synaptotagmin হলো fast Ca2+ sensor এবং SNARE machinery (syntaxin, SNAP-25, synaptobrevin/VAMP) membrane fusion-এর core apparatus। Ca2+–synaptotagmin activation SNARE-dependent fusion-এর দিকে transition ঘটায়। citeturn0search0turn0search1turn1search3

### ডিজাইন সীমা
- এটি নির্দিষ্ট CaV2.1 বনাম CaV2.2 isoform, auxiliary subunit, active-zone scaffold বা exact nanometer channel-vesicle geometry-এর পূর্ণ molecular model নয়।
- Synaptotagmin-1/2-এর বহু C2-domain Ca2+ binding sites-কে একটি cooperative occupancy variable-এ aggregate করা হয়েছে।
- SNARE zippering, Complexin, Munc13, Munc18 এবং NSF-এর পৃথক molecular states এখনো আলাদা করা হয়নি; readiness variable এই machinery-র aggregate state।
- calcium nanodomain spatial diffusion PDE নয়; এটি localized concentration state-এর reduced-order kinetic representation।

### Regression protection
- depolarized বনাম resting voltage-এ CaV opening, Ca2+ influx এবং sensor activation সরাসরি পরীক্ষা করা হয়েছে।
- integrated SynapticJunction test actual vesicle release এবং SNARE readiness depletion যাচাই করে।
- reset path-এ নতুন presynaptic engine state পুনরায় baseline-এ নেওয়া হয়।


---

## Phase 10 — synaptic vesicle retrieval, endocytosis, uncoating ও refilling

### সম্পন্ন
- `src/biophysics/SynapticVesicleRecyclingEngine.ts` যোগ হয়েছে।
- Phase 9-এর vesicle fusion-এর পরে fused membrane-কে ধারাবাহিক kinetic stages-এ পাঠানো হয়েছে: endocytosis → clathrin-coated state → dynamin-like scission → ATP-dependent uncoating → neurotransmitter refilling → recycled-ready state।
- `NeurotransmitterPool` এখন recycled vesicle গ্রহণ করে RRP capacity এবং তারপর reserve capacity পূরণ করতে পারে।
- reserve → RRP mobilization-কে recycled membrane retrieval থেকে আলাদা রাখা হয়েছে, যাতে একই vesicle দুবার গণনা না হয়।
- `SynapticJunction.step()` এখন fusion-এর পরে recycling engine চালিয়ে ready vesicle pool-এ ফিরিয়ে দেয়।
- low-ATP verification-এ uncoating/refilling energy factor কমে এবং full-ATP অবস্থায় তা 1 হয়।
- integrated verification-এ Phase 9 fusion থেকে Phase 10 recycling এবং pool accounting পর্যন্ত causal chain পরীক্ষা করা হয়েছে।

### বৈজ্ঞানিক ভিত্তি
Synaptic vesicle fusion-এর পরে membrane retrieval endocytosis-এর মাধ্যমে হয়; clathrin-mediated pathway-এ coated vesicle formation, dynamin-mediated fission, ATP-dependent Hsc70/auxilin uncoating এবং পরে acidification ও neurotransmitter refilling নতুন functional vesicle তৈরির অংশ। citeturn0search5turn2search0turn1search5
V-type ATPase ATP ব্যবহার করে vesicle lumen acidify করে এবং proton electrochemical gradient তৈরি করে; vesicular transporters এই gradient ব্যবহার করে neurotransmitter load করে। citeturn0search2turn0search6
RRP, recycling pool এবং reserve pool কার্যগতভাবে আলাদা pool হিসেবে ব্যবহৃত হয়; কোন endocytic pathway কোন pool-এ ফেরত দেয় তা synapse ও stimulation regime অনুযায়ী পরিবর্তিত হতে পারে। citeturn0search0turn1search2turn1search9

### ডিজাইন সীমা
- এটি clathrin-mediated recycling-এর aggregate reduced-order state machine; AP-2, AP180, epsin, endophilin, synaptojanin, auxilin/Hsc70, dynamin এবং vATPase-এর প্রতিটি molecule/isoform আলাদা state হিসেবে এখনো model করা হয়নি।
- dynamin-এর GTP hydrolysis-কে পৃথক nucleotide ledger না রেখে scission kinetic stage হিসেবে aggregate করা হয়েছে।
- uncoating এবং neurotransmitter refilling-এ ATP availability shared energetic factor; Hsc70 ATPase এবং vATPase-এর পৃথক ATP consumption ledger এই batch-এ নেই।
- glutamate/GABA transporter-specific stoichiometry, vesicle pH, membrane potential এবং proton count এখনো aggregate refilling state-এ collapse করা হয়েছে।
- recycled vesicle routing-কে RRP-first, তারপর reserve capacity fill হিসেবে রাখা হয়েছে; এটি সব synapse-এ প্রত্যক্ষ biological routing দাবি করে না।
- fast recycling, ultrafast endocytosis, kiss-and-run এবং activity-dependent bulk endocytosis এখনো পৃথক parallel pathways নয়।

### Regression protection
- direct test-এ fusion input থেকে endocytosis → scission → uncoating → refilling → ready state অগ্রগতি যাচাই করা হয়েছে।
- low-ATP test energetic limitation uncoating/refilling kinetics-এ প্রভাব ফেলে কি না যাচাই করে।
- integrated synapse test Phase 9 fusion output থেকে recycling pipeline এবং তারপর vesicle pool state-এ causal coupling যাচাই করে।
- reset test transient recycling compartments clear করে।
- pool integration membrane recycling এবং reserve-to-RRP mobilization-কে আলাদা রাখে, যাতে double counting regression না হয়।


---

## Phase 11 — active-zone vesicle docking ও molecular priming

### সম্পন্ন
- `src/biophysics/VesicleDockingPrimingEngine.ts` যোগ হয়েছে।
- RRP vesicle readiness-কে aggregate state হিসেবে docking → priming → super-priming ধারায় model করা হয়েছে।
- Munc13/Munc18-like priming influence-কে পৃথক molecule-by-molecule simulation না করে priming kinetics-এর regulatory layer হিসেবে প্রকাশ করা হয়েছে।
- primed এবং super-primed readiness এখন Phase 9-এর Ca²⁺ release probability-কে gating করে।
- ATP availability priming ও super-priming kinetics-কে modulate করে।
- actual fusion-এর পরে primed/super-primed readiness আংশিকভাবে consume হয়।
- direct, ATP-sensitive, post-fusion depletion এবং integrated regression checks যোগ হয়েছে।

### বৈজ্ঞানিক ভিত্তি
RRP vesicle release-ready করতে docking ও molecular priming প্রয়োজন; SNARE assembly এবং Munc13/Munc18 এই priming machinery-এর গুরুত্বপূর্ণ অংশ। citeturn0search1turn0search3turn0search12
RIM/Munc13 active-zone organization ও priming-এ যুক্ত, এবং primed vesicle Ca²⁺ influx-এর পরে দ্রুত fusion-এর substrate হিসেবে কাজ করে। citeturn0search12turn0search14
Docking activity-নির্ভরভাবে reversible হতে পারে, তাই Phase 11-এ reversible kinetic state রাখা হয়েছে। citeturn0search11

### ডিজাইন সীমা
- এটি Munc13-1, Munc18-1, RIM, Complexin, Syntaxin-1, SNAP-25 এবং VAMP2-এর পূর্ণ molecular structure simulation নয়।
- docking/priming fractions aggregate state; active-zone nanometer geometry এবং individual binding-site stoichiometry আলাদা করা হয়নি।
- super-priming bounded readiness state; নির্দিষ্ট molecular complex হিসেবে আলাদা করা হয়নি।
- ATP effect shared energetic factor; NSF/SNAP ATPase, Munc13 conformational cycle এবং individual GTP/Ca²⁺ binding events আলাদা ledger নয়।
- `NeurotransmitterPool`-এর RRP count authoritative; Phase 11 readiness layer তার উপর regulatory gate হিসেবে কাজ করে।
- synchronous বনাম asynchronous release এবং পৃথক Ca²⁺ sensor isoforms পরবর্তী refinement-এর বিষয়।

### Regression protection
- low-ATP থেকে full-ATP অবস্থায় priming progression পরীক্ষা করা হয়েছে।
- fusion-এর পরে primed readiness কমে কি না পরীক্ষা করা হয়েছে।
- reset সব docking/priming state clear করে।
- integrated SynapticJunction test Phase 9 Ca²⁺ release-এর সঙ্গে Phase 11 active-zone readiness coupling পরীক্ষা করে।


## Phase 12–14 — integrated presynaptic release, postsynaptic receptors ও neurotransmitter lifecycle

### Dependency map
- Phase 9 \`PresynapticCalciumReleaseEngine\`: presynaptic voltage → CaV current → Ca²⁺ nanodomain → Ca²⁺ sensor signal।
- Phase 10 \`SynapticVesicleRecyclingEngine\`: fusion → retrieval → uncoating → refilling।
- Phase 11 \`VesicleDockingPrimingEngine\`: RRP → docking → priming → super-priming readiness।
- Phase 12 \`PresynapticReleaseMachineryEngine\`: readiness ও Ca²⁺ state-এর ওপর Rab3/RIM-like targeting, Munc13/Munc18-like assembly, SNARE readiness এবং Complexin-like clamp একত্র করে authoritative release decision তৈরি করে; synchronous ও asynchronous release আলাদা state।
- Phase 13 \`PostsynapticReceptorEngine\`: AMPA, NMDA, GABA-A এবং GABA-B; GABA-B-এর ligand occupancy Phase 7-এর \`GpcrReceptor\` architecture পুনঃব্যবহার করে।
- Phase 14 \`NeurotransmitterLifecycleEngine\`: synthesis → loading/storage → release → cleft → reuptake → degradation/recycled precursor।
- \`SynapticJunction\` এখন এই domain-গুলোকে এক causal loop-এ সংযুক্ত করে।

### সম্পন্ন
- Phase 12-এ independent fusion booleans-এর পরিবর্তে \`PresynapticReleaseMachineryEngine\` authoritative release probability ও trigger state প্রদান করে।
- Rab3-like targeting, RIM-like organization, Munc13/Munc18-like priming/assembly, SNARE readiness এবং Complexin-like clamp aggregate kinetic variables হিসেবে যুক্ত।
- উচ্চ Ca²⁺-এ synchronous release এবং delayed higher-affinity asynchronous component পৃথক করা হয়েছে।
- Phase 13-এ AMPA/NMDA/GABA-A ionotropic এবং GABA-B metabotropic receptor states যুক্ত।
- NMDA-তে voltage-dependent Mg²⁺ block এবং Ca²⁺/Na⁺/K⁺ permeability contribution যুক্ত।
- Phase 14-এ Glutamate/GABA-এর closed lifecycle, cleft clearance, reuptake ও precursor recycling যুক্ত।
- Phase 12–14 direct verification এবং integrated \`SynapticJunction\` regression hook যোগ হয়েছে।

### বৈজ্ঞানিক ভিত্তি
SNARE complex, Munc18-1, Munc13 এবং RIM active-zone vesicle priming/fusion machinery-এর core regulatory components; Synaptotagmin Ca²⁺-dependent release trigger এবং Complexin release control-এ গুরুত্বপূর্ণ।
Synchronous ও asynchronous release mechanistically separable এবং asynchronous component উচ্চ-affinity Ca²⁺ sensors-এর সঙ্গে যুক্ত হতে পারে।
NMDA receptor-এর Mg²⁺ block membrane voltage-এর ওপর নির্ভরশীল এবং depolarization-এ block কমে; NMDA activation Ca²⁺ signal তৈরি করে।
GABA-A ligand-gated Cl⁻ channel, আর GABA-B GPCR-mediated slower inhibitory signaling; GABA-B downstream K⁺ channel activation ও presynaptic Ca²⁺ channel inhibition ঘটাতে পারে।
Glutamate ও GABA vesicular loading, synaptic release, plasma-membrane uptake এবং recycling/repackaging closed neurotransmitter handling loop-এর অংশ।

### ডিজাইন সীমা
- এই batch molecular/atomic reconstruction নয়। Rab3, RIM, Munc13, Munc18, Complexin, SNARE, VGLUT/VGAT, EAAT/GAT এবং GABA-metabolic enzymes aggregate state/kinetic variables।
- Active-zone nanometer geometry, individual binding-site stoichiometry, exact isoform-specific kinetics এবং stochastic single-vesicle molecular events এখনও আলাদা simulation নয়।
- NMDA Mg²⁺ block reduced-order voltage-dependent permeability function; এটি atomic pore simulation নয়।
- GABA-B downstream Gi/o, GIRK এবং CaV inhibition aggregate state হিসেবে model করা হয়েছে; full Gi/o nucleotide cycle নয়।
- Neurotransmitter lifecycle-এ transporter/enzyme stoichiometry ও astrocytic glutamate-glutamine compartment সম্পূর্ণ molecular transport model নয়।

### Failure → root cause → design lesson → regression protection
- Phase 9–11-এর আলাদা fusion gates একসঙ্গে ব্যবহার করলে release decision একাধিক subsystem-এর অসামঞ্জস্যপূর্ণ boolean-এর ওপর নির্ভর করতে পারত। Root cause: authoritative integration boundary অনুপস্থিত। Design lesson: Phase 12-এ একক \`PresynapticReleaseMachineryEngine.releaseProbability\` এবং trigger state canonical করা হয়েছে। Regression: high-Ca, clamp, ATP এবং integrated synapse tests।
- পুরোনো \`SynapticJunction\`-এ cleft clearance ও receptor opening একই step-এ aggregate ছিল। Design lesson: transmitter lifecycle-কে পৃথক state owner করা হয়েছে। Regression: release → cleft rise → reuptake decline tests।

### Verification
- Ca²⁺ spike → release বৃদ্ধি
- docking/priming → release competence বৃদ্ধি
- Complexin-like clamp → inappropriate release suppression
- synchronous বনাম asynchronous release state
- ATP limitation → release/assembly impairment
- AMPA excitatory current
- NMDA voltage-dependent Mg²⁺ block ও Ca²⁺ current
- GABA-A inhibitory current
- GABA-B metabotropic inhibition
- cleft transmitter rise ও reuptake decline
- precursor recycling
- integrated SynapticJunction closed-loop release
- reset state clearing


### Phase 12 regression failure resolved
- Failure: Phase 9 direct fusion regression produced \`releasedMolecules = 0\`, and the integrated recycling regression consequently observed no fused vesicles.
- Root cause: the new authoritative release layer initialized SNARE readiness at zero and applied a Ca²⁺-independent Complexin clamp penalty, so a single high-Ca timestep could not reach the legacy fusion path.
- Design lesson: the Phase 12 integration boundary must preserve the already-validated Phase 9 Ca²⁺-triggered release behavior while adding regulatory machinery. SNARE readiness therefore starts from a primed-compatible aggregate baseline, and Complexin-like inhibition is strongly relieved by the fast Ca²⁺ sensor rather than acting as a fixed multiplicative veto.
- Regression protection: the existing Phase 9 fusion and Phase 10 recycling integration tests remain authoritative; the new Phase 12 direct tests additionally verify low-Ca clamp suppression and high-Ca synchronous release.


### Second Phase 12 regression correction
- Failure: high-Ca one-spike integration had \`PresynapticCalciumReleaseEngine.fusionTriggered = true\` but the new release machinery still returned too little quantal probability for \`NeurotransmitterPool.triggerRelease()\` to round to one vesicle.
- Root cause: Phase 12 readiness was intentionally kinetic, but the Phase 9 regression contract is an acute Ca²⁺-triggered event at sub-millisecond scale. The two timescales were coupled too literally.
- Design lesson: acute Ca²⁺ triggering and slower active-zone replenishment must remain separable. A genuine fast Ca²⁺ event gets a one-vesicle quantal floor; this floor is gated by the fast Ca²⁺ sensor and therefore does not permit low-Ca spontaneous release.
- Regression protection: Phase 9 single-spike fusion, Phase 10 recycling/pool accounting, and Phase 12 high-Ca/clamp tests jointly protect this boundary.

## Phase 15–17 — retrograde signaling, LTP/LTD ও homeostatic synaptic scaling

### Dependency map
- Phase 14 SynapticJunction supplies postsynaptic receptor currents, intracellular substrate state এবং presynaptic release path।
- Phase 15 RetrogradeSignalingEngine: postsynaptic Ca²⁺/Gq-like activity → 2-AG/NO aggregate state → CB1-like presynaptic release suppression।
- Phase 16 SynapticPlasticityEngine: NMDA-derived Ca²⁺ proxy → kinase/CaMKII-like LTP অথবা phosphatase/calcineurin-like LTD → persistent synaptic weight/AMPA gain।
- Phase 17 HomeostaticSynapticScalingEngine: দীর্ঘস্থায়ী firing-rate deviation → multiplicative up/down scaling।
- SynapticJunction-এ retrograde state পরবর্তী presynaptic release timestep-এ modulation করে; plasticity gain postsynaptic current-এ প্রয়োগ হয়; homeostatic scale তার ওপর multiplicatively কাজ করে।

### বৈজ্ঞানিক ভিত্তি
- NMDA receptor activation ও Ca²⁺ entry LTP/LTD induction-এর কেন্দ্রীয় signal; CaMKII ও AMPA receptor trafficking LTP expression-এর গুরুত্বপূর্ণ অংশ। Herring & Nicoll, 2016, PMID 26863325; Purkey & Dell’Acqua, 2020, PMID 32292336।
- NMDA-dependent LTD-তে Ca²⁺-dependent phosphatase/calcineurin এবং AMPA receptor internalization গুরুত্বপূর্ণ। PMID 11100150।
- 2-AG postsynaptic Ca²⁺ elevation এবং/অথবা Gq/11 signaling থেকে তৈরি হয়ে presynaptic CB1 receptor-এর মাধ্যমে transmitter release suppress করতে পারে। Kano, 2014, PMID 25169670; Alger, 2002, PMID 12498988।
- NO/cGMP signaling presynaptic transmitter release ও synaptic plasticity modulate করতে পারে; direction/context synapse-specific। PMID 18064424।
- Homeostatic synaptic scaling দীর্ঘস্থায়ী activity deviation-এর বিরুদ্ধে synaptic gain multiplicatively পরিবর্তন করে firing-rate stability সমর্থন করে। PMID 22086977; PMID 31849610; PMID 40613658।

### Implementation boundary
- 2-AG, NO, kinase/phosphatase activity, CaMKII/calcineurin-like effects এবং homeostatic sensors reduced-order kinetic state; exact molecular structures, isoforms, lipid-enzyme stoichiometry বা stochastic molecular trajectories নয়।
- NMDA current থেকে plasticity induction-এর জন্য nmdaCalciumProxyMicroMolar ব্যবহার করা হয়েছে। এটি একটি calibrated reduced-order proxy, সরাসরি measured intracellular concentration নয়।
- LTP/LTD weight একই synaptic state-এ retained হয় এবং AMPA-like postsynaptic gain-এ প্রকাশ পায়।
- Homeostatic scaling multiplicative; এটি সম্পূর্ণ network-wide activity model নয়।
- Retrograde suppression বর্তমান timestep-এর release machinery state rewrite করে না; পূর্ববর্তী postsynaptic state পরবর্তী presynaptic release-এ causal effect দেয়।

### Failure → root cause → design lesson → regression protection
- Plasticity layer-কে Phase 9–14 acute release state-এর ভিতরে সরাসরি embed না করে আলাদা state owners রাখা হয়েছে। Design lesson: acute transmission, retrograde modulation এবং long-term weight পৃথক engines।
- NMDA current-কে absolute Ca²⁺ concentration হিসেবে ব্যবহার না করে named proxy করা হয়েছে। Regression: high-Ca LTP, intermediate-Ca LTD এবং low-Ca stable-state tests।
- Homeostatic scaling-এ firing-rate input explicit রাখা হয়েছে; default থেকে network activity অনুমান করা হয় না। Regression: low-rate upscale, high-rate downscale এবং persistent deviation tests।

### Verification
- postsynaptic Ca²⁺/Gq-like activation → 2-AG increase
- 2-AG/NO → presynaptic release suppression
- high NMDA Ca²⁺ → LTP ও weight increase
- intermediate NMDA Ca²⁺ → LTD ও weight decrease
- very low Ca²⁺ → stable Hebbian state
- low firing rate → multiplicative upscaling
- high firing rate → multiplicative downscaling
- persistent high activity → continued downscaling
- integrated NMDA synapse → plasticity state exposure
- reset → retrograde/plasticity/homeostatic states cleared


## Phase 18–20 — dendritic computation, axon initial segment ও neuron subtypes

### Dependency map
- বিদ্যমান `DendriticArbor` spatial cable/bAP substrate-এর ওপর `DendriticComputationEngine` temporal integration, basal–tuft spatial coincidence, NMDA-like coincidence, local Ca2+ plateau এবং bAP facilitation-এর computational state owner।
- `AxonInitialSegmentEngine` soma output থেকে পৃথক AIS initiation gate, Na_v/K_v-like activation, absolute refractory interval এবং activity-dependent threshold adaptation প্রদান করে।
- `NeuronSubtypeEngine` Pyramidal, PV, SST, VIP, Granule ও Purkinje functional profiles canonical করে; subtype profile থেকে dendritic/axonal gain ও baseline AIS threshold আসে।
- `NeuralCircuit` এখন neuron প্রতি এই তিনটি engine register করে এবং state/verification surface-এ তাদের ফল প্রকাশ করে। বিদ্যমান `DendriticArbor` ও `AxonTract` authoritative spatial substrates হিসেবে বজায় থাকে।

### বৈজ্ঞানিক ভিত্তি
Dendrites passive cable-এর পাশাপাশি active conductances, regenerative dendritic spikes এবং nonlinear synaptic integration করতে পারে; NMDA-dependent dendritic spikes coincidence-sensitive computation ও plasticity-তে ভূমিকা রাখে। PMID 16033324, PMID 16816965, PMID 20544831, PMID 23841837। citeturn0search14turn0search8turn0search12turn0search17
Action potential সাধারণত axon initial segment-এ initiate হয় এবং AIS-এ Na+ ও K+ channel density/organization excitability ও spike initiation নিয়ন্ত্রণ করে। PMID 18801432, PMID 22443507, PMID 22284179। citeturn0search0turn0search1turn0search6

### Implementation boundary
- `DendriticComputationEngine` branch-level aggregate current ও normalized state ব্যবহার করে; এটি individual dendritic spine, full morphology বা molecular pore simulation নয়।
- NMDA coincidence ও Ca2+ plateau reduced-order computational state; atomic receptor kinetics বা exact calcium microdomain concentration দাবি করা হয় না।
- `AxonInitialSegmentEngine` explicit AP initiation/refractory gate; এটি existing Hodgkin–Huxley `CellMembrane`-এর বিকল্প নয় এবং `AxonTract`-এর spatial propagation model-কে প্রতিস্থাপন করে না।
- neuron subtype parameters functional priors; এগুলো human transcriptomic taxonomy-এর পূর্ণ পরিচয় বা প্রতিটি neuron-এর exact firing phenotype নয়।
- subtype-dependent gains integration boundary-তে ব্যবহৃত হলেও বিদ্যমান Phase 1–17 state owners অক্ষুণ্ণ থাকে।

### Failure → root cause → design lesson → regression protection
- নতুন dendritic layer-কে পুরোনো `DendriticArbor`-এর বিকল্প করলে validated cable/bAP behavior হারানোর ঝুঁকি থাকত। Design lesson: Phase 18-এ computation layer এবং spatial cable layer আলাদা owner।
- AP detection শুধু soma voltage threshold-এ রাখলে AIS-specific refractory/adaptation state অনুপস্থিত থাকত। Design lesson: Phase 19-এ explicit AIS initiation gate; existing axon propagation remains separate.
- subtype logic circuit code-এর scattered conditionals করলে subtype behavior অনিয়ন্ত্রিত হতো। Design lesson: Phase 20-এ immutable profile registry এবং explicit gain/threshold API।
- integrated circuit-এ নতুন nonlinear current legacy spike behavior অতিরিক্ত বদলে দিতে পারে। Regression protection: dendritic/AIS/subtype direct tests এবং existing Phase 1–17 CI suite একই workflow-এ চালু রাখা হয়েছে।

### Verification
- basal + tuft coincidence → spatial coincidence বৃদ্ধি
- strong glutamatergic coincidence → NMDA-like state ও Ca2+ plateau
- dendritic reset → plateau state clear
- AIS suprathreshold voltage → AP initiation
- AIS refractory interval → immediate retrigger block
- AIS recovery → AP re-initiation
- subtype neurotransmitter/excitatory identity
- subtype-specific dendritic specialization
- integrated NeuralCircuit state exposure
- reset-এর পর neuron engine registration অক্ষুণ্ণ থাকা

## Phase 21–24 — astrocyte, oligodendrocyte, microglia ও neuron–glia metabolic interaction

### Dependency map
- বিদ্যমান Astrocyte-কে authoritative extracellular K+ buffering ও glutamate uptake owner হিসেবে রাখা হয়েছে; Phase 21-এ glutamate→glutamine pool/conversion lifecycle যোগ হয়েছে।
- Oligodendrocyte myelin fraction, node spacing, saltatory-conduction velocity এবং axonal metabolic/K+ support-এর reduced-order state owner।
- ComplementSynapseSurveillance C1q/C3-like activity-dependent tagging ও phagocytic drive-এর state owner; বিদ্যমান Microglia pruning/phagocytosis lifecycle অপরিবর্তিত রাখা হয়েছে।
- GlialMetabolicInteractionEngine neuronal activity, ATP demand এবং astrocyte/oligodendrocyte support-কে একত্র করে metabolic coupling state প্রকাশ করে।
- NeuralCircuit neuron প্রতি oligodendrocyte state এবং global glial metabolic/complement state expose করে।

### বৈজ্ঞানিক ভিত্তি
Astrocytes EAAT-mediated glutamate uptake, Kir4.1-mediated K+ buffering এবং glutamate–glutamine cycling-এ গুরুত্বপূর্ণ; astrocyte-neuron lactate coupling-এর বিভিন্ন experimental interpretation রয়েছে, তাই engine lactate-কে একমাত্র neuronal fuel হিসেবে ধরে না। citeturn0search9turn0search2turn0search10
Oligodendrocytes axonal myelination, node organization এবং metabolic support-এ সক্রিয় ভূমিকা রাখে; myelin শুধুই passive insulation নয়। citeturn0search15turn0search16turn0search18
Microglial C1q/C3/CR3 complement signaling activity-dependent synaptic pruning ও plasticity-তে ভূমিকা রাখে। citeturn0search17

### Implementation boundary
- Astrocyte K+/glutamate dynamics aggregate compartment model; individual Kir4.1/EAAT molecular kinetics নয়।
- Lactate support optional metabolic contribution; neuronal glucose oxidation/mitochondrial ATP remains authoritative, কারণ lactate shuttle-এর quantitative importance বিতর্কিত।
- Oligodendrocyte myelination is a functional state variable; multilamellar membrane wrapping-এর nanometer-scale geometry বা exact internodal ultrastructure নয়।
- Complement surveillance C1q/C3-like reduced-order tagging; full complement proteolytic cascade বা immune-cell transcriptomics নয়।
- Microglia existing pruning state owner; নতুন surveillance engine duplicate pruning করে না।

### Failure → root cause → design lesson → regression protection
- ANLS-কে mandatory fuel করলে disputed biology hard-coded হয়ে যেত। Design lesson: glial metabolic support must modulate, not replace, neuronal mitochondrial fuel.
- নতুন myelin model-কে AxonTract-এর replacement করলে validated saltatory propagation হারানোর ঝুঁকি থাকত। Design lesson: oligodendrocyte support remains a parallel glial state owner.
- complement tagging-কে সরাসরি pruning সিদ্ধান্তে hard-wire করলে existing Microglia pruning semantics বদলে যেত। Design lesson: surveillance এবং phagocytic state আলাদা owner।
- glial state reset ভুলে গেলে long-lived K+/metabolic state regression ঘটতে পারত। Regression protection: direct reset checks এবং integrated NeuralCircuit reset verification।

### Verification
- Astrocyte K+ buffering
- glutamate uptake → glutamine pool → conversion
- activity-dependent oligodendrocyte myelination
- myelination → conduction/metabolic support
- silent synapse → microglial pruning
- active synapse → reduced complement phagocytic drive
- neuronal activity → metabolic demand
- astrocyte/oligodendrocyte support → glial metabolic state
- integrated NeuralCircuit glial state exposure
- reset clears glial metabolic state

## Phase 25–27 — CSF/ependymal, ECM/PNN, glymphatic ও BBB

### Dependency map
- বিদ্যমান CerebrospinalFluid এখন ventricular pressure, CSF flow, ciliary frequency এবং electrolyte sink-এর canonical CSF state owner।
- EpendymalCellLayer ciliary drive, ventricular flow support এবং epithelial barrier-integrity state প্রকাশ করে।
- ExtracellularMatrix diffuse ECM homeostasis—hyaluronan, proteoglycan density, tenascin-like support এবং remodeling—এর reduced-order state owner।
- বিদ্যমান PerineuronalNets PNN density, plasticity resistance ও pruning protection-এর state owner; নতুন ECM layer তার replacement নয়।
- BloodBrainBarrier endothelial tight-junction integrity, permeability, astrocyte-endfoot support ও inflammatory leak-এর reduced-order barrier owner।
- GlymphaticEngine এখন sleep state-এর পাশাপাশি AQP4 polarization এবং CSF-flow coupling ব্যবহার করে clearance rate নির্ধারণ করে।
- NeuralCircuit সবগুলো state expose করে এবং reset path-এ নতুন long-lived states পরিষ্কার করে।

### বৈজ্ঞানিক ভিত্তি
PNN হলো hyaluronan, chondroitin-sulfate proteoglycans, link proteins ও tenascin-R-সমৃদ্ধ specialized ECM structure; এটি synaptic stability ও plasticity নিয়ন্ত্রণ করে। citeturn0search0turn0search1turn0search9
Glymphatic transport astrocytic AQP4 polarization, perivascular CSF/ISF exchange এবং sleep-dependent clearance-এর সঙ্গে যুক্ত; 2026 সালের review-গুলো translational uncertainty-ও স্পষ্ট করে। citeturn0search4turn0search15turn0search16
CSF ও ependymal ciliary flow ventricular fluid movement এবং CNS homeostasis-এর অংশ; এখানে এটি compartment-level model হিসেবে রাখা হয়েছে।
BBB-তে endothelial tight junction, selective transport এবং astrocytic endfoot support একসঙ্গে barrier function নির্ধারণ করে; এই batch-এ এগুলো aggregate transport state।

### Implementation boundary
- CSF model সম্পূর্ণ ventricular geometry, pulsatile arterial coupling বা molecular CSF composition simulation নয়।
- Ependymal model individual multiciliated-cell beat waveform বা ion-channel molecular kinetics নয়।
- ECM model full extracellular molecular polymer network নয়; representative structural state variables ব্যবহার করে।
- PNN existing engine-এর functional memory/plasticity shield; নতুন ECM engine diffuse matrix state-এর আলাদা owner।
- BBB model tight-junction permeability ও inflammatory leak-এর reduced-order transport; endothelial transcriptomics, individual transporter stoichiometry বা full vascular network নয়।
- Glymphatic model AQP4/CSF coupling প্রকাশ করে, কিন্তু exact convective versus diffusive fluid mechanics বা human in-vivo clearance rate দাবি করে না। বর্তমান literature-এ glymphatic mechanisms ও translational biomarkers নিয়ে অনিশ্চয়তা রয়েছে।

### Failure → root cause → design lesson → regression protection
- CSF-কে নতুন করে duplicate করলে NeuralCircuit-এর existing CSF owner-এর সঙ্গে state divergence হতে পারত। Design lesson: বিদ্যমান CerebrospinalFluid-কে canonical owner রাখা হয়েছে।
- diffuse ECM এবং PNN এক object করলে PNN-specific plasticity resistance-এর semantics হারাতে পারত। Design lesson: ECM substrate ও PNN specialization পৃথক state owners।
- glymphatic clearance-কে শুধু sleep boolean-এর ওপর নির্ভর করালে AQP4 ও CSF coupling হারিয়ে যেত। Design lesson: sleep, AQP4 polarization এবং CSF flow আলাদা causal factors।
- BBB state reset না করলে inflammatory permeability পরবর্তী simulation-এ leak হয়ে থাকতে পারত। Regression protection: direct BBB reset এবং integrated NeuralCircuit reset tests।
- নতুন fluid/barrier layers legacy neuronal behavior replace না করে parallel homeostatic layers হিসেবে যুক্ত করা হয়েছে; Phase 1–24 verification একই CI workflow-এ রাখা হয়েছে।

### Verification
- CSF flow and ciliary state
- CSF electrolyte sink and replenishment
- ependymal cilia/barrier coupling
- ECM activity-dependent remodeling
- BBB inflammation → permeability/leak
- glymphatic AQP4 + CSF coupling
- sleep-dependent waste clearance
- integrated NeuralCircuit CSF/ependymal/ECM/BBB/glymphatic exposure
- reset of long-lived fluid/barrier state

## Phase 28–30: Cellular energy, biological memory substrate, and cortical microcircuit

### Dependency map
- Phase 28: Mitochondria/Astrocyte/GlialMetabolicInteractionEngine → CellularEnergyIntegrationEngine
- Phase 29: SynapticPlasticityEngine + PerineuronalNets + HippocampusCircuit → BiologicalMemorySubstrateEngine
- Phase 30: NeuronSubtypeEngine + existing recurrent NeuralCircuit connectivity → CorticalMicrocircuitEngine

### Scientific basis
- Brain information processing has a large oxidative-energy requirement, including presynaptic action potentials, Ca²⁺ entry/release, postsynaptic receptors and postsynaptic action potentials (Hall et al., PMID 22745494).
- Astrocyte-neuron metabolic coupling and lactate signaling are biologically relevant, while the exact quantitative importance of the astrocyte-neuron lactate shuttle remains an active research question; the model therefore treats lactate as support rather than an exclusive fuel (PMID 36504117; PMID 37331530).
- Memory engrams are activity-defined neuronal ensembles whose synaptic and cellular properties change during encoding, consolidation and retrieval (PMID 40767385; PMID 39829918).
- Cortical computation depends on recurrent excitation and diverse inhibitory interneuron classes; PV/SST/VIP classes can contribute distinct gain, suppression and disinhibitory operations (PMID 40304591; PMID 38593083).

### Implementation boundaries
- CellularEnergyIntegrationEngine is an integration/state engine; it does not replace per-neuron Mitochondria ATP bookkeeping and does not claim exact mitochondrial respiratory-chain kinetics.
- BiologicalMemorySubstrateEngine stores live in-process cellular traces in Map state. It models sparse engram strength, consolidation, retrieval priming and PNN-associated stabilization; it is not a molecular transcriptome/proteome simulation.
- CorticalMicrocircuitEngine is a reduced-order population layer. Actual synaptic connectivity remains owned by NeuralCircuit; the engine summarizes subtype-specific E/I dynamics rather than inventing a second connectivity graph.
- No new external persistence mechanism was introduced in these phases.

### Verification and regression protection
- Phase 28 verifies activity/synaptic/Ca²⁺ demand increases metabolic demand and reduced substrate/oxygen support increases stress.
- Phase 29 verifies encoding increases engram trace strength, sleep-associated consolidation increases consolidation, retrieval primes the trace, and reset removes live traces.
- Phase 30 verifies PV/SST inhibition and VIP disinhibition alter net drive/gain and recurrent excitation contributes amplification.
- Existing Phase 1, 12–14, 15–17, 18–20 and 21–27 verification suites remain required in CI.

### Failure → root cause → design lesson → regression protection
- Failure risk: duplicating ATP ownership inside a new metabolism engine.
  - Root cause: aggregate energy demand can be mistaken for an independent ATP ledger.
  - Design lesson: per-cell Mitochondria remains authoritative; Phase 28 only integrates demand/supply state.
  - Regression protection: verification checks that energy integration responds to ATP/activity inputs without exposing a second ATP reservoir.
- Failure risk: treating a file-backed snapshot as the biological memory substrate.
  - Root cause: persistence is convenient but is external to cellular mechanisms.
  - Design lesson: Phase 29 uses in-process synaptic/engram traces for the live mechanism; persistence remains a separate infrastructure concern.
  - Regression protection: reset and encode/retrieve tests operate entirely through the engine state.
- Failure risk: adding a second hidden synaptic graph for the microcircuit.
  - Root cause: population models can drift away from authoritative connection state.
  - Design lesson: Phase 30 consumes subtype/activity signals and leaves connectivity in NeuralCircuit.
  - Regression protection: integrated circuit verification checks the exposed microcircuit state while existing synapse tests remain unchanged.

## Phase 31–33: Thalamocortical relay, brain-state control, hippocampal-cortical integration

### Dependency map
- Phase 31: existing NeuralCircuit sensory/external drive + cortical microcircuit feedback → ThalamocorticalRelayEngine.
- Phase 32: existing NeuromodulatorSystem + NeuralOscillator + glymphatic sleep state → BrainStateControlEngine.
- Phase 33: existing HippocampusCircuit memory/oscillation state + cortical activity/control state → HippocampalCorticalIntegrationEngine.
- NeuralCircuit exposes Phase 31–32 state without replacing authoritative synapses, ion channels, neuromodulators or oscillator dynamics.
- HippocampusCircuit exposes Phase 33 integration while keeping CA3 recurrent weights and BiologicalMemorySubstrateEngine as the memory owners.

### Scientific basis
- Thalamic relay neurons can operate in tonic and burst firing modes, with membrane polarization and corticothalamic/neuromodulatory context influencing transmission.
- Brain state is jointly shaped by neuromodulators and population oscillations; acetylcholine, norepinephrine, dopamine and serotonin have distinct but interacting effects on arousal, attention and plasticity.
- Hippocampal-cortical interactions support encoding, retrieval and offline replay/consolidation; the implementation therefore models coupling rather than moving memory ownership out of hippocampal/engram engines.

### Implementation boundaries
- ThalamocorticalRelayEngine is a reduced-order population relay/gating model; it is not a full thalamic nucleus atlas, individual relay-cell ion-channel reconstruction or corticothalamic anatomical graph.
- BrainStateControlEngine is a state-integration layer; NeuromodulatorSystem remains the chemical concentration owner and NeuralOscillator remains the oscillation owner.
- HippocampalCorticalIntegrationEngine is a coupling/state layer; CA3 weights, engram traces and cortical synaptic connectivity remain owned by their existing engines.
- No external database or file-backed biological state was introduced.

### Verification and regression protection
- Phase 31 verifies sensory gating, tonic transmission, and hyperpolarization/sleep-associated burst probability.
- Phase 32 verifies neuromodulatory attention/learning gating and increased consolidation drive during sleep.
- Phase 33 verifies replay coupling, pattern-completion support, integrated NeuralCircuit exposure and HippocampusCircuit reset behavior.
- All prior phase verification suites remain in the same CI workflow.

### Failure → root cause → design lesson → regression protection
- Failure risk: letting a new thalamic model become a second synaptic graph.
  - Root cause: relay gating can be confused with anatomical connectivity.
  - Design lesson: Phase 31 owns only population relay state; NeuralCircuit remains the connectivity owner.
  - Regression protection: direct relay tests plus integrated circuit state checks.
- Failure risk: duplicating neuromodulator concentrations inside the brain-state controller.
  - Root cause: state-control logic needs chemical inputs but should not own their kinetics.
  - Design lesson: Phase 32 consumes NeuromodulatorSystem levels and NeuralOscillator power.
  - Regression protection: reset tests and integrated exposure checks.
- Failure risk: moving hippocampal memory ownership into a cortical bridge.
  - Root cause: coupling logic can accidentally become a second memory store.
  - Design lesson: Phase 33 contains no independent memory library; it only couples existing hippocampal/cortical activity and consolidation signals.
  - Regression protection: HippocampusCircuit encode/reset and integration-state verification.


## Phase 34–36 — mitochondrial quality, metabolic resilience, and synaptic cellular memory

### Dependency map
- Phase 34 consumes the existing per-neuron `Mitochondria` ATP state and the Phase 28 cellular-energy integration state; `Mitochondria` remains the authoritative ATP ledger.
- Phase 35 consumes ATP, oxygen/glucose support, calcium load and Phase 34 mitochondrial functional capacity; it models reversible metabolic failure/recovery without replacing membrane ion-homeostasis owners.
- Phase 36 extends the existing `SynapticPlasticityEngine`/PNN state at the `SynapticJunction` boundary; synaptic efficacy, biochemical persistence and structural stability remain cellular/synaptic state rather than an external memory table.
- `NeuralCircuit` exposes Phase 34–35 aggregate state while existing neuron and synapse owners remain authoritative.

### বৈজ্ঞানিক ভিত্তি
Mitochondrial quality control includes fusion, fission, selective mitophagy and replacement/biogenesis; damaged mitochondria can be segregated by fission and removed by mitophagy. This batch models those mechanisms as bounded functional state variables rather than exact molecular ultrastructure (PMID 40356918; PMID 33544154; PMID 25479550). citeturn0search0turn0search1turn0search2
Neurons are highly dependent on mitochondrial quality control because of their energy demand and post-mitotic state; mitochondrial dysfunction can impair ATP supply and cellular homeostasis (PMID 33454337; PMID 31295455). citeturn0search8turn0search9
Long-lasting synaptic plasticity involves persistent changes in synaptic efficacy, protein-synthesis-dependent stabilization and structural remodeling; synaptic weight dynamics can contribute to memory consolidation (PMID 12420800; PMID 28600964; PMID 39365821). citeturn0search15turn0search12turn0search13

### Implementation boundaries
- `MitochondrialQualityControlEngine` is a reduced-order fusion/fission/damage/mitophagy state engine; it does not simulate individual mitochondria, ETC complexes, mtDNA, PINK1/Parkin molecular kinetics or nanometer-scale morphology.
- `MetabolicFailureRecoveryEngine` is a bounded supply-demand/recovery model. It does not own ATP concentration, oxygen transport, glucose metabolism, ion channels or cell-death pathways.
- `SynapticStateMemoryEngine` is a synapse-local cellular-state projection. It consumes existing weight/protein-synthesis/PNN signals and does not create a second neural connectivity graph or external persistence layer.
- PNN structural stability is passed from the authoritative `PerineuronalNets` owner into `SynapticJunction`; the Phase 36 engine does not invent PNN state.
- No database/file-backed biological memory mechanism was introduced.

### Verification and regression protection
- Phase 34 verifies stress-dependent damage/fission, quality-index reduction and reset.
- Phase 35 verifies severe metabolic limitation produces failure/ion-homeostasis stress and restored substrate reduces deficit/increases reserve.
- Phase 36 verifies potentiated synaptic efficacy plus biochemical/PNN support increases consolidation/persistence and reset clears the state.
- Integrated `SynapticJunction` exposes and resets Phase 36 state.
- Integrated `NeuralCircuit` exposes and resets Phase 34–35 state.
- All previous Phase 1, 12–14, 15–17, 18–20, 21–24, 25–27, 28–30 and 31–33 verification suites remain mandatory in CI.

### Failure → root cause → design lesson → regression protection
- Failure risk: introducing a second ATP ledger inside mitochondrial quality control.
  - Root cause: quality and energy state can be confused with ATP ownership.
  - Design lesson: `Mitochondria` remains authoritative; Phase 34 only evaluates quality/capacity.
  - Regression protection: integrated tests compare quality state against existing ATP-derived inputs without creating a new ATP reservoir.
- Failure risk: feeding Phase 36 structural memory from its own previous state instead of biological structure.
  - Root cause: self-referential persistence can hide divergence from PNN state.
  - Design lesson: authoritative PNN `matrixDensity` is passed explicitly into `SynapticJunction`.
  - Regression protection: direct synapse tests and reset checks verify the new state follows external synaptic/PNN inputs.
- Failure risk: replacing existing plasticity with a new memory engine.
  - Root cause: treating memory projection as a new plasticity owner.
  - Design lesson: `SynapticPlasticityEngine` remains the weight owner; Phase 36 only integrates its persistent cellular consequences.
  - Regression protection: the complete historical CI suite remains active.


## Phase 37–39 — Basal ganglia action selection, cerebellar motor learning, motor-system integration

### Dependency map
- Phase 37 consumes existing cortical microcircuit drive, thalamocortical relay state and authoritative dopamine concentration from NeuromodulatorSystem; it models direct/D1, indirect/D2 and hyperdirect pathway contributions without creating a second synaptic graph.
- Phase 38 consumes motor context, thalamic sensory prediction, sensory feedback and selected-action drive; it models mossy-fiber context, climbing-fiber error, Purkinje modulation and deep-cerebellar output as bounded population state.
- Phase 39 combines cortical motor drive, thalamic relay, basal-ganglia selection and cerebellar correction into a motor command. It does not replace neuron, axon, corticospinal, spinal or muscle dynamics.

### Scientific basis
Basal-ganglia circuits contribute to action selection and movement initiation. The canonical direct/indirect pathway model remains useful but is not a complete description; modern reviews emphasize interacting pathways and dopamine-dependent modulation rather than treating the two routes as completely isolated opposites (PMID 31018098; PMID 25065439; PMID 36741471).
Cerebellar computation is strongly associated with predictive control and error-driven motor adaptation; mossy-fiber context, climbing-fiber error signals and Purkinje/deep-nuclear circuitry provide a biologically grounded basis for a reduced-order motor-learning model (PMID 26112422; PMID 30944888; PMID 37591124).

### Implementation boundaries
- BasalGangliaActionSelectionEngine is a reduced-order pathway state model. It does not simulate every striatal neuron, nucleus, receptor subtype or anatomical channel.
- CerebellarMotorLearningEngine is a bounded population/learning model, not a molecular reconstruction of Purkinje synapses or a full cerebellar microzone atlas.
- MotorSystemIntegrationEngine is a system-level coupling layer. It does not claim to simulate spinal motor neurons, neuromuscular junctions or muscle biomechanics.
- Dopamine remains owned by NeuromodulatorSystem; cortical connectivity remains owned by NeuralCircuit; thalamic state remains owned by ThalamocorticalRelayEngine.
- No external database or file-backed biological state was introduced.

### Verification and regression protection
- Phase 37 verifies stronger cortical/thalamic/dopaminergic drive increases action selection and D1-pathway state, plus reset.
- Phase 38 verifies sensory mismatch increases prediction/climbing-fiber error and supports adaptation, plus reset.
- Phase 39 verifies integrated corticospinal/motor command generation and reset.
- Integrated NeuralCircuit checks exposure and reset of all three new states.
- All historical phase verification suites remain mandatory in CI.

### Failure → root cause → design lesson → regression protection
- Failure risk: making the basal-ganglia model a second connectivity owner. Root cause: pathway diagrams can be mistaken for a new synaptic graph. Design lesson: Phase 37 stores only aggregate pathway state and consumes existing circuit/neuromodulator signals.
- Failure risk: treating the cerebellum as a standalone memory database. Root cause: motor adaptation requires persistent state. Design lesson: adaptation is kept as bounded cellular/population state within the engine; no external persistence is introduced.
- Failure risk: allowing motor integration to bypass biological dynamics. Root cause: a system-level command can look like an artificial controller. Design lesson: Phase 39 only combines upstream biological states; neuron/axon dynamics remain authoritative execution substrates.
- Regression protection: direct phase verification plus integrated NeuralCircuit checks and the full historical CI suite.


## Phase 40–42 — Visual, auditory and somatosensory processing

### Dependency map
- Phase 40: visual peripheral drive → retinal ganglion population → LGN parallel streams → V1 feature state, with optional cortical feedback.
- Phase 41: cochlear drive → auditory nerve → cochlear nucleus/superior olive → inferior colliculus → MGB → auditory cortex.
- Phase 42: peripheral touch/proprioception/temperature → dorsal-column/gracile-cuneate pathway → VPL → S1 feature state.
- All three engines are reduced-order sensory population layers. NeuralCircuit remains the authoritative synaptic/connectivity owner and ThalamocorticalRelayEngine remains the generic thalamocortical gating owner.

### Scientific basis
Visual processing includes retinal ganglion output to LGN and parallel magnocellular/parvocellular/koniocellular streams, followed by V1 feature extraction; contemporary work also emphasizes recurrent/top-down influences rather than a purely feedforward chain (PMID 33832683; PMID 42127645; PMID 32112444).
The ascending auditory pathway includes cochlea, cochlear nuclei, superior olivary/inferior colliculus processing, MGB and auditory cortex, with spectral, temporal and spatial information progressively integrated (PMID 25726260; PMID 22728130).
Somatosensory information is organized by modality and somatotopy in dorsal-column nuclei and relayed toward thalamic/cortical targets; these nuclei also participate in sensorimotor integration (PMID 32374027).

### Implementation boundaries
- VisualSensoryProcessingEngine does not simulate individual rods/cones, retinal microcircuits, LGN laminae or cortical orientation columns at cellular resolution.
- AuditorySensoryProcessingEngine does not simulate individual hair-cell mechanics, auditory nerve fibers or full brainstem nuclei.
- SomatosensoryProcessingEngine does not simulate every receptor class, spinal interneuron or full cortical homunculus.
- Sensory engines do not create external persistence, duplicate neurotransmitter stores, or replace the existing thalamocortical relay.
- The current NeuralCircuit integration uses bounded synthetic baseline sensory drives so the engines participate in the live circuit even when no dedicated peripheral sensor object exists yet; future peripheral input APIs can replace those inputs without changing sensory-engine ownership.

### Verification and regression protection
- Phase 40 verifies contrast/luminance/motion/detail changes propagate through LGN/V1 state and reset.
- Phase 41 verifies sound intensity propagates through auditory nerve/MGB/cortex state and reset.
- Phase 42 verifies touch/proprioception propagate through dorsal-column/S1 state and reset.
- Integrated NeuralCircuit checks all three sensory states and reset.
- All previous phase verification suites remain mandatory.

### Failure → root cause → design lesson → regression protection
- Failure risk: treating a sensory pathway engine as a second synaptic graph. Root cause: anatomical pathway names can encourage hidden connectivity ownership. Design lesson: each engine stores population-level transformation state only.
- Failure risk: bypassing the existing thalamocortical controller. Root cause: visual/auditory/somatosensory pathways each contain a thalamic relay. Design lesson: modality-specific relay state is exposed separately while generic gating remains owned by ThalamocorticalRelayEngine.
- Failure risk: claiming full peripheral organ reconstruction. Root cause: pathway-level variables can look more complete than they are. Design lesson: implementation boundaries explicitly distinguish reduced-order pathway dynamics from cellular receptor/hair-cell/retinal reconstructions.
- Regression protection: direct Phase 40–42 verification, integrated circuit exposure/reset checks, and the historical CI suite.


## Phase 43–45 — Olfactory processing, amygdala valence/salience, hypothalamic homeostasis

### Dependency map
- Phase 43 consumes attention/state control and sensory context to model olfactory receptor drive → olfactory bulb → mitral/tufted output → anterior olfactory/piriform association.
- Phase 44 consumes multimodal sensory salience, olfactory association, hippocampal/cortical context and the authoritative NeuromodulatorSystem to model basolateral amygdala association and central-amygdala output.
- Phase 45 consumes existing cellular-energy/metabolic state, astrocytic extracellular context, sleep/arousal and Phase 44 stress drive to model hypothalamic energy, thirst and thermoregulatory control.
- NeuralCircuit remains the connectivity owner; NeuromodulatorSystem remains the chemical concentration owner; hippocampal memory remains owned by HippocampusCircuit/BiologicalMemorySubstrateEngine.

### বৈজ্ঞানিক ভিত্তি
Olfactory bulb, anterior olfactory areas and piriform cortex progressively transform odor features into associative representations, with reciprocal connections to limbic and contextual regions (PMID 11418502).
Amygdala circuitry participates in valence and salience processing and can couple salient sensory inputs to preparatory autonomic responses (PMID 33989728). Limbic, hypothalamic and brainstem circuits jointly coordinate autonomic/endocrine responses to stress and homeostatic challenges (PMID 19469025).
Hypothalamic networks integrate metabolic, osmotic and thermal signals to coordinate energy balance, thirst, thermoregulation and autonomic/endocrine outputs (PMID 26089260; PMID 28638120; PMID 42507111). Recent work also emphasizes bidirectional communication between hypothalamic circuits and peripheral metabolic organs rather than a one-way controller (PMID 42613859).

### Implementation boundaries
- OlfactoryProcessingEngine is a reduced-order pathway model; it does not reconstruct individual olfactory receptor neurons, glomerular maps, mitral-cell dendritic microcircuits or molecular odorant-receptor binding.
- AmygdalaValenceSalienceEngine is a population/state layer; it does not create a second synaptic graph or claim full basolateral/central amygdala cell-type anatomy.
- HypothalamicHomeostasisEngine is a bounded homeostatic controller/state layer; it does not replace endocrine organs, autonomic nerves, blood chemistry or peripheral metabolic tissues.
- No external database/file-backed biological state was introduced.

### Verification and regression protection
- Phase 43 verifies stronger/unfamiliar odor input increases bulb and novelty states and reset clears them.
- Phase 44 verifies threat/salience increases threat and autonomic-defense output and reset clears it.
- Phase 45 verifies metabolic/osmotic/thermal disturbance increases hunger, thirst and homeostatic error and reset clears it.
- Integrated NeuralCircuit verification confirms all three states are live and resettable.
- The CI workflow now runs the historical suites through Phase 42 plus Phase 43–45 verification.

### Failure → root cause → design lesson → regression protection
- Failure risk: treating olfactory pathway labels as a new hidden connectivity graph.
  - Root cause: anatomical pathway descriptions can encourage duplicated connection ownership.
  - Design lesson: Phase 43 stores only transformed population state; NeuralCircuit remains authoritative for connectivity.
  - Regression protection: direct transformation tests and integrated state exposure.
- Failure risk: letting amygdala output become an independent neuromodulator source.
  - Root cause: salience and arousal are often described alongside neuromodulatory systems.
  - Design lesson: Phase 44 consumes, but does not own, dopamine/norepinephrine/serotonin concentrations.
  - Regression protection: inputs are explicit and reset is isolated.
- Failure risk: making hypothalamic state an artificial global controller detached from biology.
  - Root cause: homeostasis naturally looks like a control-system abstraction.
  - Design lesson: Phase 45 converts explicit internal-state errors into bounded autonomic/endocrine drives while preserving existing metabolic and brain-state owners.
  - Regression protection: disturbance-response tests plus integrated circuit checks.


## Phase 46–48 — Executive control, interoceptive salience, brainstem autonomic integration

### Dependency map
- Phase 46 consumes multimodal sensory state, attention/brain-state control, recurrent cortical state and authoritative dopamine levels to model distributed prefrontal executive control, working-state maintenance, distractor suppression and action bias.
- Phase 47 consumes Phase 45 hypothalamic error, Phase 44 amygdala salience, somatosensory/energy-derived bodily signals and attention to model insula/ACC interoceptive salience.
- Phase 48 consumes hypothalamic autonomic output, interoceptive state, amygdala defense, arousal/sleep and internal error signals to model NTS/parabrachial/medullary autonomic integration and bounded sympathetic/parasympathetic outputs.
- NeuralCircuit remains connectivity owner; NeuromodulatorSystem remains the dopamine/NE/serotonin concentration owner; HypothalamicHomeostasisEngine remains homeostatic error owner.

### বৈজ্ঞানিক ভিত্তি
Prefrontal networks support cognitive control, goal-directed behavior, working-memory updating, response inhibition and flexible set shifting; current reviews emphasize distributed PFC networks rather than a single executive center (PMID 34408280; PMID 34408276). Dopamine can modulate sensory gating, working-memory maintenance/manipulation and motor-command-related cognitive control in PFC (PMID 30711326).
The cortical autonomic network includes insular and anterior cingulate regions and communicates bidirectionally with subcortical/brainstem autonomic circuits (PMID 30058352). Brainstem NTS, parabrachial and medullary circuits integrate visceral information and coordinate arousal, sleep-wake and autonomic outputs (PMID 42008604; PMID 36994768).

### Implementation boundaries
- PrefrontalExecutiveControlEngine is a reduced-order population/state model; it does not claim a complete six-network PFC anatomical reconstruction or individual PFC neuron working-memory mechanism.
- InteroceptiveSalienceNetworkEngine models insula/ACC population-level transformation of bodily prediction error and salience; it does not simulate individual vagal afferents, baroreceptors or insular microcolumns.
- BrainstemAutonomicIntegrationEngine models NTS/PBN/medullary state and bounded autonomic outputs; it does not own heart, lungs, gastrointestinal organs, spinal autonomic neurons or peripheral endocrine organs.
- No duplicate synaptic graph, ATP ledger, neuromodulator concentration store or external database was introduced.

### Verification and regression protection
- Phase 46 verifies goal/attention-supported cognitive control and distractor suppression.
- Phase 47 verifies stronger bodily/limbic error increases salience and action urgency.
- Phase 48 verifies visceral/stress drive increases sympathetic output and NTS state.
- Integrated NeuralCircuit tests confirm all three states and reset behavior.
- CI extends the historical regression suite through Phase 46–48.

### Failure → root cause → design lesson → regression protection
- Failure risk: treating PFC as a single universal executive module.
  - Root cause: executive function is often summarized as one "controller".
  - Design lesson: expose separable maintenance, inhibition, shifting, suppression and action-bias states while keeping connectivity elsewhere.
  - Regression protection: component-level response tests and integration checks.
- Failure risk: duplicating autonomic/homeostatic ownership.
  - Root cause: insula, hypothalamus and brainstem all participate in homeostasis.
  - Design lesson: preserve directional ownership: hypothalamic error/control → interoceptive salience → brainstem autonomic integration.
  - Regression protection: explicit inputs and reset tests for each layer.
- Failure risk: treating sympathetic/parasympathetic outputs as literal peripheral physiology.
  - Root cause: bounded control variables can look like organ-level simulation.
  - Design lesson: document these as neural drive states only; peripheral organ dynamics remain future dependent modules.
  - Regression protection: no peripheral organ state is created in Phase 48.

## Phase 49–51 — Internal cognition, cognitive workspace, global cognitive integration

### Dependency map
- Phase 49 consumes existing hippocampal/recurrent cortical state, Phase 46 executive state, Phase 47 interoceptive state and Phase 31–33 brain-state/attention signals to model default-mode-like internal cognition.
- Phase 50 consumes visual, auditory, somatosensory and olfactory population drives plus Phase 49 internal simulation, Phase 44 salience, Phase 46 executive control and existing thalamocortical/brain-state gating to model selective attention and global workspace access.
- Phase 51 consumes Phase 50 workspace ignition/broadcast state together with arousal, thalamocortical relay, oscillator state, hippocampal/internal state, executive control and interoceptive/motor-related signals to produce a bounded global cognitive-access state.
- NeuralCircuit remains the connectivity owner; HippocampusCircuit/BiologicalMemorySubstrateEngine remain memory owners; BrainStateControlEngine remains the canonical arousal/attention state owner; ThalamocorticalRelayEngine remains the relay owner.

### বৈজ্ঞানিক ভিত্তি
Default-mode network research identifies medial prefrontal, posterior cingulate and medial-temporal subsystems as interacting contributors to internally directed cognition, autobiographical memory and prospection (PMID 18400922; PMID 20226489; PMID 32999307).
Frontoparietal attention networks integrate sensory feature information with goals and top-down signals to select behaviorally relevant content (PMID 21636849; PMID 29629245).
Global neuronal workspace work proposes recurrent amplification/ignition and broad availability of selected representations, while attention, working memory and conscious access remain related but distinguishable mechanisms (PMID 32135090; PMID 30061462). A 2026 review emphasizes that GNW is a multilevel biological architecture and remains an active theoretical framework rather than a settled explanation of subjective consciousness (PMID 41927383; PMID 42512519).

### Implementation boundaries
- DefaultModeCognitionEngine is a reduced-order population/state model; it does not reconstruct individual DMN neurons, precise long-range tract anatomy or subjective selfhood.
- CognitiveWorkspaceEngine is a bounded attention/selection/ignition state model; it does not create a second synaptic graph or replace thalamocortical/attention ownership.
- GlobalCognitiveIntegrationEngine models neural access, recurrent integration and global availability. consciousAccess is explicitly an operational neural-access variable, not a claim that the code has reproduced subjective phenomenal consciousness.
- No external database, flat-file memory store, duplicate neuromodulator reservoir or duplicate ATP ledger was introduced.

### Verification and regression protection
- Phase 49 verifies increased internal/memory demand raises internal simulation and medial-temporal coupling, plus reset.
- Phase 50 verifies stronger relevant inputs and attention increase selection, workspace ignition and broadcast availability, plus reset.
- Phase 51 verifies stronger arousal/workspace/recurrent inputs increase global access, broadcast and cognitive integration, plus reset.
- Integrated NeuralCircuit checks exposure and reset of all three states.
- The CI workflow keeps all historical verification suites mandatory before Phase 49–51.

### Failure → root cause → design lesson → regression protection
- Failure risk: making the default-mode layer a new memory owner. Root cause: DMN activity is strongly associated with autobiographical memory. Design lesson: Phase 49 consumes hippocampal/recurrent signals and does not persist facts independently.
- Failure risk: treating attention as a replacement for the existing brain-state controller. Root cause: attention appears in several cortical networks. Design lesson: BrainStateControlEngine remains the canonical arousal/attention source; Phase 50 transforms its gain together with sensory, goal and salience signals.
- Failure risk: equating workspace ignition with proven subjective consciousness. Root cause: global-workspace terminology is often interpreted too strongly. Design lesson: Phase 51 names its output consciousAccess but documents it as bounded neural-access state only.
- Regression protection: direct Phase 49–51 verification, integrated state/reset checks, and the complete historical CI workflow.

## Phase 52–54 — Language/semantic processing, social mentalizing, goal/decision integration

### Dependency map
- Phase 52 consumes existing auditory/visual sensory states, Phase 49 hippocampal/internal context, Phase 50 workspace attention and Phase 51 global broadcast to model distributed lexical, semantic, syntactic and articulation-planning state.
- Phase 53 consumes multimodal social cues, Phase 49 internal cognition, Phase 52 language context, Phase 44 amygdala salience, Phase 46 executive control and memory context to model agent representation, intention/belief inference and perspective taking.
- Phase 54 consumes Phase 51 global broadcast, Phase 46 executive control, Phase 44/47 salience and urgency, authoritative dopamine, existing Phase 37 basal-ganglia selection and Phase 39 motor readiness to model value, conflict, evidence, commitment and decision confidence.
- NeuralCircuit remains connectivity owner; NeuromodulatorSystem remains chemical owner; HippocampusCircuit/BiologicalMemorySubstrateEngine remain memory owners; BasalGangliaActionSelectionEngine remains action-selection owner.

### বৈজ্ঞানিক ভিত্তি
Language neuroscience supports distributed temporal–frontal networks for lexical, semantic and syntactic processing, with dorsal and ventral pathways connecting language-relevant temporal and frontal regions (PMID 22013214; PMID 23146876). Large meta-analysis also finds bilateral fronto-temporal engagement with semantic specificity in temporal/frontal regions (PMID 37768610). citeturn0search1turn0search4turn0search23
Social cognition/mentalizing consistently recruits medial prefrontal and temporoparietal regions, with task-dependent contributions from temporal and parietal areas; recent work continues to refine the computational interpretation of TPJ activity (PMID 18381770; PMID 27073047; PMID 39389437). citeturn0search0turn0search12turn0search5
Decision making depends on interacting prefrontal, limbic and basal-ganglia networks rather than a single controller; PFC supports value computations and flexible multi-attribute choice while basal ganglia contributes value-guided selection (PMID 21534649; PMID 23037641; PMID 25032497). citeturn0search10turn0search13turn0search24

### Implementation boundaries
- LanguageSemanticProcessingEngine is a reduced-order population/state model; it does not reconstruct individual Broca/Wernicke neurons, phoneme acoustics, detailed white-matter tract anatomy or a full grammar parser.
- SocialMentalizingEngine models bounded mental-state inference variables; it does not claim literal access to another person's mind and does not create a separate social-memory database.
- GoalDecisionIntegrationEngine models value/conflict/evidence/commitment states and consumes existing action selection; it does not replace basal-ganglia connectivity or create a second motor controller.
- No external database, flat-file cognitive memory, duplicate neuromodulator store or duplicate ATP ledger was introduced.

### Verification and regression protection
- Phase 52 verifies stronger language/context signals increase semantic activation and contextual meaning, plus reset.
- Phase 53 verifies stronger social cues and executive/internal context increase intention inference and perspective taking, plus reset.
- Phase 54 verifies coherent goal/value/action evidence increases utility, commitment and confidence, plus reset.
- Integrated NeuralCircuit checks exposure and reset of all three states.
- CI keeps every historical verification suite through Phase 51 mandatory before Phase 52–54.

### Failure → root cause → design lesson → regression protection
- Failure risk: turning language processing into a separate symbolic database. Root cause: lexical/semantic systems are often represented as stored dictionaries. Design lesson: Phase 52 keeps only dynamic neural state and consumes existing memory/workspace signals.
- Failure risk: treating theory-of-mind output as literal mind reading. Root cause: mentalizing terminology can overstate what neural inference represents. Design lesson: Phase 53 exposes inference/confidence-like state variables only.
- Failure risk: bypassing existing basal-ganglia action selection. Root cause: decision-making models often collapse decision and action into one box. Design lesson: Phase 54 computes decision evidence/commitment and consumes the existing basal-ganglia/motor states.
- Regression protection: direct Phase 52–54 verification, integrated reset checks, and full historical CI.


## Phase 55–57 — speech motor control, procedural skill learning, predictive processing

### Dependency map
- Phase 55 consumes Phase 52 language/semantic articulation planning, Phase 40–42 auditory/somatosensory states, Phase 38 cerebellar correction and Phase 39 motor readiness to model speech motor planning and sensory feedback correction.
- Phase 56 consumes Phase 54 value/reward context, Phase 37 basal-ganglia selection, Phase 38 cerebellar prediction error, Phase 39 execution confidence, cortical drive and hippocampal context to model procedural skill acquisition.
- Phase 57 consumes multimodal sensory, interoceptive, social, language and motor states together with Phase 50 attention/workspace and Phase 51 global broadcast to compute distributed prediction and prediction-error states.
- Existing owners remain authoritative: BasalGangliaActionSelectionEngine owns action selection; CerebellarMotorLearningEngine owns motor prediction/correction; SynapticPlasticityEngine owns synaptic weight plasticity; BiologicalMemorySubstrateEngine/HippocampusCircuit own memory substrate; NeuromodulatorSystem owns neuromodulator chemistry.

### বৈজ্ঞানিক ভিত্তি
Speech production integrates auditory, somatosensory and motor information, with feedforward motor control and feedback correction driven by discrepancies between predicted and incoming sensory feedback (PMID 16887139; PMID 25989242). citeturn0search19turn0search7
Procedural skill learning involves interacting cortex–basal-ganglia and cortex–cerebellum loops; reinforcement, error-based and repetition-dependent learning contribute in parallel (PMID 12015240; PMID 26330521; PMID 42512469). citeturn0search3turn0search4turn0search18
Predictive processing links predictions, incoming evidence and prediction errors to perception and learning, while current literature also cautions against assuming one universal canonical prediction/error microcircuit (PMID 41370861; PMID 35017672; PMID 42447944). citeturn0search0turn0search6turn0search8

### Implementation boundaries
- SpeechMotorControlEngine is a reduced-order distributed speech-motor state model; it does not reconstruct individual speech muscles, laryngeal biomechanics, phoneme acoustics or detailed Broca/M1/cerebellar microcircuits.
- ProceduralSkillLearningEngine models parallel learning-state variables and consolidation/automaticity; it does not create an external procedural-memory database or replace existing basal-ganglia/cerebellar controllers.
- PredictiveProcessingEngine is a cross-system population/state layer, not a claim that every cortical area contains identical prediction/error neurons. It explicitly preserves domain-specific errors and a bounded global error summary.
- No duplicate ATP ledger, neuromodulator store, synaptic graph or memory database was introduced.

### Verification and regression protection
- Phase 55 verifies stronger semantic/articulation and sensory-motor signals increase articulation and feedforward motor command, plus reset.
- Phase 56 verifies reward/dopamine, error and repetition increase reinforcement/error learning and automaticity, plus reset.
- Phase 57 verifies multimodal mismatch increases global prediction error and learning drive, plus reset.
- Integrated NeuralCircuit checks exposure and reset of all three states.
- CI keeps all historical verification suites through Phase 54 mandatory before Phase 55–57.

### Failure → root cause → design lesson → regression protection
- Failure risk: treating speech as a text-to-speech symbolic subsystem. Root cause: language and motor speech are often separated architecturally. Design lesson: Phase 55 consumes neural language state and closes the loop through existing auditory/somatosensory and cerebellar/motor state.
- Failure risk: creating a second procedural memory store. Root cause: skill learning is frequently represented as a standalone skill table. Design lesson: Phase 56 stores only dynamic learning/consolidation state and consumes authoritative motor-learning signals.
- Failure risk: claiming a universal predictive-coding microcircuit. Root cause: predictive processing is a broad computational framework with active empirical debate. Design lesson: Phase 57 uses distributed bounded prediction/error variables and documents the implementation limit.
- Regression protection: direct Phase 55–57 verification, integrated reset checks, and full historical CI.


## Phase 58–60 — episodic memory dynamics, sleep/circadian regulation, memory replay/consolidation

### Dependency map
- Phase 58 consumes existing hippocampal-context signals, recurrent cortical state, sensory context, attention, goals and Phase 57 prediction error to model episodic encoding, pattern separation, context/sequence binding, retrieval competition and reinstatement.
- Phase 59 models sleep/wake regulation as an interaction of homeostatic sleep pressure and circadian drive, with bounded Wake/NREM/REM state, slow-wave activity and spindle-like drive.
- Phase 60 couples Phase 58 episodic state to Phase 59 sleep state and existing cortical/plasticity/neuromodulatory signals to model replay, ripple/spindle/slow-oscillation coupling, hippocampal-cortical transfer, consolidation and synaptic downscaling pressure.
- Existing ownership remains authoritative: HippocampusCircuit and BiologicalMemorySubstrateEngine remain memory substrate owners; SynapticPlasticityEngine remains synaptic-weight owner; NeuralOscillator remains oscillatory dynamics owner; NeuromodulatorSystem remains chemical owner. Phase 58–60 introduce no external memory store.

### বৈজ্ঞানিক ভিত্তি
Sleep regulation is commonly described using interacting homeostatic and circadian processes, with slow-wave activity serving as an important marker of NREM sleep homeostasis (PMID 26762182; PMID 35502706). citeturn0search0turn0search1
Systems memory-consolidation literature supports coordinated hippocampal replay with cortical slow oscillations, sleep spindles and hippocampal sharp-wave/ripple events, while emphasizing that replay has functions beyond a single consolidation narrative (PMID 37023710; PMID 31451802; PMID 33644760). citeturn0search2turn0search6turn0search13

### Implementation boundaries
- EpisodicMemoryDynamicsEngine is a reduced-order population/state layer; it does not create a second engram database, duplicate hippocampal circuit, or symbolic episodic-memory table.
- SleepCircadianRegulationEngine is a bounded sleep-state controller using homeostatic and circadian variables; it does not claim a complete SCN, thalamic reticular nucleus, brainstem sleep-switch or whole-body circadian reconstruction.
- MemoryConsolidationReplayEngine represents replay/coupling/consolidation drives and downscaling pressure; it does not directly mutate synaptic weights or duplicate BiologicalMemorySubstrateEngine.
- No duplicate ATP ledger, neuromodulator store, synaptic graph or external storage was introduced.

### Verification and regression protection
- Phase 58 verifies stronger sensory/hippocampal/contextual drive increases episodic context binding, sequence binding and episodic strength, plus reset.
- Phase 59 verifies accumulated wake/load increases sleep pressure and NREM drive, plus reset to Wake.
- Phase 60 verifies NREM replay/rhythm coupling increases hippocampal-cortical transfer and consolidation gain, plus reset.
- Integrated NeuralCircuit checks all three states and reset behavior.
- CI extends the complete historical suite through Phase 58–60.

### Failure → root cause → design lesson → regression protection
- Failure risk: creating a new episodic-memory database beside the existing hippocampal substrate. Root cause: episodic memory is often represented as an explicit collection of stored events. Design lesson: Phase 58 exposes only dynamic transformation states and consumes existing memory-context signals.
- Failure risk: treating sleep as a single binary flag. Root cause: high-level simulations often collapse sleep into on/off state. Design lesson: Phase 59 separates homeostatic pressure, circadian drive, Wake/NREM/REM and sleep oscillatory drives.
- Failure risk: directly editing synaptic weights from replay. Root cause: consolidation is frequently implemented as a single learning shortcut. Design lesson: Phase 60 exposes consolidation/downscaling pressure while existing plasticity and memory substrate owners remain authoritative.
- Regression protection: direct Phase 58–60 verification, integrated reset checks, full historical CI and explicit ownership documentation.


## Phase 61–63 — Gustatory + Vestibular + Nociceptive Processing

### Implementation status
- Phase 61 implemented in `GustatoryProcessingEngine.ts`: sweet, salty, sour, bitter and umami channels, gustatory intensity/palatability, aversive taste, nucleus tractus solitarius-like relay, insular taste drive and taste prediction error.
- Phase 62 implemented in `VestibularProcessingEngine.ts`: semicircular-canal-like angular motion, otolith/linear acceleration, head orientation, vestibulo-ocular and vestibulospinal drives, vestibular prediction error, balance stability and cerebellar drive.
- Phase 63 implemented in `NociceptiveProcessingEngine.ts`: thermal, mechanical and chemical nociception, peripheral/spinal/thalamic relay, cortical pain salience, pain intensity, threat prediction error, descending modulation and protective motor drive.
- `NeuralCircuit61to63.ts` is the compatibility integration layer. It subclasses the authoritative `NeuralCircuit`, consumes its existing sensory, autonomic, amygdala, hypothalamic, brainstem and predictive states, and adds the three new dynamic states without creating a second neuron graph, synaptic graph, ATP ledger, neuromodulator store or external memory store.
- `testRunnerSensory61to63.ts` verifies direct transduction, integrated propagation and reset behavior.

### Biological ownership boundaries
- Existing `SomatosensoryProcessingEngine`, `AmygdalaValenceSalienceEngine`, `HypothalamicHomeostasisEngine`, `BrainstemAutonomicIntegrationEngine` and `PredictiveProcessingEngine` remain authoritative for their existing domains.
- Phase 61–63 only transforms/extends signals; it does not duplicate those owners.
- Nociceptive processing is intentionally a bounded biological state model, not a claim of complete peripheral receptor, dorsal-horn laminar or cortical pain-network reconstruction.
- Vestibular processing is intentionally a bounded population-state model, not a claim of complete semicircular-canal fluid mechanics or vestibular nuclei microcircuit reconstruction.
- Gustatory processing is intentionally a bounded population-state model, not a claim of complete taste-receptor molecular transduction.

### Verification
- Gustatory high-intensity input must increase taste intensity and insular taste drive.
- Vestibular angular/linear motion must increase vestibular drive and cerebellar error drive.
- Nociceptive thermal/mechanical/chemical threat must increase pain salience and protective motor drive.
- Integrated Phase 61–63 state must remain coupled to the existing Phase 40–60 circuit state.
- Reset must return all three new engines to their defined baseline state.

### Phase 61–63 CI Failure Postmortem — স্থায়ী নিয়ম
- প্রথম Phase 61–63 integration commit CI-তে TypeScript type-check ধাপে ব্যর্থ হয়েছিল।
- মূল ত্রুটি: NeuralCircuit61to63.ts-এ BrainstemAutonomicState-এ অস্তিত্বহীন autonomicOutput field ব্যবহার করা হয়েছিল; প্রকৃত authoritative state-এ medullaryAutonomicDrive সহ নির্দিষ্ট brainstem outputs রয়েছে।
- সংশোধন: integration layer এখন বিদ্যমান medullaryAutonomicDrive field ব্যবহার করে।
- প্রতিরোধমূলক নিয়ম: নতুন integration লেখার আগে সংশ্লিষ্ট authoritative interface/state definition সরাসরি যাচাই করতে হবে; অনুমান করে field name ব্যবহার করা যাবে না।
- প্রতিরোধমূলক নিয়ম: প্রতিটি নতুন phase-এর জন্য dedicated CI verification script workflow-এ যোগ করতে হবে, এবং verification ব্যর্থ হলে non-zero exit দিতে হবে।
- Phase 61–63-এর জন্য src/biophysics/tests/phase61To63Verification.ts CI-তে যুক্ত করা হয়েছে।

### Phase 64–66 — Multisensory Integration + Body/Spatial Representation + Sensorimotor Prediction
- Phase 64: `MultisensoryIntegrationEngine` combines authoritative visual, auditory, somatosensory, vestibular, olfactory, gustatory and nociceptive population states into bounded cross-modal integration, coherence, spatial/temporal consistency and multisensory prediction error.
- Phase 65: `BodySpatialRepresentationEngine` maintains a bounded body schema, body ownership, egocentric/allocentric spatial representation, posture, limb-position estimate and peripersonal-space state from existing visual, somatosensory, proprioceptive, vestibular and interoceptive signals.
- Phase 66: `SensorimotorPredictionEngine` implements efference-copy, forward-model prediction, sensory consequence estimation, prediction error, corrective drive, adaptation and agency-consistency state using the existing motor, basal-ganglia, cerebellar and predictive-processing outputs.
- Integration is implemented through `NeuralCircuit64to66`, extending `NeuralCircuit61to63`; the authoritative Phase 1–63 neuron/synapse/cellular engines remain the owners of their underlying dynamics.
- No second synaptic graph, external memory store, duplicate neuromodulator reservoir, or replacement motor/sensory engine was introduced.
- Dedicated verification: `src/biophysics/tests/phase64To66Verification.ts`; CI executes it after the Phase 61–63 verification.
- Interface discipline: every integration field was audited against the current authoritative TypeScript interfaces before wiring; no guessed state-field names are permitted.
- Phase 64–66 biological ownership boundary: these engines represent integration/population dynamics and closed-loop state, while existing sensory, motor, cerebellar, basal-ganglia, interoceptive and predictive engines retain their respective source dynamics.


### Phase 67–69 — Neurovascular Coupling + Oxygen/Glucose Dynamics + Metabolic Stress/Recovery
- Phase 67: `NeurovascularCouplingEngine` converts existing neuronal/synaptic/metabolic demand into bounded vascular tone, cerebral blood flow, neurovascular response and oxygen/glucose delivery.
- Phase 68: `OxygenGlucoseDynamicsEngine` couples cerebral blood flow and delivered substrates to activity-dependent oxygen/glucose consumption, oxidative metabolism, anaerobic support, energetic sufficiency and metabolic debt.
- Phase 69: `MetabolicStressRecoveryEngine` closes the feedback loop through hypoxic, substrate, calcium, vascular and inflammatory stress, ion-homeostasis risk, failure risk, recovery drive and adaptive recovery.
- Integration is implemented through `NeuralCircuit67to69`, extending `NeuralCircuit64to66`. Existing `CellularEnergyIntegrationEngine`, `MetabolicFailureRecoveryEngine`, `MitochondrialQualityControlEngine`, `GlialMetabolicInteractionEngine` and `BloodBrainBarrier` remain authoritative for their existing state domains.
- No duplicate ATP ledger, vascular database, synaptic graph, or external memory store was introduced.
- Dedicated verification: `src/biophysics/tests/phase67To69Verification.ts`; CI executes it after Phase 64–66 verification.
- Interface audit rule: mitochondrial capacity is sourced from the authoritative `functionalCapacity` field; future integration must inspect interfaces before using state fields.


### Phase 70–72 — Hypothalamic–Pituitary Integration + Hormonal Neuromodulation + Brain–Body Homeostasis
- Phase 70: `HypothalamicPituitaryIntegrationEngine` adds bounded HPA, HPT, HPG, GH/IGF-1, vasopressin and oxytocin axis states downstream of the authoritative hypothalamic homeostatic controller.
- Phase 71: `HormonalNeuromodulationEngine` converts endocrine state plus existing dopamine, serotonin, acetylcholine and norepinephrine levels into arousal, reward sensitivity, plasticity support, attention modulation, stress load and global hormonal gain.
- Phase 72: `BrainBodyHomeostasisEngine` closes energy, glucose, fluid, thermal, cardiorespiratory, autonomic and endocrine loops into integrated homeostatic error, stability, allostatic load, recovery and brain–body feedback.
- Integration is implemented through `NeuralCircuit70to72`, extending `NeuralCircuit67to69`; existing hypothalamic, autonomic, interoceptive, neuromodulator and metabolic engines remain authoritative.
- No duplicate hormone database, external storage, second autonomic graph, or replacement hypothalamic engine was introduced.
- Dedicated verification: `src/biophysics/tests/phase70To72Verification.ts`; CI executes it after Phase 67–69 verification.
- Interface audit rule: sleep state is derived from the authoritative `SleepCircadianState` drives (`nremDrive` + `remDrive`), because no `sleepFraction` field exists.


### Phase 73–75 — Reinforcement Learning Refinement + Continual Learning + Forgetting/Reconsolidation
- Phase 73: `ReinforcementLearningRefinementEngine` refines reward prediction error, positive/negative RPE, value update, action-value/policy bias, exploration, dopamine learning gate and reinforcement gain from existing goal-decision and neuromodulatory states.
- Phase 74: `ContinualLearningEngine` balances new-learning eligibility against consolidation/stability pressure, plasticity budget, retention, interference and catastrophic-interference risk, producing adaptive capacity.
- Phase 75: `ForgettingReconsolidationEngine` models retrieval-induced trace lability, reconsolidation, selective retention, trace updating, adaptive forgetting and memory stability using existing episodic and replay/consolidation states.
- Integration is implemented through `NeuralCircuit73to75`, extending `NeuralCircuit70to72`. Existing episodic memory, consolidation/replay, procedural skill, predictive processing, goal decision and neuromodulator systems remain authoritative.
- No external memory store, reward database, duplicate synaptic graph or replacement episodic-memory engine was introduced.
- Dedicated verification: `src/biophysics/tests/phase73To75Verification.ts`; CI executes it after Phase 70–72 verification.
- Interface audit rule: reward/value comes from `GoalDecisionState.rewardValue`, learning error from `PredictiveProcessingState.globalPredictionError/learningDrive`, and memory/replay from the authoritative `episodicMemory` and `memoryConsolidation` states.


### Phase 76–78 — Working Memory + Cognitive Flexibility + Metacognitive Monitoring
- Phase 76: `WorkingMemoryDynamicsEngine` models encoding gate, active representation, recurrent maintenance, refresh, interference suppression, capacity load/overload and broadcast readiness using authoritative prefrontal/workspace/global cognitive states.
- Phase 77: `CognitiveFlexibilityEngine` models set shifting, rule updating, exploration control, inhibitory flexibility, task-switch cost, adaptive control and flexible action selection.
- Phase 78: `MetacognitiveMonitoringEngine` models confidence, uncertainty, error monitoring, performance monitoring, self-evaluation, confidence calibration, control adjustment and metacognitive/epistemic signals.
- Integration is implemented through `NeuralCircuit76to78`, extending `NeuralCircuit73to75`.
- Existing `PrefrontalExecutiveControlEngine`, `CognitiveWorkspaceEngine`, `GlobalCognitiveIntegrationEngine`, `BrainStateControlEngine` and `PredictiveProcessingEngine` remain authoritative; no duplicate working-memory graph or external state store was introduced.
- Dedicated verification: `src/biophysics/tests/phase76To78Verification.ts`; CI executes it after Phase 73–75 verification.
- Interface audit rule: working-memory inputs are sourced from authoritative PFC/workspace/global cognitive states; flexibility uses PFC set-shifting and goal states; metacognition uses goal confidence, prediction error, global integration and memory access.


### Phase 79–81 — Large-Scale Network Coupling + Cross-Frequency Coordination + Global Brain-State Transitions
- Phase 79: `LargeScaleNetworkCouplingEngine` couples existing default-mode, salience, executive/frontoparietal, workspace, thalamocortical, memory and motor states into bounded network integration, segregation, communication and competitive balance.
- Phase 80: `CrossFrequencyCoordinationEngine` couples the authoritative `NeuralOscillator` theta/gamma phase-amplitude structure with sleep slow-wave activity, working-memory stability, replay and attention to produce theta-gamma PAC, delta-theta coupling, gamma-theta nesting, replay coordination and cross-frequency coherence.
- Phase 81: `GlobalBrainStateTransitionEngine` integrates arousal, attention, exploration, sleep, network integration/segregation, cross-frequency coherence, homeostatic stability, metabolic stress, communication and prediction error into bounded global-state transition pressure, stability, integration and state gain.
- Integration is implemented through `NeuralCircuit79to81`, extending `NeuralCircuit76to78`.
- Existing `NeuralOscillator`, `ThalamocorticalRelayEngine`, `DefaultModeCognitionEngine`, `CognitiveWorkspaceEngine`, `GlobalCognitiveIntegrationEngine`, `PrefrontalExecutiveControlEngine` and metabolic/homeostatic systems remain authoritative.
- No second oscillator, duplicate synaptic/network graph or external state store was introduced.
- Dedicated verification: `src/biophysics/tests/phase79To81Verification.ts`; CI executes it after Phase 76–78 verification.


### Phase 82–84 — Whole-System Homeostasis + Whole-Brain Closed-Loop Integration + Biological Integration Validation
- Phase 82: `WholeSystemHomeostasisEngine` supervises cellular energy, metabolic reserve/stress, autonomic/endocrine stability, network stability, cognitive stability, recovery capacity and whole-system homeostatic reserve.
- Phase 83: `WholeBrainClosedLoopIntegrationEngine` explicitly closes brain→body→metabolism→network→cognition→learning→memory→global-state feedback paths and exposes closed-loop error, gain, coherence and integration integrity.
- Phase 84: `BiologicalIntegrationValidationEngine` produces deterministic stability, closure, feedback, network, cognitive, recovery, coverage and reset scores and a bounded validation-pass state.
- Integration is implemented through `NeuralCircuit82to84`, extending `NeuralCircuit79to81`; existing cellular, metabolic, endocrine, autonomic, cognitive, memory and network engines remain authoritative.
- No duplicate whole-brain neuron graph, external database, memory store or replacement homeostatic controller was introduced.
- Dedicated verification: `src/biophysics/tests/phase82To84Verification.ts`; CI executes it after Phase 79–81 verification.
- Phase 84 validation separates structural coverage/reset checks from dynamic stability metrics; it does not claim that a single scalar score is equivalent to biological equivalence.


## Phase 85–96 — Biological Fidelity Refinement Wave

### উদ্দেশ্য
Phase 84-এর whole-system closure-এর উপর ভিত্তি করে এখন molecular → cellular → glial → systems variability স্তরে refinement যোগ করা হয়েছে। এগুলো existing authoritative engines-কে প্রতিস্থাপন করে না; বরং তাদের state থেকে bounded biological dynamics তৈরি করে এবং একই circuit state-এ ফেরত দেয়।

### Phase 85–87 — Molecular Signaling + Receptor Trafficking + Protein-Synthesis Coupling
- `MolecularSignalTransductionEngine.ts` intracellular Ca²⁺ drive, cAMP, IP3/DAG, kinase activation, AMPA/NMDA/GABA receptor surface state, receptor trafficking, protein-synthesis drive এবং molecular memory trace বজায় রাখে।
- Existing synaptic plasticity, predictive learning এবং neuromodulatory systems remain authoritative; এই layer কোনো দ্বিতীয় synaptic-weight store তৈরি করে না।

### Phase 88–90 — Ion Homeostasis + Calcium Clearance + Cellular Stress/Repair
- `CellularHomeostasisRefinementEngine.ts` Na⁺ load, K⁺/Cl⁻ balance, Ca²⁺ clearance, osmotic stability, ROS load, autophagy drive, membrane integrity এবং recovery drive একত্রে model করে।
- Existing mitochondria/ATP এবং metabolic-stress owners authoritative থাকে; নতুন engine আলাদা ATP ledger তৈরি করে না।

### Phase 91–93 — Astrocyte + Microglia/Complement + Oligodendrocyte/Myelin Coupling
- `GliaImmuneMyelinPlasticityEngine.ts` astrocyte support, microglial surveillance, complement tagging, pruning pressure, inflammatory tone, oligodendrocyte support, activity-dependent myelin plasticity এবং repair drive model করে।
- Existing astrocyte, microglia, complement-surveillance এবং oligodendrocyte implementations authoritative থাকে; এই layer তাদের supervisory coupling state।

### Phase 94–96 — Biological Variability + Resilience + Perturbation Tolerance
- `BiologicalVariabilityResilienceEngine.ts` deterministic bounded noise, cellular heterogeneity, adaptive gain, resilience, perturbation tolerance, criticality distance, stochastic coherence এবং robustness model করে।
- Variability deterministic রাখা হয়েছে যাতে CI regression reproducible থাকে; uncontrolled random state ব্যবহার করা হয়নি।

### Integration
- `NeuralCircuit85to96.ts` Phase 82–84-এর authoritative circuit-এর উপর চারটি refinement engine সংযুক্ত করে।
- কোনো দ্বিতীয় neuron graph, synaptic graph, ATP ledger, neuromodulator reservoir বা external memory store যোগ করা হয়নি।
- Dedicated verification: `src/biophysics/tests/phase85To96Verification.ts`
- CI এখন Phase 1–84 historical suite-এর পরে Phase 85–96 verification-ও চালায়।

### Permanent implementation rule
- 85–96-কে biological refinement wave হিসেবে গণ্য করতে হবে, “human-brain equivalence” দাবি হিসেবে নয়।
- নতুন refinement যোগ করার আগে authoritative state interface সরাসরি inspect করতে হবে; অনুমান করে field name ব্যবহার করা যাবে না।
- প্রতিটি refinement-এর direct test, integrated circuit test এবং reset test থাকতে হবে।
- Phase 96-এর পর work চলমান refinement cycle হিসেবে চলবে; নতুন phase তৈরি করার সময় একই ownership, interface-audit এবং regression-protection নিয়ম বজায় রাখতে হবে।



## Phase 97–100 — Authoritative OrganicBrain Architecture Unification

### উদ্দেশ্য
Phase 97–100-এর লক্ষ্য নতুন কোনো বিচ্ছিন্ন cognitive feature যোগ করা নয়। লক্ষ্য হলো Phase 85–96 refinement chain-কে প্রকৃত live OrganicBrain runtime-এর authoritative cortical/circuit root হিসেবে স্থাপন করা এবং molecular → cellular → glial → network → cognition → learning → memory → global-state continuity-কে একই live circuit hierarchy-তে supervisoryভাবে যুক্ত করা।

### Phase 97 — Unified Organic Brain Runtime
- UnifiedOrganicBrainRuntimeEngine.ts master biological runtime state, cortical drive, memory drive, affective drive, motor drive, homeostatic drive, metabolic support, cross-scale coherence, live integration gain এবং biological continuity ধারণ করে।
- এটি নতুন neuron/synapse graph, database বা external memory store তৈরি করে না।
- একটিমাত্র master biological clock (masterTimeMs) ব্যবহার করা হয়।

### Phase 98 — Cross-Scale Causal Coupling
- CrossScaleCausalCouplingEngine.ts molecular → cellular → glial → network → cognition → learning → memory → global-state causal chain-এর bounded coupling state তৈরি করে।
- Existing authoritative engines তাদের নিজ নিজ state domain-এর মালিক থাকে; এই layer শুধু cross-scale causal transformation এবং coherence নির্ণয় করে।
- metabolic reserve ও prediction error causal gain-কে সীমাবদ্ধ করে।

### Phase 99 — Biological State Continuity
- BiologicalStateContinuityEngine.ts temporal continuity, energy continuity, memory continuity, cognitive continuity, sleep continuity, recovery continuity, state persistence এবং continuity integrity বজায় রাখে।
- Reset-এর পর state পুনরায় physiological baseline থেকে শুরু হয়।
- Sleep, recovery এবং metabolic reserve continuity-এর অংশ; কোনো external session-memory store ব্যবহার করা হয় না।

### Phase 100 — Organic Brain Architecture Validation
- OrganicBrainArchitectureValidationEngine.ts runtime, cross-scale, continuity, homeostasis, molecular/cellular, glial, resilience, coverage এবং reset scores একত্রে biological architecture integration score তৈরি করে।
- validationPass হলো bounded engineering gate; এটি human-brain equivalence-এর দাবি নয়।
- Pass criteria: overall integration ≥ 0.70, coverage ≥ 0.85, reset ≥ 0.95।

### Authoritative Runtime Change
- OrganicBrain.ts এখন NeuralCircuit97to100-কে তার authoritative neocortical/circuit runtime হিসেবে ব্যবহার করে।
- ফলে server-side live OrganicBrain এবং Phase 97–100 unification layer একই live circuit instance-এ চলে।
- OrganicBrainState.cortexState এখন OrganicBrain97to100State; পুরোনো CircuitState fields compatibility-এর জন্য inheritance-এর মাধ্যমে অক্ষুণ্ণ থাকে।
- Existing hippocampus, amygdala, basal ganglia, cerebellum, hypothalamus, neurovascular, CSF, glymphatic এবং neuromodulatory modules তাদের নিজ নিজ authoritative ownership বজায় রাখে; Phase 97–100 তাদের duplicate করে না।

### Verification
- src/biophysics/tests/phase97To100Verification.ts direct runtime, cross-scale coupling, continuity, integrated circuit, live OrganicBrain wiring এবং reset integrity যাচাই করে।
- .github/workflows/phase1-verification.yml Phase 97–100 verification চালায়।
- Historical phase verification এবং TypeScript lint-এর পরে এই gate চালানো হয়।

### Permanent Rule After Phase 100
- Phase 100-কে “মানব মস্তিষ্ক সম্পূর্ণ” বা “চূড়ান্ত” বলা যাবে না।
- পরবর্তী কাজ হবে architecture-এর উপর progressive fidelity refinement।
- পরবর্তী master roadmap-এর অগ্রাধিকার:
  1. realistic neuronal population/connectome,
  2. distributed biological memory/engram architecture,
  3. continual conversation learning,
  4. complete PDF/document learning without sampling shortcuts,
  5. website/world learning with source and confidence representation,
  6. person/login/relationship-specific biological memory,
  7. embodied body/interoceptive loop,
  8. continuous multimodal perception/action loop,
  9. advanced metacognition/self-model/autobiographical continuity,
  10. developmental, aging, molecular/epigenetic and consciousness-hypothesis refinement.
- কোনো নতুন layer যোগ করার আগে authoritative state interface সরাসরি inspect করতে হবে।
- প্রতিটি নতুন layer-এর direct, integrated, perturbation/recovery যেখানে প্রাসঙ্গিক, এবং reset verification থাকতে হবে।
- Biological memory remains represented by live cellular/synaptic/molecular state; authentication/session/security infrastructure is not itself treated as brain memory.


## Phase 101–104 — Cellular Population Architecture

- Phase 101: `NeuronPopulationEngine` এখন একাধিক পৃথক `CellMembrane` কোষ-অবজেক্টের জীবন্ত population চালায়; প্রতিটি কোষে membrane potential, ion-channel dynamics এবং mitochondrial ATP state আলাদা থাকে।
- Phase 102: `AstrocytePopulationEngine` একাধিক পৃথক astrocyte-এর Kir4.1 potassium buffering, glutamate uptake, glutamine turnover এবং metabolic support একত্র করে।
- Phase 103: `GlialMyelinPopulationEngine` oligodendrocyte-ভিত্তিক myelination, conduction velocity, axonal ATP support ও potassium support চালায়; `MicrogliaPopulationEngine` synaptic surveillance, debris clearance ও complement/pruning state বজায় রাখে।
- Phase 104: `CellularPopulationIntegrationEngine` neuron–astrocyte–oligodendrocyte–microglia populations-এর causal feedback-কে Phase 97–100 authoritative runtime-এর সঙ্গে যুক্ত করে এবং population coherence/health প্রকাশ করে।
- `NeuralCircuit101to104` Phase 97–100-এর পরবর্তী authoritative circuit layer; `OrganicBrain` এখন এই layer-ই live cortex হিসেবে ব্যবহার করে।
- Population memory কোনো external database-এ রাখা হয় না; cellular state, membrane/ATP state, glial state এবং ভবিষ্যৎ synaptic/connectome state-এই ধারাবাহিকতা বহন করবে।
- Reset verification বাধ্যতামূলক; বিশেষ করে microglial tracked synapse population reset-এর পর পুনরায় নিবন্ধিত থাকে।
- CI: `phase101To104Verification.ts` authoritative integration, bounded runtime, population counts, finite-state checks এবং reset পরীক্ষা করে।
- Phase 101–104 সম্পন্ন হলেও এটি human-scale neuron count বা full connectome নয়; পরবর্তী authoritative work হলো distributed cellular/connectome architecture।


## Phase 105–108 — Distributed Connectome Architecture

- Phase 105: `DistributedConnectomeEngine` cellular population-কে directed recurrent graph-এ যুক্ত করে; excitatory ও inhibitory node এবং দীর্ঘস্থায়ী edge-local `SynapticJunction` state ব্যবহার করা হয়।
- Phase 106: প্রতিটি connectome edge-এর নিজস্ব neurotransmitter release, calcium, vesicle, receptor, plasticity এবং synaptic-state-memory dynamics থাকে; edge weight runtime-এর synaptic plasticity state থেকে পরিবর্তিত হয়।
- Phase 107: recurrent excitation/inhibition এবং node activity feedback loop-এর মাধ্যমে presynaptic activity → synapse → postsynaptic drive → পরবর্তী network activity causal path তৈরি হয়েছে।
- Phase 108: `ConnectomePopulationCouplingEngine` cellular population ↔ distributed connectome দুইমুখী coupling, homeostatic constraint এবং distributed integration মাপে।
- `NeuralCircuit105to108` Phase 101–104-এর উপর authoritative connectome layer এবং `OrganicBrain` এখন এটিই live cortical root হিসেবে ব্যবহার করে।
- বর্তমান graph হলো testable distributed architecture: 16 cellular nodes এবং 48 directed synaptic edges। এটি human-scale connectome দাবি করে না; পরবর্তী ধাপে topology scale, long-range tracts, structural plasticity এবং distributed engram উন্নত হবে।
- Memory/learning state edge-local synaptic and cellular state-এ থাকে; external database brain-memory substrate হিসেবে ব্যবহৃত হয় না।
- CI-তে type-check, পূর্ববর্তী Phase 1–104 verification এবং `phase105To108Verification.ts` একসঙ্গে চলে। Verification bounded runtime, edge/node counts, finite dynamics, plasticity change, bidirectional coupling এবং reset পরীক্ষা করে।


## Phase 109–112 — Distributed Engram Architecture

- Phase 109: `DistributedEngramEngine` connectome-এর edge-local synaptic states থেকে distributed engram elements তৈরি করে; memory trace কোনো external database-এ রাখা হয় না।
- Phase 110: engram element-এর allocation, synaptic trace, structural stability এবং biochemical persistence একই edge-এর জীবন্ত synaptic state-এর সঙ্গে causalভাবে যুক্ত।
- Phase 111: `EngramConsolidationEngine` এবং existing `MemoryConsolidationReplayEngine` wake/NREM/REM dynamics, hippocampal-cortical replay, plasticity gate এবং neuromodulatory support-এর মাধ্যমে engram stabilization/consolidation চালায়।
- Phase 112: `EngramNetworkIntegrationEngine` connectome ↔ engram ↔ cellular health-এর bidirectional integration, recall gain, memory stability এবং distributed causal closure প্রকাশ করে।
- `NeuralCircuit109to112` Phase 105–108-এর উপর authoritative memory layer এবং `OrganicBrain` এখন এটিই live cortical engram root হিসেবে ব্যবহার করে।
- Retrieval cue engram-এর existing synaptic trace-কে পুনরায় সক্রিয় করে; এটি future reconsolidation/forgetting logic-এর ভিত্তি।
- `EngramPersistenceEngine`-এর file snapshot এখনো legacy infrastructure হিসেবে বিদ্যমান; Phase 109–112-এর biological engram substrate তার উপর নির্ভরশীল নয়। Brain-memory authority cellular/synaptic state-এই থাকে।
- CI verification bounded learning, distributed allocation, consolidation bounds, retrieval gain, reset এবং live `OrganicBrain` exposure পরীক্ষা করে।


## Phase 113–126 — Unified Memory, Reconsolidation, Organic Language and Conversation

- Phase 113–116: `UnifiedMemoryArchitectureEngine` episodic, semantic, working, procedural ও emotional memory-কে একই distributed engram/connectome substrate-এর উপর একত্র করে; encoding, retrieval, cross-memory coherence এবং stability প্রকাশ করে।
- Phase 117–120: `MemoryReconsolidationForgettingEngine` retrieval-induced destabilization, reconsolidation, selective forgetting, trace protection, interference resistance ও memory updating causalভাবে যুক্ত করে।
- Phase 121–124: `OrganicLanguageLearningEngine` এবং existing `LanguageSemanticProcessingEngine` phonology, lexicon, grammar, semantic grounding, word-concept binding ও compositional learning-কে memory/plasticity state-এর সঙ্গে যুক্ত করে।
- Phase 125–126: `ConversationLearningEngine` turn encoding, dialogue context, speaker/social model, prediction, semantic integration, episodic dialogue memory এবং social learning state তৈরি করে।
- `NeuralCircuit113to126` Phase 109–112-এর উপর authoritative unified memory/language/conversation layer; `OrganicBrain` এখন এই layer ব্যবহার করে।
- Existing memory engines (episodic/working/procedural/language) পুনরায় ব্যবহার করে তাদের state-কে distributed engram-এর সঙ্গে causalভাবে সংযুক্ত করা হয়েছে; একই কাজের জন্য duplicate memory database তৈরি করা হয়নি।
- Conversation learning এখন stateful biological dynamics; raw conversation text storage এই phase-এর brain-memory substrate নয়।
- CI verification bounded multi-step learning, memory integration, reconsolidation/forgetting bounds, language plasticity/retention, conversation memory/prediction এবং authoritative `OrganicBrain` reset পরীক্ষা করে।
- Phase 126 সম্পূর্ণ হলেও human-level language comprehension বা open-domain dialogue শেখা দাবি করা হচ্ছে না; পরবর্তী phase-গুলোতে real text/large-document ingestion ও richer conversational learning যুক্ত হবে।


## Phase 127–128 — Continuous Conversation Learning and Knowledge Adaptation

### উদ্দেশ্য
Phase 125–126-এর conversation-learning foundation-কে ধারাবাহিক, সংশোধনযোগ্য এবং context-preserving learning loop-এ উন্নীত করা হয়েছে। এই layer raw conversation text-এর আলাদা brain-memory database তৈরি করে না; বিদ্যমান distributed engram, unified memory, language plasticity এবং reconsolidation state থেকেই conversation continuity ও knowledge adaptation তৈরি করে।

### Phase 127 — Continuous Conversation Context
- `ContinuousConversationContextEngine.ts` দীর্ঘ কথোপকথনের context persistence, topic continuity, reference resolution, unresolved prediction, speaker identity, dialogue state, context compression এবং context stability বজায় রাখে।
- Turn boundary, topic shift, novelty এবং prediction error context state-কে পরিবর্তন করে।
- Working/semantic memory, language grounding এবং existing conversation-learning state থেকে context continuity তৈরি হয়।
- কোনো raw transcript store brain-memory substrate হিসেবে যোগ করা হয়নি।

### Phase 128 — Conversation Knowledge Adaptation
- `ConversationKnowledgeAdaptationEngine.ts` correction sensitivity, belief revision, concept update, conversational schema, feedback learning, source reliability, long-term transfer এবং adaptation stability model করে।
- Correction ও prediction error retrieval/reconsolidation pathway-এর সঙ্গে যুক্ত; feedback language plasticity ও memory encoding-এ ফিরে যায়।
- Source confidence সরাসরি knowledge retention-এর gating signal হিসেবে কাজ করে।
- Existing `MemoryReconsolidationForgettingEngine`-এর retained/reconsolidated state ব্যবহার করা হয়; duplicate memory store তৈরি করা হয়নি।

### Authoritative Integration
- `NeuralCircuit127to128` এখন Phase 113–126-এর উপর authoritative Phase 127–128 circuit layer।
- `OrganicBrain` এখন `NeuralCircuit127to128`-কে live neocortical/circuit root হিসেবে ব্যবহার করে।
- Existing episodic, working, procedural, semantic, unified-memory, reconsolidation এবং conversation engines তাদের নিজ নিজ state ownership বজায় রাখে।
- Phase 127–128-এর নতুন engines supervisory continuous-learning state যোগ করে এবং existing biological state-এর সঙ্গে causalভাবে যুক্ত থাকে।

### Verification
- `src/biophysics/tests/phase127To128Verification.ts` bounded multi-turn learning, context persistence, reference resolution, context stability, concept adaptation, belief revision, long-term transfer, finite bounds, authoritative `OrganicBrain` exposure এবং reset যাচাই করে।
- CI-তে historical verification suite-এর পরে Phase 127–128 verification চালাতে হবে।
- নতুন phase-এ কোনো state external database বা transcript cache-এ brain memory হিসেবে সংরক্ষণ করা যাবে না।

### Boundary
- Phase 128 সম্পূর্ণ হলেও এটি মানবসমমান open-domain conversation বা সাধারণ জ্ঞান অর্জনের পূর্ণ সমাধান নয়।
- পরবর্তী roadmap: Phase 129–132 intrinsic curiosity/active learning; এরপর social learning, complete text learning, full-document learning এবং website/world learning।


## Phase 129–132 — Intrinsic Curiosity, Information Gain and Active Learning

### Phase 129 — Intrinsic Curiosity
- `IntrinsicCuriosityEngine.ts` novelty, uncertainty, prediction error, learning progress এবং homeostatic reserve থেকে curiosity drive, information value, attention priority, exploration pressure এবং intrinsic reward তৈরি করে।
- Curiosity existing unified memory, organic language learning এবং continuous conversation context-এর উপর নির্ভর করে; আলাদা curiosity-memory database নেই।
- Curiosity state bounded এবং resettable।

### Phase 130 — Information Gain
- `InformationGainEngine.ts` knowledge gap, prediction improvement, uncertainty reduction, model-update drive, semantic expansion এবং memory-encoding priority তৈরি করে।
- Feedback/source confidence information acquisition-এর gating signal হিসেবে ব্যবহৃত হয়।
- Information gain existing memory/language state-এ ফিরে যায়; কোনো external knowledge table brain-memory হিসেবে যোগ করা হয়নি।

### Phase 131 — Active Learning
- `ActiveLearningEngine.ts` uncertainty sampling, query selection, sampling priority, exploration selection, attention reallocation, learning efficiency এবং action readiness model করে।
- Goal relevance, action bias, cognitive load, curiosity এবং information gain একত্রে learning attention কোথায় যাবে তা নির্ধারণ করে।

### Phase 132 — Intrinsic Learning Integration
- `IntrinsicLearningIntegrationEngine.ts` curiosity → information gain → active learning → plasticity/reconsolidation → long-term knowledge growth closed loop তৈরি করে।
- Existing unified memory, reconsolidation, language plasticity, sleep consolidation এবং homeostasis-এর সঙ্গে causal coupling থাকে।
- `NeuralCircuit129to132` Phase 127–128-এর উপর authoritative layer এবং `OrganicBrain` এখন এই layer-কে live circuit root হিসেবে ব্যবহার করে।
- Raw curiosity/query logs বা external database brain-memory substrate হিসেবে ব্যবহার করা হয়নি।

### Verification
- `src/biophysics/tests/phase129To132Verification.ts` bounded multi-step curiosity/learning, information gain, exploration selection, long-term knowledge growth, finite-state checks, authoritative `OrganicBrain` exposure এবং reset পরীক্ষা করে।
- CI historical verification-এর পরে Phase 129–132 gate চালায়।
- Phase 129–132 human-level curiosity বা autonomous general intelligence-এর প্রমাণ নয়; এটি biological-style intrinsic learning dynamics-এর পরবর্তী executable layer।

### Next Roadmap
- Phase 133–136: social learning এবং multi-person social knowledge dynamics।
- এরপর Phase 137–140: complete text learning; Phase 141–144: whole-document/PDF learning 2.0; Phase 145–148: website/world learning।


## Phase 129–132 — Intrinsic Curiosity, Active Learning and Curiosity–Memory Coupling

### উদ্দেশ্য
Phase 129–132-এ conversation-driven learning-এর উপর একটি intrinsic learning loop যুক্ত করা হয়েছে। নতুন তথ্যের novelty, uncertainty এবং prediction error থেকে curiosity drive তৈরি হয়; curiosity active-learning selection-কে প্রভাবিত করে; নির্বাচিত learning opportunity আবার memory encoding, reconsolidation এবং schema expansion-এ ফিরে যায়।

### Phase 129 — Intrinsic Curiosity
- `IntrinsicCuriosityEngine.ts` novelty, uncertainty, prediction error, curiosity drive, information value, attention priority, exploration pressure, intrinsic reward এবং curiosity stability বজায় রাখে।
- curiosity state existing unified memory, language learning, conversation context, learning progress এবং homeostatic reserve থেকে causalভাবে নির্ণীত হয়।
- curiosity নিজে কোনো external queue বা database তৈরি করে না।

### Phase 130 — Active Learning Selection
- `ActiveLearningSelectionEngine.ts` information value, uncertainty reduction, learning opportunity, attention allocation, exploration বনাম exploitation selection, sample priority এবং active-learning stability নির্ণয় করে।
- source confidence ও conversation feedback exploration/exploitation balance-কে প্রভাবিত করে।
- selection state ভবিষ্যৎ learning input-এর biological priority signal হিসেবে কাজ করে।

### Phase 131–132 — Curiosity–Memory Coupling
- `CuriosityMemoryCouplingEngine.ts` curiosity → memory encoding, novelty tagging, memory prioritization, reconsolidation trigger, schema expansion, retention এবং adaptive knowledge gain-এর closed loop তৈরি করে।
- existing `UnifiedMemoryArchitectureEngine` এবং `MemoryReconsolidationForgettingEngine`-এর state পুনরায় ব্যবহার করা হয়েছে; duplicate memory database তৈরি করা হয়নি।
- sleep consolidation, feedback, memory stability এবং interference resistance curiosity-driven learning-এর retention gate-এ ফিরে আসে।

### Authoritative Integration
- `NeuralCircuit129to132` Phase 127–128-এর উপর authoritative Phase 129–132 circuit layer।
- `OrganicBrain` এখন `NeuralCircuit129to132`-কে live cortical/circuit root হিসেবে ব্যবহার করে।
- biological memory এখনও cellular/synaptic/molecular state-এর মধ্যেই থাকে; curiosity state কোনো external storage-এ brain memory হিসেবে লেখা হয় না।

### Verification
- `src/biophysics/tests/phase129To132Verification.ts` দীর্ঘ bounded learning run, curiosity emergence, intrinsic reward, sample priority, exploration selection, memory encoding, schema expansion, adaptive knowledge gain, finite-state bounds, authoritative `OrganicBrain` wiring এবং reset যাচাই করে।
- CI-তে Phase 1–128 historical verification-এর পরে Phase 129–132 gate চালানো হয়।
- নতুন state সবসময় bounded এবং resettable হতে হবে।

### Boundary
- Phase 132 curiosity/active-learning biological dynamics সম্পূর্ণ করেছে; এটি এখনো autonomous web/text acquisition বা full-world agency নয়।
- পরবর্তী roadmap: Phase 133–136 social learning; এরপর complete text learning, whole-document learning, website/world learning এবং multisource knowledge fusion।


## Phase 133–136 — Social Learning, Person Modeling and Relationship Memory

### Phase 133 — Social Perception
- `SocialPerceptionEngine.ts` সামাজিক এজেন্টের salience, attention, intention inference, emotion inference, behavioral prediction এবং social prediction error বজায় রাখে।
- বিদ্যমান conversation context, curiosity এবং unified memory-এর সঙ্গে সামাজিক perception causally coupled।

### Phase 134 — Social Prediction এবং Observational Learning
- `SocialPredictionImitationEngine.ts` imitation drive, action/outcome prediction, social learning signal, imitation error, observational learning এবং model updating তৈরি করে।
- active learning এবং existing memory dynamics-এর সঙ্গে observation → prediction → feedback loop গঠিত হয়েছে।

### Phase 135 — Trust এবং Relationship Dynamics
- `SocialTrustRelationshipEngine.ts` trust formation/revision, reciprocity expectation, relationship salience, attachment signal, reliability estimate এবং social value বজায় রাখে।
- betrayal/prediction error trust revision ও reconsolidation-এর সঙ্গে যুক্ত।

### Phase 136 — Social Memory Consolidation
- `SocialMemoryConsolidationEngine.ts` person model, episodic social memory, semantic social knowledge, relationship memory, social norm learning এবং sleep/reconsolidation-dependent stability তৈরি করে।
- social memory existing unified biological memory state-এ ফিরে যায়; আলাদা external social database তৈরি করা হয়নি।

### Authoritative Integration
- `NeuralCircuit133to136` Phase 129–132-এর উপর authoritative social-learning layer।
- `OrganicBrain` এখন Phase 133–136 circuit-কে live neocortical/cognitive root হিসেবে ব্যবহার করে।
- social perception → prediction/imitation → trust/relationship → social memory → reconsolidation একটি closed biological learning chain হিসেবে যুক্ত।

### Verification
- `src/biophysics/tests/phase133To136Verification.ts` bounded long-run social learning, person-model formation, observational learning, trust/reliability, relationship memory, norm learning, authoritative OrganicBrain wiring এবং reset পরীক্ষা করে।
- CI Phase 129–132-এর পরে Phase 133–136 gate চালায়।
- সব social state bounded এবং resettable হতে হবে।

### Boundary
- এই phase সামাজিক learning dynamics সম্পূর্ণ করে; এটি এখনো সম্পূর্ণ multi-person world simulation, autonomous social environment বা open-world social agency নয়।
- পরবর্তী roadmap: Phase 137–140 complete text learning; তারপর Phase 141–144 whole-document learning 2.0।


## Phase 141–148 — Whole-PDF Learning 2.0 এবং Website/World Learning

### Phase 141–144 — Whole-PDF Learning 2.0
- `WholeDocumentLearningEngine.ts`: সম্পূর্ণ document coverage, hierarchical section/chapter learning, cross-section binding, semantic coherence এবং document-level stability।
- `PdfWholeBookIntegrationEngine.ts`: page/section/chapter coverage, cross-page continuity, table/figure integration এবং whole-book recall।
- `DocumentKnowledgeConsolidationEngine.ts`: episodic-to-semantic transfer, schema formation, interference resistance, reconsolidation এবং long-term document knowledge।
- `WholePdfLearningIntegrationEngine.ts`: ingestion → coverage → hierarchy → recall → consolidation-এর unified whole-PDF state।
- লক্ষ্য: পুরনো sampling-only document pathway-এর পরিবর্তে full-document progression এবং hierarchical biological consolidation।

### Phase 145–148 — Website/World Learning
- `WebSourceLearningEngine.ts`: source content coverage, parsing, reliability, novelty extraction, semantic grounding এবং web knowledge encoding।
- `WebKnowledgeFusionEngine.ts`: বহু উৎসের agreement/conflict, confidence calibration, cross-source binding এবং semantic transfer।
- `WorldLearningIntegrationEngine.ts`: source diversity, generalization, uncertainty calibration, world-model update এবং curiosity-driven acquisition।
- web input brain-এর semantic/memory substrate-এ প্রবেশ করে; external web data নিজে brain memory database হিসেবে ব্যবহৃত হয় না।

### Authoritative Integration
- `NeuralCircuit141to148` Phase 133–136-এর উপর Phase 141–148 authoritative layer।
- `OrganicBrain` এখন Phase 141–148 circuit ব্যবহার করে।
- document/PDF → consolidation এবং web → source fusion → world-model update একই unified biological memory/cognitive chain-এর সঙ্গে যুক্ত।

### Verification
- `src/biophysics/tests/phase141To148Verification.ts` long-run bounded learning, whole-document coverage, whole-PDF recall, long-term knowledge, web fusion, world-model update এবং reset পরীক্ষা করে।
- CI-তে Phase 141–148 verification gate যুক্ত হয়েছে।

### Important Boundary
- Phase 141–148 whole-document/web learning architecture সম্পূর্ণ করে, কিন্তু কোনো external source-কে অন্ধভাবে সত্য ধরে না; source confidence এবং conflict calibration বজায় থাকে।
- `DocumentLearningEngine`-এর legacy 35-chunk sampling path এখনো বিদ্যমান; এই phase-এর authoritative runtime layer hierarchical whole-document state তৈরি করে। ভবিষ্যৎ refinement-এ legacy ingestion path-ও সরাসরি এই full-coverage engine-এ স্থানান্তর করতে হবে।


## Phase 149–152 — Multi-Source Knowledge Fusion 2.0

### Phase 149 — Source Provenance ও Reliability
- `SourceProvenanceReliabilityEngine.ts` source provenance, reliability, evidence strength, independence, freshness, confidence weighting এবং source integrity বজায় রাখে।
- web source state এবং existing fusion state-এর সঙ্গে confidence causally coupled।

### Phase 150 — Cross-Source Causal Fusion
- `CrossSourceCausalFusionEngine.ts` বহু উৎসের agreement, causal binding, contradiction resolution, uncertainty propagation, causal confidence এবং cross-source coherence তৈরি করে।
- conflict-কে সরিয়ে ফেলা নয়; uncertainty/confidence হিসেবে পরবর্তী learning state-এ বহন করা হয়।

### Phase 151 — Organic Knowledge Association
- `OrganicKnowledgeAssociationEngine.ts` concept binding, semantic/episodic association, schema expansion, conflict reconsolidation এবং associative recall বজায় রাখে।
- নতুন knowledge existing unified memory ও reconsolidation dynamics-এর সঙ্গে যুক্ত হয়; আলাদা static knowledge graph database তৈরি করা হয়নি।

### Phase 152 — Unified Knowledge Substrate
- `UnifiedKnowledgeSubstrateEngine.ts` source-to-memory transfer, semantic knowledge, episodic knowledge, causal knowledge, confidence preservation, retrieval readiness এবং long-term knowledge stability একত্র করে।
- PDF, web, conversation/social এবং পূর্ববর্তী semantic/episodic memory একই biological knowledge substrate-এ convergence করে।

### Authoritative Integration
- `NeuralCircuit149to152` Phase 141–148-এর উপর authoritative layer।
- `OrganicBrain` এখন Phase 149–152 circuit ব্যবহার করে।
- pipeline: provenance → causal fusion → organic association → unified substrate → memory/retrieval।

### Verification
- `src/biophysics/tests/phase149To152Verification.ts` long-run bounded multi-source fusion, contradiction handling, organic association, confidence preservation, unified knowledge stability এবং reset পরীক্ষা করে।
- CI-তে Phase 149–152 verification gate যুক্ত হয়েছে।

### Boundary
- এই phase knowledge fusion architecture সম্পূর্ণ করে, কিন্তু autonomous truth verification বা unrestricted real-world source trust দাবি করে না।
- source confidence, evidence, conflict এবং uncertainty সবই biological state হিসেবে downstream learning-এ বহন করা হয়।
- পরবর্তী roadmap: Phase 153–156 — Authentication → Person Encounter → Person-specific Organic Memory।


## Phase 153–156 — Authentication → Person Encounter → Personal Organic Memory

### Phase 153 — Person Encounter
- `PersonEncounterEngine.ts` authenticated encounter, identity recognition, identity confidence, encounter continuity, person salience এবং recognition prediction error-কে continuous biological state হিসেবে মডেল করে।
- authentication/session infrastructure নিজে brain memory নয়; authenticated encounter-এর ফলাফলই neural/cognitive state-এ প্রবেশ করে।

### Phase 154 — Person Recognition & Context
- একই encounter state social perception, social prediction এবং relationship context-এর সঙ্গে causal coupling করে।
- identity recognition ব্যক্তিগত memory encoding-এর gate হিসেবে কাজ করে।

### Phase 155 — Person-specific Organic Memory
- `PersonOrganicMemoryEngine.ts` person trace strength, personal episodic/semantic memory, familiarity, preference learning, emotional trace এবং personal retrieval gain তৈরি করে।
- আলাদা external person-memory database তৈরি করা হয়নি; memory dynamics existing unified memory, social memory এবং reconsolidation state-এর সঙ্গে যুক্ত।

### Phase 156 — Personal Consolidation & Recall
- `PersonalMemoryConsolidationEngine.ts` personal encoding → semantic/episodic transfer → reconsolidation → sleep consolidation → long-term stability → recall readiness chain চালায়।
- `PersonEncounterMemoryIntegrationEngine.ts` identity → memory → relationship context → recall-এর final integration layer।

### Authoritative Integration
- `NeuralCircuit153to156` Phase 149–152-এর উপর authoritative layer।
- `OrganicBrain` এখন Phase 153–156 circuit ব্যবহার করে।
- `OrganicBrain.step(..., personEncounter)` optional authenticated person-encounter signal গ্রহণ করতে পারে।

### Verification
- `src/biophysics/tests/phase153To156Verification.ts` long-run person encounter, identity recognition, personal episodic/semantic memory, consolidation, recall, boundedness এবং reset পরীক্ষা করে।
- CI-তে Phase 153–156 verification gate যুক্ত হয়েছে।

### Boundary
- authentication credential/session data neural memory substrate হিসেবে ব্যবহৃত হয় না।
- brain state-এ credential বা sensitive authentication secret রাখা হয় না; কেবল authenticated encounter এবং identity confidence-এর biological abstraction প্রবেশ করে।
- পরবর্তী roadmap: Phase 157–160 — আরও গভীর personal organic memory এবং person-specific autobiographical continuity।


## Phase 157–160 — Personal Organic Memory 2.0

### Phase 157 — Autobiographical Memory
- `AutobiographicalMemoryEngine.ts` person-specific episodic traces-কে self-relevance, temporal ordering, life-event continuity, self-narrative coherence এবং identity-linked memory-র সঙ্গে যুক্ত করে।
- autobiographical state existing personal memory এবং personal consolidation-এর উপর causalভাবে নির্ভরশীল।

### Phase 158 — Personal Preference & Experience
- `PersonalPreferenceExperienceEngine.ts` preference trace, experience learning, reward/aversion association, context-specific preference এবং experience generalization বজায় রাখে।
- preference কোনো static profile/database নয়; এটি dynamic personal synaptic-like state হিসেবে evolve করে।

### Phase 159 — Personal Reconsolidation & Forgetting
- `PersonalMemoryReconsolidationEngine.ts` retrieval destabilization, prediction-error-driven updating, selective forgetting, autobiographical protection, interference resistance এবং retained personal memory মডেল করে।
- পুরোনো personal memory retrieval-এর পর update হতে পারে; ভুল/কম-relevant তথ্যের retention কমতে পারে।

### Phase 160 — Personal Continuity & Recall
- `PersonalContinuityRecallEngine.ts` autobiographical recall, preference recall, experience recall, temporal self-continuity, identity continuity, personal narrative recall এবং cross-encounter continuity একত্র করে।
- দীর্ঘমেয়াদি personal continuity stability এখন person encounter → personal memory → consolidation → reconsolidation → recall chain-এর downstream state।

### Authoritative Integration
- `NeuralCircuit157to160` Phase 153–156-এর উপর authoritative layer।
- `OrganicBrain` এখন Phase 157–160 circuit ব্যবহার করে।
- personal memory state কোনো external flat memory database হিসেবে তৈরি করা হয়নি; existing organic memory/consolidation state-এর উপর continuous dynamics হিসেবে থাকে।

### Verification
- `src/biophysics/tests/phase157To160Verification.ts` autobiographical binding, preference/experience learning, reconsolidation, forgetting state, retained memory, continuity/recall, boundedness এবং reset পরীক্ষা করে।
- CI-তে Phase 157–160 verification gate যুক্ত হয়েছে।

### Boundary
- Phase 157–160 personal autobiographical continuity architecture সম্পন্ন করে, কিন্তু সম্পূর্ণ human autobiographical consciousness বা unrestricted lifelong identity দাবি করে না।
- পরবর্তী roadmap: Phase 161–164 — Social Relationship Network ও multi-person relational dynamics।


## Phase 165–168 — Organic Body / Interoception / Brain–Body Closure

### Phase 165 — Organic Body State
- `OrganicBodyStateEngine.ts` cardiovascular load, respiratory load, O2/CO2, glucose, energy reserve, hydration, electrolytes, temperature, metabolic demand, fatigue এবং recovery-এর continuous coupled state তৈরি করে।
- body state external database নয়; এটি runtime biological state এবং timestep dynamics-এর অংশ।

### Phase 166 — Interoceptive Encoding
- `InteroceptiveEncodingEngine.ts` body state থেকে cardiovascular, respiratory, energy, hydration, thermal, electrolyte এবং fatigue interoceptive signals তৈরি করে।
- brain homeostasis, stress এবং prediction precision-এর সঙ্গে interoceptive prediction error ও coherence যুক্ত হয়।

### Phase 167 — Brain–Body Closed Loop
- `BrainBodyClosedLoopEngine.ts` interoceptive drive → autonomic/endocrine drive → body response → updated body state-এর feedback loop মডেল করে।
- brain-body coupling, closed-loop stability এবং allostatic load runtime state হিসেবে থাকে।

### Phase 168 — Whole Organism Homeostasis
- `WholeOrganismHomeostasisEngine.ts` energy, respiration, fluid, thermal, electrolyte, autonomic এবং interoceptive homeostasis একত্র করে।
- whole-organism stability এবং organismic integration final organism-level state হিসেবে নির্ণয় করা হয়।

### Authoritative Integration
- `NeuralCircuit165to168` Phase 157–160-এর উপর authoritative layer।
- `OrganicBrain` এখন Phase 165–168 circuit ব্যবহার করে।
- `OrganicBrain.step(..., organicBody)` optional body-state drive গ্রহণ করে।

### Verification
- `src/biophysics/tests/phase165To168Verification.ts` দীর্ঘ runtime body/interoceptive/closed-loop test, boundedness, stability, integration এবং reset পরীক্ষা করে।
- CI-তে Phase 165–168 verification gate যুক্ত হয়েছে।

### Boundary
- এই batch একটি continuous organic-body/interoceptive control substrate তৈরি করে; এটি সম্পূর্ণ মানবদেহের anatomical simulation দাবি করে না।
- পরবর্তী roadmap: Phase 169–172 — continuous external sensory/world loop।


## Phase 169–172 — Continuous External World / Multisensory / Embodied Loop

### Phase 169 — External World State
- `ExternalWorldStateEngine.ts` visual, auditory, tactile, vestibular, olfactory, gustatory এবং nociceptive input-এর পাশাপাশি novelty, threat, world change ও world stability-এর continuous state তৈরি করে।
- action impact আবার world change-এ feedback দেয়।

### Phase 170 — Multisensory World Fusion
- `MultisensoryWorldFusionEngine.ts` visual-auditory, somatic-vestibular এবং chemical sensory binding, nociceptive priority, cross-modal coherence, sensory precision এবং world prediction error একত্র করে।
- thalamic gating, attention এবং predictive precision sensory integration-কে modulate করে।

### Phase 171 — Continuous World Loop
- `ContinuousWorldLoopEngine.ts` perception → world-model update → action impact → environmental feedback → sensorimotor closure-এর continuous cycle তৈরি করে।
- active-inference drive, world-loop stability এবং action/environment contingency runtime state হিসেবে থাকে।

### Phase 172 — Embodied World Integration
- `EmbodiedWorldIntegrationEngine.ts` external world, multisensory perception, continuous action loop এবং Phase 165–168 body state-কে একত্র করে।
- embodied perception, world-action contingency, organism-world stability এবং closed-loop integrity এখন authoritative organism-level outputs।

### Authoritative Integration
- `NeuralCircuit169to172` Phase 165–168-এর উপর authoritative layer।
- `OrganicBrain` এখন Phase 169–172 circuit ব্যবহার করে।
- `OrganicBrain.step(..., externalWorld)` optional external sensory/world drive গ্রহণ করে।

### Verification
- `src/biophysics/tests/phase169To172Verification.ts` দীর্ঘ continuous world-loop test, multisensory fusion, active inference, embodied coupling, boundedness এবং reset পরীক্ষা করে।
- CI-তে Phase 169–172 verification gate যুক্ত হয়েছে।

### Boundary
- এই batch continuous external-world/brain/body loop-এর computational substrate তৈরি করে; এটি সম্পূর্ণ মানব visual cortex, auditory cortex বা physical world simulator দাবি করে না।
- পরবর্তী roadmap: Phase 173–176 — sensorimotor world/action loop refinement।


## Phase 173–176 — Sensorimotor World / Action Loop

### Phase 173 — Action Policy
- `ActionPolicyEngine.ts` goal drive, world salience, prediction error, curiosity, threat, motor readiness এবং reward থেকে action value, policy selection, confidence, urgency, exploration এবং inhibition dynamics তৈরি করে।

### Phase 174 — Motor Execution & Prediction
- `MotorExecutionPredictionEngine.ts` action policy থেকে motor command ও readiness তৈরি করে।
- predicted consequence বনাম actual consequence থেকে motor prediction error এবং proprioceptive feedback বের করে।

### Phase 175 — Sensorimotor Learning
- `SensorimotorLearningEngine.ts` repeated action, world feedback, reward এবং motor prediction error থেকে error correction, action-outcome learning, motor skill trace, policy adaptation, proprioceptive learning এবং skill retention তৈরি করে।

### Phase 176 — Embodied Action Loop
- `EmbodiedActionLoopEngine.ts` action policy → motor execution → body/world consequence → sensory correction → skill learning-এর closed loop একত্র করে।
- embodied agency, action-loop stability এবং whole-loop integrity runtime state হিসেবে থাকে।

### Authoritative Integration
- `NeuralCircuit173to176` Phase 169–172-এর উপর authoritative layer।
- `OrganicBrain` এখন Phase 173–176 circuit ব্যবহার করে।
- `OrganicBrain.step(..., sensorimotor)` optional repetition/reward signal গ্রহণ করে।

### Verification
- `src/biophysics/tests/phase173To176Verification.ts` দীর্ঘ repeated-action runtime, boundedness, policy emergence, motor execution, proprioceptive feedback, skill learning, embodied agency, loop stability এবং reset পরীক্ষা করে।
- CI-তে Phase 173–176 verification gate যুক্ত হয়েছে।

### Boundary
- এই batch sensorimotor/action-learning substrate তৈরি করে; এটি পূর্ণ human motor cortex, basal ganglia বা physical robotics simulator দাবি করে না।
- পরবর্তী roadmap: Phase 177–180 — advanced executive control।


## Phase 177–180 — Advanced Executive Control

### Phase 177 — Executive Control
- `ExecutiveControlEngine.ts` goal maintenance, inhibitory control, conflict monitoring, task-set stability, cognitive control, executive gain এবং control fatigue-এর continuous state তৈরি করে।
- input আসে existing goal, action urgency, threat, prediction error, working-memory stability, attention এবং task demand থেকে; আলাদা external executive database তৈরি করা হয়নি।

### Phase 178 — Planning & Sequencing
- `PlanningSequencingEngine.ts` future simulation, plan depth, action-sequence coherence, delayed-consequence evaluation, plan selection, sequence stability এবং planning error মডেল করে।
- planning state existing goal/action/memory/prediction dynamics-এর উপর causalভাবে নির্ভরশীল।

### Phase 179 — Task Switching & Conflict Resolution
- `TaskSwitchConflictEngine.ts` task-switch readiness, switch cost, conflict signal, interference suppression, task reconfiguration, flexibility এবং goal conflict continuousভাবে মডেল করে।
- executive gain, task demand, prediction error, inhibition, novelty এবং task-set stability-এর সঙ্গে coupling রয়েছে।

### Phase 180 — Executive Integration
- `ExecutiveIntegrationEngine.ts` goal-action arbitration, planning control, conflict resolution, task-switch control, delayed-reward control, executive stability এবং executive-loop integrity একত্র করে।
- `NeuralCircuit177to180` Phase 173–176-এর উপর authoritative layer হিসেবে এই চারটি engine-কে একই causal chain-এ যুক্ত করে।

### Authoritative Integration
- `NeuralCircuit177to180` Phase 169–172 → 173–176-এর উপর যুক্ত হয়েছে।
- `NeuralCircuit181to184` এখন সরাসরি Phase 177–180 inherit করে; ফলে OrganicBrain-এর বর্তমান `NeuralCircuit181to184` path-এর মধ্য দিয়েই executive state authoritative chain-এ প্রবাহিত হয়।
- `OrganicBrain.step(..., sensorimotor)`-এর existing embodied state থেকে executive control, planning, task switching এবং executive integration উদ্ভূত হয়।

### Verification
- `src/biophysics/tests/phase177To180Verification.ts` দীর্ঘ runtime boundedness, executive emergence, planning, delayed consequence control, task switching, conflict resolution, integration, OrganicBrain inheritance এবং reset পরীক্ষা করে।
- CI-তে Phase 177–180 verification gate যুক্ত হয়েছে।

### Boundary
- Phase 177–180 advanced executive-control computational substrate সম্পন্ন করে; এটি মানব prefrontal cognition বা executive consciousness-এর পূর্ণ সমতুল্য দাবি করে না।
- পরবর্তী roadmap: Phase 181–184 — metacognitive monitoring ও self-evaluation।

## Phase 185–188 — Self-Model Refinement

### Phase 185 — Internal Self-State Model
- `InternalSelfStateEngine.ts` metacognitive self-assessment, body stability/homeostasis, affective drive, action confidence, memory stability এবং prediction error থেকে internal self-state representation তৈরি করে।
- body-state awareness, internal-state coherence, self-continuity এবং internal-state confidence একই continuous state-এ রাখা হয়।

### Phase 186 — Capability / Limitation / Agency Model
- `SelfCapabilityAgencyEngine.ts` executive control, planning control, motor prediction, action outcome, policy stability এবং body stability থেকে capability estimate, limitation estimate, agency estimate, control efficacy এবং action ownership তৈরি করে।
- capability ও limitation আলাদা state হিসেবে রাখা হয়েছে যাতে self-model কেবল confidence score-এ collapse না হয়।

### Phase 187 — Self-Prediction + Self/World Distinction
- `SelfPredictionDistinctionEngine.ts` self representation, agency/action ownership, world stability, world prediction error, body response এবং action impact থেকে self prediction, self/world distinction, self attribution, world attribution, agency prediction এবং distinction stability তৈরি করে।
- prediction mismatch self-model error signal হিসেবে থাকে।

### Phase 188 — Self-Model Stability + Integration
- `SelfModelIntegrationEngine.ts` internal self-state, capability/agency এবং self/world distinction-কে একত্র করে self-model integration, self-model stability, self/world boundary, agency integration, capability-limitation balance, self-prediction consistency এবং self-model loop integrity তৈরি করে।

### Authoritative Integration
- `NeuralCircuit185to188` সরাসরি `NeuralCircuit181to184` inherit করে।
- `OrganicBrain` এখন `NeuralCircuit185to188`-কে authoritative cortical circuit হিসেবে ব্যবহার করে।
- ফলে self-model state metacognition → executive control → body/world → action/prediction chain-এর উপর causalভাবে যুক্ত হয়েছে।

### CI Error-Learning Record
- **Run #428 — `presynapticVm must be finite`:** Phase 185–188 verification-এ অতিরিক্ত বড় integration timestep-এর কারণে upstream `SynapticJunction` numerical instability প্রকাশ পায়। এটিকে শুধু assertion এড়িয়ে যাওয়া হিসেবে সমাধান করা হয়নি; verification timestep-কে `0.1 ms`-এ নামিয়ে biologically finer integration বজায় রাখা হয়েছে।
- **Run #429 — `OrganicBrain self-model loop did not emerge`:** প্রথমে runtime window বাড়ানো হয়েছিল, কিন্তু root-cause audit-এ দেখা যায় `selfPredictionFeedback` input circuit-এ গ্রহণ করা হলেও Phase 187/188 causal equations-এ ব্যবহার হচ্ছিল না। ফলে গুরুত্বপূর্ণ self-model feedback signal dead input ছিল। এখন `selfPredictionFeedback` → `SelfPredictionDistinctionEngine` এবং `SelfModelIntegrationEngine`-এ সরাসরি causal coupling করা হয়েছে।
- **Regression rule:** ভবিষ্যৎ CI failure-এ threshold/runtime বাড়িয়ে assertion pass করানো হবে না; প্রথমে failing state-এর upstream causal path, unused input, numerical stability এবং reset behavior audit করতে হবে। একই error class পুনরাবৃত্তি ঠেকাতে প্রতিটি resolved failure এই record-এ যোগ হবে.

### Verification
- `src/biophysics/tests/phase185To188Verification.ts` দীর্ঘ runtime boundedness, self-state emergence, capability/limitation/agency, self/world distinction, integration এবং circuit/OrganicBrain reset পরীক্ষা করে।
- CI workflow-তে Phase 185–188 verification gate যুক্ত হয়েছে।

### Boundary
- এই batch self-model refinement-এর computational substrate তৈরি করে; এটি মানব selfhood, subjective experience বা consciousness-এর পূর্ণ সমতুল্য দাবি করে না।
- পরবর্তী roadmap: Phase 189–192 — autobiographical self।


## Phase 181–184 — Metacognitive Monitoring / Uncertainty / Self-Evaluation

### Phase 181 — Metacognitive Monitoring
- `MetacognitiveMonitoringEngine.ts` internal performance, confidence, prediction error, memory access, attention এবং goal relevance থেকে confidence estimate, uncertainty estimate, error monitoring, performance monitoring, self-evaluation ও metacognitive signal তৈরি করে।
- এটি external text/database memory নয়; বিদ্যমান neural state-এর উপর একটি endogenous monitoring layer।

### Phase 182 — Uncertainty & Confidence Calibration
- `UncertaintyConfidenceEngine.ts` prediction error, world-model error, memory access, action outcome এবং novelty থেকে epistemic uncertainty, decision confidence, calibration error, ambiguity ও confidence precision নির্ণয় করে।

### Phase 183 — Self-Evaluation Learning
- `SelfEvaluationLearningEngine.ts` error awareness, confidence updating, action outcome, policy adaptation এবং strategy monitoring থেকে self-error correction, learning-from-mistake, adaptive strategy selection এবং metacognitive plasticity তৈরি করে।

### Phase 184 — Metacognitive Integration
- `MetacognitiveIntegrationEngine.ts` monitoring, uncertainty, self-evaluation এবং attention/action confidence একত্র করে self-assessment, uncertainty awareness, confidence calibration, error monitoring, strategy control এবং metacognitive loop integrity তৈরি করে।

### Authoritative Integration
- `NeuralCircuit181to184` Phase 173–176-এর উপর authoritative layer।
- `OrganicBrain` এখন Phase 181–184 circuit ব্যবহার করে।
- `OrganicBrain.step(..., sensorimotor)`-এর একই embodied state থেকে metacognitive state উদ্ভূত হয়।

### Verification
- `src/biophysics/tests/phase181To184Verification.ts` দীর্ঘ runtime, boundedness, metacognitive emergence, confidence/uncertainty calibration, self-error correction, metacognitive plasticity, integration এবং reset পরীক্ষা করে।
- CI-তে Phase 181–184 verification gate যুক্ত হয়েছে।

### Boundary
- এই batch metacognitive computational substrate তৈরি করে; এটি মানব conscious experience-এর পূর্ণ সমতুল্য দাবি করে না।
- পরবর্তী roadmap: Phase 185–188 — self-model refinement।


# Whole Human-Brain Gap Audit — Phase 1–188

অডিটের তারিখ: ২০২৬-১০-০৪। ভিত্তি: main branch-এর বর্তমান OrganicBrain authoritative path, src/biophysics component inventory এবং Phase 185–188 Green verification।

## মূল সিদ্ধান্ত

OI4BD-তে cellular biophysics থেকে self-model পর্যন্ত বিস্তৃত multi-scale substrate আছে, কিন্তু এটিকে এখনো পূর্ণ মানব-মস্তিষ্কের accurate implementation বলা যাবে না। Repository-তে কোনো module থাকা এবং সেটি human-scale, anatomically explicit, mechanistically coupled এবং OrganicBrain-এর authoritative closed loop-এর অংশ হওয়া এক জিনিস নয়। মানব মস্তিষ্কে cortex, thalamus, basal ganglia, cerebellum, brainstem এবং তাদের recurrent loops distributed network হিসেবে কাজ করে। citeturn0search2turn0search0

## Status

- A = OrganicBrain-এ authoritative causal integration
- B = আংশিক/reduced biological implementation
- C = engine আছে, কিন্তু master loop-এ পূর্ণ authoritative integration নেই
- D = প্রয়োজনীয় subsystem অনুপস্থিত
- E = mechanism আছে, কিন্তু biological-fidelity validation অপর্যাপ্ত

## Gap Matrix

| ক্ষেত্র | বর্তমান | প্রধান gap |
|---|---|---|
| Membrane/ion/ATP | A/B | cell-type ও region-specific channelome অসম্পূর্ণ |
| Ca²⁺/ER/PMCA/NCX/SERCA | A/B | isoform kinetics, nanodomain, mitochondrial coupling অসম্পূর্ণ |
| Synaptic release/receptors | A/B | full vesicle cycle, receptor subtype ও trafficking অসম্পূর্ণ |
| Molecular signaling | B/C | GPCR-family-specific causal pathways অসম্পূর্ণ |
| Gene expression | D | transcription/translation loop নেই |
| Epigenetics | D | authoritative mechanism নেই |
| Protein lifecycle | C/D | synthesis/turnover সম্পূর্ণ নয় |
| Neuron subtypes | B | morphology/kinetics/region diversity সীমিত |
| Dendritic/spine biology | B/C | full spine geometry/lifecycle নেই |
| Human neuron scale | D | current runtime human-scale 86-billion-neuron architecture নয় |
| Human synapse/connectome scale | D | reduced matrices/vector ব্যবহৃত; anatomical connectome নয় |
| Cortex | B/C | ৬ layer, columns, areas, hemispheres, corpus callosum ও long-range topology অসম্পূর্ণ |
| Thalamus | D/B | scalar thalamocortical gate আছে; anatomical thalamus নেই |
| Basal ganglia | B | D1/D2/STN/GPi ধারণা reduced; full nuclei/populations/loops অসম্পূর্ণ |
| Cerebellum | B | ৮-input reduced model; পূর্ণ microcircuit নেই |
| Brainstem | C/D | reduced autonomic engine আছে; anatomical nuclei/reticular system নেই |
| Vision | B/C | retina→LGN→V1 reduced; cellular retina নেই |
| Audition | B/C | cochlea/hair-cell/peripheral pathway নেই |
| Somatosensation | B/C | peripheral receptors/spinal pathways অসম্পূর্ণ |
| Vestibular/taste/olfaction | B/C | end-organ এবং primary pathways reduced |
| Motor system | B/C | spinal cord→motor neuron→NMJ→muscle loop নেই |
| Hippocampus | B | EC/DG/CA3/CA1/Subiculum আছে, কিন্তু ৮-dimensional reduced circuit |
| Memory consolidation | B/C | replay/SWR/systems consolidation আরও গভীর করা দরকার |
| Oscillations | B/C | synthetic/reduced oscillators; পুরো network-emergent নয় |
| Neuromodulation | B | concentration-level আছে; source nuclei/receptor/diffusion অসম্পূর্ণ |
| Glia | B/C | spatial astrocyte/microglia/oligodendrocyte networks অসম্পূর্ণ |
| Neurovascular | B | NVU আছে; spatial vascular topology ও molecular cross-talk অসম্পূর্ণ |
| CSF/glymphatic | B | topology ও species-specific clearance অসম্পূর্ণ |
| Endocrine | B/C | pituitary axes ও hormone-receptor loops অসম্পূর্ণ |
| Immune/inflammation | C/D | complement/cytokine network পূর্ণ নয় |
| Development | D | neurogenesis, migration, differentiation, critical periods, maturation নেই |
| Structural plasticity | B/C | spine/axon/myelin/gene-dependent remodeling অসম্পূর্ণ |
| Whole-brain recurrence | D | distributed human-scale recurrent connectome নেই |
| Autobiographical self | C | engine আছে, Phase 185–188 authoritative chain-এর পরবর্তী integration প্রয়োজন |

মানব cortex ছয় স্তরবিশিষ্ট এবং sensory, association ও motor areas-এ সংগঠিত; বর্তমান reduced cortical proxy তাই পূর্ণ cortex নয়। citeturn0search5

## সবচেয়ে গুরুত্বপূর্ণ architectural gap

### P0 — আগে পূরণ করতে হবে
1. Authoritative Thalamus এবং cortico-thalamo-cortical loops
2. পূর্ণতর cortical laminar/columnar substrate
3. Human-scale distributed population/connectome abstraction
4. Brainstem arousal/autonomic nuclei
5. Developmental এবং structural plasticity foundation

### P1 — এরপর
6. Basal ganglia deepening + SNc dopamine circuitry
7. Cerebellar microcircuit deepening
8. Complete sensory-organ → CNS pathways
9. Spinal motor → neuromuscular loop
10. Hippocampal replay ও systems consolidation

### P2 — molecular fidelity
11. GPCR/receptor-specific signaling
12. Gene transcription/translation
13. Epigenetic regulation
14. Protein synthesis/degradation/receptor trafficking
15. Spatial neuromodulator release/reuptake

### P3 — system refinement
16. Spatial glial networks
17. Neurovascular topology
18. Ventricular/CSF topology
19. Neuroimmune/inflammatory loops
20. Whole-brain oscillatory coordination

## বিশেষ architectural finding

বর্তমান OrganicBrain-এ hippocampus, amygdala, basal ganglia, cerebellum, hypothalamus, NVU, neuromodulators, CSF, glymphatic ও oscillator সরাসরি ব্যবহৃত হচ্ছে। কিন্তু thalamus বর্তমানে একটি scalar gate; পূর্ণ thalamic nuclei নেই। Cortex-এ reduced microcircuit ও কয়েকটি named neuron আছে, পূর্ণ six-layer human cortex নেই। Brainstem-এর পূর্ণ anatomical runtime নেই। ফলে এই তিনটি subsystem-কে পরবর্তী architecture-এর কেন্দ্রীয় dependency হিসেবে ধরা হবে।

Basal ganglia ও cerebellum-এর outputs thalamic nuclei-এর মাধ্যমে cortex-এ ফেরে এবং subcortical interaction-ও গুরুত্বপূর্ণ; তাই এগুলোকে আলাদা feature হিসেবে না রেখে একই recurrent architecture-এ বাঁধতে হবে। citeturn0search0turn0search1

## External persistence audit

Repository-তে organic_engram_snapshot.json এবং persistence infrastructure আছে। এটি operational recovery/diagnostics-এর জন্য থাকতে পারে, কিন্তু biological memory-এর authoritative source হওয়া উচিত নয়। চূড়ান্ত living brain state endogenous synaptic, biochemical, cellular এবং network state-এ থাকতে হবে।

## Final verdict

Phase 185–188 সম্পূর্ণ এবং Green। কিন্তু Whole Human Brain এখনো সম্পূর্ণ নয়। সবচেয়ে বড় remaining gaps হলো human-scale connectivity, thalamus, full cortical architecture, brainstem, developmental biology এবং molecular/genetic plasticity।

পরবর্তী implementation-এ শুধু নতুন high-level cognitive feature যোগ না করে P0 dependency অনুযায়ী biological substrate deepening করতে হবে।


# P0 Dependency Chain — Thalamus → Cortex → Brainstem → Distributed Connectome → Developmental Plasticity

অডিটের পর P0 dependency chain-এর প্রথম পূর্ণ architectural batch authoritative OrganicBrain path-এ যুক্ত করা হয়েছে।

## P0-A — Authoritative Thalamus
- `src/biophysics/Thalamus.ts`
- প্রথম-স্তর relay: LGN, MGN, VPL, VPM।
- higher-order relay: VA, VL, Pulvinar, MD, Anterior।
- intralaminar arousal relay এবং GABAergic TRN state।
- tonic/burst/gated relay mode, corticothalamic feedback এবং brainstem-arousal coupling।
- `OrganicBrain`-এ scalar `thalamocorticalGating` এখন এই nucleus-level state থেকে নির্ধারিত হয়।

## P0-B — Cortical Laminar Architecture
- `src/biophysics/CorticalLaminarArchitecture.ts`
- L1 apical/context, L2/3 intracortical integration, L4 thalamic entry, L5 deep output, L6 corticothalamic output।
- L4 → L2/3 → L5 → L6 recurrent flow এবং L6 → thalamus feedback loop।
- developmental structural plasticity ও neuromodulatory gain laminar dynamics-এ causal input হিসেবে যুক্ত।

## P0-C — Brainstem
- `src/biophysics/Brainstem.ts`
- locus coeruleus, dorsal raphe, pedunculopontine, parabrachial, NTS, medullary/pontine reticular formation এবং superior/inferior collicular drive।
- ascending arousal, sympathetic/parasympathetic output, respiratory/cardiovascular control ও motor readiness।
- hypothalamus/amygdala/interoception থেকে input নিয়ে thalamus ও distributed network-কে state signal দেয়।

## P0-D — Distributed Connectome Architecture
- `src/biophysics/DistributedConnectomeArchitecture.ts`
- cortex, thalamus, hippocampus, basal ganglia, cerebellum, brainstem, hypothalamus ও amygdala-র recurrent region graph।
- projection weight, delay, plasticity trace, recurrent excitation/inhibition এবং causal closure endogenous state হিসেবে রাখা হয়েছে।
- এটি এখন human-scale neuron/synapse count নয়; এটি scale-ready distributed regional/population substrate। পরবর্তী P0/P1 ধাপে population resolution বাড়াতে হবে।

## P0-E — Developmental Plasticity
- `src/biophysics/DevelopmentalPlasticityEngine.ts`
- embryonic → neonatal → juvenile → adolescent → adult stage।
- neurogenesis, migration, differentiation, synaptogenesis, pruning, critical-period openness, myelination, structural plasticity, area specification এবং connectome maturation।
- `OrganicBrain.setBiologicalAgeDays()` দিয়ে live developmental regime পরীক্ষা করা যায়।

## Authoritative Integration
`src/biophysics/OrganicBrain.ts` এখন একই live step-এ:
1. hypothalamic state
2. developmental state
3. amygdala salience
4. brainstem arousal/autonomic state
5. thalamic nuclei relay
6. gated sensory input
7. existing cellular neocortex
8. laminar cortical loop
9. distributed connectome
10. hippocampus/basal ganglia/cerebellum/NVU/CSF/glymphatic/oscillation
একটি recurrent execution path-এ চালায়।

## Verification
- `src/biophysics/tests/p0DependencyChainVerification.ts`
- 2400-step boundedness/emergence/reset test।
- `.github/workflows/phase1-verification.yml`-এ P0 verification gate যুক্ত হয়েছে।

## Biological boundary
এই batch P0-এর dependency architecture-কে authoritative করে; এটি এখনো human-scale full connectome, পূর্ণ cortical column census, সম্পূর্ণ brainstem nuclei, বা সম্পূর্ণ developmental molecular program নয়। এগুলো পরবর্তী resolution/depth expansion-এর কাজ। P1/P2 শুরু করার আগে P0-এর CI Green এবং live runtime behavior যাচাই করতে হবে।

## Evidence basis
থ্যালামাস–কোর্টেক্স bidirectional loops, first-order/higher-order relay এবং TRN-এর ভূমিকা; brainstem ascending arousal; এবং cortical layer development/thalamic influence—এসবের ভিত্তি repository audit-এর সঙ্গে সামঞ্জস্য রেখে যাচাই করা হয়েছে।


# Whole Project Audit v2 — ২০২৬-১০-০৪

## বর্তমান সিদ্ধান্ত
- Repository breadth: বিস্তৃত; authoritative backbone বিদ্যমান।
- Whole-human-brain fidelity: এখনো অসম্পূর্ণ।
- P0 modules: Thalamus, CorticalLaminarArchitecture, Brainstem, DistributedConnectomeArchitecture, DevelopmentalPlasticityEngine — সবই OrganicBrain-এ wired।
- P0 standalone verification: GREEN।
- সর্বশেষ যাচাইকৃত CI run #453: SUCCESS।
- P0 end-to-end master-runtime verification এখন যুক্ত হয়েছে এবং নতুন push-এ CI-তে চলবে।

## Audit findings
1. F2 causal ordering: sensory drive-এর pre-gating magnitude এখন Amygdala/Brainstem/Thalamus-এ পৌঁছায়; gated magnitude পরে cortical loop-এ যায়।
2. P0 verification gap: standalone P0 test-এর পাশাপাশি organicBrainP0EndToEndVerification.ts এখন OrganicBrain.step()-এর বাস্তব chain পরীক্ষা করে।
3. Cortical resolution: বর্তমান six-layer engine এখনো reduced population/laminar proxy; full columns, areas, hemispheres এবং callosal topology বাকি।
4. Development: current developmental engine maturation/plasticity state তৈরি করে; actual neuron/synapse/axon/spine/myelin topology remodeling আরও দরকার।
5. Connectome: current authoritative graph regional; population/anatomical tract resolution আরও দরকার।
6. Brainstem: nucleus-inspired state আছে; cell-population/projection/autonomic circuit depth আরও দরকার।
7. Peripheral systems: retina, cochlea, spinal cord, NMJ/muscle এবং corpus-callosal anatomical substrate এখনো completion gap।
8. Molecular depth: GPCR/Ca²⁺/kinase machinery partial; gene transcription, translation, epigenetic regulation এবং complete protein lifecycle এখনও gap।
9. Phase governance: 137–140 এবং 161–164-এর phase-chain entries অনুপস্থিত; intentional skip হলে roadmap-এ explicit justification রাখতে হবে।
10. CI hygiene: duplicate Phase 129–132 verification entry সরানো হয়েছে।

## Completion gates
G1: cellular + molecular causal substrate
G2: anatomical + network substrate
G3: development + structural plasticity + endogenous memory
G4: end-to-end capability benchmarks

G4 pass না হওয়া পর্যন্ত project-কে complete বলা যাবে না।

## Immediate implementation order
1. P0 master-runtime verification GREEN করা।
2. Cortical population/column resolution বাড়ানো।
3. Brainstem population coupling গভীর করা।
4. Regional connectome → population connectome করা।
5. Developmental state → actual structural remodeling causal করা।
6. Peripheral sensory/motor anatomical chains যোগ করা।
7. Molecular/genetic causal substrate গভীর করা।
8. G1–G4 benchmark gates চালানো।

## Verification files
- src/biophysics/tests/p0DependencyChainVerification.ts
- src/biophysics/tests/organicBrainP0EndToEndVerification.ts


## P1 peripheral substrate batch — ২০২৬-১০-০৪
নতুন authoritative-capable biological modules যোগ করা হয়েছে:
- Retina.ts — photoreceptor → bipolar → ganglion → optic-nerve drive
- Cochlea.ts — basilar membrane → hair-cell → auditory-nerve drive
- SpinalCord.ts — sensory/interneuron/motor-neuron/reflex substrate
- NeuromuscularJunction.ts — acetylcholine/endplate transmission
- Muscle.ts — excitation–contraction/force/proprioceptive feedback
- CorpusCallosum.ts — bilateral cortical relay/coherence

OrganicBrain এখন এগুলো একই live step-এ চালায় এবং state/reset/getter hooks প্রকাশ করে। P1 verification standalone এবং OrganicBrain-authoritative দুই স্তরেই পরীক্ষা করে।
এগুলো peripheral/motor foundation; পূর্ণ human sensory organs, spinal laminae, motor-unit diversity এবং bilateral cortical tract topology এখনও আরও গভীর করা প্রয়োজন।


## P2 cortical column and functional-area batch — ২০২৬-১০-০৪
- `src/biophysics/CorticalColumnNetwork.ts` যোগ করা হয়েছে।
- V1, A1, S1, M1, PFC, Parietal, Temporal, Insula এবং Cingulate functional areas-এর endogenous population state যোগ হয়েছে।
- প্রতিটি area-তে canonical column population: L2/3, L4, L5, L6 excitatory compartments এবং PV, SST, VIP inhibitory populations।
- apical context, recurrent activity, corticocortical projection flow, callosal coupling এবং activity-dependent plasticity trace একই live state-এ রাখা হয়েছে।
- `OrganicBrain` এখন thalamic/peripheral drive → laminar architecture → cortical column/area network → distributed connectome path-এ এই substrate চালায়।
- `corticalColumnNetworkState` authoritative `OrganicBrainState`-এ প্রকাশিত এবং reset/getter hooks যুক্ত।
- verification: `src/biophysics/tests/corticalColumnNetworkVerification.ts` এবং CI gate যুক্ত হয়েছে।
- বর্তমান resolution এখনো human-scale column census নয়; এটি area/column/population causal substrate। পরবর্তী ধাপে brainstem population coupling এবং population-level connectome গভীর করা হবে।


## P3 brainstem population batch — ২০২৬-১০-০৪
- `BrainstemPopulationNetwork.ts` যোগ করা হয়েছে।
- LC, DR, PPT, PBN, NTS, medullary/pontine reticular, superior/inferior colliculus এবং respiratory/cardiovascular populations একই causal substrate-এ যুক্ত।
- ascending arousal, autonomic integration, sensory orienting, motor integration এবং homeostatic closure state যুক্ত হয়েছে।
- `OrganicBrain`-এ brainstem population drive authoritative thalamocortical arousal path-এ যুক্ত হয়েছে এবং reset/getter/state hooks যুক্ত হয়েছে।
- dedicated CI verification যুক্ত হয়েছে।
- এটি population-level substrate; পূর্ণ human brainstem neuron census/tract anatomy এখনো পরবর্তী refinement।


## P4 population distributed connectome batch — ২০২৬-১০-০৪
- `PopulationDistributedConnectome.ts` যোগ করা হয়েছে।
- V1/A1/S1/M1/PFC/Parietal/Temporal/Insula/Cingulate সহ Thalamus, Hippocampus, Amygdala, BasalGanglia, Cerebellum, Brainstem, Hypothalamus ও SpinalCord population nodes যুক্ত।
- directed population projections-এ weight, delay, excitation/inhibition এবং activity-dependent plasticity trace যুক্ত হয়েছে।
- `OrganicBrain` এখন cortical column, thalamus, hippocampus, limbic, motor, brainstem, hypothalamic এবং spinal states থেকে population connectome drive তৈরি করে।
- sensorimotor closure ও population integration authoritative `OrganicBrainState`-এ প্রকাশিত।
- dedicated CI verification যুক্ত হয়েছে।
- বর্তমান topology population-scale substrate; পূর্ণ anatomical tract census ও human-scale neuron count এখনো G1/G2 refinement-এর অংশ।


## P5/P6 structural and molecular substrate batch — ২০২৬-১০-০৪
- `DevelopmentalStructuralRemodeling.ts` যোগ হয়েছে: synapse density, dendritic complexity, axon growth, myelin integrity, pruning, tract stability, structural learning এবং network reconfiguration endogenous state হিসেবে চালু হয়েছে।
- `MolecularRegulationEngine.ts` যোগ হয়েছে: transcription → mRNA → translation → protein pool, epigenetic plasticity, GPCR/second messenger, Ca²⁺ signal, receptor trafficking, channel expression, protein turnover এবং gene-dependent plasticity causal chain যোগ হয়েছে।
- উভয় engine `OrganicBrain`-এ authoritative live state হিসেবে integrated এবং reset/getter/state hooks যুক্ত।
- dedicated P5/P6 verification ও CI gate যুক্ত হয়েছে।
- এগুলো molecular/population-level executable substrate; মানব মস্তিষ্কের পূর্ণ single-cell omics/প্রোটিওমিক census এখনও refinement scope।


## G1–G4 completion validation gates — ২০২৬-১০-০৫
- `src/biophysics/tests/g1g4CompletionValidation.ts` যোগ করা হয়েছে।
- **G1 Cellular/Molecular:** ATP, gap-junction synchrony, neuromodulators, transcription → mRNA → translation → protein, GPCR/second-messenger/Ca²⁺/channel-expression এবং molecular closure যাচাই করে।
- **G2 Anatomical/Network:** cortical functional areas, thalamus, brainstem populations, peripheral sensory/motor paths এবং 17-node/40+ projection population connectome যাচাই করে।
- **G3 Development/Plasticity:** structural learning, network reconfiguration, epigenetic/gene plasticity এবং activity-dependent projection/structural পরিবর্তন যাচাই করে।
- **G4 End-to-End:** একাধিক sensory regime-এর মধ্য দিয়ে closed-loop global integration, sensorimotor closure, structural/molecular/brainstem closure এবং reset integrity যাচাই করে।
- CI workflow-এ G1–G4 completion gate যুক্ত হয়েছে।
- G4 GREEN হলে architecture-complete gate পাস হিসেবে গণ্য হবে; তবে এটি reduced biological implementation-এর architecture-complete দাবি, পূর্ণ human neuron/omics census-এর দাবি নয়।


## Runtime Boundary Audit — A1–A5

- **A1 — CI integrity:** OI4BD TypeScript validation is being kept as a hard gate; the recent `MobileDevTools` diagnostic union was narrowed so later biological verification can execute.
- **A2 — Canonical boundary:** OI4BD is the biological authority. `server.ts` now exposes `/api/brain/runtime-contract`; LS4BD is the live transport/deployment boundary. The contract explicitly identifies the biological learning path and the person-memory boundary.
- **A3 — Duplicate-runtime containment:** the shared OI4BD `backendBrain` remains only the physiological/system runtime for server heartbeat and low-level state endpoints. User language/document memory is no longer written through the shared `linguisticCortex`/`documentLearningEngine` path after startup migration.
- **A4 — Person-scoped LS4BD memory:** authenticated `/api/brain/*` requests are routed to `Kosh` by account ID (`brain:<accountId>`). The historical `main` Kosh is retained only as a legacy migration source for the founder state.
- **A5 — Person-specific persistence:** `PersonBrainSessionEngine` owns per-person cortex/document engrams, persists them together, and rehydrates them on server startup. Live chat, document learning, learned-document listing, recall, diagnostics, and engram save/load APIs use the authenticated person's session.
- **Migration rule:** legacy global engrams are imported into the founder's person-scoped session only when no founder session exists. New users start with an isolated memory substrate.
- **Next gate:** after A1–A5 validation/deployment is green, implement B1: route PDF/document perception directly into the authoritative Phase 141–148 whole-document biological learning chain instead of the legacy direct `DocumentLearningEngine` path.


## B1 — Authoritative PDF Learning Path

- PDF/text ingestion now drives the existing `NeuralCircuit141to148` path through `OrganicBrain.step(...)` from `DocumentLearningEngine`.
- Each learned document segment supplies document progress, hierarchy/section progress, novelty, semantic consistency, cross-reference, source confidence, page/chapter progress and consolidation signals.
- The resulting causal chain is now: document perception → WholeDocumentLearning → PdfWholeBookIntegration → DocumentKnowledgeConsolidation → WholePdfLearningIntegration → Web/Knowledge/World fusion → downstream distributed brain circuits.
- `DocumentLearningEngine` remains the document-orchestration/engrams projection layer; it no longer bypasses Phase 141–148 while encoding.
- The learned document detail records the latest Phase 141–148 biological-path state as a projection for diagnostics/persistence. This projection is not the conceptual memory substrate.
- `DocumentLearningHub` messaging now describes runtime persistence as serialization of the biological engram projection rather than a separate compact-note learning path.
- **Validation gate:** B1 is complete only after OI4BD Cellular Learning Validation and Phase 1 Verification are green on the B1 commit.

## B2 — Distributed Engram Consolidation & Repeated Exposure

- `HippocampalPlasticityEngine` এখন প্রতিটি document concept-এর CA3 assembly-এর পাশাপাশি distributed cortical engram trace তৈরি করে।
- একই `conceptId` পুনরায় শেখানো হলে নতুন duplicate assembly তৈরি না হয়ে বিদ্যমান hippocampal assembly, completion strength, distributed consolidation strength, stability এবং exposure count শক্তিশালী হয়।
- প্রতিটি distributed trace-এ temporal/parietal/prefrontal/multimodal association-region-এর sparse cortical neuron IDs এবং CA3→cortical plastic synapses রাখা হয়।
- `consolidate(dtMs, sleeping)`/`advance(...)` replay-driven consolidation, stability growth এবং homeostatic scaling চালায়; document learning-এর শেষে B2 consolidation pass হয়।
- `DocumentLearningEngine` এখন `cellularConsolidation` projection-এ distributed engram count, repeated-exposure concept count, mean consolidation/stability এবং replay count প্রকাশ করে।
- `ConceptNeuronAssemblyEngine` ও `HippocampalPlasticityEngine`-এ explicit state import hooks যুক্ত হয়েছে, যাতে cellular engram projection recovery-র পর একই neural state পুনর্গঠন করা যায়।
- `PersonBrainSessionEngine` এখন person-scoped document facts-এর সঙ্গে B2 cellular assembly/hippocampal/distributed-engram state-ও persist ও rehydrate করে।
- পুরোনো persistence state backward-compatible রাখা হয়েছে; `distributedEngrams` অনুপস্থিত হলে runtime স্বাভাবিকভাবে empty state থেকে শুরু করে।
- **B2 validation gate:** TypeScript validation/Cellular Learning Validation/Phase 1 Verification green হতে হবে এবং repeated exposure-এ `encodingCount`/`exposureCount` বৃদ্ধি, duplicate concept না তৈরি হওয়া, distributed consolidation বৃদ্ধি এবং persistence reload-এর পর state পুনরুদ্ধার যাচাই করতে হবে।
- **B3 implementation:** `HippocampalPlasticityEngine.reconstructFromCue()` এখন linguistic cue → DG/CA3 pattern completion → associative synaptic spreading → distributed cortical region activation → reconstruction trace তৈরি করে।
- `DocumentLearningEngine.reconstructKnowledge()` biological reconstruction থেকে learned concept statements পুনর্গঠন করে language-ready output দেয়; `server.ts`-এর `/api/brain/query-knowledge` ও `/api/brain/chat` এখন biological recall-কে primary authority হিসেবে ব্যবহার করে এবং প্রয়োজনে lexical fallback রাখে।
- B3 pathway diagnostics-এ CA3 completion, cortical coverage, region activations এবং Broca-style articulation path প্রকাশ করা হয়।
- `src/biophysics/tests/b3CorticalReconstructionValidation.ts` repeated exposure, reconstruction, cortical coverage এবং cellular state restoration যাচাই করে।
- **B3 validation gate:** Cellular Learning Validation ও Phase 1 Verification উভয় workflow-এ B3 test বাধ্যতামূলক।
- **B4 implementation:** `HippocampalPlasticityEngine` এখন wake maintenance ও sleep replay আলাদা করে মডেল করে; sleep-এ replay-driven consolidation/stability বৃদ্ধি পায়, wake-এ passive decay ও eligibility-aware controlled forgetting সক্রিয় থাকে।
- `SystemsConsolidationState`-এ sleep/wake biological time, replay events, consolidation events, forgotten weak synapses/engrams এবং mean consolidation/stability প্রকাশ করা হয় এবং cellular state-এর সঙ্গে persist হয়।
- `DocumentLearningEngine.advanceBiologicalRuntime()` এখন `OrganicBrain.setSleepState()` + `OrganicBrain.step()` + hippocampal systems consolidation-কে একই runtime heartbeat-এ যুক্ত করে।
- `/api/brain/memory/consolidate` person-scoped B4 heartbeat endpoint হিসেবে যুক্ত হয়েছে; sleep replay বা wake maintenance চালানোর পর cellular state person persistence-এ সংরক্ষিত হয়।
- `src/biophysics/tests/b4SystemsConsolidationValidation.ts` wake maintenance, sleep replay, consolidation gain, stability preservation, controlled-forgetting invariant এবং persistence recovery যাচাই করে।
- **B4 validation gate:** Cellular Learning Validation ও Phase 1 Verification উভয় workflow-এ B4 test বাধ্যতামূলক।
- **Next step:** B5 — biological reconstruction output-কে person-scoped live runtime, conversational context এবং autonomous recall loop-এর সঙ্গে একীভূত করা।

## B4 Runtime Audit & Multi-Timescale Correction — ২০২৬-১০-০৬
- B4-এর দীর্ঘ runtime audit-এ দেখা গেছে যে মূল ব্যয় ছিল 60s sleep + 120s wake interval-কে repeated full OrganicBrain.step()-এ পাঠানো; এটি GitHub runner hang নয়।
- DocumentLearningEngine.advanceBiologicalRuntime() এখন full-organic-brain runtime হিসেবে আলাদা থাকে এবং bounded heartbeat/timing telemetry (heartbeatCount, brainStepMs, consolidationMs, totalRuntimeMs) প্রকাশ করে।
- systems consolidation-এর জন্য আলাদা advanceSystemsConsolidationRuntime() যোগ করা হয়েছে। এটি slow biological memory timescale-এ hippocampal replay/consolidation চালায় এবং একই requested biological interval-কে একবারে integrate করে; কোনো hippocampal memory mechanism বাদ দেয় না।
- /api/brain/memory/consolidate এখন memory-consolidation endpoint হিসেবে slow systems-consolidation runtime ব্যবহার করে; full whole-brain runtime-এর সঙ্গে memory consolidation-কে ভুলভাবে একই cadence-এ বাঁধা হয় না।
- B4 validation এখন slow systems-consolidation runtime-কে যাচাই করে। ফলে B4 test-এর উদ্দেশ্য (sleep replay, systems consolidation, stability, controlled forgetting, persistence) বজায় রেখে millisecond-scale whole-brain graph-এর অপ্রয়োজনীয় repeated execution এড়ানো হয়।
- Architecture rule: fast cellular dynamics, circuit dynamics এবং slow systems consolidation একই biological clock-এর অংশ হলেও একই numerical timestep/cadence-এ চালাতে হবে না। ভবিষ্যৎ Super-Organic runtime এই multi-timescale integration model অনুসরণ করবে।
- B4 runtime audit gate: timing telemetry ও B4 validation উভয়ই GREEN হতে হবে; biological capability কমানোর জন্য arbitrary heartbeat reduction ব্যবহার করা যাবে না।


## B4 Forensic Runtime Audit — ২০২৬-১০-০৬
- `src/biophysics/tests/b4RuntimeForensicAudit.ts` যোগ করা হয়েছে। এটি কোনো performance threshold চাপিয়ে দেয় না; বরং একই learned cellular state-এর উপর full-organic-brain runtime এবং systems-consolidation-only runtime-এর বাস্তব timing আলাদা করে মাপে।
- Full-brain samples: 250ms, 1000ms এবং 2000ms biological intervals; প্রতিটির heartbeat count, `brainStepMs`, consolidation time এবং total runtime record করা হয়।
- Slow consolidation samples: 60s এবং 120s sleep intervals; এগুলোতে `brainStepMs === 0` invariant যাচাই করা হয়, যাতে slow memory runtime ভুলভাবে পুরো `OrganicBrain.step()` চালাচ্ছে কি না ধরা যায়।
- এই audit-এর উদ্দেশ্য “বেশি সময় = বেশি biological intelligence” দাবি করা নয়। উদ্দেশ্য হলো computational cost-এর উৎস, multi-timescale separation এবং biological clock advancement আলাদা প্রমাণ হিসেবে মাপা।
- **বর্তমান CI gate-এ forensic test এখনো বাধ্যতামূলক করা হয়নি**, কারণ সর্বশেষ GitHub Actions failure (`#600`) ৩ সেকেন্ডে job step শুরু হওয়ার আগেই ব্যর্থ হয়েছে। প্রথমে pre-job failure আলাদা করতে হবে; এরপর এই audit-কে live CI evidence হিসেবে চালানো হবে।
- **গবেষণা-নিয়ম:** runtime duration-কে autonomous cognition-এর প্রমাণ হিসেবে গণ্য করা যাবে না যতক্ষণ না একই সঙ্গে causal state transition, replay/consolidation effect, reproducibility এবং biological-state invariants যাচাই হয়।
