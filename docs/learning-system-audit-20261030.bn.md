# মানুষের শেখার ব্যবস্থা বনাম Organic Brain — বর্তমান audit

## ২০২৬-১১-০২: পাঠের অগ্রগতি ও পৃথক যাচাই (v5)

User-এর `organic-teacher-events _2_.ndjson`-এ v4-এর ২৪৬ completed cycle / ২.১১৯ ঘণ্টায় মাত্র ১ applied lesson, ১২২ exact duplicate proposal, ৭ invalid/unavailable review। “largest continent” ১৮ বার; chloroplast বনাম heart-কে একই function-question বলে বাদ দেওয়া এবং broad topic-এর অন্য prior question-কে নির্বাচিত topic ভেবে নেওয়া ধরা গেছে। আগের ছোট smoke tests এই দীর্ঘ-run failure বাদ দিতে পারেনি।

Source পরিবর্তন:

- Owner+exact topic-এর durable run ordinal দিয়ে নতুন learning direction: example, component, mechanism, comparison, cause/effect, limitation, application, new definition। এগুলো পাঠের দিকনির্দেশ, biological mastery বা শিক্ষক যা জানে তার সম্পূর্ণ syllabus নয়। Topic-এর মধ্যে নতুন entity/relationship চাওয়া হয়; factual উত্তর code-এ বসানো হয়নি।
- Applied জ্ঞানের global exact guard অপরিবর্তিত। অতিরিক্তভাবে owner/topic-এর সাম্প্রতিক rejected/applied/withheld ও duplicate প্রচেষ্টা থেকে সর্বোচ্চ ২০ unique exclusion উদ্ধার; bounded prompt-এ ১০টি / ১২০০ character। Pending proposal-কে জানা জ্ঞান ধরা হয়নি। Rejected তথ্য student memory-তে ঢোকে না; এটি attempt ledger। অতীতের প্রতিটি semantic equivalent চিরতরে বাদ দেওয়ার দাবি নয়।
- Exact duplicate/recent attempt এলে একই round-এ সর্বোচ্চ একটি regeneration; feedback-এ ব্যর্থ প্রশ্ন ও নতুন direction। Reviewer-কে পাস করানোর জন্য factual rejection অনন্তবার retry নয়।
- Factual/topic reviewer শুধু actual selectedTopic ও candidate পায়—আগের প্রশ্নের list আর পায় না। পুরোনো চার-field schema-র reserved novel field-কে final novelty judgment ধরা হয় না। পৃথক bounded related-question check-ই semantic novelty বিচার করে; generic question-style এক হলেই entity আলাদা হলেও duplicate বলা নিষেধ। Related প্রশ্ন না পেলে novel-এর scope `no-related-question-retrieved`, পূর্ণ semantic equivalence প্রমাণ নয়।
- Generation temperature 0.65, prompt-derived varying seed; reviews deterministic। Context 4096 ও output 600-token budget, এক model at a time। বাইরের API/model যোগ হয়নি।
- Reboot-পরবর্তী stale controller PID এখন `ctfmon.exe` ছিল; server নেই, mobile 502। Windows CIM দিয়ে executable ও সম্পূর্ণ project entrypoint argument মিলিয়ে runtime identity পরীক্ষা যোগ। Unrelated process বন্ধ নয়; node identity অনিশ্চিত হলে fail-closed। Stale startup-কে clean shutdown বলা হয় না; cold data/WAL image deployment backup gate বজায় আছে।

Final focused teacher/recall tests ৬৩/৬৩ PASS (`outputs/teacher-progress-v5-final-log-regression-20261102.tap`), release-files/ownership/streaming/destination tests ৯/৯ PASS, type-check PASS (`outputs/teacher-progress-v5-final-log-typecheck-20261102.log`)। Extended real-model suite `outputs/teacher-topic-gate-real-J3cePa/verification.json`: ১৯টি case PASS; দুই reviewer-এ entity/topic positive, তিন off-topic negative, algorithm paraphrase negative, actual Music generation এবং এক owner/topic-এর alternating-model ছয় ধারাবাহিক চক্রে ছয় applied fixture receipt। Biological learning/independent truth/দীর্ঘমেয়াদে infallibility নয়; এই suite production account-এ পাঠ লেখেনি। প্রথম real attempt-এ local runtime বন্ধ থাকায় connection refused; portable existing runtime চালুর পর complete suite PASS। প্রথম final deployment `outputs/teacher-progress-v5-deployment-20261102.log`-এ native CopyFile/৩২.১৫-GB SQLite copy-তে ENOSPC: full logical capacity check পাস হলেও promotion হয়নি। ব্যর্থ partial backup `verified-release-jBOwno` সংরক্ষিত, service/source data startup হয়নি। Whole-file reservation-এর ওপর নির্ভর না করে bounded ১-MiB streaming copy, exclusive destination, fsync ও existing full SHA256/source-stability verification রাখা হয়েছে। Multi-chunk byte equality ও existing target overwrite refusal test পাস; final release gate পুনরায় চলবে। Offline CrogBL ও aoXRQU backup-এর compression শেষে data/dist manifest-এর সব SHA256 মিলেছে (`outputs/backup-compression-integrity-20261102.json`, workspace-relative)। কোনো database/log truncate বা backup delete হয়নি। Streaming attempt-এও compressed destination-এর allocation অস্বাভাবিকভাবে বেড়েছে; C প্রায় পূর্ণ হওয়ার আগে শুধুমাত্র যাচাইকৃত deployment-copy PID 20948 থামানো হয়েছে (কোনো app process নয়, source read-only)। Generated partial `verified-release-FUx15j`-এর manifest/receipt নেই, কখনও promoted নয়। সেই partial copy ও stale lock মুছতে PowerShell command automatic approval review blocked করেছে; বিস্তারিত কারণ দেয়নি। অন্য tool দিয়ে deletion/truncation করা হয়নি। Stale lock-এর token file সরিয়ে না ফেলে interrupted-run নামে সংরক্ষণ করা হয়েছে। পরের নিরাপদ পথ: existing E backup volume-এর offline snapshots compress করে জায়গা, uncompressed destination-এ streaming full backup। Root launcher existing C/E-এর বেশি খালি থাকা volume নির্বাচন করে; full logical capacity/ownership/recovery gate অপরিবর্তিত। C-তে অন্য offline pre-code snapshots-ও filesystem compression হয়েছে; কোনো original memory/valid backup deletion হয়নি। Final release `E:\OrganicBrain-Verified-Backups\verified-release-4Z3lSj\release.json`-এ deployed। Source digest `98b18abd1fc398b2314b28c6c723335b1a8c722b6907db2d484f750d3aeb0f01`; client `index-CPXzwDqS.js` SHA256 `b12fd806e519ef27b3a02448a20f5b7190f246a2a46932f1fd33155492eb2522`। Uncompressed E destination-এ full data/dist + SQLite/WAL backup, সম্পূর্ণ checksum/source-stability, isolated HTTP/restart/auth, fresh build, startup ও authentication guard সব PASS। Previous shutdown clean ছিল না—manifest-এ তা false রেখেই cold image preserve করে startup হয়েছে। Workspace `outputs/teacher-v5-live-http-20261102.json`-এ desktop/private HTTPS page+bundle দুটো 200 এবং SHA মিলে গেছে; ফোনের নিজস্ব browser সরাসরি চালানো হয়নি। Native laptop status-এ নতুন controller/server identity alive। Production seq 8040-এ v5, 8041-এ durable curriculum visit 78, school enabled/zero interval/cycles 1164/lastError null ও active run দেখা গেছে। Log-এ factual review-এর reserved novel value ও noveltyScope আলাদা; UI model+local screen হিসেবে দেখায়, independent truth বলে না। Workspace `outputs/teacher-v5-live-observation-20261102.json`-এ প্রথম দুই native production cycle দুটোতেই archive+exact readback PASS: bicycle chain-slippage (seq 8048) ও scientific measurement/evidence (seq 8059)। School cycles 1164→1166, enabled true, lastError null। এগুলো model-reviewed পাঠ; factual correctness স্বাধীনভাবে প্রমাণিত নয়, languageWeightsTrained false। Storage এখনও সীমিত; existing low-disk pause guard বজায় আছে। E-তে OlL3qK ও 2pV1z9 compression completed; data/dist manifest-এর সব SHA256 PASS: workspace `outputs/backup-E-compression-integrity-20261102.json`। অতিরিক্ত pre-metabolic snapshot-এর compression-পরবর্তী SHA256-ও PASS (`outputs/pre-metabolic-compression-integrity-20261102.json`)। Final live observation-এ চার completed cycle / চার applied / চার exact readback / শূন্য duplicate attempt, enabled true, cycles 1168, lastError null। Desktop/private HTTPS আবার 200। Source ও final client checksum proof পূর্বে উল্লিখিত output-এ আছে। C প্রায় 4.32 GB এবং E প্রায় 4.16 GB free; existing 2-GiB C-volume low-disk pause guard বজায় আছে। Failed staging labelled INCOMPLETE-NOT-A-RECOVERY-BACKUP; deletion চেষ্টা automatic review blocked হওয়ায় অন্য পথে মুছে/truncate করা হয়নি।

## Topic relevance, global repetition এবং reviewer-এর ভুল novelty judgment

Final live proof: workspace `outputs/teacher-v4-live-http-20261101.json`-এ desktop/private HTTPS page+bundle 200 ও SHA match। `outputs/teacher-v4-live-observation-20261101.json`-এ v4 cycle 77→78, lastError null, এবং algorithm paraphrase `same-information` হিসেবে reject হয়েছে। Tests-এ success হলেও production-এ প্রতিটি পাঠ গ্রহণ হবে এমন দাবি নয়; প্রতিটি decision log-এ থাকে।

শেষ policy `topic-novelty-review-v4`-এ আরেকটি live false rejection সংশোধিত: broad `mechanical tools, bicycles, household devices` topic-এর hand-saw fact বাদ দেওয়া হচ্ছিল কারণ তা সব listed subtopic cover করেনি। এখন একটি broad/list topic-এর ANY ONE listed facet বা narrower relevant example যথেষ্ট বলা আছে। নতুন actual-model suite `outputs/teacher-topic-gate-real-vtpOZp/verification.json`-এ সেই hand-saw positive গ্রহণ, তিনটি off-topic negative প্রত্যাখ্যান, definition paraphrase প্রত্যাখ্যান এবং actual Music/rhythm generation+review PASS। এগুলো sample quality/acceptance checks; সব subject-এ infallibility বা independent truth নয়। Final regression ৫৯/৫৯ PASS (`outputs/teacher-topic-facet-regression-20261101.tap`), type-check PASS (`outputs/teacher-topic-facet-typecheck-20261101.log`)।

প্রথম `v3` release `E:\OrganicBrain-Verified-Backups\verified-release-2pV1z9\release.json`-এ deploy হয়েছিল; desktop/private HTTPS দুটো 200 এবং bundle `index-BA_ofNPz.js`-এর checksum মিলেছে। Live-এ exact প্রশ্ন ও পরিবর্তিত punctuation-ও duplicate হিসেবে আটকেছে; bicycle-chain-এর paraphrase separate novelty check-এ `same-information` হয়েছে। তবে সেই live observation-এই umbrella-topic false rejection দেখা যাওয়ায় v4 প্রস্তুত ও real-positive tested হয়েছে। Final v4 release `.local-runtime/backups/verified-release-aoXRQU/release.json`-এ deploy হয়েছে; source digest `b2bce24aa9e3d0bfcafdeccae119e7e5eec373043abbcd699c5637983a122313`। Isolated HTTP/restart/auth gates, type-check ও build পাস; graceful stop এবং full data backup যাচাইয়ের পরে startup হয়েছে। Desktop localhost এবং private HTTPS দুটোতে page ও bundle 200; উভয়ের bundle SHA256 receipt-এর সঙ্গে মিলে গেছে। Production seq 712-তে `topic-novelty-review-v4`, school enabled, zero-minute interval, cycles 77, active run এবং lastError null পাওয়া গেছে। এটি desktop থেকে private HTTPS probe; ব্যবহারকারীর ফোনে সরাসরি click-test এখনও ব্যবহারকারীর যাচাই।

Storage-এ কোনো backup deletion হয়নি। C `kW9hRL` ও E `DM1TQy`-এর compression completed, data/dist inventory-এর প্রতিটি SHA256 manifest-এর সঙ্গে মিলে গেছে (`outputs/backup-compression-integrity-20261101.json`, `outputs/backup-E-compression-integrity-20261101.json`, workspace-relative)। C `5deQGc` compression-ও completed: 29,507,201,620 logical bytes stored in 16,103,350,552 physical bytes। Data/dist-এর প্রতিটি SHA256 manifest-এর সঙ্গে মিলেছে; workspace `outputs/backup-5deQGc-compression-integrity-20261101.json`। Live database truncate বা vacuum করা হয়নি।

User log `organic-teacher-events _1_.ndjson`-এ নতুন policy activation-এর পর ২২টি cycle started / ২১টি finished, ৯টি নতুন archive+exact recall, ১০টি withheld দেখা গেছে। কিন্তু Biology, anatomy, music ইত্যাদিতেও একই lever প্রশ্ন এসেছে। তাই শুধু timer/withheld দিয়ে কার্যকর curriculum teaching প্রতিষ্ঠা হয়নি।

Code-এ মূল সমস্যা: reviewer selected topic পেত না; duplicate check-এ key ও value দুটো এক হলে তবেই আটকাত; prompt-এ পূর্বের ১০০টি প্রশ্ন context দখল করতে পারত।

সংশোধন (`topic-novelty-review-v3`):

- Reviewer-এ নির্বাচিত topic, candidate এবং প্রাসঙ্গিক prior question যায়। `topicRelevant` ও `novel` boolean বাধ্যতামূলক; malformed/unavailable review fail-closed। সঠিক অঙ্কও off-topic judgment এড়িয়ে memory-তে ঢোকে না।
- Applied/withheld প্রশ্নের owner-scoped global covered-question cache, restart-এ SQLite থেকে rebuild। উত্তর বদলালেও exact প্রশ্ন পুনরায় ঢোকে না। Numeric script ও arithmetic operator এক করা হয়নি। Pending proposal-কে ছাত্রের শেখা জ্ঞান ধরা হয়নি; শুধু একই run-এর পুনরাবৃত্তি আলাদাভাবে আটকায়।
- Generation history সর্বোচ্চ ৫টি / ৭০০ character; selected topic শেষে থাকে। Prior list-কে উদাহরণ নয়, exclusion বলা আছে। Related-question retrieval lexical ও bounded; সব ভাষা/সব semantic paraphrase ধরার প্রমাণ নয়।
- বাস্তব পরীক্ষায় প্রথম combined reviewer এবং পরে boolean-only novelty reviewer একই definition-এর paraphrase ভুলভাবে approve করেছে। Test না বদলে single-task `same-information / different-information / uncertain` comparison ও সাধারণ ভাষাগত contrast উদাহরণ যোগ হয়েছে। Uncertain/invalid comparison-এ auto storage হয় না। সম্পর্কিত প্রশ্ন না পাওয়া গেলে semantic comparison সীমিত থাকে; এটি পূর্ণ semantic equivalence oracle নয়।
- Manual ও curriculum topic-এ quality failure হলে অন্য teacher সর্বোচ্চ একবার চেষ্টা করেন। Curriculum retry topic ও teacher durable state-এ থাকে; priority manual topic এসে গেলেও retry-এর বিষয় বা দায়িত্ব বদলায় না। Factual rejection/commit uncertainty-কে শুধু agreement পাওয়ার জন্য অনন্তবার retry করা হয়নি।
- `started` log-এ teacher/reviewer ও ordered model metadata; `reviewed`-এ final accepted; `novelty-checked`-এ relation/reason। UI-তে topic match ও novelty verdict আছে। এগুলো local model-এর মতামত; independent fact verification এখনও false।

Final focused regression **৫৯/৫৯ PASS**, type-check PASS: `outputs/teacher-topic-gate-final-20261101.tap`, `outputs/teacher-topic-gate-final-typecheck-20261101.log`। Real local model proof `outputs/teacher-topic-gate-real-5XrsAm/verification.json`: দুই reviewer-ই Biology/lever mismatch আটকেছে, Astronomy/math mismatch আটকেছে, algorithm definition-এর paraphrase আটকেছে, এবং actual granite generation Music/rhythm পাঠ দিয়েছে ও review পাস করেছে। Production account এসব test-এ ব্যবহার হয়নি।

Release readiness test কয়েকবার ১০-second cold-start budget-এ not-ready হয়েছে; আলাদা captured diagnostic-এ startup ৯৭৩৫ ms। `manualDiagnosticsHttp.test.ts`-এর startup allowance real deployer-এর ৪৫-second allowance-এর সঙ্গে মিলেছে; সমস্ত HTTP/authentication/persistence assertions অপরিবর্তিত। Permission-denial probe tests ও generic probe timeout অপরিবর্তিত। Final v4 release gate পাস এবং release receipt উপরে যুক্ত আছে।

User laptop হাতে না থাকায় পুরোনো backup deletion করা হয়নি। Offline C backup `kW9hRL`-এ reversible NTFS compression: 29,455,716,320 logical bytes stored in 16,075,825,485 physical bytes; data ও dist-এর প্রতিটি SHA256 পুরোনো manifest-এর সঙ্গে মিলে গেছে (`outputs/backup-compression-integrity-20261101.json`, workspace-relative)। পুরোনো E backup `DM1TQy`-এর compression ও manifest SHA256 verification-ও পাস; live database truncate/vacuum/modify করা হয়নি। Interim v3 full backup E-তে, final v4 full backup C-তে সংরক্ষিত ও verified।

## Topic-only teaching এবং একই প্রশ্নে ভিন্ন উত্তরের failure

User-supplied `organic-teacher-events.ndjson` seq 79–81-এ দেখা যায়: আগে known প্রশ্নে ভিন্ন teacher উত্তর archive হয়েছে, recall `conflict`, exact readback false; ফলে পুরো school `RECALL_NOT_CONFIRMED`-এ থেমেছে। Seq 82–87-এ পুরোনো manual approvals-ও conflict বাড়িয়েছে। এগুলো memory হারিয়েছে এমন প্রমাণ নয়, আবার শব্দশব্দ readback হয়নি বলে success বলাও যায় না।

বর্তমান সংশোধন:

- `storeTeacherLesson` auto model-reviewed পাঠের প্রশ্ন আগে known এবং value ভিন্ন হলে, অথবা আগে থেকেই conflict থাকলে, মূল archive না বদলে `withheld` receipt দেয়। প্রস্তাব/review teacher ledger-এ থাকে। ভিন্ন wording প্রকৃতপক্ষে একই অর্থ নাকি সত্যিকারের বিরোধ—এই code তা নির্ভরযোগ্যভাবে বিচার করে না; তাই conservative hold, equivalence বা truth প্রমাণ নয়। Human-confirmed পুরোনো তথ্য মুছিনি।
- Teacher Lab-এ withheld একটি আলাদা status; তা applied/newlyArchived/readbackConfirmed নয়। School অন্য বিষয় চালায়। Save uncertainty বা সত্যিকারের missing readback এখনও pause করে।
- Explicit নতুন deployment request `continuous-teaching-20261101` কেবল prior school-run-এর সমস্ত failed readback নিশ্চিতভাবে archived conflict হলে আগের conflict pause থেকে schedule চালাতে পারে। Unknown/pending readback বা uncertain commit bypass হয় না। Request প্রয়োগ durable ও একবারের; পরে user pause সম্মানিত।
- `/school/topics` এখন topic validation/owner check করে `submitTopic` দিয়ে auto-reviewed zero-interval teaching চালু করে। সাধারণ ব্যবহারে topic দেওয়া ছাড়া প্রতিটি পাঠ start/approve করতে হয় না। One-off manual controls UI-তে optional details; report/log download বাইরে আছে।
- কোনো queued topic-এ বৈধ proposal না এলে সর্বোচ্চ একবার অন্য teacher-এর চেষ্টা হয়। Review rejection বা uncertain commit-এ এই format fallback চলে না। দুবার ব্যর্থ হলে `no-valid-lesson`; withheld হলে `withheld`; শেখা না হলে completed বলা নয়।
- Final teacher/recall regression ৪৯/৪৯ PASS: `outputs/teacher-topic-final-regression-20261101.tap`; type-check PASS: `outputs/teacher-topic-final-typecheck-20261101.log`। Model-based HTTP PASS: `outputs/teacher-school-http-Fftoei/verification.json`। প্রথম integration run-এ alternate teacher invalid arithmetic proposal দেওয়ায় queued topic শেষ হয়েছিল কিন্তু শেখা হয়নি; সেই failure ধরেই bounded alternate-teacher retry ও honest terminal status যোগ হয়েছে, পরে সম্পূর্ণ HTTP test আবার PASS করেছে।

Live deployment সম্পন্ন: workspace `.local-runtime/backups/verified-release-CrogBL/release.json`; source digest `c20de938ce0bd2bc37ab95ec0d645957a60b26fbeb50c5ff2bca63cda625b448`, bundle `index-f7I-WqE0.js`। Clean shutdown, verified full data backup, release HTTP/recovery gate, build এবং auth guard PASS। Desktop ও private Tailscale HTTPS HTTP 200, দুই দিকের bundle SHA256 receipt-এর সঙ্গে মিলে গেছে। Persisted school `enabled:true`, `intervalMinutes:0`, `autoApplyReviewed:true`, আগের `RECALL_NOT_CONFIRMED` পরিষ্কার হয়েছে কেবল proven archived-conflict recovery-এর মাধ্যমে। পরবর্তী শিক্ষক tick নতুন চক্র চালাবে; activation একা নতুন পাঠ শেখা বা language weights বদলানোর প্রমাণ নয়।

পরবর্তী live tick-ও দেখা হয়েছে: প্রথম নতুন চক্রে একটি conflicting পাঠ `withheld:1`, `applied:0`, `newlyArchived:0`, `readbackConfirmed:0` হয়েছে; তা শেখা হয়েছে বলা হয়নি। School বন্ধ না হয়ে নিজে পরের cycle শুরু করেছে (`enabled:true`, `cycles:2`, `activeRun:true`), private HTTPS তখনও 200। মূল failure-এর regression এই live observation-এও সংশোধিত; নতুন করে কোনো topic/lesson approval দেওয়া লাগেনি।

C backup rotation-এর জন্য রাখা `verified-release-5deQGc`-এর full inventory SHA256 মিলেছে, কিন্তু পুরোনো `kW9hRL` deletion automatic review-এ blocked। কোনো deletion হয়নি; receipt workspace `outputs/teacher-topic-backup-rotation-20261101/verification.json`।

## ২০২৬-১০-৩১: ধারাবাহিক শিক্ষক update

### পরের deploy-এ graceful-stop failure

User-run deploy step 3-এ ৬০ সেকেন্ডে clean stop নিশ্চিত হয়নি; backup/promotion হয়নি। পরে live HTTP connection refused, status এখনও running এবং পুরোনো runtime-এর shutdown-stage নেই। Sandbox থেকে PID visibility denied; পুরোনো process সত্যিই কোন await-এ আটকে আছে নিশ্চিত করে বলা হয়নি।

সংশোধন: `drainHttpServer.ts` অসমাপ্ত HTTP transport-কে ৫ সেকেন্ড grace দিয়ে disconnect করে (process kill নয়); এরপর application mutation scheduler drain ও state checkpoint আগের মতো করতে হয়। Shutdown admission gate নতুন request-কে 503 দেয়; content-free `shutdown-status.json` এবং log-এ ধাপ লেখা হয়। Deployer ১৮০ সেকেন্ড পর্যন্ত অপেক্ষা ও ধাপ দেখায়, clean exit ছাড়া promotion করে না। Root command failure-এ read-only runtime diagnostic দেখায়; `--diagnose` আলাদাভাবে ব্যবহারযোগ্য। Old runtime-এ এই নতুন code hot-patch করা হয়নি।

আরেকটি confirmed startup bug: `laptop.mjs` বাস্তব production controller-এও `NW_INTEGRATION_LOOPBACK_ONLY=1` দেয়। এই flag দেখে teacher timer বাদ পড়ছিল। এখন `NW_LOCAL_CONTROLLER=1` দিয়ে live controller চিহ্নিত; `shouldRunTeacherSchool` real loopback controller-এ চালায়, সাধারণ isolated test fixture-এ বন্ধ রাখে। Teacher runtime startup-ও এই পার্থক্য মানে।

Final shutdown/teacher tests ১৮/১৮ PASS (`outputs/shutdown-teacher-final-20261031.tap`); type-check PASS; recovery/isolated HTTP ৭/৭ PASS (`outputs/recovery-http-check-wcUoZR/receipt.json`, workspace-relative)। Live deployment এখনও নিশ্চিত নয়। Mobile/desktop app tabs বন্ধ করে স্বাভাবিক PowerShell-এ root deploy command পুনরায় চালানো প্রয়োজন; failure থাকলে নতুন diagnostic-সহ status পাঠাতে হবে, কোনো security/ownership check বাদ নয়।

ব্যবহারকারীর স্পষ্ট নির্দেশ অনুযায়ী নতুন mode-এ `intervalMinutes:0`: একটি পাঠের generation → অন্য teacher-এর review → অনুমোদিত পাঠ archive/readback → পরের পাঠ। UI-তে ০ মানে ধারাবাহিক, ইচ্ছা করলে মিনিটের বিরতি রাখা যায়। Scheduler চক্রের মাঝে অন্তত ১ সেকেন্ড yield করে; একই সঙ্গে একাধিক teacher run চলে না। Chat/audio, model failure, disk/index/log capacity এবং uncertain commit-এর বিদ্যমান guards বজায় আছে।

- দুই configured teacher (`qwen3:4b`, `granite3.3:2b`) প্রতিটি চক্রে generator/reviewer দায়িত্ব বদলান; শুধু একই model সারাজীবন পাঠ বানায় না। Embedding model-কে factual teacher হিসেবে ধরা হয়নি।
- Curriculum ৩টি থেকে ১৫টি public subject family: ভাষা, অঙ্ক, physics, chemistry, biology, anatomy/physiology, earth science, astronomy, computing, logic, geography, history, music/art, technology এবং scientific reasoning। নির্দিষ্ট topic queue পরের available পাঠে আগে আসে। এটি model-এর সব জ্ঞান enumerate বা সবকিছু শেখা শেষ হওয়ার পরীক্ষা নয়।
- Root `Deploy-Continuous-Teachers.mjs` একবারের স্পষ্ট administrator request পরিবেশে দেয়। Server-এর নিজের school owner নতুন request প্রয়োগ করে school চালু, zero interval ও auto-reviewed storage নির্বাচন করে। School DB-তে request marker transaction-এর মধ্যে থাকে; একই deployment command আবার চললেও পরবর্তী user pause override হয় না। uncertain application/readback error নিজে থেকে মুক্ত হয় না।
- Final scheduler ও teacher/recall regression **৪২/৪২ PASS**: `outputs/teacher-continuous-regression-20261031.tap`। TypeScript ও production review build PASS: `outputs/teacher-continuous-final-typecheck.log`, `outputs/teacher-continuous-build-20261031.log`।
- বাস্তব দুই local model-এর দুই ধারাবাহিক চক্র PASS: `outputs/continuous-teachers-real-Bbu3Y1/verification.json`; দুই শিক্ষকই একবার generator ও একবার reviewer, দুটি পাঠ stored এবং exact readback নিশ্চিত। Production account স্পর্শ করা হয়নি। Model-এর factual approval স্বাধীন সত্যের প্রমাণ নয়; `languageWeightsTrained:false` অপরিবর্তিত।
- বর্তমান live release `verified-release-kW9hRL`-এ পুরোনো ১০-মিনিট school UI চালু দেখা গেছে। নতুন zero-interval code এখনও deploy হয়নি: sandbox থেকে deploy precheck-এ `Cannot verify runtime process ownership/visibility`। স্বাভাবিক desktop PowerShell-এ একই root deploy command চালালে সম্পূর্ণ verified gate ও একবারের activation প্রয়োগ হবে। Process check বাদ বা running service force-kill করা হয়নি।

নিচের ২০২৬-১০-৩০ evidence ও deployment অবস্থা historical; উপরকার update বর্তমান source ও পরীক্ষার অতিরিক্ত ফল।

তারিখ: ২০২৬-১০-৩০। লক্ষ্য: আলাদা আলাদা বাক্যের উত্তর বসানোর পরিবর্তে শেখার পুরো চক্রের ঘাটতি খুঁজে ঠিক করা। এই audit teacher → student storage → retrieval → evaluation → restart এবং সংশ্লিষ্ট brain-module সংযোগ দেখে। সব source file-এর exhaustive biological validation বা সম্পূর্ণ মানব মস্তিষ্কের নকশা সংগ্রহ শেষ হওয়ার দাবি নয়।

## গবেষণা থেকে প্রয়োজনীয় পার্থক্য

মানুষের শেখাকে শুধু teacher-এর বাক্য জমা রাখা হিসেবে ধরা যায় না। অভিজ্ঞতা গ্রহণ, মনোযোগ, নতুন স্মৃতি, পূর্বজ্ঞান ব্যবহারের পরিবর্তন, পরে উদ্ধার এবং consolidation আলাদা যাচাইয়ের বিষয়। Complementary Learning Systems একটি প্রভাবশালী computational framework; এটি hippocampus-এর দ্রুত episodic encoding ও cortex-এর ধীরে অভিজ্ঞতা সমন্বয়ের ব্যাখ্যা দেয়, সম্পূর্ণ মানব brain-এর executable specification নয়। [McClelland, McNaughton & O'Reilly, 1995](https://pubmed.ncbi.nlm.nih.gov/7624455/)

Sleep গবেষণার review-তে encoding, consolidation ও retrieval আলাদা প্রক্রিয়া এবং ঘুমে পুনঃসক্রিয়করণ ও স্মৃতি সমন্বয় আলোচনা করা হয়েছে। কাজেই একটি timer বা replay নামের function থাকলেই সেই জৈব কাজ প্রতিষ্ঠিত হয় না। [Rasch & Born, 2013](https://pmc.ncbi.nlm.nih.gov/articles/PMC3768102/)

Attention, reward-related signals ও feedback-এর সঙ্গে plasticity-এর সম্পর্ক নিয়ে গবেষণা আছে। Code-এ dopamine/attention label বদলানোকে শেখার causal প্রমাণ বলা যাবে না; input ও error বদলে পরের prediction বদলায় কি না পরীক্ষা দরকার। [Roelfsema & Holtmaat, 2018](https://pubmed.ncbi.nlm.nih.gov/29449713/)

মানব cortex-এর nanoscale connectome-সংক্রান্ত প্রকাশিত কাজের একটি গুরুত্বপূর্ণ উদাহরণ এক cubic millimeter temporal cortex-এর reconstruction। এই ধরনের specimen-ভিত্তিক structural তথ্যকে পূর্ণ মানব brain-এর functional wiring/calibration হিসেবে ব্যবহার করা ঠিক হবে না। [Shapson-Coe et al., 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC11718559/)

উপরের গবেষণা-সারাংশ ও নিচের code-audit আলাদা evidence। গবেষণার framework-এর অনুপ্রেরণায় engineering control যোগ করা মানে biological equivalence প্রতিষ্ঠা নয়।

## এই audit-এ ধরা ও সংশোধিত একই-শ্রেণীর সমস্যা

| ঘাটতি | আগে | এখন code-এ পরিবর্তন |
|---|---|---|
| ধারাবাহিক শিক্ষক | প্রতিবার হাতে finite run চালানো লাগত | `TeacherSchool.ts`-এ server-owned scheduler, persisted settings, curriculum rotation |
| নিজের topic | একটি run form ছিল; durable priority queue ছিল না | Authenticated founder-এর topic queue; queued topic আগে, পরে curriculum |
| Automatic approval-এর পরিচয় | শুধু founder-reviewed বা verified-arithmetic authority ছিল | আলাদা `model-reviewed` authority এবং `ai-teacher-model-reviewed` source; human review বা independently true বলা হয় না |
| Restart | interrupted run সংরক্ষিত হলেও চলমান সূচি ছিল না | settings/queue ফেরে; নতুন সুযোগে কাজ হয়। uncertain application replay হয় না |
| Chat-এর সঙ্গে প্রতিযোগিতা | teacher ও conversational model একই local runtime নিয়ে প্রতিযোগিতা করত | Chat/audio activity background school run preempt করে; quiet time-এর পরে নিরাপদ সুযোগে চলে |
| একই পাঠ ঘোরানো | duplicate check মূলত একই run-এর মধ্যে ছিল | owner-এর সাম্প্রতিক teacher proposals এড়িয়ে generation; cross-run duplicate reinforcement বন্ধ |
| ভুল progress | generation শেষ হওয়া থেকে শেখা মনে হতে পারত | proposed/applied/newlyArchived/readbackConfirmed আলাদা; failed readback বা uncertain commit-এ pause |
| পুরোনো report | JSON export প্রথম ২০০ event-এ আটকে থাকত | JSON-এ সর্বশেষ ২০০ event ও school state; পূর্ণ NDJSON-এ পুরোনো history-ও আছে |
| ছাত্রের index সীমা | derived memory root limit ছিল, continuous teaching সেই সীমা দেখত না | capacity শেষের আগে teacher অপেক্ষা করে; replay backlog bounded scheduler দিয়ে এগোয় |
| Resource failure | perpetual scheduling ছিল না, তাই backoff/space guard-ও ছিল না | একটিমাত্র run, runtime failure backoff, low disk/log-capacity guard, কোনো log/database truncation নয় |
| অনুমতি বদল | auto mode প্রত্যাহার করার সমন্বিত পথ ছিল না | pause/auto-approval প্রত্যাহার করলে owned run abort; startup/readiness চলাকালীন policy আবার পরীক্ষা |
| অনিশ্চিত commit | archive লেখা ও receipt নিশ্চিত না হওয়ার পার্থক্য ছিল | uncertain status বজায় থাকে; নতুন teacher cycle দিয়ে পুরোনো apply পুনরায় করার অনুমতি নয় |

প্রধান code: `src/server/TeacherSchool.ts`, `TeacherLab.ts`, `TeacherLabRouter.ts`, `storeTeacherLesson.ts`, `src/components/TeacherLabPanel.tsx`, `server.ts`, `src/biophysics/ArchiveKnowledgeReplayEngine.ts`।

## এখনও বাস্তব ঘাটতি — scheduler ঠিক হওয়াকে এগুলোর সমাধান বলা হয়নি

| মানুষের কার্যধারা / প্রয়োজন | বর্তমান source-এ যা আছে | অবশিষ্ট ঘাটতি ও গ্রহণযোগ্য পরীক্ষা |
|---|---|---|
| নিজের অভিজ্ঞতায় language representation বদল | `ExperienceRoleLearner`-এ সীমিত human-confirmed role training; আলাদা growing association engine | Teacher-এর সাধারণ পাঠ এখনও language weights বা পূর্ণ neural representation train করে না। Unseen বাক্য/নতুন ধারণায় teacher ছাড়াই before/after improvement লাগবে |
| দীর্ঘমেয়াদি semantic knowledge | Original archive ও bounded derived index | `ROOT_LIMIT=2048`; raw archive থাকলেও সব পুরোনো fact-এর lookup নিশ্চিত নয়। প্রথম/শেষ fact, conflict ও provenance নিয়ে বড় durable index দরকার |
| বিস্তৃত semantic retrieval | local embedding ও reviewer দিয়ে সর্বোচ্চ ৬৪টি teacher candidate | ৬৪ candidate-এর বাইরে পুরোনো relevant lesson খুঁজে আনার scalable index/ranking নেই। পুরো corpus-এ disjoint paraphrase পরীক্ষা দরকার |
| শিক্ষা কাজে লাগানো | একই key-এর immediate readback এবং কিছু আলাদা lexical transfer test | Teacher lesson-এর পরে delayed retention, unseen reasoning, counterexample ও domain transfer-এর পূর্ণ পরীক্ষাব্যবস্থা নেই |
| এক brain-এর অভিন্ন শেখা | Hippocampal growing memory, cortical models, archive, role learner ও conversation state আছে | Teacher storage থেকে grounded concept/connection, cortical use ও language generation-এর unified causal পথ প্রতিষ্ঠিত নয় |
| প্রমাণভিত্তিক শিক্ষক | দুই স্থানীয় model, independent integer arithmetic verifier, source ledger | দুই model-এর agreement সাধারণ fact verification নয়। Source-grounded lesson, independent evidence, contradiction repair ও confidence calibration দরকার |
| নিজে প্রয়োজন বুঝে পাঠ বাছা | নির্বাচিত curriculum rotation ও priority topic queue | Student error/mastery থেকে curriculum ও difficulty বেছে নেওয়া হয়নি; interest/error label নিজে থেকে human learning নয় |
| ঘুমে consolidation/replay | Life-loop consolidation ও আলাদা memory/sleep engines | Teacher lesson-কে neuron-level replay, cortical consolidation ও forgetting-এর সঙ্গে causal validation করা হয়নি |
| শব্দ থেকে অর্থ | Organic ear/nerve/routing model এবং confirmed transcript bridge | নতুন বক্তা/অদেখা বাক্যে নির্ভরযোগ্য independent speech recognition ও grounding নেই; ছোট same-source audio মিল যথেষ্ট নয় |
| চোখের input থেকে ধারণা | Visual models, spatial processing-এর অংশ এবং text/OCR routes | OCR বা visual activation থেকে সাধারণ scene understanding/grounded learning প্রতিষ্ঠিত নয় |
| নিজের কথা বলা ও feedback | Vocal/respiratory/articulatory research modules-এর অংশ আছে | একই chat-person intention থেকে intelligible speech ও auditory correction-এর পূর্ণ পরীক্ষিত loop নেই |
| বিস্তারিত human wiring | `CorticalColumnNetwork`-এ functional-area labels, fixed neighbour map ও engineering coefficients | এগুলো human specimen-এর সম্পূর্ণ measured cell-level connectome নয়। Cell type, parameter provenance ও independent fitting দরকার |
| Brain–body সময়/শক্তি | বিভিন্ন shared-clock ও selected-owner recovery কাজ আছে | School-এর wall-clock schedule biological shared clock নয়; all-owner timing/energy ও full restart equivalence আলাদা পরীক্ষা |
| সব user-এর এক general brain | Shared-general/private feature path ও shared preview আছে | বর্তমান teacher factual archive founder-owner scoped; private context না মিশিয়ে common knowledge-এর production integration আলাদা কাজ |

শুধু class/function-এর নাম দেখে কোনো ক্ষমতা complete বলা হয়নি। `storeTeacherLesson` এখনও `languageWeightsTrained:false` এবং `testScope:same-key-retention-not-unseen-reasoning` দেয়। এই fields সত্য অবস্থার গুরুত্বপূর্ণ অংশ।

## চালানোর নিয়ম ও observable সীমা

- প্রথমবার নতুন production school তৈরি হলে user-এর এই অনুরোধ অনুযায়ী ধারাবাহিক পাঠ চালু হয়। Default এক চক্রে একটি পাঠ, পরের চক্রের আগে ১০ মিনিট বিরতি; UI-তে interval ও pause বদলানো যায়। আগের saved pause থাকলে restart সেটি অগ্রাহ্য করে না।
- Browser বন্ধ থাকলেও server চালু থাকলে কাজ চলে। PC/server বন্ধ থাকলে শিক্ষা চলে না; বন্ধ সময়ের কাজ একসঙ্গে replay করে burst তৈরি করা হয় না।
- Topic input-এর **এই topic আগে শেখান** queued manual topic-কে curriculum-এর আগে দেয়। School বিরতিতে থাকলে queue রাখা হয়, স্বয়ংক্রিয়ভাবে pause তুলে দেয় না।
- Teacher-approved সাধারণ পাঠ model-origin claim; independent proof নয়। Integer arithmetic কেবল closed verifier-এর মধ্যে সঠিক হলে deterministic verification পায়।
- UI-তে actual পাঠ, source, review, stored/readback counts, queue, pause/failure reason এবং full log export থাকে। JSON report এখন latest window দেয়; সব event NDJSON-এ থাকে।
- Root index, disk বা log capacity-এর বাধা এলে তা দৃশ্যমান হয়। Index-এর সীমা গোপনে বাড়ানো বা পুরোনো data/log মুছে teacher চালু রাখা হয়নি।

## এরপর একই চক্রে কাজের ক্রম

1. **Student durable knowledge index:** archive-এর পুরোনো relevant knowledge retrieval, conflict/source ownership ও capacity বৃদ্ধি একসঙ্গে যাচাই।
2. **শেখা → ব্যবহারের মাপ:** independent test corpus, withheld paraphrase, delayed retention এবং ভুল/negative question; teacher-generated training/test একই source হলে আলাদা বলা নয়।
3. **Grounded student update:** existing role/association/neural owners-এর মধ্যে একই observation-এ কী update হচ্ছে দেখানো; শুধু key/value জমাকে neural learning নাম না দেওয়া।
4. **Adaptive curriculum ও consolidation:** student-এর ভুল/অজানা বিষয় থেকে পরের পাঠ, source check, replay ও forgetting-এর causal tests।
5. **বাকি অঙ্গ/biology:** collected human data ও equations দিয়ে calibration এবং cross-organ/full-state continuation; engineering test pass-কে human validation না বলা।

পুরোনো collection-এর কেন্দ্র: `research/human-organ-blueprint-20261022/MASTER-NOTEBOOK.bn.md`। সেটির পুরোনো unavailable/test-result entries historical; এই audit বর্তমান teacher/learning path-এর আলাদা evidence।

## চূড়ান্ত যাচাই ও deployment-এর সঠিক অবস্থা

- Final scheduler suite: ১৩/১৩ PASS; `outputs/teacher-school-last.tap`। Missing school database থাকা অবস্থায় পুরোনো school history পেলে saved pause অগ্রাহ্য করে নতুন default চালু হয় না।
- TypeScript: PASS; `outputs/teacher-school-last-typecheck.log`।
- Production build: PASS; `outputs/teacher-school-release-build.log`। Review build `outputs/teacher-school-reviewed-build-20261030`, bundle `index-CY_-t7Tz.js`; এটি live dist-এ promote করা হয়নি।
- Release file/backup tests: ৬/৬ PASS; `outputs/teacher-school-release-files.tap`।
- Recovery, isolated authenticated HTTP, audio restart ও atomic restore: ৭/৭ PASS; workspace `outputs/recovery-http-check-UH2017/receipt.json`। এটি all-owner biological recovery নয়।
- দুই বাস্তব local teacher model দিয়ে isolated HTTP: PASS; main-project `outputs/teacher-school-http-3fmVCM/verification.json`। Manual topic মানুষের আলাদা lesson approval ছাড়া machine-reviewed provenance-এ archive/recall হয়েছে; restart-এর পরে নতুন start/configure ছাড়া queue চলেছে; manual queue ছাড়াও curriculum চলেছে। Authentication, account isolation ও complete event export পরীক্ষা হয়েছে। Production account বদলানো হয়নি।
- আগের বৃহত্তর regression suite ৬৫/৬৫ PASS (`outputs/teacher-school-full-check.tap`); শেষ ছোট state-loss guard-এর পরে উপরের final ১৩-test suite পুনরায় চালানো হয়েছে। পুরোনো ৬৫-test ফলকে final-source rerun বলা হচ্ছে না।
- Live local ও Tailscale page HTTP 200; আগের `index-CzV87bOI.js` চলছে। Anonymous teacher endpoints 401। নতুন school-এর live activation নিশ্চিত নয়।

এই session থেকে বর্তমান controller/server-এর process ownership query OS প্রত্যাখ্যান করায় verified deploy precheck থেমেছে: `Cannot verify runtime process ownership/visibility`। Ownership check বাদ দেওয়া, live process force-kill করা বা restart হয়েছে বলা হয়নি। সাধারণ desktop PowerShell-এ workspace-root `Deploy-Continuous-Teachers.mjs` চালালে একই verified deployer precheck, tests, build, backup, graceful stop, promotion ও served-bundle verification করবে। এটি C-র project backup directory ব্যবহার করে; capacity আগেই পরীক্ষা করে, E backup মুছে না।

E-তে রাখা `verified-release-OlL3qK`-এর ১৫৯৭ data ও ৩৮ dist file পূর্ণ SHA256-এ মিলেছে। পুরোনো `verified-release-DM1TQy` মুছতে automatic approval review বাধা দিয়েছে; deletion করা হয়নি। Root `outputs/teacher-backup-rotation-20261030/verification.json`-এ `deletionPerformed:false` আছে। নতুন C backup-ও এখনও তৈরি হয়নি; deploy precheck-এই থেমেছে।
