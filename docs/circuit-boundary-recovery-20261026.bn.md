# Cortical history ও sensory-region recovery — selected v2

পরবর্তী package: `local-regulator-recovery-20261026.bn.md`। Current selected physical formatv3-তে dendritic/AIS ও selected glial ledgers যুক্ত, inactive-pruned axon clock guard সংশোধিত; final142 selected tests pass। নিচের v2 description ও124-test receipt আগের source-hash-bound historical evidence। Full restart এখনও open।

তারিখ: ২০২৬-১০-২৬। Bounded local implementation; NOT DEPLOYED। আগের selected physical recovery package-এর পরের ধাপ। Live account/DB/WAL/shared persistence file/server বদলানো হয়নি। নতুন API কোনো live HTTP route-এ যুক্ত হয়নি।

## Actual cortical inventory

`NeuralCircuit.getRecoveryOwnerManifest()` actual instance-এর own fields enumerate করে। TypeScript inheritance-এর মাধ্যমে তৈরি base + regional fields একই instance-এ থাকে; নতুন inventory সেগুলিও দেখে। Current default `NeuralCircuit185to188`-এ **১৫৭টি field** পাওয়া গেছে। এটি ১৫৭টি স্বাধীন biological subsystem বা সমগ্র মানব brain-এর enumeration নয়।

Map-entry API inventory-তে actual ছয় neuron/arbor/AIS/subtype/oligodendrocyte/dendritic-computation owner এবং সাত chemical connection দেখা যায়। Default genesis-এ voltage history ছয়টি, current trace map ফাঁকা; actual stepping-এর পরে trace থাকে। Field name, implementation name, map ID ও checkpoint-method presence ছাড়া state values inventory-তে ফেরে না। Exporter/step/import call হয় না।

নতুন regional owner বা field যোগ হলে `not-in-selected-bundle` হিসেবে ধরা পড়ে। `OrganicBrain.getRecoveryOwnerManifest()` এখন এই cortical inventory-ও দেয়। `nestedChildClosureAudited:false`, `wholeCircuitContinuation:false` ও method-presence-not-proof flag অক্ষুণ্ণ। Connection-এর junction/axon bundle থাকলেও connection ও inherited regional hierarchy-কে পুরো covered বলা হয়নি। কোনো percentage-completeness metric নেই। এটি diagnostic API; public network endpoint যোগ হয়নি।

## ১. Runtime boundary checkpoint

`NeuralCircuit.export/validate/importRuntimeBoundaryCheckpoint()`:

- Schema: `oi.circuit-runtime-boundary.v1`।
- Actual `previousVoltages` map, sparse excitatory `synapticCurrentTraces` map, oxygen/glucose/oxidative-capacity delivery fractions রাখা হয়। Unknown duplicate trace IDs, inhibitory/foreign trace owners, missing/reordered voltage owner identities, nonfinite values ও invalid delivery reject হয়।
- Neuron IDs, chemical endpoints/type/compartment এবং electrical-edge conductance-সহ topology একই হতে হবে। Numeric electrical conductance শুধু finite হলেই চলবে না—configuration equality লাগে।
- Circuit time anchor রাখা হয়; importer **circuit clock পরিবর্তন করে না**। Target-কে আগে থেকেই একই সময়ে থাকতে হয়। Shape/config/delivery/history validation শেষ হওয়ার আগে map বা control বদলায় না।
- Sparse map-এর অনুপস্থিত trace-কে fabricated complete history বলা হয়নি। Receiving clone বদলালে live owner বদলায় না। Reset আগের মতো history clear করে।

**Actual causal tests:** দুইটি otherwise matching circuit-এর একটির restored trace0.4 বাড়িয়ে পরের0.01ms frame চালালে next trace difference0.35×0.4 হয়—বিদ্যমান recurrence-এর independent prediction। Target membrane response-ও আলাদা হয়। Restored delivery0 করলে পরের frame-এর actual neuronal oxygen-delivery counter বাড়ে না, supplied control-এ বাড়ে। এটি report echo নয়।

`previousVoltages` বর্তমানে retained tracking map; reviewed RHS actual pre-step voltage আলাদা `preVoltages` map থেকে নেয়। সেটির serialization-কে নতুন কার্যকর spike-detection mechanism বলে দাবি করা হয়নি। Actual next-step influence trace ও delivery intervention-এ পরীক্ষা হয়েছে।

## ২. তিন sensory regional owner-এর checkpoint

`VisualSensoryProcessingEngine`, `AuditorySensoryProcessingEngine`, `SomatosensoryProcessingEngine`-এ explicit version/model/state export, validate ও import যোগ হয়েছে। `NeuralCircuit`-এ `export/validate/importSensoryRegionCheckpoint()` তিনটি owner একসঙ্গে prevalidate করে।

- Finite [0,1] state, exact required keys ও supported model label লাগে। Foreign model/missing/extra/range/nonfinite data reject হয়।
- Visual-এর existing exponential20ms response এবং auditory/touch-এর existing Euler20ms response **বদলায়নি**। Model labels এই numerical difference ধরে রাখে। এই package auditory/touch-এর global timestep convergence বা general sensory understanding সমাধান নয়।
- Auditory `importState` compatibility entrypoint একই strict state validator ব্যবহার করে; legacy state payload shape অপরিবর্তিত। নতুন checkpoint format আলাদা schema/model wrapper।
- এই তিন regional model-এর independent accumulated clock নেই; timestamp বানিয়ে বসানো হয়নি। Exact local next-response equality একই input/dt sequence-এর জন্য পরীক্ষা হয়েছে, human calibration নয়।

## ৩. Selected joint format v2

`captureSelectedPhysicalCheckpoint()` এখন `oi.selected-physical-owners.v2` দেয়। আগের physical owners-এর সঙ্গে `circuitBoundary` এবং `sensoryRegions` আছে। All selected validation প্রথম live import-এর আগেই শেষ হয়। Late regional corruption বা bad history-তে preceding membrane/body/propagation/oscillator owners বদলায় না। আগের same-anchor/controller-context restriction এবং report invalidation contract থাকে।

পুরোনো **selected v1**-তে নতুন history/region data ছিল না। Importer explicit migration-required error দেয়; missing state fresh default দিয়ে পূরণ করে v2 label বসায় না। এটি experimental selected format-এর version change—production/shared-session bundle v3 format, পুরোনো live memories বা legacy data migration নয়। পুরোনো selected-v1 artifact নিজে থেকে rewritten হয়নি।

Existing fresh-process selected-recovery test এখন v2 snapshot-এর digest-ও যাচাই করে; target process আগে matching anchor তৈরি করে। নতুন zero-time brain-এ full instant restore বা পরের পুরো controller frame-এর exact equality এখনও প্রতিষ্ঠিত নয়।

## Verification

নতুন `src/biophysics/tests/circuitBoundaryRecovery.test.ts`-এ **১০টি control**: তিন local sensory continuation, malformed/detached/reset controls, boundary identity/config/time validation, actual trace recurrence intervention, actual fuel-delivery intervention, inherited inventory, v1 refusal ও v2 joint atomic rejection। আগের selected9টি control-ও বজায় আছে।

প্রথম focused run19/19 PASS। একটি পরের type-check-এ test-এর union-state indexed mutation `never` হিসেবে ধরা পড়ে; explicit numeric-record test view দিয়ে typing ঠিক হয়েছে, runtime validation/assertion শিথিল হয়নি। Final receipt: research `circuit-boundary-recovery-verification-20261026.json`। Full test suite বা live deployment নয়।

Final selected regression: **১২৪/১২৪ PASS**, fail/skip/cancelled0, ১৮টি test file, duration28512.8093ms। New10 controls এই total-এর অন্তর্ভুক্ত; historical counts-এর সঙ্গে যোগ নয়। TypeScript `--noEmit` exit0। Isolated Vite build exit0, `outputs/circuit-boundary-recovery-check-20261026/assets/index-Daxkj6sK.js`। Existing native-loader `__dirname`, browser `node:fs/node:path` ও large-chunk warnings রয়ে গেছে। Targeted tracked whitespace check exit0 (Windows newline warnings)। No live browser/deployment verification।

## পরের bounded package

Cortical continuation এখনও partial। Map-owned dendritic computation/AIS/oligodendrocyte, glial/BBB/CSF/glymphatic/neuromodulator owners এবং বহু inherited cognition/memory/learning/body/population regional state এই bundle-এর বাইরে। Inventory-তে প্রত্যেকটি খোলা থাকে।

পরের কাজ: ওই owner-গুলোর authoritative private-state/config ও validation invariant audit, প্রয়োজনীয় checkpoint, তারপর next-whole-circuit-frame witness। তার পরে controller/body/ear/language/document/archive-এর all-owner durable recovery ও live promotion। শুধু circuit time hydrate করে omitted dynamics-কে restored বলব না। No new human wiring/organ mechanism/calibration implemented by these checkpoint changes।
