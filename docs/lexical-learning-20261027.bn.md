# অভিজ্ঞতা থেকে শব্দের সম্পর্ক শেখা — ২৭ অক্টোবর ২০২৬

## সমস্যা ও পরিবর্তন

একই তথ্যের প্রত্যেক প্রশ্নের জন্য আলাদা উত্তর বা `nam/name`-এর বিশেষ regex যোগ করা হয়নি। `LearnedLexicon` ব্যবহারকারীর শেখানো শব্দ-সম্পর্ক, মূল বক্তব্য এবং authenticated বক্তার উৎস রাখে। নতুন প্রশ্নে সংরক্ষিত সম্পর্ক ধরে বিকল্প শব্দ পরীক্ষা হয়। একই পরিচয় বা জানা তথ্যের একটিমাত্র উত্তর পাওয়া গেলে বিদ্যমান memory থেকে সেই উত্তর উদ্ধার হয়। নতুন নাম বা factual answer teacher তৈরি করে দেয় না।

প্রাথমিক grammar এখনও আছে। এই পরিবর্তন সেই grammar এবং জানা semantic relation-এর সঙ্গে শেখা শব্দের সম্পর্ক যুক্ত করে; arbitrary বাক্যের সম্পূর্ণ অর্থ বোঝার ব্যবস্থা নয়। Local teacher বর্তমান অজানা বক্তব্যের ব্যাখ্যায় সাহায্য করে। নিজের language-model weights training এখানে হয় না।

## সংযোগ ও সীমা

- শব্দের সম্পর্ক hardcoded তালিকা থেকে আসে না। ব্যবহারকারীর সরাসরি বক্তব্য থেকে প্রস্তাব হয়; transitive সম্পর্ক পরের প্রশ্নে ব্যবহার করা যায়।
- পরিচয়ের literal নাম, নতুন assertion, নির্দেশ বা quoted text শব্দ-বদল করে পুনর্লিখিত হয় না। Learned variants কেবল read-only query-তে ব্যবহৃত হয়।
- প্রশ্ন, উদ্ধৃতি ও hypothetical বক্তব্যকে সরাসরি synonym শিক্ষা হিসেবে গ্রহণ করা হয় না। সম্পর্কের দুই শব্দই মূল input-এ থাকতে হয়।
- বিপরীত সম্পর্ক এবং একাধিক সম্ভাব্য উত্তর থাকলে অনুমান না করে clarification হয়। ভুল তথ্যের পুরোনো উৎস গোপনে মুছে ফেলা হয় না।
- নতুন state import করার আগে schema ও source owner যাচাই হয়। Speaker context-এর lexical claim অন্য speaker-এর নামে restore করা যায় না।
- বর্তমান bounded graph-এ সর্বোচ্চ ১২৮টি claim, প্রতি connected component-এ ১৬টি শব্দ এবং প্রশ্নপ্রতি ৩২টি variant আছে। সীমা পেরোলে অসম্পূর্ণ search-কে নিশ্চিত উত্তর বলা হয় না।

## স্থানীয় teacher

`LocalUtteranceTeacher` শুধু fixed loopback `127.0.0.1:11435` ব্যবহার করে। বর্তমান বক্তব্য ছাড়া account-এর history বা সংরক্ষিত নাম পাঠানো হয় না। Browser request দিয়ে model/endpoint/analysis/source owner নির্ধারণ করা যায় না। Model-এর enum একা user বনাম assistant পরিচয় নির্ধারণ করে না; পরিচিত pronoun-এর স্বাধীন grounding লাগে।

প্রথম ছোট-model প্রচেষ্টাগুলোতে Banglish ভুল পড়া, পাশাপাশি শব্দকে synonym ধরা এবং user/assistant গুলিয়ে যাওয়ার সমস্যা দেখা গেছে। তাদের ব্যর্থ output রেখে দেওয়া হয়েছে। বড় `qwen3:8b` স্থানীয়ভাবে নামানো হয়েছে; শুধু বড় model হওয়াকে নির্ভরযোগ্যতার প্রমাণ ধরা হয়নি। সরাসরি public probe-এ মূল Banglish বক্তব্য থেকে সঠিক pair দুবার এসেছে। একই exact proposal একবার গণনা হয়; conflicting proposal এইভাবে মুছে যায় না।

পূর্ণ interpretation budget সর্বোচ্চ ১৫০ সেকেন্ড; shutdown-এ abort হয় এবং busy অবস্থায় অন্য inference যোগ করা হয় না। এই PC-তে model load ও CPU inference ধীর হতে পারে। দীর্ঘ timeout সফল শেখার প্রমাণ নয়। Model না পাওয়া, malformed output বা অনিশ্চিত review-এ নতুন সম্পর্ক সংরক্ষিত হয় না।

বিদ্যমান relation grammar দিয়ে বোঝা বাক্য, পরিচিত identity query, শেখা শব্দ দিয়ে উদ্ধারযোগ্য প্রশ্ন এবং explicit memory command এই ব্যয়বহুল ব্যাখ্যার পথে যায় না। Preflight পরীক্ষা memory বা discourse পরিবর্তন করে না।

## যাচাইয়ের অবস্থা

শেখা opaque শব্দ, transitive পুনর্ব্যবহার, পরিচয়ের literal মান অক্ষত রাখা, known factual relation, conflict, source isolation এবং atomic restore-এর automated tests আছে। Full HTTP verification script `scripts/verify-language-learning.ts` আলাদা fixture account/data ব্যবহার করে; production account-এর session বা credentials ব্যবহার করে না। Restart-এর পর model assistance বন্ধ রেখেও নতুন শব্দের প্রশ্নের উত্তর পেতে হয়।

বাস্তব local-model HTTP পরীক্ষা পাস: `outputs/language-transfer-http-jrV3Tp/verification.json`। ১৩টি observation-এ মূল Banglish শিক্ষা, arbitrary word শিক্ষা, transitive ব্যবহার এবং restart-এর পর model assistance বন্ধ রেখেও identity ও factual উত্তর পাওয়া গেছে। মূল Banglish বক্তব্য থেকে শুধু `nam/name` pair রাখা হয়েছে। Native name assignment অক্ষত আছে; teacher পরিচয়ের নতুন মান বানায়নি। এটি ১৩টি bounded observation, সাধারণ ভাষাবোধের independent validation নয়। প্রথম Banglish শিক্ষা প্রায় ১০০ সেকেন্ড নিয়েছে।

প্রথম combined regression-এ ৬৯টির মধ্যে ৬৮টি পাস; shared preview fixture startup timeout হয়েছে। সেটিকে পাস বলা হয়নি। আলাদা lexical/provider পরীক্ষায় ১৫/১৫ এবং পরের preflight-সহ lexical পরীক্ষায় ৯/৯ পাস। শেষ combined regression `outputs/language-transfer-final-verified.tap`: **৭১/৭১ পাস**, shared preview HTTP test-সহ। শেষ source-এ তিনটি opaque English teaching statement-ও preflight-এ native grammar-এর কাছে হারিয়ে যায়নি—সরাসরি পরীক্ষা পাস। ব্যবহৃত তিন local model-এর digest ও size `outputs/language-teacher-models-20261027.json`-এ রাখা আছে।

## Live release

Verified deployment সম্পন্ন। Receipt: `E:\OrganicBrain-Verified-Backups\verified-release-DM1TQy\release.json`। পূর্ণ প্রায় ২৬.৬ GiB data ও পুরোনো client-এর hash-যাচাইকৃত backup রাখা হয়েছে; database/log truncate করা হয়নি। Release gate-এর HTTP, audio restart ও atomic snapshot পরীক্ষা ৭/৭ পাস; type-check ও fresh build পাস। পরিবেশিত client bundle `/assets/index-yJ7iZIhQ.js`।

`outputs/lexical-live-smoke-20261027.json`-এ desktop local এবং private Tailscale—দুই URL-এর HTTP 200, নতুন bundle-এর SHA256 এবং anonymous teacher status/log endpoint HTTP 401 যাচাই আছে। স্থানীয় 8B model পাওয়া গেছে। Production founder credentials বা session জাল করে chat পরীক্ষা করা হয়নি; chat-এর আসল HTTP শিক্ষা/restart পরীক্ষা আলাদা fixture-এ হয়েছে। ফোনের নিজস্ব browser-এ refresh করে ব্যবহার করা এখনও ব্যবহারকারীর পরীক্ষা।

পরের release-এর পূর্ণ backup-এর আগে storage আবার পরীক্ষা করতে হবে; E: ড্রাইভে এই backup-এর পরে অল্প কয়েক GiB জায়গা অবশিষ্ট। পুরোনো backup স্বয়ংক্রিয়ভাবে মুছতে হবে—এমন সিদ্ধান্ত নেওয়া হয়নি।
