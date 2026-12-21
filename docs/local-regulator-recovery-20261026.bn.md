# Dendritic/AIS ও selected glial recovery — selected v3

তারিখ: ২০২৬-১০-২৬। Bounded local package, NOT DEPLOYED। Live server/account memory/DB/WAL/shared production format বদলায়নি। কোনো HTTP restore endpoint, stored-state migration বা automatic legacy upgrade যোগ হয়নি।

## এই ধাপে যা সম্পন্ন

ছয়টি existing model-এর authoritative private state-এ versioned export/validate/import যোগ হয়েছে:

1. `DendriticComputationEngine`: basal/tuft drive, temporal/spatial/NMDA coincidence, calcium plateau, bAP facilitation ও nonlinear/branch output। Voltage proxies stored second copy নয়; actual state থেকে আগের নিয়মে derive হয়। Tau/threshold/plateau config compatible হতে হয়।
2. `AxonInitialSegmentEngine`: threshold adaptation, **fractional refractoryRemainingMs**, after-hyperpolarization ও lastSpike flag। Report-এর refractory boolean দিয়ে হারানো interval অনুমান করা হয় না। Config mismatch, invalid ranges ও contradictory last-spike/refractory state reject হয়।
3. `Oligodendrocyte`: myelination, node spacing, conduction proxy, ATP/K support ও target config। Existing producer-এর reset-zero এবং zero-step-computed baseline দুই shape সমর্থিত; spacing/velocity/support relation যাচাই হয়। Comparison roundoff128×EPS ও1e-12 signal bound engineering tolerance, মানব error bar নয়।
4. `GlialMetabolicInteractionEngine`: actual support/activity/demand ও extracellular concentration proxy। Fraction fields[0,1], কিন্তু glutamate/potassium finite nonnegative—4.5mM-কে ভুলভাবে fraction1-এ clamp করা হয় না।
5. `Microglia`: phenotype, debris/cumulative clearance এবং **প্রতিটি synapse-এর activity timestamp/transmission/tag/pruned ledger**। Derived count report-কে পূর্ণ state বলা হয়নি। Safe nonnegative integer counters, unique IDs ও pruning/tag consistency লাগে।
6. `ComplementSynapseSurveillance`: sparse per-synapse C1q/C3/drive/protection records। Duplicate/foreign identity ও invalid signal hierarchy reject হয়।

Biological equations, parameter defaults, solver timestep বা existing call/event behavior বদলায়নি। এই models এখনও reduced software approximations, human-calibrated reconstructions নয়। Existing AIS zero-time event initiation, dendritic plateau floor, oligodendrocyte zero-step recomputation ও microglial call-indexed tagging-কে এই checkpoint package দিয়ে time-consistent physiology বলে প্রতিষ্ঠা করা হয়নি।

## Circuit-local joint group

`NeuralCircuit.export/validate/importLocalRegulatorCheckpoint()` তিনটি per-neuron map ও তিনটি selected glial owner একসঙ্গে ধরে। Schema `oi.circuit-local-regulators.v1`।

- Map count, exact neuron identity/order ও per-owner config bound।
- Microglial ledger-এর IDs actual chemical connections-এর সঙ্গে মেলে; future activity timestamp refuse। Complement records sparse হতে পারে, কিন্তু foreign edge নয়।
- Source/target-এর existing circuit anchor মেলে; clock rewrite হয় না। Component-এর independent time counter না থাকলে নতুন timestamp বানানো হয়নি।
- Every map/member/ledger validate হওয়ার আগে first import হয় না। Caller-owned object retained নয়। এটি synchronous in-memory rejection atomicity, process-crash/filesystem durability নয়। Caller অন্য mutation-এর সঙ্গে serialize করবে।
- Inventory-তে এই ছয় root এখন `local-regulator-owners`; cortical hierarchy এখনও partial। Base+inherited field inventory আগের মতো actual157 fields, completeness score নয়।

## Selected physical format v3

আগের selected physical bundle-এ `localRegulators` যুক্ত; `captureSelectedPhysicalCheckpoint()` এখন `oi.selected-physical-owners.v3` ফেরায়। v1/v2-তে missing state ছিল, তাই explicit migration-required refusal; fabricated default দিয়ে auto-upgrade নয়। Production/shared-session bundle v3 একটি **আলাদা format**, সেটি বদলায়নি। পুরোনো research artifacts untouched।

Same existing controller/circuit anchor ও context requirement থাকে। Success-এ aggregate report invalidated হয়; পরের actual frame নতুন report materialize করে। New zero-time brain-এ পুরো controller/state teleport, all-owner instant restart বা next-whole-controller equality দাবি নয়। Existing fresh-process selected-state test এখন v3 payload নিয়েও pass।

## পরীক্ষায় ধরা inactive-axon validation bug

Existing circuit kernel unprotected pruned connection-এর axon/synapse step skip করে। ফলে সেই axon-এর **local integration time থেমে থাকে**, যদিও controller/body/membranes এগোয়। আগের blanket axon-clock-equals-global guard legitimate pruned checkpoint reject করত।

সংশোধন:

- সবসময়-চলা selected owner-এর clock আগের মতো anchor-এ মেলে।
- Pruned ledger **এবং** checkpointed PNN protection-এর actual `isProtectedFromPruning()` predicate দিয়ে inactive edge নির্ধারিত হয়।
- শুধু genuinely inactive edge-এর non-future local clock anchor-এর পিছনে থাকতে পারে। Clock catch-up বা time rewriting করা হয়নি।
- Active edge-এর lag, protected-pruned edge-এর lag এবং future axon time reject হয়। Numerical tolerance1e-6ms, human latency নয়।

Test-এ pruning flag একটি explicit initial-state intervention; সেটিকে ঐ কথোপকথনে প্রাকৃতিক learning/pruning-এর প্রমাণ বলা হয়নি। Standalone microglia test আলাদাভাবে two pending tags থেকে next call-এ actual pruning continuation যাচাই করে।

## Tests / evidence

নতুন `localRegulatorRecovery.test.ts`: **১৮টি control**। Standalone JSON continuation, hidden AIS interval, retained dendritic plateau, myelin/support reset shapes, concentration distinction, pending pruning/active phenotype/debris, sparse complement ledger, malformed/config/foreign/future rejection ও detached ownership পরীক্ষা হয়েছে।

দুটি causal test actual circuit step ব্যবহার করে:

- Restored dendritic plateau পরিবর্তনে next real soma integration বদলায়।
- একই suprathreshold soma voltage-এ restored AIS refractory interval আলাদা হলে next initiation decision আলাদা হয়। Threshold নামিয়ে assertion pass করানো হয়নি।

Development run15/18 pass ছিল। তিনটি কারণ আলাদা করা হয়েছে: AIS fixture-এর default soma আসলে subthreshold ছিল (controlled suprathreshold fixture করা হয়েছে); JSON source artifact-এ existing signed-zero normalization-এর কারণে raw pre-serialization snapshot comparison ভুল ছিল; এবং উপরের inactive-axon validator-এর বাস্তব defect। JSON round-trip test এখন decoded artifact-এর exact values-এর সঙ্গে তুলনা করে, numeric tolerance শিথিল করে না। JSON -0 sign রাখে না—এই package full bitwise IEEE-state recovery দাবি করে না। Reject/no-mutation tests original snapshot equality বজায় রাখে।

Final selected regression **১৪২/১৪২ PASS**, fail/skip/cancelled0; ১৯টি file, duration35880.1844ms। New18 controls এই total-এর অন্তর্ভুক্ত; historical totals যোগ নয়। Dedicated `phase18To20Verification.ts` এবং `phase21To24Verification.ts`: PASSED। TypeScript `--noEmit` exit0। Isolated Vite build exit0: `outputs/local-regulator-recovery-check-20261026/assets/index-DRlKNU-Z.js`। Existing native-loader/__dirname, browser node:fs/node:path ও large-chunk warnings রয়ে গেছে। Targeted whitespace check exit0, Windows newline warnings। Full suite/browser/live deployment verification হয়নি।

Source hashes ও exact commands: workspace research `local-regulator-recovery-verification-20261026.json`। Source-fingerprinted historical replay journals across code revisions require compatibility/reconstruction checks; নতুন source-এ পুরোনো journal silently relabel হয়নি।

## এখনও খোলা / পরের package

এটি সব glia বা whole-brain recovery নয়। BBB, ependymal/ECM, neuromodulator, CSF/glymphatic এবং inherited astrocyte/microglial/oligodendrocyte populations, বহু cognition/memory/regional engine এখনও joint bundle-এর বাইরে। পরের bounded group: তাদের authoritative state/config/checkpoint invariants এবং next-step continuation। এরপর all-owner circuit/controller closure, durable commit, same-owner live audio এবং verified deployment। Human wiring/calibration ও সাধারণ ভাষা/শ্রবণবোধ এই engineering কাজের মাধ্যমে সম্পূর্ণ হয়নি।
