# Cellular population recovery — ২০২৬-১০-২৬

## সম্পন্ন bounded layer

Inherited NeuralCircuit101to104-এর পাঁচটি actual owner এখন একই selected transaction-এ:

- NeuronPopulationEngine: default ১২ excitatory + ৪ inhibitory cell; প্রতিটির retained activity এবং পূর্ণ existing CellMembrane child checkpoint।
- AstrocytePopulationEngine: default৬ cell; potassium, glutamate/glutamine, sodium load ও বিদ্যমান carbon ledger।
- GlialMyelinPopulationEngine: default৪ cell; myelin, spacing, velocity ও support state/config।
- MicrogliaPopulationEngine: default৩ cell; phenotype, debris, clearance এবং registered synapse-এর actual pruning/activity/tag ledger।
- CellularPopulationIntegrationEngine: নিজস্ব accumulated clock ও retained integration report।

Default fixture-এ ২৯ cell ও একটি integration owner। Core circuit-এর আগের৬ membrane-এর সঙ্গে এগুলো একই cell নয়; private population owner-কে core map-এ merge করা হয়নি। এই layer-এর recovery যোগ হওয়া full-human cell census/circuit reconstruction নয়।

## Validation / clock / ownership

প্রতিটি population-এর cell count/ID/order constructor topology-র সঙ্গে exact bind। Neuron cell-এর E/I পরিচয় immutable। Child config matching নিজস্ব validator-এর; কোনো arbitrary object hydration বা missing-field default নেই। Microglial registration IDs ও actual ledger-এর সম্পূর্ণ exact membership/order পরীক্ষা হয়; duplicate/foreign/omitted records reject। Reset-এর সময় registry পুনর্গঠন করার বিদ্যমান নিয়ম রেখে restore-এ reset/re-register করা হয় না।

Standalone population checkpoint নিজস্ব timeMs ফেরাতে পারে, নতুন process-এও। Neuron-এর membrane clocks population clock-এর সঙ্গে numerical1e-6ms-এর মধ্যে মেলে। Integration-এর দুটি stored time একই হতে হয়। Microglia-র currentTimeMs একটি external input timebase: standalone-এ সেটি accumulated dt-এর সমান ধরে নেওয়া হয়নি। Joint circuit checkpoint-এ population clocks circuit anchor-এর সঙ্গে মেলে এবং activity timestamp future হতে পারে না।

Circuit group একই existing clock-এ repair করে; target selected population drift source দিয়ে ফেরানো যায়, কিন্তু inconsistent source clock refuse হয়। সব child/population/group validation শেষ হওয়ার আগে প্রথম import হয় না। Late error-এ আগের cell, membrane, body বা fluid state আংশিক restore হয় না। Caller concurrent mutations serialize করবে; এটি in-memory synchronous atomicity, disk/crash atomicity নয়।

OrganicBrain selected physical format এখন **v6**, cellularPopulations field-এ পুরো supported layer। v1–v5-তে নতুন state নেই; explicit migration-required refusal, guessed defaults নয়। Production/shared-preview bundlev3 আলাদা এবং অপরিবর্তিত। Controller time rewrite বা zero-time whole-brain restart নয়। latestState report invalidate করার আগের নিয়ম বজায়।

## পরীক্ষায় পাওয়া reset defect ও সংশোধন

প্রথম new21 tests-এর20 pass হয়। Failure: NeuronPopulation reset-এর পরে fresh constructor-এর checkpoint-এর সঙ্গে membrane reversal cache মেলেনি। Diagnostic diff-এ eNa/eK/eCl/eCa, IonGates ENa/EK ও calcium/chloride reversal caches আগের stepped ion state থেকে থেকে যাওয়ার প্রমাণ পাওয়া যায়।

CellMembrane constructor ও reset boundary-তে existing syncDynamicReversalPotentials দিয়ে configured/current reset ion state-এর সঙ্গে caches সামঞ্জস্য করা হয়েছে। কোনো timestep, gate activation, ATP consumption, membrane threshold বা leak recalibration যোগ করা হয়নি। Passive constructor-ও coherent caches দিয়ে শুরু করে; active default numerical dynamics অপরিবর্তিত। reset(false)-এ Vm অক্ষুণ্ণ রাখার নিয়ম বজায়। নতুন active/passive reset, zero-step ও next-step equality tests আছে। Assertion/tolerance শিথিল করে defect লুকানো হয়নি।

## Verification

নতুন cellularPopulationRecovery.test.ts: **২৫টি test**। Driven JSON continuation/reset, strict malformed/missing/extra/nonfinite validation, detached ownership, topology/E-I identity/config, late-child atomic refusal, pending-tag-to-pruning continuation, registry, external-vs-joint clock, empty topology ও group repair।

Causal controls: restored potassium next extracellularHomeostasis বদলায়; retained neuron activity next populationActivity বদলায়; restored myelin state next velocity/support-এ থাকে। Population-এ actual recipient না থাকায় phantom lactate delivery counter তৈরি হয়নি। এগুলো explicit software initial-state interventions, natural learning বা মানব validation নয়।

একটি fresh Node process-এ পাঁচটি owner-এর JSON checkpoint import করে একই controlled next input দিলে একই serialized next result পাওয়া গেছে। এটি tested population continuation; পরের পুরো-controller state equality নয়।

Final combined selected regression: **২৭২/২৭২ PASS**, fail/skip/cancelled0; ২৫টি test file, duration46235.0036ms। নতুন২৫ এই total-এর অংশ; আগের207/63 ফল আবার যোগ নয়। TypeScript --noEmit exit0। Phase101–104, phase18–20, phase21–24 verification PASSED। Isolated Vite build exit0:
outputs/cellular-population-recovery-check-20261026/assets/index-bUYIp1RN.js।

Existing future native-config/__dirname, browser node:fs/node:path এবং large-chunk warnings রয়ে গেছে। Targeted git diff --check exit0; Windows newline warnings। Full suite, browser/mobile, HTTP/live deployment বা all-owner durable restart এ ধাপে যাচাই হয়নি। Source hashes/commands/results research/cellular-population-recovery-verification-20261026.json-এ।

## Updated matrix ও পরের সীমা

Actual default inventory এখনো৩৭ controller root/১৫৭ inherited cortical field; cortical partial/uncovered field123 থেকে118। এটিকে118 missing organ বলা যাবে না—map/config/nested owner মিশ্র field inventory। Machine-readable matrix research/cellular-population-owner-matrix-20261026.json; API presence নিজে recovery proof নয়।

পরের group: অবশিষ্ট regional/cognition/memory owner dependencies এবং hippocampus internals। Full brain durable restart, original human wiring/calibration, সাধারণ ভাষা/শ্রবণবোধ, eye/ear/vocal reconstruction বাকি। এই package existing population dynamics-এর checkpoint; নতুন per-cell glia-neuron fuel recipient/biological connection invent করা হয়নি। Population-এর existing per-call potassium increment/tagging ও কিছু zero-dt semantics বদলানো হয়নি। Live server, accounts, database/WAL, Tailscale ও memory migration অপরিবর্তিত।
