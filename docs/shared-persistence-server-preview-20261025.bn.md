# Shared owner: joint persistence ও server preview integration

Current archive scope: [shared-archive-preview-20261025.bn.md](shared-archive-preview-20261025.bn.md)—new explicit archive commands, correction/withdrawal ও reviewed general publication in joint v3 generation; 62 selected tests PASS। Legacy JSONL replay ও পূর্ণ cognitive/body owners এখনও blocked/open; নিচের blanket archive-route statement পুরোনো scope-এর।

Latest follow-up: [shared-documents-preview-20261025.bn.md](shared-documents-preview-20261025.bn.md)—plain-text founder worker, private document ledger in v2 bundle, lexical chat recall এবং real HTTP/restart path verified; 47 selected tests PASS। নিচের document-route blanket-block statement পুরোনো v1 scope-এর: bounded text route এখন আছে, PDF/image/archive ও biological topology এখনও blocked/open।

পরবর্তী bounded worker hardening: [document-commit-boundary-20261025.bn.md](document-commit-boundary-20261025.bn.md)—validated detached document candidate, actual disk-failure rollback ও explicit metadata-only commit scope; 39 selected tests পুনরায় PASS। Shared document/archive routes এখনও implemented নয়; নিচের historical test count নতুন turn-এর count নয়।

তারিখ: ২০২৬-১০-২৫। Status: VERIFIED_SCOPED_PREVIEW, NOT DEPLOYED। P04 staged runtime-এর পরে P05-এর selected-owner persistence boundary বাস্তবায়িত হয়েছে। Full P04/P05 completion বা whole-brain recovery নয়।

## কী যুক্ত হয়েছে

`SharedBrainPersistence` এক generation-এ language/speaker contexts, organic-ear state, distributed memory এবং actual cortical membrane/astrocyte owners সংরক্ষণ করে। Boundary: `conversation-and-cortical-membranes-not-full-brain`। একই bundle-এ জোড়া না থাকলে language নতুন অথচ sensory membrane পুরোনো অবস্থায় recovery হওয়ার সুযোগ থাকে; নতুন path এই selected-owner split বন্ধ করে।

- এক owner queue এবং exclusive `.lock` file; দ্বিতীয় cooperating writer start করতে পারে না।
- SHA256 integrity envelope, atomic temporary-file/rename write, write read-back verification। Digest content integrity check; authentication signature বা encrypted storage নয়।
- Operation শুরু হওয়ার আগে external file পরিবর্তন detect হলে overwrite নয়, service seal হয়।
- Confirmed pre-commit failure হলে memory ও selected membrane state একসঙ্গে rollback। Cell/glia validation সব language state commit-এর আগে হয়। `NeuralCircuit.validateMembraneCheckpoint` এ জন্য read-only staging API।
- Writer error-এর পর disk নতুন generation হতে পারে: সেক্ষেত্রে পুরোনো memory বসিয়ে false rollback নয়; service seal করে request অনিশ্চিত বলে জানায়। Verified restart ছাড়া নতুন mutation নয়।
- Audio worker শেষ হওয়ার পরে client abort হলেও disk commit-এর আগে joint rollback হয়।
- Normal close queued operations শেষ করে writer lock ছাড়ে। Crash-এর পরে stale-looking lock নিজে থেকে মুছে writer বসানো হয় না; operator-verified recovery প্রয়োজন।

এই protocol cooperating owner এবং local atomic file operation-এর জন্য। Storage hardware/power-loss durability, hostile same-user process, সব filesystem-এর rename semantics বা DB/WAL multi-file transaction সম্পূর্ণ যাচাই হয়নি।

## Read-only ও speaker isolation

Audio review, inquiries-এর read-only view, language review ও status আর conversation revision বাড়ায় না বা disk generation লিখে না। Idle inquiry advancement আলাদা persisted operation। Private role-learning examples/weights speaker context-এ থাকে; feedback proposals অন্য speaker-এর scoped belief বাদ দেয়। Existing account-owned compatibility path অপরিবর্তিত থাকে।

## Actual server integration — explicit preview only

`server.ts`-এ `NW_SHARED_BRAIN_PREVIEW=1` path আছে। সেটি explicit absolute `NW_DATA_DIR`, loopback-only transport এবং `NW_SHARED_BRAIN_STAGE`-এর verified READY/artifact digest ছাড়া start হয় না। Path explicit দেওয়া isolation-এর স্বাধীন প্রমাণ নয়; tests disposable directories ব্যবহার করে। এটি public/live activation command নয়।

Primary role security registry থেকে একমাত্র active founder হিসেবে resolve হয়। Stage-এর primary ID, brain ID, allowed accounts ও unchanged source registry hash মেলায়। Actual founder runtime-এর brain object-ই shared conversation-এর physical owner। নতুন shared file আলাদা; old person registry shared mode-এ shutdown/save দিয়ে overwrite হয় না।

| Route/operation | Preview আচরণ |
|---|---|
| Chat, audio, transcript supervision, role feedback | Same shared owner + durable joint commit |
| Audio/language review, inquiry GET, runtime/engram status, test diagnostics | Authenticated allowed speaker; read-only view |
| Idle inquiry / explicit engram save / shutdown | Shared queue/file boundary; normal writer-lock release |
| Document jobs/uploads/recall, archive endpoints, reset/stimulate/sleep, broad diagnostics/recovery এবং অন্য unsupported brain routes | HTTP 503 `SHARED_ROUTE_NOT_READY`; legacy brain fallback হয় না |
| External integration knowledge-query/challenge | Preview-এ বন্ধ; old owner bypass নয় |
| Auth/account creation | Existing verified identity engine; stage-এ allowed নয় এমন নতুন account shared routes-এ 403 পায় |

Old autonomous/heartbeat biological writer preview-এ চলে না; তার বদলে শুধু bounded shared inquiry advancement আছে। অন্য backendBrain heartbeat-কে founder shared physiology বলে দেখানো হয়নি। Preview পুরো autonomously running brain–body নয়। Default server mode আগের compatibility path-এই থাকে।

Chat-এর মধ্যে legacy archive command আলাদা archive engine-এ পাঠানো হয় না; bounded language route অর্থ না বুঝলে abstain করে। একটি chat HTTP 200 হওয়া archive command execute হওয়ার প্রমাণ নয়।

Production deployment helper `NW_SHARED_BRAIN_PREVIEW=1` mode promote করার আগে reject করে। Test/preview wiring-কে phone/live release বলে ঘোষণা করা হয়নি। Error responses generic; console-তে content-free correlation ID থাকে, raw chat/transcript নয়।

## Verification

Final disjoint test runs:

1. Identity/shared persistence/real HTTP/audio/language: **103/103 PASS**, fail/skip 0, duration 45163.4081ms। Files: sharedBrainPersistence, sharedBrainPreviewHttp, sharedBrainConversation, phase04Identity, manualDiagnosticsHttp, personMetabolicCheckpoint, dialogueContext, conversationRules, semanticBeliefs, discourseLearning, relationComposition, audioConversation।
2. Existing P01–P03/selected recovery: **114/114 PASS**, fail/skip 0, duration 7740.8415ms। Files: phase03Resources, metabolicCoupling, metabolicCheckpoint, energyOwnership, bodyLoopRecovery, propagationRecovery, phase02Routing, snapshotRestoreAtomicity, controllerReplay, phase01ElapsedTime।

মোট **217 distinct selected tests**; this turn new controls **12** (10 persistence + 2 preview HTTP/deploy guard)। Fresh independent process থেকে same next aligned audio-এর ear report ও selected membrane checkpoint হুবহু মেলে। Real HTTP fixture দুই account-এর general facts/shared memory, private names/preferences/role-model/audio teaching context, source-spoof rejection ও restart পরীক্ষা করে। Old fixture person registry bytes দুই server shutdown-এর পরও অক্ষত।

TypeScript `tsc --noEmit` exit 0। Isolated Vite build exit 0: `outputs/shared-persistence-preview-check-20261025`, bundle `index-MaG9HT4b.js`। Existing native-config __dirname, node:fs/path browser externalization এবং large-chunk warnings রয়ে গেছে। Typecheck/build success live deployment প্রমাণ নয়।

সব HTTP server, credentials, data ও staging এই turn-এ synthetic isolated fixtures। Actual live founder data, Tailscale config, running production server বা database-তে migration/restart/deploy করা হয়নি।

## পরবর্তী required কাজ

1. Document/worker topology changes এবং archive/cognitive-pipeline writes-এর জন্য compatible source/private-policy owner adapter ও coordinated save/rollback। Unsupported route এখন blocked, implemented বলে গণ্য নয়।
2. Founder controller/circuit/region/body clocks, vascular/energy loop এবং other biological owners একই recovery generation-এ আনা। বর্তমান membrane+ear continuation full controller continuation নয়।
3. Crash-lock operator recovery, full offline DB/WAL/artifact backup, actual founder staging verification ও recoverable promotion। Actual live backup/promotion এই turn-এ হয়নি।
4. Uncertain acknowledgement-এর client retry/idempotency এবং long-run multi-worker/load testing।

User-এর founder-primary ও general-shared/personal-speaker-scoped সিদ্ধান্ত বহাল। অন্য account-এর স্মৃতি স্বয়ংক্রিয় merge নয়; source-attributed replay/review পরে। Blueprint/calibration/general hearing/language-এর অন্য roadmap gaps অপরিবর্তিত।
