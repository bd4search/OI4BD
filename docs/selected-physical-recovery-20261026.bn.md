# Joint recovery foundation: selected physical owners

পরবর্তী same-date package: `circuit-boundary-recovery-20261026.bn.md`। Current experimental selected format v2-তে circuit history ও তিন sensory-region owner যোগ হয়েছে; পুরোনো selected-v1 import automatic upgrade হয় না। নিচের v1 format ও101-test ফল আগের source-hash-bound historical evidence; production shared format অপরিবর্তিত।

তারিখ: ২০২৬-১০-২৬। Status: bounded local implementation; NOT DEPLOYED। নতুন API কোনো HTTP route/shared production persistence-এ যুক্ত হয়নি। Account memory/database/WAL/legacy snapshot পরিবর্তন, merge বা server restart হয়নি।

## Actual-owner inventory

`OrganicBrain.getRecoveryOwnerManifest()` runtime instance-এর actual direct object roots ও scalar field names আবিষ্কার করে; state payload বা ব্যক্তিগত তথ্য দেয় না। Getter/step/export/import ডেকে coverage অনুমান করে না। Current default instance-এ **৩৭টি direct owner root** পাওয়া গেছে।

- Selected bundle-এর declared owner roots: retina, cochlea, organicBody, interoceptiveEncoding, brainBodyClosedLoop, brainBodyHomeostasis, wholeOrganismHomeostasis, brain oscillator।
- Partial roots: neocortex (নিচে নির্দিষ্ট physical owners), hippocampus (শুধু oscillator)।
- বাকি ২৭ root এই bundle-এ নেই। নতুন object root/scalar যোগ হলে manifest-এ ধরা পড়ে।
- `checkpointApi` শুধু method presence; এটি method-এর completeness বা স্বাধীন continuation proof নয়। Nested cortical inheritance/map/child closure এখনও audited complete নয়। `fullBrainRecovery:false`, `nestedClosureAudited:false`। কোনো biological-completeness percentage দেওয়া হয়নি।

## নতুন বাস্তবায়ন

1. `Retina` ও scalar `Cochlea`-তে detached, versioned export/validate/import checkpoint। Shape, finite nonnegative time, bounded signals ও retinal configuration compatibility যাচাই হয়। বিদ্যমান dynamics/tau বদলায়নি; anatomical eye/ear human calibration হয়নি।
2. `NeuralCircuit.validatePropagationCheckpoint()` actual arbor/axon owner state mutation ছাড়া validate করে। Existing import এখন একই validator ব্যবহার করে। Variable-length physical bAP histories অক্ষুণ্ণ।
3. `OrganicBrain.validateCorticalMembraneCheckpoint()` profile binding-সহ read-only validation দেয়। Source-bound wrapper ও membrane container/entry-তে unknown fields reject হয়। Existing schemas export format অপরিবর্তিত।
4. `captureSelectedPhysicalCheckpoint`, `validateSelectedPhysicalCheckpoint`, `restoreSelectedPhysicalCheckpoint`: এক synchronous selected-owner boundary।

### Bundle-এ যা আছে

- Source-bound cortical membrane checkpoint: cell gates/ions/substrate/mitochondrial fuel+ATP child states এবং astrocyte। আলাদা duplicate metabolic payload নেই, তাই একই ATP owner-এর দুই conflicting copy import হয় না।
- Chemical junction/spine/accessory plasticity checkpoint।
- Actual cortical dendritic arbor, delayed bAP queue ও chemical-edge axon checkpoint।
- পাঁচ body/interoception/feedback/homeostasis owner।
- Scalar retina ও scalar cochlea।
- Brain/cortex/hippocampus-এর তিন oscillator state ও তাদের owned RNG।

## কঠোর boundary: একই existing anchor, restart নয়

Schema `oi.selected-physical-owners.v1`; scope `same-anchor-physical-owners-not-whole-brain`; `wholeBrainContinuation:false` বাধ্যতামূলক।

- Capture-এর সময় reported clocks aligned হতে হবে। Source membrane/arbor/axon/retina/cochlea/oscillator clocks এবং body bundle-এর reference মিলতে হবে।
- Target controller/circuit clock আগে থেকেই source-এর একই anchor-এ থাকতে হবে। Sleep flag, thalamic gate ও biological age context-ও মেলে। নতুন zero-time brain-কে 100ms snapshot দিয়ে 100ms-এ teleport করা হয় না।
- Selected owner drift repair করা যায়; unselected reported cognition/regional/circuit drift থাকলে refuse। Comparison tolerance 1e-6ms numerical roundoff, human latency/calibration নয়।
- সব source shape/config/identity/history/clock validation প্রথম import-এর আগেই সম্পূর্ণ হয়। API synchronous, কোনো await নেই। Invalid late oscillator/clock/config-এ preceding body/membrane state বদলায় না। এটি process kill/power failure-এর durable atomic commit নয়; filesystem transaction যোগ হয়নি। Caller must serialize this operation with other brain mutations।
- Successful import-এর পরে old `latestState` aggregate report invalidated হয়। Owner getters পাওয়া যায়; `exportState()`-এর জন্য পরের actual controller frame দরকার। পুরোনো report-কে restored state বলে ফেরত দেওয়া হয় না। Rejection-এ report অপরিবর্তিত।
- Getter validation detached; imported source tree পরে বদলালেও live owner বদলায় না। Reset-এর পরে capture আবার time0-তে চলে।

Unclocked junction/glial chemistry-র জন্য independent historical timestamps উদ্ভাবন করা হয়নি। Synchronous capture একই operation-এ state পড়ে; externally spliced same-shape data-এর genuine historical co-temporality বা hostile authenticity প্রতিষ্ঠিত নয়। Bundle cross-release code identity/signature-bound নয়; source/solver upgrades-এর migration/compatibility আলাদাভাবে যাচাই করতে হবে।

## যাচাই

নতুন `selectedPhysicalRecovery.test.ts`-তে ৯টি test:

- Scalar retina/cochlea JSON continuation, detached ownership, malformed/range/unknown/missing/nonfinite rejection ও reset।
- Retinal config mismatch refusal।
- Actual manifest discovery, future-root/scalar detection, read-only behavior ও explicit non-closure flags।
- Same-anchor selected clock-drift repair; unselected cognition ও controller clock অপরিবর্তিত।
- Late invalid oscillator, mismatched owner times, unknown fields ও false whole-brain claim-এ no partial mutation।
- Wrong controller context/anchor ও unselected drift refusal।
- Another matching-anchor instance-এ exact selected-state round trip।
- Fresh Node process: আগে matching0.01ms anchor তৈরি, তারপর selected bundle restore; selected snapshot digest ও পরের scalar retina/cochlea response মেলে। এটি পরের পুরো controller-frame equality বা zero-time instant restart নয়।

প্রথম development run-এ scalar tests3 pass, joint tests5 fail: numeric-only `checkpointTree` nullable cortical profile গ্রহণ করে না। Helper শিথিল করা হয়নি; source-bound profile তার নিজস্ব validator-এ, root shapes strict checks-এ ও dynamic histories নিজস্ব validators-এ রাখা হয়েছে। পরে নতুন fresh-process test-সহ focused9/9 PASS।

Final test/typecheck/build ফল ও source hashes: workspace research register `selected-physical-recovery-verification-20261026.json`। Existing Vite native-loader/__dirname, browser node:fs/node:path externalization ও chunk-size warnings আলাদা unresolved। No live browser/manual deployment verification।

Final selected regression: **১০১/১০১ PASS**, fail/skip/cancelled ০; ১৪টি file, duration19462.9412ms। নতুন৯টি control এই total-এর অন্তর্ভুক্ত; historical totals-এর সঙ্গে যোগ নয়। TypeScript `--noEmit` exit0; isolated build exit0: `outputs/selected-physical-recovery-final-check-20261026/assets/index-CuMyHycj.js`। Targeted `git diff --check` exit0, Windows newline warnings আছে। Full test suite চালানো হয়নি।

## যৌথ full recovery-এর পরের blockers

এই package-কে পুরো brain-এর restart recovery বলা যাবে না। বিশেষ করে:

1. **Base cortical continuation**: circuit time, previousVoltages, synapticCurrentTraces, metabolicDelivery, neuromodulatory/sleep/glial/regional owners এবং inherited circuit engine states-এর complete owner/config/clock inventory ও checkpoint প্রয়োজন। বর্তমান selected bundle এসব restore করে না।
2. **Controller closure**: manifest-এর omitted roots (amygdala, basalGanglia, brainstem/populations, cerebellum, cognition/learning/reasoning, CSF/glymphatic, connectome/development/molecular, muscle/NMJ/spinal, NVU, thalamus ইত্যাদি) এবং controller scalars/derived report-এর joint continuation contract বাকি।
3. **Same-owner live audio**: full-owner staged validation/restore এবং serialized mutation boundary ছাড়া disposable full-controller recording path-কে shared live worker-এর জায়গায় বসানো যাবে না। Ear/nerve/routing, language/archive/documents ও all-owner durable store-এর transaction এখনও আলাদা।
4. **Durability/promotion**: source/config-bound format, crash-safe persisted joint generation, fresh-process full-next-frame witness, abort/commit ambiguity tests, backup ও explicit staged promotion বাকি।

Next bounded package: base `NeuralCircuit` এবং inherited regional owner closure inventory; তারপর unsupported owners-এর checkpoint ও all-owner test যোগ করা। শুধু এই bundle-এ controller time বসিয়ে full restart label দেওয়া হবে না। কোনো নতুন biological mechanism বা মানব wiring/calibration এই engineering checkpoint কাজ দিয়ে সম্পন্ন হয়নি।
