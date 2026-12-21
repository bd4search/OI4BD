# প্রশ্ন–উত্তর ও পরিচয় সংশোধন: 2026-10-21

এই increment ব্যবহারকারীর 19:12–19:17 কথোপকথনে পাওয়া ত্রুটির সীমিত repair। পূর্ণ মানব মস্তিষ্ক বা general language understanding নয়; নতুন cloud AI service যোগ হয়নি।

## যা বদলেছে

- UI-তে প্রতিটি inquiry-র “এই প্রশ্নের উত্তর দেব” বেছে নিলে chat request-এ inquiryId যায়; নির্বাচিত প্রশ্ন ইনপুটের ওপরে দেখা যায়, বাতিল করা যায়। সার্ভার শুধু authenticated account-এর নিজস্ব ready inquiry নেয়। অসংশ্লিষ্ট কথাকে স্বয়ংক্রিয়ভাবে evidence বানায় না।
- verify-source inquiry-র উত্তর সর্বোচ্চ আটটি source assertion হিসেবে timestamp-সহ থাকে। “সব বইয়ে আছে” তথ্যটি রাখা হয়, কিন্তু বইয়ের নাম/পৃষ্ঠা চাওয়া হয়। source-word ও page/number শনাক্তকরণ conservative heuristic, semantic evidence verification নয়। answered মানে একটি নির্দিষ্টতর উৎসের দাবি এসেছে, fact verified নয়।
- উত্তর restart-এর পর থাকে; raw source, name, answer কোনো shared diagnostics report-এ যোগ হয়নি। semantic-source response path কেবল প্রক্রিয়ার ধরন জানায়।
- নামের parser পুরো বাক্য গ্রহণ করে; সীমা পেরোনো/trailing question-like শব্দসহ কিছু দ্ব্যর্থক বাক্য প্রত্যাখ্যান করে, substring থেকে নাম নেয় না। এটি সব ভাষার সত্যিকারের নাম বা সব ambiguous sentence শনাক্ত করে না।
- পুরোনো সন্দেহজনক পরিচয় না মুছেও নিশ্চিত নাম হিসেবে ফেরানো হয় না। নতুন পরিচয় দিয়ে পুরোনোটি বদলাতে পরের turn-এ yes/হ্যাঁ/জি বা no/না লাগে; অন্য turn বা দশ মিনিট পার হলে প্রস্তাব বাতিল। আটটি পুরোনো identity engram-এর history সীমা পূর্ণ হলে আর overwrite করে না।
- সাধারণ self-name প্রশ্নের কিছু Banglish/Bengali form এবং সীমিত self-description যুক্ত হয়েছে। নাম/description/repair reply document excerpt দিয়ে overwrite হয় না। এগুলো bounded grammar, universal understanding নয়।

## ফোনে পরীক্ষা

1. Reload করে login প্রয়োজন হলে করুন। ভুল পুরোনো নাম থাকলে “amar nam ki” জিজ্ঞেস করুন: সেটিকে নিশ্চিত নাম হিসেবে বলবে না।
2. “amar nam [সঠিক নাম]” লিখুন; পরিবর্তনের প্রস্তাব এলে “হ্যাঁ” বলুন। তারপর recall করুন। মূল পুরোনো engram ইতিহাসে থাকে।
3. তিনটি supported relation family-র কোনো তথ্য দিন। inquiry এলে “এই প্রশ্নের উত্তর দেব” চাপুন; “book a ase. sokol bangladeshi book a ase.” পাঠান। প্রশ্নটির বিষয়সহ source assertion সংরক্ষণের উত্তর এবং নির্দিষ্ট বই/পৃষ্ঠা চাওয়ার কথা পাওয়া উচিত।
4. DevTools report copy করুন। semantic-source ও personMemorySaved true দেখুন; এগুলো independent fact verification নয়।

## যা এখনও খোলা

এই increment short reply-র universal coreference, all-language comprehension, online model-weight learning, arbitrary document grounding/source verification, contradiction withdrawal, general reasoning/planning বা মানবসমতুল্য স্বাধীন কৌতূহল পূরণ করেনি। missing/conflict inquiry-তে অস্পষ্ট ছোট উত্তর দিয়ে claim overwrite করা হয় না; সম্পূর্ণ statement প্রয়োজন। জীববিজ্ঞানের বাদবাকি 53-row audit acceptance এবং whole-brain timing/axon/synapse/body recovery-ও খোলা। মূল tracker-এর কোনো human-equivalence row বন্ধ হয়নি।

Implemented, tested, deployed ও phone-verified আলাদা: deployment ফল মূল tracker-এ; ব্যবহারকারীর নতুন ফোন-পরীক্ষা ছাড়া phone-verified নয়।
