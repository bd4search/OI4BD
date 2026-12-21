# P04 — brain owner, speaker এবং শেখার উৎস

পরবর্তী implementation: `phase04-shared-context-20261025.bn.md`। ব্যবহারকারী founder/main primary এবং general-shared/personal-speaker-scoped policy বেছে নিয়েছেন। Shared runtime/context, serialization ও offline primary staging এখন পরীক্ষিত; final205 selected tests PASS। নিচের foundation note/receipt আগের snapshot; production route integration ও live migration এখনও বাকি।

তারিখ: ২০২৬-১০-২৫। Status: VERIFIED_BOUNDED_FOUNDATION; shared-mode migration NOT APPLIED। Scope: authenticated input attribution, retained source lineage, owner checks এবং explicit non-mutating migration design। এটি full shared-brain runtime বা complete human social memory নয়।

## এখন code-এ কী আলাদা

- `LearningSourceIdentity`: `brainId`, `speakerId`, `observationId`, `channel`, `authority`। Existing account-runtime compatibility mode-এ `brainId=legacy-runtime:<runtime key>` এবং `speakerId=account:<authenticated account>`। আলাদা namespace/role হলেও compatibility mapping এখনো এক account→এক runtime; persisted runtime key বদলায়নি।
- `speakerId` হলো authenticated **তথ্যদাতা/শিক্ষক account**, অডিওতে শোনা ব্যক্তির বয়স/লিঙ্গ/voiceprint নয়। `authenticated-account-input` authority account-input provenance; বক্তব্যের সত্যতার certification নয়।
- Server text-chat ও confirmed-transcript paths source তৈরি করে authenticated account ও server-generated observation UUID থেকে। Request-body `brainId`/`speakerId`/`source` এই attribution নিয়ন্ত্রণ করে না।
- Semantic claims ও inquiry source-answers-এ `sources` থাকে। একই claim দুই বক্তা বললে দুই origin-ই রাখা হয়; ভিন্ন value দুই claim হয়। Recall-এ আর বর্তমান পাঠককেই সব পুরোনো দাবির বক্তা বলা হয় না।
- Conversation rule-এর বর্তমান revision ও আগের revision-এর উৎস আলাদা থাকে। History পূর্ণ হলে correction refuse হয়; আর silently পুরোনো revision drop হয় না।
- User/brain-name identity engram, pending identity change এবং confirmation-এর source রাখা হয়। Attributed pending change অন্য speaker confirm করতে পারে না।
- Supervised audio pair-এ `confirmedBy` থাকে; transcript থেকে শেখা semantic claim-ও সেই শিক্ষক account-এর origin পায়। এটি নিজে শুনে transcript উদ্ধার করার প্রমাণ নয়।
- Registry load/save-এর আগে attributed ownerগুলো actual compatibility brain key-এর সঙ্গে মেলে কি না যাচাই হয়। ভুল owner/source থাকলে fail closed; file overwrite নয়।

## Compatibility ও capacity

Existing registry version 7 এবং phase1/state versions অপরিবর্তিত; metadata optional। ঐতিহাসিক records-এর জানা-না-থাকা speaker বানিয়ে বসানো হয়নি। নতুন source যোগ হওয়া মানে পুরোনো unattributed repetitions-এর origin জানা হয়ে যায় না।

Per-claim/rule source list সর্বোচ্চ 32 unique observation। একই ID-তে conflicting attribution বা mixed owner reject হয়। Overflow-তে পুরোনো origin মুছে নতুনটি বসানো হয় না; caller error পায়। Rule revision history সর্বোচ্চ 8। Source IDs private persisted memory-তে থাকে, content-free diagnostics-এ নয়।

এই changes সব document/archive/role-training corpus-এর পুরোনো record backfill করে না। Archive-এর existing account provenance policy অপরিবর্তিত; document workers ও role corpus-এর পূর্ণ cross-source migration/replay এখনও ভবিষ্যৎ কাজ।

## Migration design — চালানো হয়নি

`BrainIdentityTransition.planBrainIdentityTransition` pure planner। Inputs: explicit target brainId, primary runtime key, offline inventory `{runtimeKey,sha256}`। Outputs: selected primary, unchanged preserved inventory, required activation gates; `automaticMerge:false`, `applied:false`। এটি supplied hash-এর file validity নিজে যাচাই করে না, filesystem বা access policy বদলায় না।

Activation-এর আগে:

1. Quiescent backup, original registry/WAL/artifact preservation ও inventory hash পুনরায় যাচাই।
2. কোন existing brain primary হবে এবং কার access/learning/disclosure অধিকার থাকবে—explicit user choice।
3. প্রতিটি speaker-এর name/self-report, pronoun, pending correction, inquiry ও audio dialogue context আলাদা করা। বর্তমান singleton conversational state-কে blanket shared করা যাবে না।
4. অন্য brain-এর memory সরাসরি overwrite/weight union নয়। Source-attributed replay candidates, conflicts ও unattributed legacy records আলাদা রাখতে হবে।
5. Worker/audio/document operation-এর locks/routing account নয় actual shared brain owner ধরে audit করা।
6. Selected state recovery, rollback ও নতুন process-এ identity/source continuity পরীক্ষা; full brain recovery দাবি নয়।

বর্তমান server-এ account-runtime separation intentional compatibility boundary; অন্য account থেকে শেখা নিষিদ্ধ করার project policy নয়। Tests-এ এক SemanticBeliefEngine দুই speaker-এর সাধারণ facts গ্রহণ করে, কিন্তু এই test full shared chat identity/context correctness প্রমাণ করে না। Shared deployment চালু করার দাবি করা হয়নি।

## যাচাই

দুই disjoint নির্বাচিত test run:

- Identity/language/audio/HTTP: **76/76 PASS**, duration 27099.002ms। Files: phase04Identity, manualDiagnosticsHttp, audioConversation, dialogueContext, conversationRules, semanticBeliefs, discourseLearning, relationComposition, personMetabolicCheckpoint। নতুন phase04 controls **14**; existing HTTP test-এ forged identity ও saved transcript-teacher assertions যোগ হয়েছে।
- P01–P03/recovery regression: **114/114 PASS**, duration 8914.5991ms। Files: phase03Resources, metabolicCoupling, metabolicCheckpoint, energyOwnership, bodyLoopRecovery, propagationRecovery, phase02Routing, snapshotRestoreAtomicity, controllerReplay, phase01ElapsedTime।

মোট **190 distinct tests**, fail/skip 0। Typecheck exit 0। Isolated build exit 0: `outputs/phase04-release-check-20261025`, bundle `index-BBfyDMsH.js`। Existing native-config __dirname, node:fs/path browser externalization ও large-chunk warnings আছে। এই phase মূলত server-side হওয়ায় browser bundle hash P03-এর সঙ্গে একই থাকা অস্বাভাবিক নয়; server source hash receipt-এ আছে।

HTTP test disposable data dir ও separate loopback test server ব্যবহার করেছে। Fresh-process test attributed registry read/save equality এবং foreign-brain source rejection যাচাই করেছে। Existing live server/account memories ব্যবহার বা restart করা হয়নি।

Receipt: workspace `research/human-organ-blueprint-20261022/phase04-identity-verification-20261025.json`। No deployment, live migration, account merge বা access-policy change। P05-এর recovery work আলাদাভাবে এগোতে পারে; shared-mode activation gates উপরে খোলা রাখা আছে।
