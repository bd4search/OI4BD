# কথোপকথনের সমস্যার শ্রেণী ধরে সংশোধন — ২৭ অক্টোবর ২০২৬

এই কাজের উদ্দেশ্য প্রতিটি পাঠানো প্রশ্নের আলাদা উত্তর বানানো নয়। উদাহরণ থেকে সমস্যা-শ্রেণী চিহ্নিত করা, একই processing path-এর অন্য failure খোঁজা, এবং সঠিক/ভুল/দ্ব্যর্থক/restart পরিস্থিতি একসঙ্গে পরীক্ষা করা। এটি সব ধরনের স্বাভাবিক ভাষাবোধ সম্পূর্ণ হওয়ার দাবি নয়।

| সমস্যা-শ্রেণী | মূল কারণ | সংশোধন |
|---|---|---|
| ছোট সম্মতি/অসম্মতি | Identity correction একটি ছোট regex-এর literal শব্দ চিনত; `ha` তার বাইরে ছিল | সাধারণ confirmation act: accept/reject/uncertain। বাংলা, Banglish ও English acknowledgement পুরো turn হিসেবে বোঝা হয়; কেবল সক্রিয় প্রস্তাবেই নাম বদলায় |
| পুরোনো প্রস্তাবের ভুল অনুমোদন | Audio ও lexical learning-এর early return পরিচয়ের pending proposal বাতিল করত না | সম্পর্কহীন turn, অডিও, inquiry এবং lexical শিক্ষা confirmation adjacency শেষ করে। পরে bare yes পুরোনো প্রস্তাব কার্যকর করে না |
| দ্ব্যর্থক সম্মতি | অনিশ্চয়তা ও unrelated কথা একইভাবে হারিয়ে যাচ্ছিল | qualified/mixed assent প্রস্তাব রেখে clarification দেয়; নিশ্চিত না হয়ে পরিবর্তন নয় |
| বক্তা ও recovery | সম্মতিতে ownership check ছিল, cancellation-এ সমান guard ছিল না | accept ও reject দুটোতেই মূল বক্তা; পূর্বমান বদলে গেলে stale proposal প্রয়োগ নয়; history ও উৎস বজায় থাকে |
| নিজের কাজ সম্পর্কে প্রশ্ন | সহায়ক classifier-এ capability intent ছিল না | Local model প্রশ্নের intent ব্যাখ্যা করে; উত্তর আসে একক code-backed capability registry থেকে। Teacher নিজের নতুন ক্ষমতা বা পরিচয় বানিয়ে দেয় না |
| ব্যাখ্যামূলক follow-up | Subject বাদ যাওয়া clarification-কে স্বতন্ত্র বাক্য ধরে হারাচ্ছিল | শুধু সর্বশেষ topic-এর boolean label যায়; আলাদা local relevance সিদ্ধান্তে একই topic-এর clarification বনাম নতুন বিষয় আলাদা হয় |
| নামের মূল বানান | Syntax normalization-এর lowercase-টাই literal নাম হিসেবে রাখা হতো | Grammar matching normalized থাকে; valid original name span-এর case, internal apostrophe ও spelling অক্ষত থাকে |

## গুরুত্বপূর্ণ সংরক্ষণ

- নতুন শব্দ শেখানোর বিদ্যমান graph ও read-only query reuse বজায় আছে। নতুন lexical turn পুরোনো self-topic ও semantic focus থেকে যায় না।
- Quote, প্রশ্নের ভিতরের assent, mixed assent, expired proposal, unrelated interruption এবং অন্য বক্তা দিয়ে পরিচয় বদলানো পরীক্ষার বিষয়।
- এই সাধারণ act vocabulary-ও সীমিত; সব ভাষার সব সম্মতি বোঝার দাবি নয়। অজানা সিদ্ধান্ত দিয়ে পরিবর্তন করা হয় না।
- Capability report এই software-এর বাস্তব সীমা জানায়। পূর্ণ speech transcription, পূর্ণ reasoning বা মানব মস্তিষ্কের সমতা দাবি করে না।
- Model শুধু current utterance ও একটি topic label পায়; নাম, pending নতুন নাম, password বা পুরো chat history পাঠানো হয় না।

## যাচাই ও deployment

`scripts/verify-dialogue-acts.ts` আলাদা data/account দিয়ে বাস্তব authenticated HTTP পরীক্ষা করে। Production account-এ login, session তৈরি বা data migration করে না। সাধারণ unit/regression-এর পাশাপাশি মূল Banglish প্রশ্ন, অন্য paraphrase, subjectless elaboration, নতুন তৃতীয়-পক্ষ topic, পরিচয় সংশোধন, cancellation ও model বন্ধ রেখে pending recovery পরীক্ষা হয়।

প্রথম runtime চেষ্টা model load/HTTP timeout-এ ব্যর্থ হয়েছে; পরের চেষ্টায় মূল তিন প্রশ্ন পাস করলেও subjectless elaboration ফেল করেছে। সেই test শিথিল করা হয়নি; আলাদা topic-relevance ধাপ যোগ করা হয়েছে। এরপর immediately following doctor প্রশ্নকে ভুল করে নিজের capability ধরে নেওয়ার failure ধরা পড়ে। অন্য-topic সিদ্ধান্তের পরে অস্পষ্ট subject-কে self হিসেবে অনুমোদন দেওয়ার পথ সরানো হয়েছে। ব্যর্থ report-গুলো রাখা আছে।

শেষ বাস্তব পরীক্ষা: `outputs/dialogue-acts-http-qwzL2K/verification.json` — **২১টি observation পাস**, তৃতীয়-পক্ষ topic ঠিক আগের self-topic-এর পরেও আলাদা থাকে। `ha` confirmation প্রায় ৫৫ ms, `na` cancellation প্রায় ৩৮ ms; subjectless explanation প্রায় ৭.৬ s। একই fixture restart-এর পরে model assistance বন্ধ রেখেও pending confirmation কার্যকর হয়েছে। নামের case ও history অক্ষত। এই সময়গুলো ওই PC/fixture-এর পর্যবেক্ষণ, latency guarantee নয়।

Final broad regression: `outputs/dialogue-family-final-regression-20261027.tap` — **১০৫/১০৫ পাস**, semantic beliefs, audio continuity, sleep/audio teaching, identity, source isolation, archive, shared-preview HTTP এবং lexical transfer-সহ। শেষ topic guard ও confirmation suite: `outputs/dialogue-final-guards-20261027.tap` — **১৫/১৫ পাস**। শেষ source-এর type-check exit 0: `outputs/dialogue-family-final-typecheck-20261027.log`। Fresh build-ও exit 0; `outputs/dialogue-family-build-20261027/`-এ রাখা আছে। Live `dist` বদলানো হয়নি।

২০২৬-১০-২৭-এ deployment storage gate-এ আটকে ছিল: C:-তে প্রায় ১৯ GiB ও E:-তে প্রায় ৩ GiB ফাঁকা ছিল। পুরোনো backup মোছার automated command execution policy প্রত্যাখ্যান করে; তখন কোনো backup মোছা হয়নি। সর্বশেষ `DM1TQy` backup-এর ১,৬২৯টি ফাইলের hash যাচাই করা হয় এবং পুরোনো দুই backup-এর metadata `outputs/backup-cleanup-Cl4jhg/`-এ রাখা হয়।

## ২০২৬-১০-৩০: cleanup ও live release সম্পন্ন

ব্যবহারকারী নিজে PowerShell-এ `verified-release-XWd3FM` ও `verified-release-SkMES3` মুছেছেন। Folder দুটির অনুপস্থিতি এবং `DM1TQy` অক্ষত থাকা যাচাই হয়েছে; E:-তে তখন ৫৩.০৩ GiB খালি পাওয়া যায়। Cleanup audit-এ actor `user-in-PowerShell` হিসেবে রাখা হয়েছে। নতুন session-এ নির্দিষ্ট E: backup directory-তে write এবং network permission নেওয়া হয়েছে।

প্রথম release-file test sandbox package-এর temp directory-তে overwrite/rename করতে `EPERM` পেয়েছিল। পরীক্ষার `TEMP/TMP` অনুমোদিত workspace-এর `.local-runtime/deployment-temp-20261030`-এ রাখলে ৬/৬ test পাস হয়। কোনো assertion বা atomic replacement ব্যবস্থা শিথিল করা হয়নি। এরপর authenticated HTTP, audio restart ও snapshot release gate-ও পাস হয়; type-check ও fresh build সম্পন্ন হয়।

পূর্ণ প্রায় ২৭.১৭ GiB backup, SQLite/WAL-সহ, hash যাচাই করে রাখা হয়েছে। নতুন receipt: `E:\OrganicBrain-Verified-Backups\verified-release-OlL3qK\release.json`। Client bundle `/assets/index-CzV87bOI.js`। আগের `DM1TQy` এবং নতুন `OlL3qK` দুই recovery backup আছে; database/log truncate করা হয়নি।

আজকের বাস্তব chat পরীক্ষা `outputs/dialogue-acts-http-O3fvZr/verification.json`-এ ২১টি observation পাস করেছে। Source-এ নতুন functional edit ছাড়াই deployment হয়েছে। Local teacher service প্রথমে বন্ধ পাওয়া যায়; existing local runtime-টি `127.0.0.1:11435`-এ cloud disabled রেখে চালু করা হয়েছে, চারটি installed model পাওয়া গেছে।

Deployment script-এর detached controller shell শেষ হওয়ার পরে বন্ধ হয়ে যায়—প্রথম post-deploy smoke তাই ফেল করেছিল। App-কে বিদ্যমান `node laptop.mjs serve` command দিয়ে চলমান execution session-এ আবার চালু করা হয়েছে; teacher-ও চলমান session-এ আছে। স্বয়ংক্রিয় Windows boot service স্থাপন করা হয়নি। Desktop ও চলমান process বন্ধ করলে availability নিশ্চিত নয়।

শেষ `outputs/dialogue-live-smoke-20261030.json`-এ local ও private Tailscale URL দুটোতেই HTTP 200, একই bundle SHA256 এবং anonymous teacher status/log endpoint HTTP 401 যাচাই আছে। Tailscale CLI-এর protected pipe এই sandbox থেকে পড়া যায়নি; সেই access-denial-কে network failure বলা হয়নি—প্রকৃত HTTPS request সফল হয়েছে। মূল founder credentials দিয়ে login বা credentials পরিবর্তন করা হয়নি; প্রকৃত ফোনের browser পরীক্ষা ব্যবহারকারীর বাকি।
