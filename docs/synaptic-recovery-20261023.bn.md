# Synaptic junction ও chemical-edge recovery

তারিখ: ২০২৬-১০-২৩। WB6-এর component implementation; whole-brain restart/recovery নয়।

## এই ধাপে বাস্তবায়িত

`SynapticJunction`-এর actual postsynaptic spine checkpoint এবং নিচের ১১টি owner-এর config, dynamic state ও cached result সংরক্ষণ/পুনরুদ্ধার:

1. NeurotransmitterPool: **unrounded** RRP/reserve ও release/recycling counters।
2. PresynapticCalciumReleaseEngine: channel, nanodomain calcium ও SNARE readiness।
3. SynapticVesicleRecyclingEngine: pending, coated, uncoating, refilling, ready/completed pools।
4. VesicleDockingPrimingEngine: docked, primed, super-primed readiness।
5. PresynapticReleaseMachineryEngine: targeting, organization, readiness, clamp এবং hidden asynchronous trace।
6. PostsynapticReceptorEngine: ligand/opening/desensitization/inhibition এবং GABA-B-এর actual nested GPCR state।
7. NeurotransmitterLifecycleEngine: precursor/storage/loading/cleft state।
8. RetrogradeSignalingEngine: 2-AG/NO suppression state।
9. SynapticPlasticityEngine: weight/protein এবং hidden metaplasticity threshold shift।
10. HomeostaticSynapticScalingEngine: estimated rate ও scale factor।
11. SynapticStateMemoryEngine: efficacy/biochemical/structural/consolidation/decay traces।

Circuit edge-এ junction-এর বাইরে আলাদা `NMDAReceptor`, `PlasticityEngine` (pre/post timing ও causal protection window-সহ), `RetrogradeSignaling` ও `PerineuronalNets`-ও snapshot-এ আছে। Inhibitory edge-এ অনুপস্থিত excitatory owner বানিয়ে দেওয়া হয় না।

নতুন circuit API: `exportSynapticCheckpoint`, `validateSynapticCheckpoint`, `importSynapticCheckpoint`। Connection ID/endpoints/type/target compartment/inhibitory multiplier এবং child parameter compatibility যাচাই হয়। সব edge validate হওয়ার আগে live owner commit হয় না। Junction-এর late spine বা nested GPCR failure-ও earlier owners বদলায় না। Dynamic direction enum fresh owner's initial label-এর সঙ্গে তুলনা না করে permitted enum-এর বিরুদ্ধে যাচাই হয়।

## সংশোধিত তিনটি bug

- `SynapticJunction.step(..., dt=0)` release/docking/machinery বদলাতে পারত; এখন validated zero-time complete no-op।
- আগের nonzero spine input পরের frame-এর receptor current শূন্য হলেও থেকে যেতে পারত; এখন প্রতিটি positive frame-এ weighted input, শূন্যসহ, সেট হয়।
- Continuous replenishment-এ RRP=০.৬ থাকলে round করে ১টি vesicle release করে pool negative হতে পারত; quantal release এখন available whole-vesicle count অতিক্রম করে না। Pool-এর display count নয়, actual fractional count checkpoint হয়।

এগুলো numerical/model consistency repair; biochemical equations বা human kinetics-এর validation নয়।

## পরীক্ষা

নতুন `synapticRecovery.test.ts`-এ ১১টি test: চার receptor type-এর JSON continuation, fractional RRP, nonzero recycling history, potentiation/depression/scaling enum ও hidden traces, late corruption atomicity, zero-time, stale injection, circuit accessory continuation এবং inhibitory ownership/weight mismatch। একই runtime/input/step schedule-এ পরবর্তী tested state/result exact comparison হয়।

চালানোর command (main project folder):

```powershell
node --import ./node_modules/tsx/dist/loader.mjs --test src/biophysics/tests/synapticRecovery.test.ts
```

Final verification: নতুন ১১টিসহ selected suite **৮৪/৮৪ PASS**, fail/skip ০, ৩৮০৫১.৯৫১৮ ms। এর মধ্যে Phase12–14 ও Phase15–17-এর direct verification script দুটি Node test-file entry হিসেবে গণনা হয়েছে; তাদের ভেতরের assertion আলাদা test হিসেবে গণনা করা হয়নি। `node ./node_modules/typescript/bin/tsc --noEmit` PASS। Full repository suite চালানো হয়নি। Receipt: `synaptic-recovery-verification-20261023.json`।

## খোলা কাজ ও নিষেধ

এটি account persistence-এ চালু করা হয়নি। Selected synaptic import circuit/controller/body clock, axon, dendrite, membrane বা regional state rewind করে না; `wholeCircuitContinuation:false` explicit। আগের propagation/membrane checkpoint আলাদা আছে। এগুলো একত্রে সব owner validate/commit করা, glial/regional/queue/RNG ও body/controller recovery এবং full audio worker continuation এখনও প্রয়োজন।

সাধারণ language/reasoning, নতুন audio-র independent transcript/meaning, human wiring/calibration বা full-length audio–body validation এই কাজ দিয়ে সমাধান হয়েছে বলা হচ্ছে না। Production build, server restart বা account-data migration করা হয়নি।
