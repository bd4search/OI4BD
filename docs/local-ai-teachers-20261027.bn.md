# স্থানীয় AI Teacher Lab — ২০২৬-১০-২৭

## কী তৈরি হয়েছে

একই PC-তে Ollama দিয়ে `qwen3:4b` পাঠ প্রস্তাব করে এবং `granite3.3:2b` পর্যালোচনা করে। Organic Brain-এর উত্তরদাতা হিসেবে এই model বসানো হয়নি। অনুমোদিত পাঠ আগের founder brain-এর বিদ্যমান episodic archive/explicit knowledge memory-তে উৎসসহ যায়। Language-model weights, নতুন সাধারণ ভাষাবোধ বা মানব মস্তিষ্কের সমতুল্য শেখা এতে প্রতিষ্ঠিত হয়নি।

Founder হিসেবে login করে **Local AI Teacher Lab** খুলুন। Public topic লিখে ১–২০ round বেছে Start চাপুন। Browser বন্ধ থাকলেও চলমান নির্দিষ্ট run server-এ চলবে; PC জাগ্রত, server এবং স্থানীয় runtime চালু থাকা দরকার। এটি অনির্দিষ্টকাল নিজে নতুন run চালানোর scheduler নয়। Stop চলমান generation/review বাতিল করে।

সাধারণ পাঠ reviewer অনুমোদন করলে `pending` হয়। Founder পাঠ দেখে অনুমোদন দিলে বিদ্যমান স্মৃতিতে লেখা ও একই key উদ্ধার পরীক্ষা হয়। এরপর chat-এ `মনে করো: key` লিখে পরীক্ষা করা যায়। পুনরুদ্ধারের উত্তর AI শিক্ষককে উৎস হিসেবে চিহ্নিত করে; শিক্ষককে স্বাধীন সত্য যাচাইয়ের প্রমাণ বলে না। Reviewer বাতিল করলে পাঠ শেখানো হয় না।

ঐচ্ছিক automatic arithmetic শুরুতে বন্ধ থাকে। চালু করলে শুধু বন্ধ grammar `math:a+b`, `math:a-b`, `math:a*b`-এর সীমাবদ্ধ integer expression code দিয়ে সরাসরি যাচাই করা হয়। `eval` বা model-generated code চলে না। বাংলা অঙ্ককে ASCII অঙ্কে গোপনে বদলানো হয় না। এই যাচাই সাধারণ তথ্যের সত্যতা যাচাই নয়।

## Privacy ও পরিচালনা

- Teacher endpoint শুধুই `127.0.0.1:11435`; browser থেকে host, API key বা cloud model দেওয়া যায় না।
- Portable runtime-এ `OLLAMA_NO_CLOUD=1`, একসঙ্গে একটি model, একটি request, context 2048 এবং CPU inference সেট করা আছে। কোনো paid API ব্যবহার করা হয় না। PC-র RAM, CPU, storage ও বিদ্যুৎ লাগে।
- Model download-এর জন্য network লেগেছে। পাঠের সময় নির্বাচিত topic ও প্রস্তাবিত lesson স্থানীয় model-এ যায়; পুরোনো chat, পরিচয়, audio বা credentials স্বয়ংক্রিয়ভাবে পাঠানো হয় না। Topic-এ ব্যক্তিগত কিছু লিখলে সেটি স্থানীয় log-এ থাকবে।
- Founder-only API এবং no-store response; অন্য account বা anonymous visitor teacher log/start/approve ব্যবহার করতে পারে না।
- `data/teacher_lab.sqlite` হলো স্থায়ী প্রশাসনিক teaching ledger, পৃথক biological brain নয়। Windows-এর বিদ্যমান file permission প্রযোজ্য; database encryption নতুন করে যোগ করা হয়নি।
- Runtime: workspace `.local-runtime/teachers/ollama-v0.40.11/ollama.exe`; models: `.local-runtime/teachers/models`। সাধারণ server startup portable runtime শুরু করে; standalone helper `node scripts/start-local-teachers.mjs`।

## Log ও recovery

Website-এ সর্বশেষ ১০০ lesson এবং ২০০ event দেখা যায়। Report JSON সীমাবদ্ধ summary; **পূর্ণ NDJSON export** দিয়ে সব সংরক্ষিত event নামানো যায়। প্রত্যেক event-এর ক্রমিক sequence আছে। ১,০০,০০০ event capacity পূর্ণ হলে পুরোনো log মুছে শেখা চালানো হয় না; কাজ থামে। Log-এ প্রস্তাব, review, approval, সংরক্ষণের receipt এবং failure stage থাকে; hidden reasoning বা invalid raw model output রাখা হয় না।

SQLite WAL ও synchronous FULL ব্যবহৃত। একসঙ্গে একটি writer। Restart-এ অসমাপ্ত run `interrupted`; memory write নিশ্চিত না হলে `uncertain` হয় এবং নিজে পুনরায় লেখা হয় না। একই অনুমোদিত lesson-এর পুনরাবৃত্ত request নতুন memory তৈরি করে না। এটি পুরো biological brain-এর exact recovery হওয়ার দাবি নয়।

## বাস্তব পরীক্ষার ফল

`outputs/local-teacher-final-regression-20261027.tap`: ৩০/৩০ test পাস। এতে schema, permissions, interrupted recovery, concurrent approval, existing memory replay, UI contract, fixed local transport, full event export এবং isolated HTTP integration পরীক্ষা হয়েছে।

দুই বাস্তব downloaded model দিয়ে `outputs/local-teacher-live-AZX0TG/verification.json`: ১৮.৮০৮ সেকেন্ডে isolated arithmetic lesson সংরক্ষণ ও archive পুনরায় খুলে একই উত্তর উদ্ধার পাস করেছে। Production account বদলায়নি। এটি একটি অঙ্ক ও explicit memory-র পরীক্ষা; সাধারণ শিক্ষক-নির্ভুলতা বা unseen reasoning-এর প্রমাণ নয়। প্রথম বাস্তব run-এ reviewer সঠিক 7+5=12-ও ভুল বলে বাতিল করেছিল। সেই failure রাখা আছে; পরের সংশোধনে শুধু user-enabled deterministic arithmetic proof model-এর মতামতের উপরে প্রাধান্য পেয়েছে।

মূল founder-এর ledger-এ তিনটি public introductory প্রস্তাব ও review তৈরি হয়েছে। তিনটিই reviewer বাতিল করেছে; কোনোটি brain-memory-তে লেখা হয়নি। প্রস্তাব ও review দুটিতেই দুর্বলতা পাওয়া গেছে। ছোট local model-কে “expert” ধরে অযাচাইকৃত পাঠ স্বয়ংক্রিয়ভাবে গ্রহণ করা ঠিক হবে না। পাঠ এখন English-এ চাওয়া হয়; Bengali UI থাকলেও reviewer-এর Bengali দক্ষতা ধরে নেওয়া হয়নি।

Model digest:

- qwen3:4b: `359d7dd4bcdab3d86b87d73ac27966f4dbb9f5efdfcc75d34a8764a09474fae7`
- granite3.3:2b: `07bd1f170855240f9e162bf54ea494a8bc1c73d8cbd1365d7fccbeb7d2504947`

## Runtime documentation

- https://docs.ollama.com/windows
- https://docs.ollama.com/faq
- https://docs.ollama.com/api/chat
- https://ollama.com/library/qwen3:4b
- https://ollama.com/library/granite3.3:2b

## Deployment যাচাই

### User report-এর পরে quality revision v2

Report-এর `math:aOPb = 1.5`, সংক্ষিপ্ত তথ্যকে পূর্ণ কোর্স না হওয়ার কারণে বাতিল করা, এবং `Understanding how ...` ধরনের লক্ষ্যকে তথ্য হিসেবে গ্রহণ করা—এই তিনটি ত্রুটি সংশোধন হয়েছে। Teacher/reviewer এখন পৃথক JSON schema দিয়ে constrained output দেয়। সাধারণ topic-এর prompt-এ arithmetic placeholder দেখানো হয় না। Arithmetic-এর ক্ষেত্রে কেবল প্রকৃত integer expression ও সঠিক ফল গ্রহণযোগ্য। সীমাবদ্ধ quality screen placeholder এবং কিছু স্পষ্ট syllabus/learning-objective prefix আটকায়; এটি সব ভুল বা ফাঁপা বাক্য চিনতে পারে—এমন দাবি নয়।

Invalid proposal সর্বোচ্চ একবার feedback দিয়ে মেরামত করানো হয়; প্রতিটি চেষ্টা log-এ থাকে। সাধারণ তথ্যের reviewer অনুমোদন এখনও সত্য যাচাই নয়, এবং founder review এখনও লাগে। পুরোনো approved record বা log নিঃশব্দে মোছা/সংশোধন হয়নি। পুরোনো `science:everyday_physics` বর্ণনাটির retention সফল হওয়া সেই বক্তব্য থেকে physics বোঝার প্রমাণ নয়।

`outputs/local-teacher-quality-regression-20261027.tap`: ৩৩/৩৩ পাস; deployment file tests ৬/৬ পাস। `outputs/teacher-quality-live-jA1FDZ/verification.json`-এ বাস্তব local model দিয়ে তিনটি সরাসরি পাঠ reviewer গ্রহণ করেছে, তিনটিই pending; production memory-তে লেখা হয়নি। চোখ, bicycle chain এবং lever নিয়ে পাঠ তৈরি হয়েছিল। এটি তিনটি নমুনার quality smoke; সাধারণ factual accuracy independently validated নয়। প্রথম দুই সংশোধনী প্রচেষ্টায় request JSON কপি করার কারণে বাস্তব পরীক্ষা ফেল করেছিল; তাদের output-ও রাখা আছে। Final schema revision-এর পরে সফল হয়েছে। `outputs/local-teacher-live-pgT2aE/verification.json`-এ অঙ্ক সংরক্ষণ–reopen পরীক্ষাও আবার পাস করেছে।

নতুন পূর্ণ backup-এর জন্য C: ড্রাইভে জায়গা কম থাকায় যাচাইকৃত স্থানীয় Fixed NTFS E: ড্রাইভে `E:\OrganicBrain-Verified-Backups` directory ব্যবহার করা হচ্ছে। Deployment script-এ শুধু এই invocation-এর জন্য `NW_RELEASE_BACKUP_DIRECTORY` সেট করা যায়; default অপরিবর্তিত। Override অবশ্যই existing absolute local directory হতে হবে, links ও data/dist overlap প্রত্যাখ্যাত হয়। Backup-volume space এবং project-volume build space—দুটিই service বন্ধ করার আগে পরীক্ষা হয়। আগের backup/log/database মুছে জায়গা তৈরি করা হয়নি।

Final v2 release receipt: `E:\OrganicBrain-Verified-Backups\verified-release-XWd3FM\release.json`; served bundle `/assets/index-BTZW06D6.js`। পরিষ্কার graceful shutdown, পূর্ণ backup, type-check/build এবং isolated HTTP gate সফল হয়েছে। Desktop থেকে local ও private Tailscale URL দুটিতে নতুন page/bundle HTTP 200; anonymous teacher status/log export HTTP 401। Actual ফোন বা production founder browser session দিয়ে এই turn-এ পরীক্ষা হয়নি। Report JSON-এ পুরোনো event অক্ষত; নতুন run-এর started event-এ `policyRevision: concrete-answer-review-v2` থাকবে।

JSON schema দিয়ে output shape constrain করার runtime ব্যবস্থা: https://ollama.com/blog/structured-outputs । এটি উত্তর সত্য হওয়ার নিশ্চয়তা দেয় না।

Teacher release deploy হয়েছে। Workspace-এর `.local-runtime/backups/verified-release-LbNTrk/release.json`-এ পূর্ণ data backup, isolated authenticated HTTP gate, নতুন client bundle checksum এবং live anonymous smoke যাচাইয়ের receipt আছে। Backup-এর আগে আগের shutdown পরিষ্কার ছিল বলে ধরে নেওয়া হয়নি; offline SQLite/WAL image সংরক্ষিত হয়েছে। কোনো database/log truncate করা হয়নি।

এই PC থেকে `http://127.0.0.1:3001` এবং `https://dev-obaydulbc.tail1972c9.ts.net:8443` দুটিই HTTP 200 দিয়ে সঠিক release bundle দিয়েছে। দুই ঠিকানায় anonymous teacher status ও পূর্ণ log export HTTP 401 দিয়েছে। পরিবেশিত bundle-এ Teacher Lab আছে। প্রকৃত founder account-এ login করে নতুন UI ব্যবহার এবং ফোনের বাস্তব browser পরীক্ষা এই turn-এ করা হয়নি; কোনো session জাল বা credentials পরিবর্তন করা হয়নি।
