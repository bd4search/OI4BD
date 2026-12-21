# P04 follow-up — shared conversation runtime, private speaker context ও offline primary staging

পরবর্তী কাজ: `shared-persistence-server-preview-20261025.bn.md`। Joint selected-owner file ও real server preview routes এখন পরীক্ষিত; final217 selected tests PASS। Document/archive/full physiology routes এখনও fail-closed preview; production migration/deploy হয়নি। নিচের205-test note আগের stage snapshot।

তারিখ: ২০২৬-১০-২৫। Status: VERIFIED_STAGED, NOT LIVE। আগের P04 source-attribution foundation-এর পরের implementation। কোনো existing live account/brain merge, server restart বা deployment করা হয়নি।

## ব্যবহারকারীর নির্দিষ্ট সিদ্ধান্ত

এই turn-এ ব্যবহারকারী নিশ্চিত করেছেন:

- বর্তমান founder/main brain-ই primary থাকবে; অন্য brain-এর স্মৃতি উৎসসহ পরে যুক্ত হবে।
- সাধারণ তথ্য shared; ব্যক্তিগত নাম/পছন্দ/কথার context বক্তাভিত্তিক থাকবে।

এই সিদ্ধান্ত code-এর staging policy-তে প্রতিফলিত। এটি সব বর্তমান account-কে স্বয়ংক্রিয় নতুন access grant নয়। Primary account ও অনুমোদিত account list trusted caller/admin-কে দিতে হবে; live adapter-এ founder identity authenticated registry থেকে resolve করতে হবে, username অনুমান নয়।

## বাস্তবায়ন

`SharedBrainConversationEngine` একটিই supplied `OrganicBrain`, cortex ও cognitive owner ব্যবহার করে। Primary staging-এ একই brain object রাখা হয়; প্রতি speaker-এর জন্য নতুন biological brain তৈরি হয় না।

- General semantic facts একই memory-তে; উৎসসহ conflict বজায় থাকে।
- নিজের নাম, recent frames, pronoun/discourse focus, pending name correction, inquiry scope ও audio observation speaker compartment-এ।
- Shared mode-এ first-person relation-এর belief key-তে speaker scope থাকে। Alice-এর পছন্দ Bob-এর “আমার পছন্দ” নয়। Scoped belief-এর conflict/missing inquiry ও relation composition-এও owner boundary থাকে।
- Brain-এর নিজের নাম common। অন্য speaker নতুন নাম নিশ্চিত করলে আগের pending proposal দিয়ে সেটি silently overwrite করা যায় না; proposal-এর previous value যাচাই হয়।
- Literal reply rules per-speaker: rule-এ ব্যক্তিগত উত্তর থাকতে পারে। সাধারণত rule দিয়ে অন্য speaker-এর private name/value বের করা যাবে না। সাধারণ facts আলাদাভাবে shared।
- Audio pending confirmation ও ছোট supervised CTC model/examples per-speaker; shared model weights দিয়ে private transcript ছড়িয়ে দেওয়ার দাবি করা হয়নি। Organic ear/selected sensory membranes একই brain owner-এর।
- Text, aligned audio, transcript confirmation ও state operations একই queue-তে serial; সর্বোচ্চ 32 pending operation। Failed operation queue নষ্ট করে না। অন্য account-এর operation একই biological owner-এর awaited audio-কে overtaking করে না।
- Unknown shared text-এ bounded abstention। Founder-এর পুরোনো document/distributed memory-কে অন্য speaker-এর arbitrary fallback হিসেবে expose করা হয়নি। সেই data মুছে যায়নি; public/private replay policy ও worker integration এখনও প্রয়োজন।

### পুরোনো runtime-এর compatibility

`SemanticBeliefEngine`/`OrganicCognitiveLanguageEngine`-এ speaker isolation explicit opt-in। Existing account-owned runtime-এর unscoped personal keys নতুন scoping-এর কারণে অদৃশ্য হয় না। নতুন shared runtime-ই ওই option চালু করে। Nullable identity-view setters context বদলানোর সময় আগের বক্তার cortex fallback মুছে দেয়, মূল record নয়।

## Scope-labelled checkpoint ও restore

`oi.shared-conversation.v1` snapshot-এর scope `language-and-speaker-context-not-full-brain`। এতে shared language/distributed state ও speaker contexts থাকে। Brain ID, explicit access list, all speaker origins, private record ownership ও pending context validate হওয়ার পরে commit। Unknown accounts, duplicated contexts, foreign user identity, missing distributed state বা false full-brain scope reject হয়।

এটি administrator/private storage-এর snapshot; raw private text/model data থাকে। Browser diagnostics/public endpoint-এ পাঠানো যাবে না। Fresh-process test ভাষা/context continuation যাচাই করে; এই snapshot একা membrane, body, regional queues, RNG বা পুরো biological state পুনরুদ্ধার করে না। Audio failure test কেবল language context ও selected membrane rollback দেখায়; সব subsystem-এর transactional rollback নয়।

## Offline primary preparation tool

`scripts/prepare-shared-brain.mjs` যেকোনো working directory থেকে তার নিজস্ব checkout/tsx loader resolve করে। Explicit flags:

```text
--input <offline-v7-registry-copy>
--output <new-private-folder>
--primary <verified-founder-account-id>
--allow <comma-separated-authorized-account-ids>
--offline-copy-confirmed
```

Tool একটি disposable isolated data directory-তে registry copy load করে। `fromPrimary` নির্বাচিত main-এর একই brain object ও language state দিয়ে stage তৈরি করে। Legacy first-person records primary compartment-এ সীমিত হয়; missing source metadata নতুন করে বানানো হয় না। অন্য owners-এর record merge হয় না।

Input registry bytes ও selected membrane checkpoint অপরিবর্তিত আছে কি না পরীক্ষা হয়। Output:

- `staged-primary.json`: original selected primary record, shared conversation stage, original inventory hashes ও non-mutating plan।
- `READY.json`: artifact/source SHA256 এবং `liveMigrationApplied:false`, `fullBrainRecovery:false`। READY না থাকলে incomplete output ব্যবহার করা যাবে না।

Existing output overwrite হয় না। এটি live folder replace করে না, service stop/start করে না, অন্য account মুছে না। `--offline-copy-confirmed` caller assertion; tool নিজে server quiescence বা database/WAL backup যাচাই করে না। Output private folder-এ রাখতে হবে—served dist/public/shared-link folder-এ নয়। Test-এ শুধু synthetic fixture ব্যবহার হয়েছে; actual founder registry-তে এই tool চালানো হয়নি।

## Final verification

- Identity/language/shared/HTTP/audio suite: **91/91 PASS**, fail/skip 0; duration 34125.7653ms। Files: sharedBrainConversation, phase04Identity, manualDiagnosticsHttp, personMetabolicCheckpoint, dialogueContext, conversationRules, semanticBeliefs, discourseLearning, relationComposition, audioConversation। New controls this follow-up: **15**।
- Disjoint P01–P03/recovery suite: **114/114 PASS**, fail/skip 0; duration 9039.8131ms। Files: phase03Resources, metabolicCoupling, metabolicCheckpoint, energyOwnership, bodyLoopRecovery, propagationRecovery, phase02Routing, snapshotRestoreAtomicity, controllerReplay, phase01ElapsedTime।
- Total **205 distinct selected tests**। Typecheck exit 0। Final isolated build exit 0: `outputs/phase04-shared-release-check-20261025-final`, asset `index-BBfyDMsH.js`। Existing __dirname/native-loader, browser externalized node:fs/path ও large-chunk warnings রয়ে গেছে। Source-side changes browser bundle-তে ব্যবহৃত না হওয়ায় একই bundle hash live backend update প্রমাণ করে না।

Tests cover two-speaker name/preferences/context, shared facts/name, stale confirmation, private rules/inquiries, real awaited aligned audio serialization, failed worker, queue bound, JSON/fresh-process context restore, explicit primary preservation ও offline CLI no-overwrite। একটি initial fresh-process fixture Alice-এর নিজের name-proposal turn-এর পরে পুরোনো referent আশা করেছিল; production clear-discourse semantics না বদলে test-এ Bob-এর preserved referent ও Alice-এর actual pending confirmation আলাদা করে পরীক্ষা করা হয়েছে।

## এখনও যেটা করতে হবে

1. Production server-এর সব relevant route-এ একই enduring owner adapter বসানো: chat/audio ছাড়াও document jobs, archive commands, idle inquiry, language feedback, diagnostics/export এবং shutdown/save।
2. Context checkpoint, actual primary biological owners, files/DB/WAL ও worker commit-কে coordinated persistence/recovery contract-এ আনা; full brain recovery এখনও নয়।
3. Quiescent verified backup-এর actual founder stage, independent verification, then recoverable live promotion। User-এর primary/privacy choice ইতিমধ্যে পাওয়া; পুনরায় অনুমান বা automatic account merge নয়।
4. অন্য owners-এর source-attributed replay ও ambiguous private legacy claims-এর review; template/text-এ ব্যক্তিগত তথ্য বোঝার সাধারণ classifier এখনো নেই। এই tests blanket information-flow security, general language understanding বা human-brain equivalence প্রতিষ্ঠা করে না।

ফোন/desktop-এর existing live site এখনো compatibility runtime ব্যবহার করছে। এই follow-up-কে live shared-brain activation বলা হচ্ছে না।
