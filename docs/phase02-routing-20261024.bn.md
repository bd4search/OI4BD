# Phase 02 — physical routing, contacts and reset

তারিখ: ২০২৬-১০-২৪। Status: VERIFIED_BOUNDED। Scope P02a–P02e বাস্তবায়িত ও পরীক্ষিত; full human anatomy/calibration নয়।

## Mechanism ও numerical contract

### P02a Regional delay

- `PhysicalSignalDelay` emitted piecewise-linear segments-এর physical start/end timestamp রাখে। Arrival readout `s(t-delay)`; negative emission time-এ zero, discontinuity-তে নতুন interval, discarded history চাইলেই fabricated silence নয়—explicit error।
- `DistributedConnectomeArchitecture` প্রতিটি projection-এর declared delay দিয়ে actual incoming signal নেয়। Cortex→Thalamus-এর6ms metadata এখন operative। Left-edge readout দিয়ে interval integration হয়; future arrival আগে প্রয়োগ নয়।
- Internal integration maximum0.1ms; regional activity first-order relaxation। Weight update reference0.002 প্রতি0.1ms এবং trace retention0.96 প্রতি0.1ms হিসেবে elapsed-time scaled; আর API-call count নয়। এই সংখ্যাগুলো engineering defaults, human measurements নয়।
- Regional checkpoint actual pending histories, weights, traces ও metrics রাখে; delay/owner/clock/config validation before commit। Zero time learning freeze; getter actual metrics ফেরায়।

### P02b Dendritic bAP

- তিন-call buffer সরিয়ে physical signal history। Default0.3ms = explicit engineering reference3×0.1ms; optional `bapDelayMs`0.02…1000ms, human latency claim নয়।
- Local cable integration maximum0.02ms; bAP waveform held-positive বা2.5ms linear decay segment হিসেবে history-তে যায়। Tuft drive left-edge delayed value ব্যবহার করে। Arrival sampling error solver step-এর মধ্যে; full nonlinear voltage exact partition invariance নয়, refinement test আছে।
- Actual circuit arbor-কে interval-এর শুরুর soma voltage দেয়, just-computed end/future voltage নয়; নতুন spike physical history-তে এক circuit frame আগে বসে না।
- Checkpoint `oi.dendritic-arbor.v2` / `four-compartment-physical-bap-v2` actual timestamps/configসহ। Old v1 call-indexed buffer-কে timestamp অনুমান করে import করা হয়নি; explicit migration error। Account data পরিবর্তন বা legacy state মুছে দেওয়া হয়নি।
- Circuit propagation importer variable-length history-র প্রতিটি owner validate করে, তারপর পুরো bundle shape/axon validate এবং commit; late corrupt owner আগেরগুলো আংশিক বসায় না।

### P02c Multiple chemical contacts

- Explicit contact label থাকলে unique encoded connection ID; label ছাড়া duplicate pair এখন error, silent overwrite নয়। Source-profile pair-এ একাধিক contact থাকলে sourceSynapseId label হয়। Existing single-contact IDs অপরিবর্তিত। Duplicate source synapse ID এখনও reject।
- প্রতিটি contact-এর separate junction/axon/plasticity owner; checkpoint contact ID, endpoints, type ও target compartment-এ bound। Contact সংখ্যা বাড়ানো complete arbor reconstruction নয়; common axonal trunk/branch sharing এই reduced representation-এ reconstructed নয়।
- Existing document learner re-reading-এ contact পুনরায় তৈরি করত। নতুন strict duplicate contract-এ real failing control পাওয়া যায়; এখন existing contact reuse করে junction/axon/plasticity owner বাঁচিয়ে রাখে। Test-এ re-exposure encoding count বাড়ে, contact identity ও count অক্ষুণ্ণ।
- Basal ও tuft contact current আলাদা accumulate হয় এবং nA×1000→pA দিয়ে respective arbor/dendritic-computation branch-এ যায়। Direct soma injection আর tuft synapse বলে চালানো হয় না। Soma এখনও existing reduced lumped integration; full spatial cable-to-soma coupling নয়। Location resolution basal/tuft, arbitrary measured dendritic coordinate নয়।

### P02d Typed sensory routing

- Explicit Visual_Afferent/Auditory_Afferent/Somatosensory_Afferent normalized engineering ports। Raw arbitrary soma current থেকে সব modality infer করা বন্ধ। Main thalamus first-order inputs নিজ নিজ peripheral path থেকে আসে।
- Base cortical visual/auditory/touch state-এ fixed peripheral fixture সরিয়ে typed port inputs। Cortical top-down feedback পৃথক ও এখনও সক্রিয়; baseline/dark-retinal response zero হবে—এমন দাবি নয়।
- Disposable full-controller ear path auditory annotation পাঠায়; nerve/route cut-এ input zero থাকে। Default selected-two-cell live ear path full controller-এ রূপান্তর করা হয়নি।
- Other reduced sensory/world/language proxies ও full retinotopic/tonotopic anatomical pathways পরবর্তী organ/learning phase-এ খোলা; এই correction general sight/hearing নয়।

### P02e Reset

- Regional reset cold-start contract: initial weights, traces, excitation, metrics, history ও clock নতুন instance-এর সমান। GetState আর stale/non-owned metric বানায় না।
- Circuit reset contact identities/topology/config রাখে, owner state reset করে এবং microglial tracking/previous voltage পুনঃনিবন্ধন করে। Dendritic reset clears timed history।
- Reset method-এর এই contract শেখা account state স্বয়ংক্রিয় মুছে ফেলার নির্দেশ নয়। Live reset/restart/deploy চালানো হয়নি। Whole-organism exact reset/recovery নয়।

## Tests

নতুন `src/biophysics/tests/phase02Routing.test.ts`:১৮ controls। Waveform delay/discontinuity/oracle, invalid/incomplete/pruned history, premature-arrival negative control, zero-time plasticity, regional refinement, pending queue JSON restore, reset, bAP subdivisions/config/legacy rejection, contact independence/overwrite prevention/branch-current units, actual soma-boundary timing, source-profile/checkpoint identity, typed sensory controls ও actual-controller edge। Fresh Node process-এ regional ও dendritic pending queue থেকে same next checkpoint পুনরুৎপাদন আছে। Synthetic fixture = numerical oracle, human validation নয়।

Existing propagation recovery assertions নতুন timed-history shape-এ update; pending positive signal ও invalid-value rejection checks অক্ষুণ্ণ। প্রথম নতুন test-এ already-expired prefix-কে invalid ধরা হয়েছিল; fixture সংশোধিত যাতে actual needed emitted interval missing হলে reject চায়। সেই প্রথম failed run final pass-এর বিকল্প নয়।

## Results

Final core suite১৯৮/১৯৮ PASS, failure০/skip০, duration89974.3819ms। Core implementation/test১১টি file hash run-এর আগে/পরে একই। এরপর document caller compatibility fix-এর পৃথক২/২ test PASS (re-reading ও large-text batch checkpoint/resume), duration28334.1235ms। Caller fix-এর পরে routing/replay/propagation৩২/৩২ পুনরায় PASS; এগুলো core suite-এর overlap, অতিরিক্ত৩২ unique test নয়। Distinct selected passing tests মোট২০০; নতুন controls১৯ (routing১৮+re-reading১)।

Final TypeScript `tsc --noEmit` exit0; isolated Vite build exit0: `outputs/phase02-release-check-2ac78dff`, asset `assets/index-BnN-oiL4.js`। Production dist অপরিবর্তিত। Vite config-loader/__dirname, browser-externalized node:fs/node:path ও large chunk warning রয়ে গেছে; সমাধান দাবি নয়। Selected diff whitespace check exit0।

Witness: regional declared6ms;0.02ms-এ excitation0;6.2ms-এ≈0.000255013। Default bAP0.3ms first-reported arrival0.32/0.31/0.305ms for0.02/0.01/0.005ms steps—one-step sampled numerical latency, measured human latency নয়। Pending queues actual checkpoint থেকে fresh Node process-এ same next result দিয়েছে।

Structured receipt/source hashes/exact commands: workspace `research/human-organ-blueprint-20261022/phase02-routing-verification-20261024.json`। No account migration, server restart, live deployment, external pretrained service বা new human-calibration claim। Next P03: stock/flux ও resource/vascular coupling।
