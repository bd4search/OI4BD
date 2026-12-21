# Memory-region ও hippocampus recovery — ২০২৬-১০-২৬

## সম্পন্ন bounded package

এবার তিন cortical regulator—EpisodicMemoryDynamicsEngine, SleepCircadianRegulationEngine, MemoryConsolidationReplayEngine—এবং existing reduced HippocampusCircuit-এর complete owned state checkpoint যুক্ত হয়েছে। Hippocampus-এর নিজস্ব BiologicalMemorySubstrateEngine ও HippocampalCorticalIntegrationEngine-এর checkpoint-ও আছে। নতুন human anatomy বা language-understanding model বানানো হয়নি।

Hippocampus checkpoint-এ আট-feature EC/DG/CA3/CA1/subiculum activity, আট-বাই-আট recurrent matrix, ordered pattern library, accuracy/mismatch, accumulated time এবং তিন child (oscillator/RNG, trace substrate, cortical integration) থাকে। শুধু library দিয়ে trace/consolidation history reconstruct করা হয় না।

## Ownership / invariants

- Engram substrate-এর actual ID, insertion order, strength, consolidation ও lastActivityMs থাকে; maxTraces configuration exact bind। Duplicate ID, capacity overflow, nonfinite/future activity এবং sparse-array holes reject। Equal-strength eviction-এ পুরোনো insertion order অক্ষুণ্ণ থাকে।
- Pattern library ও trace registry একই জিনিস নয়: native 260 encodes-এ library260 হলেও max256 trace থাকে। Checkpoint দুটোই রাখে; count equality বা missing traces বানানো হয় না।
- DocumentLearningEngine.generateSemanticVector বাস্তবে signed normalized আট-feature vector দেয়। EC/input/library range তাই [-1,1]; DG/CA3/CA1/subiculum activation [0,1], weights [0,2.5], accuracy/mismatch [0,100]। সব সংখ্যা এক ধরনের fraction ধরে ভুল clamp হয়নি।
- Parent hippocampal clock, child oscillator ও memory substrate clock numerical1e-6ms-এর মধ্যে মেলে। Scalar sleep regulator-এর circadian phase elapsed wall-clock নয়; সেটি [0,1) phase। Wake/NREM/REM enum independentভাবে validate হয়।
- Hippocampus-এর public encode/recall/step/getState activity arrays এখন detached; caller-এর accidental mutation থেকে retained state রক্ষা হয়। getState oscillator.getState ব্যবহার করে, advance নয়।
- encode/recall-এর fixed-size finite signed input এবং frame validation mutation-এর আগে হয়। Legacy partial import-এ matrix/library/accuracy সব validate হওয়ার পরে কোনো field বদলায়। Valid partial import এখনও partial: oscillator বা missing trace history synthesize হয় না।
- Weight/library-এর supported legacy bounded state preserve হয়; CA3 matrix library থেকে recompute করে অনুমান করা হয়নি। এই validator arbitrary historical malformed state-এর automatic repair নয়।

## Joint recovery contract

NeuralCircuit-এর memory-regulator group existing circuit anchor bind করে এবং final member-ও validate না হওয়া পর্যন্ত import করে না।

OrganicBrain selected physical format এখন **v7**; memorySupport-এ cortical group ও hippocampus আছে। Hippocampal oscillator-এর একমাত্র copy hippocampus.children.oscillator। আগের root oscillators.hippocampus copy সরানো হয়েছে; contradictory duplicate state reject হয়।

All-owner validation আগেই শেষ হয়। Valid same-controller-anchor checkpoint selected hippocampal clock drift repair করতে পারে, কিন্তু zero-time controller-এ অন্যসময় teleport করা যায় না। v1–v6 incomplete formats explicit migration-required refusal পায়; guessed/default state নয়। latestState stale report invalidation বজায় আছে।

এটি supported same-anchor physical/memory repair ও standalone hippocampal continuation; durable full-controller restart নয়। Production/shared-preview bundlev3, live server/deployment, accounts, database/WAL ও migrations বদলানো হয়নি।

## Verification evidence

নতুন memoryRegionRecovery.test.ts: **২৩টি test**। Scalar continuation/reset, detached malformed guards, dynamic sleep enum, insertion-order eviction, trace ledger/config/time, sparse holes, matrix/library shape, nested late-error atomicity, legacy partial guard, signed-document vectors, alias isolation ও same-anchor drift repair।

Causal controls-এ checkpointed learned CA3 weights বনাম zero-weight ablation থেকে একই partial cue-তে ভিন্ন next pattern completion পাওয়া যায়; label/library একই রেখে weight intervention করা হয়েছে। Sleep enum/replay state পরের real regulator output-এ প্রভাব ফেলে। এগুলো reduced software causal tests, human memory equivalence নয়।

Fresh Node process-এ checkpoint import-এর পরে exact next recall এবং seeded sleeping oscillator frame serial output মিলে। পুরো brain-এর next frame equality দাবি নয়।

Final combined selected regression: **২৯৯/২৯৯ PASS**, fail/skip/cancelled0; **২৭টি test file**, duration49361.2248ms। New23 ও documentCommitBoundary-এর4টি test এই total-এর অংশ, আগের totals যোগ নয়।

TypeScript --noEmit exit0। Phase28–30, phase31–33, phase58–60 verification PASSED। Final isolated Vite build exit0:
outputs/memory-region-recovery-final-check-20261026/assets/index-5WJDN8QG.js।

Existing Vite future native-config/__dirname, browser node:fs/node:path externalization এবং large chunk warnings আছে। Targeted git diff --check exit0; Windows LF/CRLF warnings। Full suite/browser/mobile/HTTP/live deployment যাচাই হয়নি। Source hashes/commands/results research/memory-region-recovery-verification-20261026.json-এ।

Development compatibility finding: প্রথম input guard unsigned [0,1] ভেবেছিল; call-site audit-এ actual signed document vectors পাওয়া যায়। তাই native [-1,1] contract অনুযায়ী সংশোধন, out-of-range negative fixture -2 এবং independent valid-negative document fixture যোগ হয়েছে। Assertion pass করতে physics threshold/timing tolerance কমানো হয়নি।

## Actual matrix ও অবশিষ্ট সীমা

Current default owner inventory: ৩৭ controller root, ১৫৭ cortical field। Controller partial/uncovered25 থেকে24; cortical118 থেকে115। Hippocampus supported declared-owner হলেও global nestedClosureAudited/fullBrainRecovery false। Method presence একা closure proof নয়। research/memory-region-owner-matrix-20261026.json-এ matrix আছে; counts missing human organs-এর সংখ্যা নয়।

অবশিষ্ট: অন্য regional/cognitive/memory owners, procedural/predictive/social/executive state ও distributed network dependencies-এর actual retained-state closure; তারপর all-owner durable restart ও live audio/deployment verification। Existing 0.1ms minimum dt in episodic/sleep/consolidation equations, bounded engram model ও recall's existing pattern-1 substrate selection বদলানো হয়নি। Human wiring/calibration, general language/hearing এবং full eye/ear/vocal reconstruction এখনও আলাদা অসম্পূর্ণ কাজ।
