# Fluid, barrier ও regional-control recovery — ২০২৬-১০-২৬

## সম্পন্ন bounded package

১০ ধরনের reduced software model-এর ১৩টি actual owner instance এখন নির্বাচিত একই-clock recovery transaction-এ আছে:

- Cortex: BloodBrainBarrier, EpendymalCellLayer, ExtracellularMatrix, CerebrospinalFluid, GlymphaticEngine, NeuromodulatorSystem, CorticalMicrocircuitEngine, ThalamocorticalRelayEngine, BrainStateControlEngine।
- Outer controller: পৃথক CSF, glymphatic, neuromodulator এবং NeurovascularUnit।

একই নামের controller/cortex instance-কে এক state ধরে merge করা হয়নি। পুরোনো গণনা/সমীকরণ, timestep, threshold বা biological calibration বদলানো হয়নি। নতুন কোনো anatomical completeness দাবি নেই।

## কী state ফেরে

CSF-এর pressure, flow, ciliary frequency ও depleted ion sink; glymphatic-এর sleep flag, waste stock, cumulative flushed waste, hidden peak, AQP4 ও CSF coupling; চার modulator concentration ও decay config; BBB/ependymal/ECM retained state; তিন regional control-এর retained numeric state ও dynamic enums; NVU-এর baseline config এবং actual retained CBF/diameter/junction integrity।

Concentration বা gain-কে ভুল করে সব ক্ষেত্রে [0,1] করা হয়নি। Neuromodulator >1 μM, brain-state SNR >1, thalamocortical gain সর্বোচ্চ1.75 ও microcircuit gain >1 সমর্থিত। Reset-এর বিশেষ initial states সংরক্ষিত; কোনো step চালিয়ে state reconstruct হয় না। ECM stability ও CSF flow-এর derived consistency checked; serialized runtime-এর প্রকৃত values-ই ফেরানো হয়।

## Recovery contract

- Selected physical format এখন `oi.selected-physical-owners.v4`। v1/v2/v3-তে নতুন state নেই, তাই explicit migration-required refusal; missing field-এ default বসানো হয় না।
- `fluidSupport.cortex`-এ existing circuit anchor; controller/cortex glymphatic sleep flags controllerContext-এর সঙ্গে মেলানো হয়। আলাদাভাবে intervention করে অসামঞ্জস্য ঘটালে joint capture/restore fail closed; silent catch-up নেই।
- প্রত্যেক owner-এর shape/config/range ও সব group validate হওয়ার পরে প্রথম import হয়। Late invalid regional/vascular input-এ আগের membrane/body/fluid owner-ও বদলায় না।
- Synchronous in-memory transaction; caller mutations serialize করবে। File/process crash atomicity দাবি নয়।
- এটি বিদ্যমান matching controller/circuit time-এ selected state repair। Zero-time fresh process-এ whole-brain restore নয়। v4 API live HTTP persistence/deployment-এ যুক্ত করা হয়নি।
- Production/shared-preview persistence bundle v3 আলাদা format; সেটি বদলানো হয়নি।
- Aggregate latestState invalidated থাকে যতক্ষণ পরের actual frame তৈরি না হয়; পুরোনো report দিয়ে নতুন state বোঝানো হয় না।
- Owner inventory নতুন selected owners দেখায়; wholeBrainContinuation/fullBrainRecovery এখনও false। সব inherited/nested owner-এর closure audit শেষ নয়।

## পরীক্ষা

নতুন `src/biophysics/tests/fluidSupportRecovery.test.ts`: **২৩টি test**।

JSON round-trip ও next-step continuation, hidden peak/sink, μM/gain distinction, sleep/burst/tonic enum, reset, detached ownership, malformed/missing/extra/config rejection, same-anchor guard, late-member no-partial-write, distinct cortex/controller owners এবং old-format refusal পরীক্ষা হয়েছে। দুটি causal control clearance coupling/neuromodulator output বদল দেখায়; joint-restored NVU CBF আলাদা হলে পরের real cortical step-এ glucose/oxygen delivery আলাদা হয়। এগুলো software causality, human validation নয়।

Final selected regression: **১৬৫/১৬৫ PASS**, fail/skip/cancelled0; ২০টি file, duration36774.4515ms। নতুন২৩ এই total-এর অন্তর্ভুক্ত। Development প্রথম15-test run-এ14 pass ছিল: test-এর nonexistent getter সংশোধিত। প্রথম type-check-এ import filename casing mismatch সংশোধিত; threshold/tolerance কমিয়ে test pass করানো হয়নি।

TypeScript --noEmit exit0। Dedicated phase18–20 ও phase21–24 scripts PASSED। Isolated Vite build exit0:
`outputs/fluid-support-recovery-check-20261026/assets/index-BcwPNShR.js`।
Existing __dirname/native-loader, browser node:fs/node:path externalization ও large-chunk warning আছে। Targeted git diff --check exit0, Windows newline warnings।

পূর্ণ test suite, browser/mobile, HTTP/live persistence, deployment বা production restart পরীক্ষা এই package-এ করা হয়নি। Source hashes ও command/result: workspace research `fluid-support-recovery-verification-20261026.json`।

## বাকি কাজের স্পষ্ট সীমানা

Inherited glial populations, বহু cognition/memory/regional owner ও hippocampal internals এখনও selected transaction-এ নেই। আগে actual owner inventory থেকে তাদের authoritative state/config/connection dependencies নিয়ে closure matrix, তারপর প্রয়োজনীয় checkpoints ও next-step tests। এরপর durable all-owner commit/restart, same-owner long audio ও deployment verification। সাধারণ ভাষা/শ্রবণবোধ, পূর্ণ মানব wiring/calibration, eye/ear/vocal anatomy এবং exact whole-brain restart এই সংশোধনে সম্পূর্ণ হয়নি।
