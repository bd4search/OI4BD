# Teacher learning cycle: v7

User-requested scope: sources, evidence, learning/transfer evaluation, multilingual questions, correction, runtime continuity and training preparation. This is an engineering improvement to the existing student, not completion of human cognition.

## পরিবর্তন

1. Curator-reviewed catalog ৭ source / ৯ lesson থেকে **১৪ source / ৩৬ lesson**। NEI eye, NIDCD hearing/voice/language, NASA Sun, OpenStax arguments এবং Oak gears primary pages-এর checked paraphrase যোগ হয়েছে। Source URL/hash/catalog-এ authority থাকে। Arbitrary teacher citation বা model agreement gate এড়াতে পারে না। নথি ও snapshot-এর পরিচয় match করাই gate; universal truth proof নয়।
2. TeacherRecall-এর full-message translation এখন embedding retrieval-এর আগে হয়। আগে Banglish প্রশ্ন similarity gate-এ বাদ গেলে translator কখনো চলত না। isDirectQuestion-এ quote/report/statement-এর ক্ষেত্রে abstention এবং reviewer-কে original message ও translated request দুটোই দেওয়া হয়। কোনো query-specific উত্তর বা spelling alias যোগ হয়নি। Model-সহায়তা রয়ে গেছে; নিজেদের সাধারণ language weights train হয়নি। qwen3:4b normalization-এ ঘনীভবনকে evaporation বলার মতো ভুল পাওয়া গেছে; existing local qwen3:8b ব্যবহৃত হয়। Measured cold normalization ৩২–৩৯ সেকেন্ড হওয়ায় তিন sequential stage-এর overall budget ৯০ সেকেন্ড; shutdown/chat interruption আগে cancel করতে পারে। CPU-তে এটি তাৎক্ষণিক উত্তর নয়।
3. Translation-এ numeric token-এর exact identity/count রাখা বাধ্যতামূলক; বাংলা `১২`-কে ASCII `12` বানিয়ে মেলানো বা সংখ্যা বাদ/যোগ করা চলে না।
4. Student prior-index read ব্যর্থ/pending হলে encode বন্ধ; receipt `deferred`, `memoryArchived:false`। এটি uncertain archive commit নয়। Deferred lesson শেখা/covered হিসেবে cache হয় না; পরবর্তী নিয়মিত source proposal আবার চেষ্টা করতে পারে। Existing conflicting human memory কখনো জোর করে বদলানো হয় না।
5. প্রতি পাঁচ completed school cycle পরে সর্বোচ্চ একটি evaluation-only retrieval/abstention probe। Public fixed probes teacher prompt, reference alias বা training export-এ যায় না। পরীক্ষা শুধু source-এর বর্তমান known value থাকলে হয়। Real search result থেকেই pass/fail; inference memory mutate করে না। Failures একইভাবে report-এ থাকে। এগুলো developer-inspected regression probes, independent unseen-task validation নয়।
6. Assessment result আলাদা durable ledger table-এ; restart-এ completed probes repeated pass হিসেবে গণনা হয় না। Query/reference revision/owner fingerprint আলাদা। Chat/audio এলে assessment cancel হয়। Shutdown-এ cancel/close হয়। unavailable/aborted call pass বা শিক্ষাগত failure হিসেবে গণনা নয়।
7. ৫০০০ hot log হলে idle সময়ে পুরোনো event একই SQLite-এ lossless gzip segment-এ রাখা হয়; ২০০০ hot event থাকে। প্রতি segment-এর raw SHA256, size-limited decompression, ordering/count/endpoints যাচাই করে তারপর একই transaction-এ hot representation প্রতিস্থাপন হয়। Insert failure-এ rollback; corruption-এ fail closed। sequence/cursor/full NDJSON/latest report বজায় থাকে। Teacher DB user_version ২; পুরোনো v6 binary compressed history নীরবে বাদ দেওয়ার বদলে format reject করবে। Downgrade-এ matching old verified data backup ও old code দুটো দরকার। Budget active hot count; archival history মোট count আলাদা।
8. Disk-low guard compression-এর আগেই; low-space/failed archival-এ শিক্ষার বিরতি। SQLite journal-সহ cold segments বর্তমান full-data backup-এর ভেতরেই পড়ে। Log ইতিহাস বাদ দেওয়া, data vacuum, backup মুছে জায়গা করা বা disk unlimited দাবি নেই।
9. Founder-only `/progress` ও report-এ coverage gaps, ledger retention, assessment failures ও compressed history দেখা যায়। Training export-এ শুধু বর্তমান gate-পাস source-backed বা calculated arithmetic; founder private/manual assertion নেই। পুরো source document একই train/test partition-এ থাকে; probe dataset বাদ। Split-এ train এবং test দুটো না থাকলে readiness false। Export/training প্রস্তুতি weights training নয়।

## মূল সীমা ও বাকি research/data কাজ

- ৩৬ পাঠ সম্পূর্ণ encyclopedia নয়। Source-gap topic proposal অপেক্ষায় থাকে। Runtime website থেকে arbitrary text এনে নিজে verified সত্য হিসেবে চালায় না।
- Current QA একই source canonical value retrieval। Cross-source causal reasoning, free-form answer generation বা বাস্তব মানব ভাষা acquisition সম্পন্ন নয়।
- Training corpus, language architecture, held-out human-labelled corpus, actual optimization/checkpoint এবং independent validation ছাড়া `languageWeightsTrained` false থাকবে। Scalar biological learning labels-কে language training বলা হয়নি।
- এই পরীক্ষার ফল whole-brain/ear/eye/vocal/heart human calibration বা general biological equivalence প্রতিষ্ঠা করে না।
- Continuous service PC/server-এর uptime, disk, local model readiness ও student index budget-এর মধ্যে কাজ করে; infinite storage/compute নয়।

## Source provenance

- https://www.nei.nih.gov/eye-health-information/healthy-vision/how-eyes-work
- https://www.nidcd.nih.gov/health/how-do-we-hear
- https://www.nidcd.nih.gov/health/taking-care-your-voice
- https://science.nasa.gov/sun/facts/

## Verification

Unit/regression, actual local-model probe ফল ও verified live release-এর receipt নিচের final section-এ আছে। Earlier failed probe output preserved; outcome thresholds বা expected labels বদলে pass বানানো হয়নি।

- https://www.nidcd.nih.gov/news/multimedia/voice-speech-language-what-are-they-text-version
- https://openstax.org/books/introduction-philosophy/pages/5-3-arguments
- https://www.thenational.academy/teachers/programmes/science-primary-ks2/units/forces-including-simple-machines/lessons/how-gears-can-help-us

## বাস্তব model পরীক্ষার প্রকাশিত সীমা

- Initial 4B regression: ১২টির ৮ PASS, ৪ FAIL (`outputs/teacher-transfer-A4Zbfe/verification.json`, project-relative)।
- Full-message intent/translation-সহ 4B: ১২টির ৯ PASS, ৩ FAIL (`outputs/teacher-transfer-VH3MwR/verification.json`)।
- Existing 8B normalization, similarity-only gate: ১২টির ১০ PASS, ২ Banglish abstention (`outputs/teacher-transfer-OcauOy/verification.json`)। এগুলো সব PASS বলা হয়নি।
- Inspectable public diagnostic-এ Banglish-এর ভুল translation এবং খুব কাছাকাছি score-এর gate ধরা পড়েছে। নতুন bounded disambiguation সর্বোচ্চ তিনটি score-qualified existing passage বেছে নিতে পারে, তারপরও direct-answer review এবং fresh owned recall লাগে। Score floor 0.55 কমানো হয়নি। Unknown/ambiguous হলে abstention থাকে; বাংলা/ASCII numeric identity আলাদা।
- Later candidate-choice follow-up subset আলাদা receipt-এ থাকবে; ৬টির ফলকে ১২টি independently unseen task pass বলে গণনা করা হবে না।

## Retrieval capacity ও engineering evidence

- Natural recall আগে latest ৬৪ fact-এ থামত। এখন owner-scoped pagination-এ বর্তমান archive index-এর সব teacher fact দেখা হয় (বর্তমান root budget ২০৪৮); model input সর্বোচ্চ query + ৬৪ fact প্রতি batch। Conflict/withdrawn/অন্য বক্তার fact বাদ থাকে।
- Derived embedding cache এক owner এবং actual embedding-model digest অনুযায়ী; source value/key বদলালে পুরোনো vector বাদ যায়। Model digest বদলালে cache rebuild। Cache language weights নয়, restart-এ rebuild হয়। বড় index-এর indexing budget শেষ হলে partial evidence দিয়ে answer নয়; pending থাকে এবং verified cached batches পরের সুযোগে কাজে লাগে।
- Source/owner change, ৬৪টির আগের fact recall, embedding-model change invalidation, cancellation, bounded disambiguation, prior-index failure, compressed history, schema migration ও HTTP access/export-সহ শেষ full serial regression **৭৬ PASS**: `outputs/teacher-v7-release-final.log` (project-relative)।
- Concurrent test-worker run-এ একবার native exit `3221225477` হয়েছিল; কারণ নির্ণীত নয়, OOM বলে দাবি নয়। Serial native-SQLite suite পাস হয়েছে; release gate-ও serial। Failed log রাখা আছে।
- Real embedding identity/cache transport: `outputs/teacher-cache-real-oSvNl9/verification.json`, PASS; batch sizes `[2,1]`, archive unchanged। Canonical English key-এ translation বাদ দিয়ে cache transport পরীক্ষা—এটি নতুন ভাষাবোধের PASS নয়।
- Bounded-choice follow-up: `outputs/teacher-transfer-iDjSCC/verification.json`, **৬টির ৪ PASS, ২ Banglish abstention**। Known miss দুটো এখনো ঠিক হয়েছে বলা হয়নি। Similarity floor বা expected labels বদলে PASS বানানো হয়নি; ভুল translation/অনিশ্চিত choice-কে stored fact হিসেবে চাপানো হয়নি।

## Final performance correction

- Teacher snapshot pages আগে প্রতিবার সব root পুনরায় recall করত। এখন একবার owner-scoped grouping-এ valid teacher root এবং same-key conflict resolve হয়; একই replay checkpoint-এর পরের page cached view থেকে আসে। Replay/owner বদলালে view rebuild; selected answer প্রকাশের আগে fresh recall অপরিবর্তিত।
- `recall` এখন owner/key মেলার পরে source proof পরীক্ষা করে; অন্য owner/অন্য key-এর প্রতিটি source বারবার যাচাই হয় না।
- Complexity fixture: ১২৮ owned source root এবং ৬৪ অন্য-owner root-এ দুই page মিলিয়ে ১২৮ source validation; fresh single-key recall-এ সর্বোচ্চ আরও দুই validation। এটি controlled policy fixture, primary-source factual validation নয়। Invalid auto-teacher root দিয়ে private human assertion-কে teacher fact হিসেবে তোলা যায় না।
- শেষ full serial regression: **৭৭ PASS**, `outputs/teacher-v7-final-linear-regression.log` (project-relative)।
- প্রথম deployment promotion-এর আগে ইচ্ছাকৃত থামানো হয়েছে; partial `verified-release-s9qcDr` backup preserved, verified live release নয়। নিজের dead process-এর `deploy.lock` PID যাচাই করে সরানো হয়েছে; কোনো পুরোনো user backup delete হয়নি। নতুন deployment পুরোটাই আবার verification/build/backup gate দিয়ে যাচ্ছে।

## Final SQLite hotfix ও verified release — 2026-11-03

- Intermediate release `verified-release-IH85r3` চালু হওয়ার পরে বড় history পড়ার operator check-এ Node 22 SQLite `statement has been finalized` ত্রুটি দেখা যায়। History bytes নষ্ট হয়নি। সংশ্লিষ্ট তিনটি teacher query এখন native `.iterate()` cursor ধরে না রেখে bounded keyset `.get()`/`.all()` ব্যবহার করে।
- প্রকৃত forced-GC run: `outputs/teacher-v7-gc-final-regression.log` (project-relative), **৭৮ PASS**, `forcedGC=true`, skip ০। Command-এ Node-এর direct `--expose-gc --import ./node_modules/tsx/dist/loader.mjs --test --test-concurrency=1` লাগে; প্রথম TSX CLI wrapper flag এগিয়ে দেয়নি (`forcedGC=false`), সেটিকে forced-GC প্রমাণ ধরা হয়নি। Release gate-ও ঠিক করা হয়েছে।
- Actual live database-এর সব journal page read-only/forced-GC দিয়ে সফলভাবে পড়েছে: `outputs/teacher-v7-journal-gc-live.json` (workspace-relative)। Native iterator ত্রুটি আবার পাওয়া যায়নি।
- Source-backed পাঠের নতুন episode narrative-এ curator reference authority লেখা হয়; founder প্রতিটি automatic পাঠ হাতে review করেছেন বলা হয় না। পুরোনো history rewrite হয়নি।
- Remote disconnect-এর পর পুরোনো CLI process পাওয়া যায়নি। Clean saved data থেকে background, detached এবং hidden deployment চালানো হয়; token/credentials বা user memory reset হয়নি।

Verified receipt: `E:\OrganicBrain-Verified-Backups\verified-release-BV1avq\release.json`।

Source digest: `06e49e5da0d1d62ca446ed90a744e0b4e5c28a801a0e5d250aad2bd4ca2c3979`। Served bundle `/assets/index-Dby1luGb.js`, SHA256 `345948f70e02fdac44ef09b1189141af049f1d600522fb320ad7af4909478187`।

Full logical snapshot প্রায় 32.72 GiB; gzip stored প্রায় 5.56 GiB। Full decompression/hash, isolated authenticated HTTP, clean shutdown, served page/bundle এবং auth guards release gate-এ সফল। Full materialized restore নতুন disk-এ চালানো হয়নি; `fullBrainRecoveryClaimed:false`।

Live verification snapshot 2026-11-03T04:49:46.716Z: desktop এবং private HTTPS HTTP 200, bundle SHA match, progress/training export anonymous request 401। School enabled=true, cycles 1589, lastError=null; 25 automatic active ledger fact-এর মধ্যে current evidence gate-এ invalid ০। দুটি পুরোনো correction known/exact রয়ে গেছে।

Journal: archived 10129, hot 2220, total 12349 snapshot event; cold checksums verified। পরের forced-GC snapshot-এ 12350 total event সফলভাবে পড়েছে। এগুলো সময়ভিত্তিক count, স্থায়ী সংখ্যা নয়।

Public page ও private Tailscale URL server থেকে পরীক্ষা হয়েছে; প্রকৃত phone browser সরাসরি চালানো হয়নি। Independent general-language/reasoning validation এবং নিজের general language weights training এখনো হয়নি। দুই Banglish probe-এর miss এখনো খোলা; এই release-কে সব teacher/whole-brain capability সম্পূর্ণ বলা হচ্ছে না।
