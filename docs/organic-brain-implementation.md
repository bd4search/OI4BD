# Organic Brain: ঘাটতি পূরণের implementation tracker

## বর্তমান ইতিহাস-সমন্বয় — ২০২৬-১১-১৯

এই অংশ আগের chronological milestone-গুলোর ওপরে বর্তমান কাজের নির্দেশক। পুরোনো test সংখ্যা, schema, backup path ও deploy status ইতিহাস; সেগুলো বর্তমান live অবস্থার প্রমাণ নয়। পূর্ণ মানব মস্তিষ্ক ও অঙ্গসমূহের সমতুল্য implementation এখনও প্রতিষ্ঠিত হয়নি। কোনো প্রশ্নের স্থির উত্তর যোগ করাকে neural mechanism-এর সমাধান ধরা হচ্ছে না।

| ক্ষেত্র | কোড/ইতিহাসে আছে | খোলা acceptance ও পরের প্রমাণ |
|---|---|---|
| Cellular chemistry ও energy | CellMembrane, CellularSubstrate, Mitochondria, finite phosphoinositide synthesis/recycling; নতুন optional CMP→CDP→CTP ও IP3→IP2→IP1→inositol routing | নতুন পথের conservation, ATP-disabled control ও checkpoint পরীক্ষা হয়েছে; rate মানব cell-specific fit নয়। ADP/Pi, PPi clearance ও পূর্ণ purine/pyrimidine chemistry নেই |
| মানব wiring ও subtype | NeuralCircuit-এর configurable cells/connections ও source-bound membrane profiles | গোটা মানব connectome নয়; প্রতিটি subtype-এর channel/pump/glia kinetics, temperature ও morphology-সহ independent human fitting বাকি |
| Shared timing | OrganicBrain.getOwnedClockReport ও OrganicEar aligned path | source-এ allOwnersAudited=false; সব regional/body owner-এর একসঙ্গে timing, energy delivery এবং দীর্ঘ upload latency acceptance বাকি |
| Recovery | membrane/body/person snapshots, pre-validation ও fresh-process next-event tests | নির্বাচিত owners-এর continuation; সব regional/cognitive/network state ও pending event-এর exact whole-runtime closure নয় |
| Language/reasoning | OrganicCognitiveLanguageEngine, experience-role/relation learning, local teacher recall | নতুন বাংলা/Banglish paraphrase, quote/negation/context/intent, correction ও unseen composition-এ সাধারণীকরণ এবং neural causal ablation বাকি |
| Ear/speech | OrganicEar, AudioLanguageBridge, SpeechCtc ও held-out evaluator | reduced filters/delay routing; পূর্ণ ear mechanics/ribbon circuit নয়। Speaker/source-disjoint audio+transcript দিয়ে frozen model-এর independent recognition/meaning score বাকি |
| Eye/vision | Retina ও optional SpatialRetinalField; OCR/document route আলাদা | calibrated optics, photons→rod/cone chemistry, retinal cell wiring ও visual semantics; spatial owner-এর actual upload/brain/recovery integration পরীক্ষা বাকি |
| Vocal | ReducedVocalTract, SpeechMotorControlEngine ও VocalFeedbackLoop | same-chat intention→respiration→fold/articulation→intelligible voice→auditory/somatic correction-এর পূর্ণ পরীক্ষিত loop নয় |
| Heart/body supply | reduced body/metabolic delivery owners | measured-unit blood/gas/fuel reservoirs, circulation/respiration ও সব cell demand-এর causal closed loop বাকি; external delivery proxy-কে পূর্ণ circulation বলা যাবে না |
| Teachers/deployment | TeacherSchool, source/admission/assessment/journal ও verified release script | model agreement স্বাধীন factual verification নয়। সর্বশেষ teacher lifecycle নোটের counts historical। Unseen learning/transfer, latency এবং বাস্তব mobile interaction আলাদা যাচাই লাগবে |

মূল ইতিহাসের পথ: [তিনটি কাজের track](remaining-work-three-tracks-bn.md), [integrated status](integrated-system-status-20261026.bn.md), [vision/vocal](spatial-vision-and-vocal-status-20261026.bn.md), [speech evaluation](speech-calibration-next-stage-20261024.bn.md), [teacher lifecycle](teacher-request-lifecycle-20261103.bn.md), [বর্তমান cellular audit](cellular-energy-audit.bn.md)। নতুন ফল ওই cellular audit-এ যুক্ত হবে।

প্রতিটি খোলা row-এর নিয়ম: তথ্য/measurement → unit-সহ equation ও assumption → actual owner ও downstream connection → blocked-path/negative control → independent held-out comparison → restart → verified deployment → mobile interaction। Test pass, live deployment এবং human calibration পৃথক ফল। অনুপস্থিত human measurement বানিয়ে row বন্ধ করা যাবে না।

শুরু: 2026-10-19। ভিত্তি: workspace-এর `outputs/organic-brain-audit-2026-10-19/REPORT_BN.md`-এর 53-row audit।

নির্দেশ: পুরোনো কাজ ও ব্যক্তিগত স্মৃতি সংরক্ষণ করে তালিকার শুরু থেকে কাজ; চোখ/দৃষ্টিশক্তি (23–29) পরে। এই tracker পূর্ণ মানব মস্তিষ্ক, চেতনা অথবা superhuman capability অর্জনের ঘোষণা নয়। Software consistency, biological mechanism এবং empirical equivalence আলাদা acceptance স্তর।

## সর্বশেষ সংযোজন: manual test console — 2026-10-20

### Audio usability: unified file entry ও বাংলা summary — 2026-10-21

একই 📎 file chooser-এ document/image/text/audio routing, audio-তে `শুধু পরীক্ষা` default/reset, normal Bengali outcome ও duplicate/partial-coverage explanation, optional collapsed JSON এবং hidden optional OCR settings। Backend classifier/threshold/reference পরিবর্তন নয়। User-reported reload-এর পরে known song ও voice দুইটিই matched; অচেনা audio validation নয়। [ব্যবহার ও সীমা](audio-simple-flow-bn.md)। কোনো full human-equivalence row বন্ধ হয়নি।

যাচাই: targeted serial **116/116 PASS**, চারটি নতুন summary tests, typecheck/build PASS। Frontend-only promotion: bundle `index-nHgtpJEk.js`; backend runId `d7820eff-08a8-4c8e-af07-d7ca2dc1f4d1` অপরিবর্তিত, restart হয়নি। Previous dist/index protected backup `.local-runtime/backups/pre-audio-simple-ui-20261021-v1/` (data/SQLite backup নয়)। Entire production person registry hash unchanged; দুই audio reference labels voice/song নিশ্চিত। Page/asset HTTP 200, নতুন entry/summary served bundle-এ আছে। নতুন Android click flow user-verified নয়। [Machine-readable verification](../outputs/audio-simple-ui-verification-20261021.json)।

### Real PCM audio intake / personal reference — 2026-10-21

User-provided song/voice decoded locally; নিজস্ব acoustic descriptors, explicit person-scoped reference memory, optional auditory proxy checkpoint, authenticated bounded PCM API, MP3/WAV panel এবং content-free audio report যুক্ত। [বাস্তব ফল ও সমস্ত সীমা](local-audio-perception-bn.md)। Real temporal holdout **1 reference match / 3 uncertain**, মাত্র দুই source recording; general song recognition নয়। L06 আংশিক; lyrics/সাধারণ audio semantics/পূর্ণ biological coupling সম্পূর্ণ নয়। Lab references production person-এ inject হয়নি। কোনো full human-equivalence row বন্ধ হয়নি।

Final targeted suite **112/112 PASS**, নতুন 10 audio tests, actual browser decode/real temporal evaluation, authenticated isolated HTTP ও independent-process checkpoint verification; Phase1/Phase2 checks, typecheck/build PASS। New bundle `index-CG702n74.js`; final runId `d7820eff-08a8-4c8e-af07-d7ca2dc1f4d1`, started `2026-10-21T12:35:04.731Z`। Page/asset 200, anonymous audio POST 401। Protected backup `.local-runtime/backups/pre-audio-perception-20261021-v1/`-এ 18 JSON/JSONL + আগের dist; registry hash verified। Graceful new-code restart-এর পর সম্পূর্ণ production person registry ও document jobs unchanged (কোনো field বাদ নয়); original audio hashes unchanged। SQLite/source assets retained in original locations, আবার copy নয়। Main Android panel interaction user-verified নয়। [Machine-readable evidence](../outputs/audio-perception-verification-20261021.json)।

### Source-bound relation composition — 2026-10-21

Explicit nested question থেকে person-owned premises জুড়ে সর্বোচ্চ চার ধাপে conditional conclusion ও ordered source proof যুক্ত। Missing/contradictory/ambiguous premise-এ abstention, no derived-fact write-back, content-free reasoning diagnostics এবং restart-এর পর premises ব্যবহার। [Scope, phone examples ও limits](relation-composition-bn.md)। L11 আংশিক; general reasoning, সাধারণ ভাষা, আবেগ, গান ও biological causal bridge এখনও অসম্পূর্ণ। কোনো পূর্ণ human-equivalence row বন্ধ হয়নি।

Final targeted serial suite **102/102 PASS**, নতুন 12 tests ও 24 held-out synthetic pairs, authenticated isolated HTTP এবং fresh independent-process inference PASS; Phase1/Phase2 verification, typecheck/build PASS। Deployed bundle `index-BVRhkzhW.js`; final runId `c3e84a80-2ee1-406b-9a82-4e3d5ccf84bf`, started `2026-10-21T12:02:38.909Z`। Page/asset 200 ও anonymous private route 401। Graceful new-code restart-এর পরে সম্পূর্ণ production person registry ও document jobs backup-এর সঙ্গে unchanged; কোনো field বাদ নয়, production test fact inject হয়নি। Protected backup `.local-runtime/backups/pre-relation-composition-20261021-v1/`: 18 JSON/JSONL + আগের dist; SQLite/source assets original জায়গায় retained, পুনরায় copy নয়। Phone interaction user-verified নয়। [Machine-readable evidence](../outputs/relation-composition-verification-20261021.json)। ব্যবহারকারী real গান/কথার audio clip দিতে সম্মত; clip এখনো আসেনি।

### Confirmed-experience role weights — 2026-10-21

Person-scoped numeric SGD weights, explicit token-role review/confirmation, bounded old-example/seed replay, loss/retention gate, atomic validated import এবং private persisted feedback route যুক্ত। Frontend-এ পর্যালোচনা ও copyable metrics আছে; Mobile DevTools share report-এ content-free `language-feedback` event থাকে। [পূর্ণ সীমা, ব্যবহার ও পাঁচটি খোলা ক্ষেত্র](experience-role-learning-bn.md)। L09 কেবল supervised role adaptation-এ আংশিক এগিয়েছে; সাধারণ chat থেকে autonomous language representation learning নয়। Emotion/song/general reasoning/বাকি biological coupling এবং full human-equivalence rows খোলা। নিচের আগের milestone-এর immutable-weight বর্ণনা historical snapshot।

Final যাচাই: targeted serial suite **90/90 PASS**, Phase1 language ও Phase2 distributed-memory verification PASS, typecheck/build PASS। নতুন bundle `index-DfrPPuWc.js`, final runId `8df46e10-1f66-451a-a5b9-ecfda63744a4`। Graceful new-code save/restart-এর পরে সম্পূর্ণ production person registry backup-এর সঙ্গে deep-equal (কোনো field বাদ নয়), document jobs unchanged। 18 JSON/JSONL + আগের dist protected backup `.local-runtime/backups/pre-experience-roles-20261021-v1/`; SQLite/source assets original জায়গায় retained, আবার copy নয়। Page/asset HTTP 200, anonymous read/write feedback routes 401। Phone interaction এখনও user-verified নয়। [Machine-readable verification](../outputs/experience-role-verification-20261021.json)।

### Open relation increment — 2026-10-21

Fixed তিনটি relation family-র বাইরে নতুন predicate ধারণের জন্য 168 synthetic example/32 epoch-এ locally SGD-trained slot model যুক্ত। Existing three-family keys ও memory IDs বজায় রেখে `open:<predicate>` facts, personal self-report classification, source/encoder provenance এবং old-state import compatibility। [Model card, grammar, সীমা ও পরীক্ষা](open-relation-model-card-bn.md)। এটি L08-এর আংশিক অগ্রগতি; online encoder-weight learning, arbitrary language, emotion/music, reasoning ও biological causal equivalence complete নয়।

যাচাই: final serial suite **82/82 PASS**, Phase1 language ও Phase2 distributed-memory verification PASS; type-check এবং isolated production build PASS। New predicate/entity 24 held-out synthetic pairs, actual HTTP, independent-process new-relation recovery ও account isolation, old numeric/privacy/membrane/persistence regressions অন্তর্ভুক্ত। Earlier fixed-ontology national-bird negative fixture এখন dedicated positive case; negation/question/quote controls retained। Existing build warnings অপরিবর্তিত।

Deployed bundle `index-C_v9yKw-.js`; final runId `4f2b169e-59df-4b2f-adde-ea478bd0e3dd`, started `2026-10-21T08:14:36.878Z`। Graceful new-code save/restart-এর পরে সম্পূর্ণ production person registry backup-এর সঙ্গে deep-equal (কোনো field বাদ নয়); document jobs unchanged। Protected backup workspace `.local-runtime/backups/pre-open-relations-20261021-v1/`: 18 JSON/JSONL + আগের dist; registry hash verified। SQLite/source assets original জায়গায় অক্ষত, এই backup-এ আবার copy হয়নি। Private page/new bundle HTTP 200, anonymous inquiries 401। Production account-এ test fact inject হয়নি; নতুন phone interaction user-verified নয়।

### Discourse foundation increment — 2026-10-21

[বিস্তারিত scope/সীমা/manual test](discourse-foundation-bn.md): multi-clause supported relation learning, original source spans, explicit partial-understanding reporting, unambiguous bounded question coreference, selective claim-policy controls, legacy identity fallback guard এবং backward-compatible per-person context checkpoint। 45-gap audit-এর L02/L03/L04/L07 আংশিক এগিয়েছে; কোনো পূর্ণ row complete নয়। Learned relation families তিনটিই, online weight learning/emotion/general comprehension এবং biological acceptance খোলা।

Verification: final serial suite **71/71 PASS**, পৃথক Phase1 language ও Phase2 distributed-memory verification PASS; type-check ও isolated build PASS। একটি নতুন Bengali genitive regression প্রথমে ব্যর্থ হয়েছিল; suffix duplication ঠিক করে একই assertion PASS, test দুর্বল করা হয়নি। Existing configLoader/__dirname, browser fs/path externalization এবং large-chunk warnings রয়ে গেছে।

Deployment: bundle `index-DR9TSDYY.js`; final runId `193c9377-4004-4504-a016-1e6218a403bf`, started `2026-10-21T07:43:45.710Z`। Graceful new-code save/restart-এর পরে **সম্পূর্ণ person registry deep-equal**, কোনো field বাদ না দিয়ে backup comparison; document jobs unchanged। Protected backup workspace `.local-runtime/backups/pre-discourse-foundation-20261021-v1/`: 18 JSON/JSONL + আগের dist, registry SHA256 matches; SQLite/source assets original জায়গায় অক্ষত, এই backup-এ আবার copy নয়। Private page ও নতুন bundle HTTP 200, anonymous inquiry 401। Production account-এ test fact inject হয়নি। নতুন phone interaction user-verified নয়।

### প্রশ্ন–উত্তর প্রসঙ্গ ও পরিচয় repair — 2026-10-21

ব্যবহারকারীর live transcript-এ পাওয়া source reply binding ও malformed identity-এর জন্য explicit inquiry reply target, bounded durable unverified source answers, ambiguous name gate, adjacent confirmation/cancellation এবং preserved identity history যুক্ত। [Scope, সীমা ও ফোনের পরীক্ষা](dialogue-context-recovery-bn.md)। এটি bounded software repair; general language/human-equivalence acceptance এবং audit-এর অন্যান্য খোলা কাজ complete নয়। নতুন source এখনও যাচাইকৃত সত্য নয়।

যাচাই: final serial suite 58/58 PASS (নতুন context tests, isolated authenticated HTTP, fresh-process source/history/membrane recovery, prior language/persistence/supervisor/privacy regressions); type-check ও isolated production build PASS। প্রথম concurrent run-এ isolated HTTP readiness timeout হয়েছিল; পৃথক rerun এবং final serial run দুটোই PASS, readiness assertion দুর্বল করা হয়নি। পূর্বের fs/path externalization, config-loader ও chunk-size warnings রয়ে গেছে।

Deployed bundle `index-zyy5l1Lw.js`; final runId `c7bcb8e2-2e69-4833-81d5-5fbd95727c31`, started `2026-10-21T04:22:12.513Z`। Graceful new-code save/restart-এর পরে legacy person fields (নতুন optional identityDialogue বাদে সম্পূর্ণ registry) backup-এর সঙ্গে deep-equal; document jobs অপরিবর্তিত; 1 person। Protected backup `.local-runtime/backups/pre-dialogue-context-20261021-v1/`: 18 JSON/JSONL + আগের dist; registry SHA256 matches। SQLite ও original document assets original জায়গায় অক্ষত, এই backup-এ পুনরায় copy হয়নি। Private page ও bundle HTTP 200, anonymous inquiry API 401। নতুন phone interaction এখনও user-verified নয়।

### প্রথম locally trained relation + inquiry milestone — deployed

2026-10-20: SGD-trained token-role/speech-act/relation model (1,447 synthetic examples, 28 epochs) → তিন seeded relation family-তে natural statement থেকে source-bound claim এবং alternate-form retrieval। Country/answer facts hardcoded নয়; general language understanding/biological brain equivalence নয়। User input model weights online retrain করে না—claim memory বাড়ায়। Conflict/unknown/quoted-negative controls, per-person durable state ও idle inquiry → authenticated UI delivery যুক্ত হয়েছে। [সম্পূর্ণ model card, সীমা ও manual test](local-relation-model-card-bn.md)।

54 unique automated tests PASS; real isolated HTTP test-এ অন্য chat ছাড়াই idle প্রশ্ন ready, fresh process-এ claim recall/account isolation PASS; typecheck/build PASS। RunId `3cdc4380-5fae-42a2-8d16-56770f2ace1b`, startup `2026-10-20T13:07:49.462Z`, bundle `index-D665cI8N.js`। Backup `.local-runtime/backups/pre-semantic-20261020-190625/` (18 JSON/JSONL+old dist); পুরোনো memory/rules/document/membrane fields unchanged বাদে নতুন optional semantic field। Phone test বাকি। Broader semantic learning, online representation updates, true source verification, reasoning ও biological/restart audit rows এখনও open।

### কথোপকথনের regression সংশোধন — deployed

2026-10-20: ব্যবহারকারীর 5-turn transcript থেকে generic comprehension claim ও unrelated OCR quote শনাক্ত। এখন unknown fallback abstains; zero/weak lexical-match document selection বন্ধ; Banglish/বাংলা/English explicit conversational rule instruction → account-local persistent literal response rule, bounded source/revision history; restart/fresh-process rule recall tested। অস্পষ্ট “আমি…” / “i am…” বাক্য identity assignment নয়। Social/repair/rule answers document recall দিয়ে override হয় না। Diagnostics-এ learned-rule/clarification response path এবং pipeline success ≠ semantic correctness scope আছে। [ব্যবহার ও সীমা](conversation-recovery-bn.md)।

Final verification: 36 conversation/archive/cognitive/persistence/privacy/HTTP + 31 metabolism/membrane/UI = **67/67 automated test entries PASS**; archive script-এর 8 groups PASS; phase1 language verification PASS; registry fail-closed GREEN; type-check এবং production build PASS। Initial fixture-এ recall test-এর নিজস্ব অতিরিক্ত turn save করে expected clock বদলেছিল—assertion দুর্বল না করে save/query order ঠিক করা হয়েছে। Parallel HTTP startup readiness timeout-এর পরে serial final suites PASS; সময়সীমা বাড়ানো/skip করা হয়নি।

Typecheck configuration থেকে generated outputs/dist/data এবং static public assets বাদ, source TS/tests included। Stop-Local.ps1-এ child-exit বনাম final controller status publication race-এ false failure ঠিক; নতুন code-এ clean stop verified। Source/frame behaviour সীমিত deterministic rule/lexical retrieval, general language understanding নয়।

Live runId `cfaee581-3274-4faa-8d92-06d3b9a43575`, startup `2026-10-20T12:27:17.238Z`, bundle `index-11iUmKYA.js`। Graceful save/restart-এর পরে আগের memory/document/membrane fields deep-equal backup (শুধু নতুন empty conversationRules state বাদ দিয়ে comparison); document jobs unchanged। Backup workspace `.local-runtime/backups/pre-conversation-20261020-182615/`: 18 JSON/JSONL + previous dist, registry SHA256 matches; SQLite/original assets original স্থানে অক্ষত, নতুন backup-এ পুনরায় copy নয়। Private page/asset HTTP 200, anonymous diagnostics 401। User account-এ test rule inject হয়নি; আগের ব্যর্থ instruction নতুন করে শেখাতে হবে। Phone interactive verification বাকি।

### পরবর্তী membrane/astrocyte recovery milestone — deployed

2026-10-20: registry v7 এখন cortical membrane voltage/time/current, intracellular/extracellular ions, calcium/store/second-messenger substrate, HH/Ca-Cl gates, GPCR/Gq/PLC/IP3R/PKC/phosphatase state, override flags ও last-step results-এর সঙ্গে mitochondrial energy/fuel রাখে। Astrocyte K-buffer/glutamate/glutamine/carbon pools/counters-ও checkpoint-এ থাকে। প্রতিটি owner-এর detached typed schema/config validation; circuit-এর সব owner আগে validate, তারপর commit; duplicate person/neuron ownership ও conflicting ATP owners প্রত্যাখ্যান। এটি axon/arbor/synapses, অন্য glia, region/body state অথবা whole-brain clock-এর checkpoint নয়।

চ্যাটের ATP badge এখন available person-model diagnostic snapshot থেকে চার decimal-এ আসে; rule/template-এর legacy ATP=100 fallback বাদ। Snapshot না থাকলে unavailable, mood/dopamine response-model label হিসেবে দেখানো হয়। Browser workbench আলাদা আগের মতো।

Verification: 17 checkpoint tests + 88 cellular/calcium/metabolic/axon/cognitive/persistence/privacy/HTTP regression + 7 chat/UI rendering = **112/112 PASS**। Fresh independent process-এ full membrane checkpoint equality এবং পরবর্তী 12 membrane step exact matching; active signalling-এ 100-step continuous-vs-restored equality। Registry fail-closed verification GREEN, type-check ও isolated production build PASS। Existing fs/path externalization, config-loader এবং large-chunk build warnings রয়ে গেছে।

Live deployment: runId `92813328-d840-445e-a6b1-212bc17602fe`, started `2026-10-20T11:59:15.055Z`, bundle `index-DOqW0j-P.js`। Graceful v6→v7 save/restart successful; 1 person/6 membrane owners; legacy person memory/document/cellular/cognitive fields deep-equal backup; পূর্বের mitochondrial energy/fuel checkpoint unchanged, document-job records unchanged। আগের v6-তে ion/gates/glia state ছিল না—প্রথম migration সেই historical state উদ্ধার করেনি; নতুন save থেকে এই owner state রাখা হচ্ছে।

Backup: workspace `.local-runtime/backups/pre-membrane-20261020-175845/`-এ 18 top-level JSON/JSONL ও previous dist, registry SHA256 matches। SQLite ও original artifacts অক্ষত original জায়গায়, নতুন backup-এ আবার copy হয়নি। Private URL ও asset HTTP 200, anonymous person diagnostics 401। ফোনে নতুন bundle-এর live interaction এখনো যাচাই হয়নি। বাকি 53-row acceptance items খোলা; পূর্ণ মানবমস্তিষ্ক/সকল ঘাটতি complete নয়।

পরবর্তী metabolic-owner milestone deployed: substrate ATP ledger + mitochondria fuel/counters + cortical neurons person registry v6-এ save/restore। 52/52 focused/regression PASS; type-check PASS; production graceful v5→v6 migration/restart-এ আগের person memory/document fields unchanged। বিস্তারিত scope/backup/verification [তিন-ধারার plan](remaining-work-three-tracks-bn.md)-এ। এটি whole-brain runtime recovery নয়; clock, ion/gates, glia/synapse/body state এখনও বাকি। নিচের leaf-only/source-only note পূর্ববর্তী increment-এর ঐতিহাসিক ফল।

পরবর্তী কাজের [তিন-ধারার acceptance plan](remaining-work-three-tracks-bn.md) যোগ হয়েছে। প্রথম leaf-owner increment: respiration fuel/counter checkpoint validation এবং deterministic continuation-এর 5 নতুন test PASS; metabolic/persistence regression-সহ 27/27 PASS। এটি source-only; full person/physiology restore এখনও অসম্পূর্ণ, production-এ deploy হয়নি। ব্যবহারকারীর restart পরীক্ষায় “পরীক্ষার ফুল” একই source/revision-সহ ফিরেছে; এটি নির্দিষ্ট memory record recovery, পূর্ণ physiological continuity নয়।

Mobile DevTools-এ share-safe structured report চালু: chat request ID/HTTP/duration, response path, person-memory save result, cognitive stage status/duration এবং latest person model snapshot। Browser workbench voltage/time-constant আলাদা labelled snapshot; raw chat/reply/PDF/identity/credentials/legacy console text report-এ নেই। Server chat request log-এ শুধু generated ID/status/duration থাকে।

নতুন scan নিজের backend contract, login ও person-scoped read-only `/api/brain/test-diagnostics` ব্যবহার করে; পুরোনো Cloudflare/Kosh endpoints নয়। Clipboard-এর সঙ্গে JSON download ও manually selectable report box আছে। সর্বশেষ 100 test event, dropped count ও page-lifetime boundary দেখানো হয়। [ফোন থেকে পরীক্ষার নির্দেশনা](manual-test-report-bn.md)।

26 focused tests PASS (allowlist/privacy/buffer, read-only snapshot, UI render, isolated authenticated HTTP এবং cognitive/persistence/supervisor regressions), type-check/build PASS। Production restart সফল; নতুন runId `2dd4b443-25c9-4d44-98c0-e74a9ece6ff1`, started `2026-10-20T11:02:45.723Z`, served bundle `index-DBi9-Sh6.js`। Local এবং Tailscale HTTP 200; anonymous snapshot endpoint 401। Document records restart-এর আগে-পরে identical। Phone clipboard/download ব্যবহারকারীকে live test করতে হবে; UI interaction প্রত্যক্ষভাবে পরীক্ষা হয়েছে দাবি করা হয়নি।

এই deployment-এর আগে `.local-runtime/backups/pre-manual-diagnostics-20261020/`-এ 18 JSON/JSONL file ও previous dist রাখা হয়েছে; person registry hash মিলেছে। SQLite ও original document assets অক্ষত জায়গায় আছে; বড় আগের full top-level state backup আগের মতো রাখা হয়েছে। নতুন ছোট backup-এ SQLite আবার copy করা হয়নি।

## পূর্ববর্তী metabolic deployment — 2026-10-20

তৃতীয় milestone-এর molecule-accounted metabolic coupling এখন laptop server ও নতুন frontend bundle-এ deployed। নতুন runtime runId `f0dcd4da-f64c-410d-9e33-550dd768c80f`, startup `2026-10-20T09:34:15.790Z`। Localhost এবং private Tailscale hostname-এ HTTP 200, `index-4GmfDYTA.js` bundle মিলেছে। Anonymous `/api/brain/state` এখনও HTTP 401; founder credentials/account reset হয়নি। ফোন থেকে interactive chat এই deployment-এ আলাদাভাবে পরীক্ষা হয়নি।

- Final focused regression: **100/100 PASS**, 0 failed/skipped। এর মধ্যে নতুন metabolic tests 16টি। Legacy cellular checks 46/46 PASS; Phase 67–69, Phase 4 body ও Phase 5 behavioral-model tests PASS। Type-check ও isolated build PASS।
- Graceful shutdown-এর পরে `.local-runtime/backups/pre-metabolic-20261020-validated/`-এ 20টি top-level persistent state file (11,769,509,150 bytes) ও পুরোনো `dist` রাখা হয়েছে। SQLite source/copy SHA-256 মিলেছে। এটি state backup; বড় original PDF/image artifact directories copy হয়নি, original জায়গায় অক্ষত আছে। কোনো backup বা original মুছিনি।
- Restart-এর পরে person document records backup-এর সঙ্গে identical; 1 person, 78 document parts। Completed PDF job এখনও `persisted=true`। নতুন log-এ checked heartbeat/recovery/uncaught error-pattern matches 0। এটি bounded startup check, অনির্দিষ্ট ভবিষ্যৎ uptime guarantee নয়।
- পুরোনো milestone-গুলোর “deploy হয়নি / PDF চলছে” বক্তব্য সেই সময়ের পর্যবেক্ষণ; উপরের live result এখনকার অবস্থা। PDF শেষ হলেও all-pages-accepted নয়; পুরোনো completed PDF-এর trace retroactively পুনর্লিখন হয়নি।
- পূর্ণ ছয়টি ক্ষেত্র/মানব সমতা এখনও complete নয়; আগের ঘাটতির table-এ খোলা acceptance items বজায় আছে।

## প্রথম milestone: cellular foundations — implementation হয়েছে

- HH channel speed=0-তে NaN হওয়ার bug ঠিক; dt=0-তেও কোনো পরিবর্তন নয়। Invalid update-এ gate আংশিক বদলায় না। -40/-55 mV-তে rate singularity-র continuous limit ব্যবহার।
- Nernst/GHK-তে finite/positive input guard, supported GHK valence এবং extreme concentration/permeability-তে overflow-resistant logarithmic হিসাব।
- Cellular geometry, temperature ও initial chemistry validation। Invalid ion/current/charge input-এ state নষ্ট না করা।
- নতুন `CellularSubstrate.transportIons`: compartment volume অনুযায়ী ion amount সংরক্ষণ; বহু আয়ন ও ATP cost একসঙ্গে validate করে commit। ব্যর্থ হলে কোনো ion/ATP পরিবর্তন নয়। `applyIonFlux` পুরোনো low-level open-compartment exchange; সেটিকে conserved closed transport বলা হয়নি।
- Na/K pump এই atomic path ব্যবহার করে। 3 Na export / 2 K import / 1 ATP per cycle-এর completed turnover থেকে net outward charge/current প্রকাশ করে। ATP unit এখনও configurable normalized ledger, ATP molarity নয়।
- Membrane-এ completed pump charge একবারই voltage-এ যুক্ত: `deltaV_mV = -Q_pC / C_nF`। এটি সর্বোচ্চ 0.02 ms substep-এর operator splitting; fully coupled biochemical/electrical solver নয়। `getLastPumpResult` শেষ substep-এর ফল, পুরো বহু-substep call-এর যোগফল নয়।
- Pump voltage-gated channels থেকে স্বাধীনভাবে enable/disable করা যায়। Pure-RC testbench-এ pump বন্ধ; RC analytic reference-এর tolerance অপরিবর্তিত।
- কোনো নতুন service, cloud API, dependency বা trained model যোগ করা হয়নি।

## যাচাই ও deployment boundary

- `npm run test:cellular-foundation`: 18 tests PASS। Independent equation checks, time/speed equivalence, ion/ATP limits, negative controls, volume conservation এবং voltage sign পরীক্ষা করা হয়েছে।
- Focused regression: energy, geometry, axon, core diagnostic truth ও cortical cable suites — 38 tests PASS; নতুন 18 tests-সহ final combined run **56/56 PASS**, 0 failed/skipped।
- Legacy `verifyCellularSubstrate()`: 46/46 checks PASS। এগুলোও software/model tests, human validation নয়।
- `npm run lint`: PASS।
- Isolated Vite build: `node ./node_modules/vite/bin/vite.js build --outDir outputs/cellular-foundation-build-20261019` PASS। Live `dist` replace হয়নি। Existing browser fs/path externalization, chunk-size ও config warnings আছে।
- Windows npm argument forwarding-এ প্রথম isolated build attempt `--outDir` হারিয়ে directory-কে entry ধরেছিল; সরাসরি Vite CLI দিয়ে পুনরায় সফল। এটি app compilation failure ছিল না।
- চলতি 624-page PDF-এর process, checkpoint ও person memory না বদলাতে server restart/deploy করা হয়নি। বর্তমানে চালু server এবং আগে থেকে খোলা browser পুরোনো loaded code চালায়। নতুন server process/frontend deployment-এর আগে active job safe completion নিশ্চিত করতে হবে।
- Full 40-check laptop suite এই milestone-এ চালানো হয়নি; আগের report-কে নতুন validation বলা যাবে না।

## তালিকা অনুযায়ী অবশিষ্ট কাজ

### তৃতীয় milestone: vascular/body → fuel → ATP coupling (2026-10-20)

- নতুন `CellularRespiration.ts`: bounded O2, glucose ও lactate molecule pools; delivered/consumed fuel, CO2 ও ATP counters। Selected reduced pathways: glucose oxidation (6 O2, 30 ATP), fermentation (2 lactate, 2 ATP), lactate oxidation (3 O2, 14 ATP)। এর ফলে glycolysis + দুই lactate oxidation-এর নির্বাচিত মোট yield-ও 30। এগুলো configurable model scale-এর fixed yield assumptions, full TCA/ETC/redox/proton network নয়।
- `Mitochondria.advanceMetabolism` শুধু available fuel/oxygen, oxidative capacity, production rate ও authoritative ATP headroom অনুযায়ী credit করে। Pool depletion-এ oxidative উৎপাদন থামে; glucose থাকলে সীমিত anaerobic glycolysis থাকতে পারে। `regenerateEnergy` compatibility method এখন explicitly perfused-supply fixture ব্যবহার করে; fuel-free regeneration নয়। `setAtpLevel` পরীক্ষামূলক intervention, natural ATP source নয়।
- `Astrocyte` সরাসরি `setAtpLevel` করে না। Explicit glucose uptake → bounded lactate production → neuron fuel transfer। Source/recipient carbon conservation ও transfer capacity আছে; low-ATP recipients সমান fuel allowance পায়। Glial নিজস্ব ATP/redox/hormone chemistry এখনও পূর্ণ নয়।
- Base circuit-এর প্রতি <=0.1 ms interval-এ actual metabolism চলে। `neuronMetabolism` molecule-accounted state দেয়; `neuronAtpLevels` একই ledger থেকে metabolism-এর পর refresh হয়।
- Vascular controller-এর flow এবং arterial O2/glucose availability বাস্তবে cortical fuel uptake সীমিত করে। Vascular response এক controller-frame পিছিয়ে আসে; current arterial deprivation তৎক্ষণাৎ delivery-তে প্রভাব ফেলে। `oxygenGlucose.*Delivery` override ইতিমধ্যে delivered fraction—দ্বিতীয়বার flow দিয়ে গুণ হয় না।
- `OrganicBrain` body-এর oxygen saturation/glucose → cortical vascular inputs সংযুক্ত; explicit experimental override বজায়। Food/fluid input-এর ভুল positional slot (F09) দুই পুরোনো body/behavior test-এ ঠিক। নতুন test-এ food → body glucose/hydration → next-frame cortical fuel delivery যাচাই।
- `NeurovascularUnit`-এ বড় dt-তে diameter overshoot সরানো; পুরোনো 0.1-ms 5% settling রেখে stable exponential response। Regulatory vascular/O2 score engines-এ dt=0 no-op ও invalid-time rejection। `OxygenGlucoseDynamicsEngine` পুরোনো normalized indicator model, authoritative molecule/ATP pool নয়।
- 16 নতুন metabolic tests PASS; foundation/calcium/axon/energy/cognitive/persistence/supervisor-সহ **100/100 focused tests PASS**। Phase 67–69, Phase 4 body ও Phase 5 behavioral model verification PASS। Behavioral test-এর নাম human-like হলেও এটি human equivalence-এর প্রমাণ নয়। Type-check ও isolated production build-ও যাচাই করা হচ্ছে/হয়েছে; deployment result নিচে আলাদাভাবে নথিভুক্ত করতে হবে।
- PDF job এখন `completed`, `persisted=true`: 624 page-evidence records, 78 bounded document parts, 191 selected facts। `allPagesHaveAcceptedText=false`; তাই সব পৃষ্ঠা নির্ভুলভাবে পড়া বা পুরো বই বোঝা দাবি করা যাবে না। এই পুরোনো worker-এ নতুন v2 cellular-trace fix retroactively লাগেনি।
- এখনও খোলা: full RBC/hemoglobin/capillary mass transport, physical human-cell calibration, glycolytic intermediates/TCA/ETC, full-body conserved substrates, সমস্ত per-person dynamic state-এর durable resume, regional delays এবং general semantic/reasoning validation। নতুন fuel pools-কে full restart-recovered state বলা হয়নি। কোনো cloud AI service/dependency যোগ করা হয়নি।

### দ্বিতীয় milestone: calcium/signalling, observation ও document trace continuity

2026-10-19, PDF চলাকালীন isolated source/test work:

- Forward NCX-এর rate ও availability এখন extracellular Na থেকে; 3 Na in / 1 Ca out। PMCA ও NCX combined ion transfer + PMCA ATP debit atomic। `previewStep` state না বদলে completed transport হিসাব করে; ATP না থাকলে PMCA current-ও শূন্য।
- PMCA/NCX-এর actual completed transport থেকে charge membrane-এ একবার operator-split হয়; পুরোনো estimated-demand current আর RK4-তে দ্বিগুণ বা phantom current তৈরি করে না। Pure-RC fixture-এ দুটো plasma-membrane transporter-ই বন্ধ।
- SERCA cytosol→ER calcium transfer ও ATP debit একই validation boundary-তে। Free/bound/ER/extracellular calcium conservation পরীক্ষা আছে। এটি পূর্ণ compartment chemistry বা PMCA proton-countertransport নয়; NCX reverse mode এখনও নেই।
- SERCA, Gq, PLC, PKC ও IP3R-এ stable Hill occupancy; extreme valid signals-এ `Infinity/Infinity` নয়। GPCR fixed-ligand binding-এর analytic exponential solution ব্যবহার করে, clipped Euler নয়; subdivision ও ligand-removal tests আছে। এটি সব receptor family বা biochemical pathway সম্পূর্ণ করে না।
- F06: cortical `getState()` এখন pure detached snapshot; repeated read, snapshot editing ও dt=0 state বদলায় না।
- F02: বড় document worker প্রতিটি part-এর export করা cellular learning state পরের part-এ import করে; শেষে নতুন final state ফেরায়, incoming seed নয়। Versioned `learning-v2-N.json`-এ document/report/cellular একসঙ্গে checksum; cache key-তে incoming cellular-state hash। পুরোনো `learning-N.json` অপরিবর্তিত থাকে।
- নতুন text-only worker test-এ multi-part concept retention, cached restart, unchanged checkpoint mtimes, changed-seed rejection, corruption rejection ও legacy-cache preservation পরীক্ষা হয়েছে। এখানে OCR চালানো হয়নি। Existing large-PDF regression-এর expected checkpoint path v2 করা হয়েছে, কিন্তু ওই >160 MiB OCR test এই milestone-এ পুনরায় চালানো হয়নি।
- Document fix-এর সীমা: bounded concept/hippocampal learning state continuity, পুরো electrical brain snapshot নয়। Concurrent user-memory mutation বনাম দীর্ঘ worker result merge-এর পূর্ণ conflict-resolution audit বাকি।
- চলতি PDF পুরোনো loaded worker-এ আছে; তার learning checkpoint বা state rewrite করা হয়নি। নতুন source fix ওই job-এ retroactively লাগেনি। নতুন worker process updated source পেতে পারে; server/frontend-এর পূর্ণ deployment হয়নি।

সেই milestone-এর যাচাই: 84 focused tests PASS (calcium/signalling-এর 16, আগের foundation/cable/energy ও cognitive/persistence/supervisor regression-সহ); পৃথক document trace worker test PASS; legacy cellular 46 checks PASS। এটি human-equivalence validation নয়।

Final type-check (`npm run lint`) PASS। Isolated frontend build (`outputs/calcium-signalling-build-20261019`) PASS; আগের build warnings অপরিবর্তিত। Server restart হয়নি। শেষ read-only job check: `running`, 478/624 pages, `persisted=false`; এটি তখনকার অগ্রগতি, successful final commit-এর প্রমাণ নয়। পরের প্রধান implementation scope: conserved metabolic substrate/ATP chain ও বাস্তব glial/vascular coupling; বর্তমান normalized energy-support models-কে পূর্ণ chemical mechanism বলা হয়নি।

`শুরু হয়েছে` মানে উপরের নির্দিষ্ট engineering milestone হয়েছে; সংশ্লিষ্ট মানব প্রক্রিয়ার সব ঘাটতি পূরণ নয়। `বাকি` মানে existing implementation বাতিল নয়—তার ঘাটতি পূরণ ও validation বাকি। প্রতিটি ধাপে causal intervention, negative control, units/conservation এবং save/reload compatibility দরকার।

| Audit row | অংশ | অবস্থা ও পরের acceptance |
|---|---|---|
| 1 | Membrane, ions, Nernst/GHK | শুরু হয়েছে; human neuron-specific geometry ও empirical calibration বাকি |
| 2 | Voltage-gated Na/K, action potential | শুরু হয়েছে; subtype/temperature-specific kinetics ও independent waveform calibration বাকি |
| 3 | Na/K ATPase | শুরু হয়েছে; electrogenic coupling হয়েছে; human turnover calibration ও physical ATP scale বাকি |
| 4 | Ca/Cl, PMCA/NCX/SERCA, ER/buffer | শুরু হয়েছে; atomic exchange/ATP, forward NCX Na supply ও actual electrical charge ঠিক; reverse transport, proton coupling ও empirical calibration বাকি |
| 5 | GPCR/Gq/PLC/IP3/DAG/PKC | শুরু হয়েছে; stable binding/GPCR integration ও selected reaction balance tests; পূর্ণ reaction network/rate calibration বাকি |
| 6 | Dendrite/bAP/calcium spike | বাকি; morphology, reciprocal charge ও convergent solver |
| 7 | Axon/myelin | বাকি; বর্তমান measured propagation gates বজায় রেখে anatomical calibration |
| 8 | Vesicle docking/priming/release | বাকি; vesicle/transmitter conservation ও actual terminal signal coupling |
| 9 | AMPA/NMDA/GABA/plasticity | বাকি; receptor kinetics ও independent LTP/LTD protocols |
| 10 | Neuron subtypes | বাকি; declarative subtype profiles বনাম measured response |
| 11 | Astrocyte/K/lactate | Bounded glucose→lactate fuel transfer ও fair sharing হয়েছে; direct free ATP সরানো; পূর্ণ glial physiology/calibration বাকি |
| 12 | Oligodendrocyte/microglia | বাকি; causal myelin/pruning dynamics |
| 13 | Gene/mRNA/protein/epigenetics | বাকি; explicit reaction network ও limits |
| 14 | Vascular flow/NO | Flow→actual fuel uptake সংযুক্ত, stable diameter response; পূর্ণ pressure-flow tree/transport balance বাকি |
| 15 | RBC/hemoglobin/gases | বাকি; binding ও measurable gas transport |
| 16 | O2/glucose delivery/consumption | Molecule-accounted cellular pools ও deprivation/reserve/recovery controls হয়েছে; পূর্ণ blood/tissue transport বাকি |
| 17 | Mitochondria/ATP | Selected glucose/lactate pathways→shared ATP ledger সংযুক্ত; পূর্ণ TCA/ETC/redox/proton synthesis/calibration বাকি |
| 18 | Heart/lungs/CO2 | বাকি; circulation/gas-exchange mechanics ও units |
| 19 | Kidney/liver/pancreas/gut | বাকি; nutrient/fluid balance ও actual input wiring |
| 20 | Hormones/temperature/hydration | বাকি; physical timescale/endocrine coupling |
| 21 | Blood-brain barrier | বাকি; transporter/tissue exchange |
| 22 | CSF/glymphatic clearance | বাকি; fluid conservation ও sleep-dependent clearance |
| 23–29 | Eye optics, retina, visual cortex, recognition | ব্যবহারকারীর নির্দেশে পরে; এই milestone-এ পরিবর্তন নেই |
| 30 | Hearing | বাকি; actual waveform → cochlea/brainstem/cortex, constant demo input নয় |
| 31 | Touch/temperature/proprioception/pain | বাকি; measured/configured afferent path |
| 32 | Smell/taste/balance | বাকি; receptor/transduction/afferent path |
| 33 | Motor/spinal/NMJ/muscle | বাকি; closed-loop dynamics ও feedback |
| 34 | Speech/language motor control | বাকি; learned/controlled sequence production |
| 35 | Cortical layers/columns | F06 pure snapshot getter ঠিক ও tested; বিস্তারিত anatomy/circuit validation বাকি |
| 36 | Regional connectome/hemispheres | বাকি; actual delay queues, explicit connectivity ও conservation |
| 37 | Thalamus/brainstem | বাকি; real afferent gating ও feedback |
| 38 | Basal ganglia/cerebellum | বাকি; causal action selection/adaptation |
| 39 | Amygdala/neuromodulation | বাকি; calibrated mechanism; scores-কে অনুভূতির প্রমাণ না বলা |
| 40 | Sleep/circadian/oscillations | বাকি; একক clock mapping, real-time বনাম accelerated mode |
| 41 | Development/pruning/aging | বাকি; constrained remodelling ও longitudinal tests |
| 42 | Hippocampus EC/DG/CA3/CA1 | বাকি; capacity/interference/generalization ও trace continuity |
| 43 | Working/episodic/autobiographical memory | বাকি; persistent provenance ও person isolation বজায় রেখে integration |
| 44 | Semantics/multilingual understanding | বাকি; held-out comprehension; regex/template recall থেকে পার্থক্য |
| 45 | Document learning | F02 bounded trace chaining/checkpoint/final output ঠিক ও text-worker tested; live parent commit/concurrency এবং large-PDF regression বাকি |
| 46 | Replay/consolidation/correction | বাকি; non-destructive durable archive ও correction lineage |
| 47 | Reasoning/planning/metacognition | বাকি; held-out tasks, uncertainty ও safe bounded actions |
| 48 | Self/social/agency | বাকি; causal state/capability tests; consciousness দাবি নয় |
| 49 | Local durable memory | বাকি; existing JSON/JSONL/SQLite সংরক্ষণ, fault injection ও integrity checks |
| 50 | Whole-brain restart continuity | বাকি; versioned state ownership/schema ও deterministic resume |
| 51 | Frontend/backend consistency | বাকি; একই authoritative person state; measured/estimated/demo labels; misleading claims সরানো |
| 52 | Autonomous runtime/safety | বাকি; resource budgets, checkpoints, pause/recovery ও explicit permissions |
| 53 | Human equivalence/superhuman performance | অপ্রতিষ্ঠিত; independently calibrated biology ও held-out ability evidence ছাড়া complete বলা যাবে না |

## বৈজ্ঞানিক reference ও সীমা

Electrogenic pump current-এর experimental precedent: [Gadsby 1980, PNAS](https://pubmed.ncbi.nlm.nih.gov/6254009/) এবং [Gadsby/Kimura/Noma 1985](https://pubmed.ncbi.nlm.nih.gov/2581143/)। এগুলো cardiac-cell experiments; বর্তমান model-কে human-neuron calibrated দাবি করার ভিত্তি নয়। এখানে 3:2 stoichiometry থেকে এক net positive charge/cycle-এর হিসাব করা হয়েছে।

Forward NCX-এর extracellular Na requirement ও 3:1 exchange-এর experimental source: [Sokolow et al., NCX3 knockout study](https://pmc.ncbi.nlm.nih.gov/articles/PMC310749/) এবং [NCX_Mj controlled transport experiments](https://pmc.ncbi.nlm.nih.gov/articles/PMC5749117/)। এগুলো বর্তমান reduced model-এর human-brain validation নয়।

Metabolic deprivation/recovery-এর experimental basis: [NMR in primary neurons/astrocytes under hypoxia/ischemia/hypoglycemia](https://pubmed.ncbi.nlm.nih.gov/11252029/), [hippocampal-slice glucose/O2 metabolism experiments](https://pmc.ncbi.nlm.nih.gov/articles/PMC3948126/)। Lactate shuttle-এর একটিমাত্র বাধ্যতামূলক মানব পথ প্রতিষ্ঠিত ধরে নেওয়া হয়নি; model-এ glucose এবং supplied lactate দুটোই ব্যবহারযোগ্য। Yield/rate/pool defaults acceptance fixtures, empirical human calibration নয়।

সীমা: leak এখনও lumped conductance, সব membrane current/chemical reaction একই fully coupled conservative integrator-এ নয়; model geometry/ATP scale/kinetics empirical মানব সমতা প্রতিষ্ঠা করে না। তাই audit-এর row 1–3 সম্পূর্ণ মানব mechanism হিসেবে বন্ধ করা হয়নি।

## 2026-10-21: কানের PCM থেকে authoritative sensory membrane সংযোগ

`docs/organic-ear-connection-bn.md`-এ নতুন সীমিত সংযোগের নকশা, timing, checkpoint ও সীমা আছে। `OrganicEar` 16 frequency channel/adaptation/relay থেকে মূল ব্যক্তিগত brain-এর Sensory_A1/A2 membrane-এ staged current দেয়। Connected/disconnected control-এ measurable subthreshold voltage difference; 400 Hz fixture-এ spike হয়নি। Baseline-সহ owned ATP ledger advance হয়েছে; শুনে অর্থ বোঝা বা পূর্ণ neural circuit cause প্রমাণ নয়।

নতুন 7 ear tests-সহ 126 targeted serial tests PASS, TypeScript PASS, production build PASS। পরে একই HTTP fixture আরও শক্ত করে atomic save failure → rollback → retry-এ exact before/after voltage/ATP ও ear counter যাচাই করে standalone PASS। পুরোনো audio references, classifier thresholds, semantic learner অপরিবর্তিত। `earBrainConnection.semanticDecisionDrivenByEar:false`। কোনো full human-equivalence audit row বন্ধ হয়নি।

18 JSON/JSONL ও আগের dist backup নিয়ে deploy; SQLite/দলিল assets original জায়গায় অক্ষত, backup-এ পুনরায় copy হয়নি। New-code clean restart-এর পর whole person registry ও document job hash আগের মতো। নতুন bundle index-EqeqOJde.js ও page HTTP 200; main Android নতুন ear-link upload test বাকি। Report: `outputs/organic-ear-verification-20261021.json`।

## 2026-10-21: অডিও chat message ও সীমিত observation স্মৃতি

`docs/audio-chat-bn.md`: অডিও user bubble ও সীমা-সহ server-generated text reply একই chat-এ। নির্দিষ্ট audio follow-up-এ persisted latest acoustic observation ফেরত আসে। 131 targeted tests PASS, supplied 11.36 s WAV isolated probe ও authenticated browser fixture chat upload/follow-up সফল। Screenshot/Android visual QA হয়নি। Female/male/child classification, phoneme/word recognition, transcript ও অর্থ বোঝা এখনও নেই; vocal system পরে। Summary template বা duration memory-কে speech learning বলা হয়নি। কোনো full audit row বন্ধ নয়।

## 2026-10-21: auto audio intake, chat থেকে debugging পৃথক

Normal chat-এ আর audio test/reference dropdown/report, weights supervision, replay বা ATP badges নেই। File বাছলেই analysis-only audio client request; সংক্ষিপ্ত ও সৎ text reply। সমস্ত model diagnostic DevConsole-এ bounded allowlist ও share report-এ। Original file title, waveform, descriptors, hashes, transcript ও speaker identity share report-এ নেই। Developer console-এ পুরোনো explicit reference/weights supervision/replay সংরক্ষিত, কোনো silent self-training নয়।

136 targeted serial tests PASS, TypeScript/build PASS। এই turn-এ browser inventory খালি; auto-effect browser/Android interaction নতুন করে verified নয়। Deployed bundle index-DrpnXu38.js, page/asset 200; new-code clean restart-এর পর whole person registry ও document jobs hash অপরিবর্তিত। Backup: `.local-runtime/backups/pre-chat-clean-20261021-v1/` (18 JSON/JSONL ও dist, SQLite/assets original স্থানে)। Report: `outputs/chat-clean-verification-20261021.json`।

Speech training-এর জন্য ব্যবহারকারী নিজেদের model ও paired audio/transcript পথ বেছে নিয়েছেন। External pretrained/cloud speech engine যোগ হয়নি। এই milestone-এর সময় provided WAV-এর exact transcript প্রয়োজন ছিল; পরের milestone-এ একটি pair পাওয়া গেছে। Known open work/acceptance: `docs/audio-missing-and-acceptance-bn.md`। কোনো full audit row বন্ধ হয়নি।

## 2026-10-21: supervised speech objective ও reduced vocal research

`docs/speech-vocal-research-bn.md`-এ primary-source mapping, supplied pair-এর provenance, design এবং ব্যর্থতা-সহ ফল আছে। নিজের log-domain CTC objective/gradient, linear acoustic learner, opt-in 16-channel temporal ear sequence, bounded local PCM WAV reader এবং checkpoint যোগ হয়েছে। এক user-supplied 11.36 s pair-এ 160 weight updates: loss 957.076 → 415.268, কিন্তু training CER 85.11%; general recognition/meaning সফল নয়। এটি biologically faithful learning বা RNN নয়। Transcript নিজে উদ্ধার হয়েছে বলা হয়নি।

Existing scalar speech-motor probe → normalized air-drive surrogate → two coupled masses → 12-section lossy tube → WAV → isolated ear/sensory cells পথ পরীক্ষা হয়েছে। 2-second sound demo; phoneme articulation, text-to-speech, real glottal aerodynamics, anatomical calibration ও semantic planning নেই। Speaker gender/age inference যোগ হয়নি।

এই turn-এ 59 targeted tests PASS (নতুন 9-সহ), TypeScript PASS, staged Vite build PASS; existing build warnings বহাল। আগের 136-test suite পুরোটা এই turn-এ rerun হয়নি। কোনো UI পরিবর্তন, production model promotion বা live server restart হয়নি। Private pair/checkpoint/prediction workspace-root `.local-runtime/speech-research-20261021/`-এ; chat/DevConsole/public bundle-এ নয়। Evidence: `outputs/speech-vocal-verification-20261021.json`। কোনো full human-equivalence audit row বন্ধ নয়।

## 2026-10-21: nerve spike encoding, vocal feedback ও input failure repair

`docs/organic-audio-loop-audit-bn.md`-এ বর্তমান scope-ভিত্তিক নতুন audit। 16-channel hair-drive-এর পরে own relative synaptic pool + deterministic LIF/refractory spike encoder আছে; actual spikes relay ও authoritative A1/A2 membrane current-এ causal প্রভাব দেয়। Nerve clock 16 kHz audio-time, cortical clock এখনও compressed। Legacy snapshots-এ নতুন owner পুরোনো ear sample boundary থেকে শুরু করে; ইতিহাস বানানো হয় না।

Own reduced vocal source/tube → ear/nerve → motor correction → next pressure-এর isolated loop ও selected owner checkpoint যোগ হয়েছে। Nerve cut ও feedback cut tests আছে। Semantic planning, phoneme recognition, অর্থ শেখা, intelligible articulation বা পুরো human hearing/vocal physiology সম্পূর্ণ নয়; কোনো full audit row বন্ধ নয়।

Upload failure-এ fixed stage/code/HTTP status এখন DevConsole-এ; raw personal data নয়। Browser codec ব্যর্থ হলে own PCM16 WAV input fallback; MP3/অন্য encoding এখনও নিজস্ব codec নয়। Supplied WAV unchanged, byte-rate warning-সহ 11.36 s decode; reduced nerve-এ 34196 model spikes, cortical simulation 71 ms; transcript/meaning উদ্ধার নয়।

157 selected tests একসঙ্গে serial rerun PASS, TypeScript/build PASS। প্রথম run-এ isolated HTTP startup timeout হয়েছিল; unchanged standalone test ও পরের full selected rerun পাস, assertion দুর্বল করা হয়নি। Graceful stop, 18 JSON/JSONL ও old dist backup, new bundle `index-qHvc0sDE.js` live। Page/asset এবং Tailscale page 200; whole person registry/document jobs hash backup-এর সমান। SQLite ও document assets original স্থানে অক্ষত; বড় SQLite copy হয়নি। Android upload নতুন build-এ user test বাকি। Evidence: `outputs/nerve-loop-verification-20261021.json`।

## 2026-10-21: audio upload-এর browser receiver binding repair

ব্যবহারকারীর নতুন report-এ 550 ms-এ transport/network-failed, HTTP status নেই। Original native exception নেই, তাই ওই ফোনের exact cause প্রমাণিত নয়। Code review-তে `deps.fetch(...)`-এর wrong receiver পাওয়া গেছে; নতুন controlled receiver-check regression পুরোনো code-এ fail, `.call(globalThis, ...)` repair-এর পরে pass। Default dependency ও actual own-WAV decoding path-ও tested। Known illegal-invocation error এখন static code দিয়ে আলাদা হবে, raw message নয়।

29 targeted tests PASS, TypeScript/build PASS; full project suite এই turn-এ rerun নয়। Browser inventory খালি; real Chrome/Android reproduction হয়নি। Frontend-only new bundle `index-DtGzxIFL.js` live, Tailscale page/new asset 200। Previous index backup ও old assets অক্ষত; server PID/runId অপরিবর্তিত, restart বা production memory/weights mutation হয়নি। Android retry প্রয়োজন। `docs/audio-fetch-binding-fix-bn.md`, `outputs/audio-fetch-binding-verification-20261021.json`। Biological gaps এই transport repair-এ বন্ধ হয়নি।

## 2026-10-22: selected cortical timing ও supervised sound–text–memory bridge

`docs/timed-audio-language-bn.md`: production audio API-র জন্য worker-isolated actual full-interval A1/A2 membrane integration, 16 kHz delayed spike queues/synaptic filters এবং private source-bound temporal feature checkpoint। 6 ms routing ও 1 ms readout engineering choices; reconstructed human nuclei/calibration নয়। Whole-brain/body/region clocks এখনও এক নয়, sync/vocal research-এর legacy compressed mode বহাল।

DevConsole-এর explicit confirmed transcript থেকে own 54-input linear CTC weights train হয়; বিদ্যমান bounded semantic parser সমর্থন করলে user assertion স্মৃতিতে যায়। Model hypothesis নীরবে facts/commands হয় না। Private feature/text storage account-scoped; safe export শুধু bounded counts/timing/loss। সর্বোচ্চ 8 pairs, 24-hour latest pending observation, conflict/alignment/capacity rejection ও save-failure rollback আছে।

User-supplied WAV-এর isolated probe: 11.36 s → nerve/route/A1/A2-তে 11360 ms interval, old cortical 71 ms নয়। প্রায় 80.8 s ear processing; 24 speech weight updates-এ loss কমলেও greedy output খালি, training CER 100% এবং semanticApplied:false। এটি recognition/meaning সফলতা নয়। Production account-এ probe model promote হয়নি।

160 selected tests-এর final serial run PASS, নতুন 9 timing/bridge tests-সহ; পুরো project suite নয়। Earlier mixed run-এ isolated HTTP startup readiness failure; unchanged standalone HTTP test ও পরের selected full run pass, assertion/timeouts দুর্বল করা হয়নি। Fresh independent process-এ private speech pairs/weights, membrane owners ও queued routing recovery যাচাই হয়েছে। TypeScript ও staged Vite build PASS (পুরোনো warnings বহাল)। Current verification/deployment receipt: `outputs/timed-audio-verification-20261022.json`। কোনো broad human-equivalence gap বন্ধ ঘোষণা নয়।

20 s synthetic maximum-input probe-এ actual selected interval 20000 ms, wall time প্রায়157 s, worker deadline-এর মধ্যে। 18 JSON/JSONL ও previous dist backup-এর পরে graceful restart ও নতুন `index--GQX-sfi.js` live। Local/Tailscale page/new asset 200, unauthenticated private audio-language review 401। Person registry ও document jobs hash restart-এর পরে backup-এর সমান; SQLite ও document assets original স্থানে অক্ষত। New Android interaction এখনও user retry বাকি।

## 2026-10-22: মানব-তুলনা ও quoted-intent/chat-teacher repair

নতুন focused audit `outputs/organic-brain-human-comparison-20261022.md`-তে 30 engineering comparison rows: implemented reduced mechanisms, scalar/population proxies, active-path wiring gaps ও independent human validation আলাদা। Official NIH hearing overview এবং primary human acoustic–phonetic/semantic/articulation/cell-type studies তুলনায় ব্যবহৃত; rat/mouse findings species-সহ চিহ্নিত। সব files/মানব mechanism exhaustive audit হয়েছে দাবি নয়।

Peace/quotation/negation topic আর body sleep instruction নয়; conservative exact command safeguard, general understanding নয়। Already-sleeping state থাকলেও unrelated message-এ পুরোনো sleep template বাধ্যতামূলক ফেরে না। Chat audio reply-তেই exact current observation-bound transcript entry/review/explicit consent আছে; arbitrary next chat text নীরবে শেখানো হয় না। Debug DevConsole-এ; teacher-written text কখনও independently heard transcript বলা হয় না।

New 6-সহ selected 166 serial tests PASS, TypeScript/build PASS। Backup/clean restart পরে client `index-V8s36MTl.js` live; local/Tailscale page/new bundle 200, no-login private review 401। Person registry/document jobs hash backup-এর সমান; SQLite/assets অক্ষত। Phone interaction retry বাকি। Receipt: `outputs/brain-comparison-verification-20261022.json`। Speech recognition, whole-brain timing/energy coupling ও human equivalence এখনও অসম্পূর্ণ।
