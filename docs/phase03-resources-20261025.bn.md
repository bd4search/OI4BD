# P03 — reduced resource accounting ও vascular→fuel সংযোগ

তারিখ: ২০২৬-১০-২৫। Status: VERIFIED_BOUNDED। এটি পুরো মানব brain/body metabolism সম্পন্ন হওয়ার দাবি নয়। No live deployment, restart, account merge বা stored-state migration করা হয়নি।

## সংশোধন

1. NeuralCircuit-এর glial/BBB input আর lifetime `totalGlutamateAbsorbed` নয়। বর্তমান active excitatory contact-এর cleft concentration-এর equal-contact mean ব্যবহার হয়। Inhibitory transmitter glutamate বলে uptake হয় না। এটি volume-weighted tissue pool নয়।
2. Current lactate support হলো এই interval-এর actual accepted neuronal transfer / (dt × eligible recipient count × 50 model molecules/ms), bounded [0,1]। আগের delivery ভবিষ্যৎ support latch করে না। Glymphatic/energy regulatory input-ও একই current support পায়। 50 হলো existing default shuttle model-এর capacity, human measurement নয়।
3. AstrocytePopulation-এ glutamine conversion-কে lactate delivery বলা বন্ধ হয়েছে। এই population neuronal recipient-এ transfer করে না; actual delivery counter বর্তমানে zero। Historical uptake এখনও historical diagnostic; current support-এ uptake/ms যায়।
4. Outer NeurovascularUnit-এর previous-frame CBF/baseline gain actual cortical delivery-তে পৌঁছায়। Effective flow=min(1, previous cortical flow × upstream gain), gain [0,2.5]। Arterial O2/glucose availability এরপর supply সীমিত করে। Explicit `oxygenGlucose` delivery/flow fields এখনও intentional experimental overrides।
5. Glial regulatory engine zero dt-তে no-op; nonfinite/negative optional signals mutation-এর আগে reject করে।
6. `CellularRespiration.getBudgetSince(before, elapsedMs)` read-only interval audit: stocks, interval amounts, per-ms rates, carbon/O2/glucose/lactate/ATP residuals আলাদা। Existing checkpoint schema বদলায়নি।

## সমীকরণ ও boundary

- ΔO2 pool = delivered O2 − consumed O2।
- Δglucose pool = delivered glucose − oxidized glucose − fermented glucose।
- Δlactate pool = received lactate + 2 fermented glucose − oxidized lactate।
- O2 consumption = 6 oxidized glucose + 3 oxidized lactate; CO2 production একই পরিমাণ।
- Generated ATP molecules = 30 oxidized glucose + 2 fermented glucose + 14 oxidized lactate। Selected yields আগের reduced model assumptions, নতুন মানব calibration নয়।
- Actual coupled circuit test-এ external glucose carbon = glial+neuronal carbon storage change + neuronal CO2; glial sent lactate = neuronal received lactate; ΔATP stock = regenerated − consumed।
- Per-owner diagnostic roundoff bound = 128×Number.EPSILON×max(1,30×largest snapshot value,generated ATP molecules)। Cumulative snapshot subtraction-এর roundoff scale অন্তর্ভুক্ত। Circuit coupled test tolerance relative 1e-7।
- Budget snapshots একই owner/scale-এর, reset/import ছাড়া নেওয়া caller contract। Rewound cumulative counters ও zero-time transfer reject হয়; identity authentication নয়।
- Incoming molecules external reservoir boundary থেকে আসে; normalized body signals finite vascular inventory নয়। Glial proton/water/ATP chemistry এখানে সম্পূর্ণ নয়।

## যাচাই

Final combined Node tests: **118/118 PASS**, fail/skip 0; duration 13998.9497ms। নতুন phase03 controls **9**। Files:

`phase03Resources`, `metabolicCoupling`, `metabolicCheckpoint`, `energyOwnership`, `bodyLoopRecovery`, `personMetabolicCheckpoint`, `propagationRecovery`, `phase02Routing`, `snapshotRestoreAtomicity`, `controllerReplay`, `phase01ElapsedTime` — সব `.test.ts`।

অতিরিক্ত `phase101To104Verification.ts`: PASS। TypeScript `tsc --noEmit`: exit 0। Isolated Vite build: exit 0, `outputs/phase03-release-check-20261025`, bundle `index-BBfyDMsH.js`। Existing __dirname/native-loader, node:fs/path browser externalization ও chunk-size warnings রয়ে গেছে। Selected tracked diff whitespace check exit 0।

Tests cover changing supply/oxidation, actual glia-neuron carbon and ATP budget, phantom amount detection, counter-reset/zero-time rejection, historical-signal regression, real outer-NVU intervention, deprivation/rescue, existing fresh-process checkpoint continuation ও routing। No real human metabolic recording fitted in P03।

## এখনও যেগুলো সম্পূর্ণ নয়

Current glutamate statistic true tissue extracellular concentration নয়; Astrocyte uptake এখনো synaptic cleft owner থেকে molecule removal/volume-resolved shared chemistry নয়। এই mechanism P07-এ খোলা। Population layer-এর current uptake score-ও reduced regulatory model। Whole-body finite blood reservoirs, physical heart/lung plant, full mass/energy chemistry P08/P09-এ খোলা। NVU gain engineering bridge: displayed ml/min নামটিকে single-cell molecules হিসেবে সরাসরি ব্যবহার করা হয়নি। Full clock/recovery, human wiring/calibration, সাধারণ ভাষা/শ্রবণবোধও এই phase-এর বাইরে।

পরের roadmap phase P04: enduring brain বনাম speaker/source identity; existing account state স্বয়ংক্রিয় merge নয়।
