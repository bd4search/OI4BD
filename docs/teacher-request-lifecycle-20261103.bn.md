# Teacher ও foreground request সমন্বয় — 2026-11-03

## রিপোর্টে পাওয়া সমস্যা

মোবাইল রিপোর্টে একটি chat request 67.38 সেকেন্ড চলেছে; teacher scheduling শেষ interaction শুরুর 30 সেকেন্ড পরে ফের চলতে পারত। Source code এই প্রতিযোগিতার সুযোগ নিশ্চিত করেছে। এটি একমাত্র latency কারণ প্রমাণিত নয়।

## সংশোধন

- Authenticated non-teacher POST request-এর জন্য process-local interaction lease। HTTP response finish/close-এ idempotent release। সব concurrent lease শেষ হওয়ার পরে আরও 30 সেকেন্ড quiet window।
- Readiness/assessment/start-এর asynchronous boundary-তে interaction পুনরায় যাচাই। চলতি teacher কাজ preempt করার ব্যবস্থা বজায়। Restart-এ orphaned HTTP request lease পুনরুদ্ধার হয় না।
- একই account-এর সম্পূর্ণ একই সফল প্রশ্নের bounded process-local cache (সর্বোচ্চ 64)। Candidate set hash ও তিনটি স্থানীয় model digest বদলালে cache অকার্যকর। প্রতিবার মূল archive-এ fresh owned recall যাচাই। Uncertain বা rejected উত্তর cache নয়। এটি নতুন শেখা বা weight training নয়।
- Banglish normalization prompt-এ clause context ও অনুবাদে নতুন noun/action না ঢোকানোর যাচাই; নির্দিষ্ট প্রশ্ন/উত্তর alias নেই। বাস্তব model পরীক্ষা ছাড়া এটি সফল language fix দাবি নয়।
- Diagnostics এখন 2048 পর্যন্ত candidate count ও cacheHit রাখতে পারে। ব্যক্তিগত query/report content যোগ করা হয়নি।

## পরীক্ষা

- outputs/teacher-v8-regression.log: 80/80 regression pass (শেষ asynchronous readiness test যোগের আগে)।
- outputs/teacher-v8-final-focused.log: 37/37 pass, overlapping request, readiness race ও failed registration cleanup-সহ।
- বাস্তব local model পরীক্ষা: outputs/teacher-v8-real-transfer.log; ফলাফল সংশ্লিষ্ট teacher-transfer directory-তে। Development probes, independent generalization নয়।
- Deployment log: workspace outputs/teacher-v8-deployment.log ও teacher-v8-deployment.err.log। সফল receipt ছাড়া deployment complete নয়।

## সীমা

প্রথম নতুন প্রশ্নে cold model load ও sequential inference এখনও সময় নিতে পারে। Repeated matched প্রশ্নের cache এই প্রথমবারের খরচ দূর করে না। সব Banglish, সাধারণ reasoning বা organic human learning সম্পূর্ণ হওয়ার দাবি নেই।

## বাস্তব model-এর মাপ

Workspace `outputs/teacher-cache-real-evropm/verification.json`: একই canonical প্রশ্নের প্রথমবার 43198.5 ms; একই verified প্রশ্নে দ্বিতীয়বার 218.0 ms; embed batch `[2]`, দ্বিতীয়বার নতুন inference নয়। Memory unchanged। এই পরীক্ষা translation/general reasoning যাচাই নয়।

`outputs/teacher-transfer-p1XcBF/verification.json`: প্রথম negative development probe সঠিকভাবে abstain করেছে; পরবর্তী inference unavailable হওয়ায় run অসম্পূর্ণ। এটিকে Banglish সফলতা বা সম্পূর্ণ 6-probe pass বলা যাবে না।

## আলাদা translation পরীক্ষা

Workspace `outputs/teacher-v8-normalization.json`: দুটি পরিচিত Banglish প্রশ্নের অনুবাদ ভুল ছিল। `teacher-v8-short-normalization.json`-এর সংক্ষিপ্ত prompt-ও সফল হয়নি; সেই পরীক্ষামূলক prompt production-এ নেওয়া হয়নি। Code-এ alias বা প্রত্যাশিত উত্তর বসিয়ে এই ব্যর্থতা ঢেকে রাখা হয়নি।

## সফল release ও live যাচাই

- Release: `.local-runtime/backups/verified-release-9tZtZz/release.json` (workspace)।
- Source SHA-256: `8798ea59e92cd82550f3b2b249a4ef81ba2ddbcea3905707538b78808e177f5c`।
- Bundle: `index-CJ4VF3rE.js`; run id `39f8d9ef-8dc6-4a70-9a87-7cebf2785da2`।
- Isolated authenticated HTTP/restart/snapshot, release regression, type-check/build ও compressed backup-এর প্রতিটি uncompressed byte যাচাই সফল।
- Workspace `outputs/teacher-v8-live-verification.json`: desktop ও private HTTPS 200, bundle SHA মিলেছে; anonymous protected endpoints 401। ফোন browser সরাসরি চালিয়ে পরীক্ষা করা হয়নি।
- Read-only checkpoint: journal 12776 events (archived 10129); active automatic facts 37, বর্তমান admission gate-এ invalid 0; school enabled/active, lastError null। সংখ্যা সময়ের সঙ্গে পরিবর্তিত হবে।
- পুরোনো দুটি correction ও cold journal checksum ঠিক আছে। এই release সাধারণ Banglish বোঝা, language weights training, general reasoning বা full human brain completion নয়।
