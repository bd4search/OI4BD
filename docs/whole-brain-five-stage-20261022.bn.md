# Whole-brain: তথ্য → সমীকরণ/parameter → code → সংযোগ → পরীক্ষা

তারিখ: ২০২৬-১০-২২। ছয়টি চিহ্নিত Whole-brain ঘাটতি এই পাঁচ ধাপে নথিভুক্ত হয়েছে। Machine-readable record: workspace `research/human-organ-blueprint-20261022/whole-brain-five-stage-20261022.json`। এটি সব ঘাটতি সমাধান হওয়ার সনদ নয়।

## ছয়টি ঘাটতির trace

| ঘাটতি | তথ্য | সমীকরণ/parameter | Code ও সংযোগ | পরীক্ষার সীমা |
|---|---|---|---|---|
| WB1 Wiring | Atlas, sampled cortex; electrical-coupling study | Source identity, explicit g; human full graph নেই | Source-bound roles/chemical path; এবার actual reciprocal electrical current যোগ | Lesion/conservation/refinement; human full wiring নয় |
| WB2 Calibration | Selected human specimen/fits; species আলাদা | Capacitance/current/ion/ATP ledger; সব subtype rate নেই | Existing membrane/calcium/pump/metabolism | Conservation tests; held-out human subtype fit অসম্পূর্ণ |
| WB3 Time/energy | Owner/clock audit | Elapsed time, substrate balance, solver budget | Frame preflight ও substep; full audio/body scheduler নেই | Selected invariants; সব owner একসঙ্গে advance নয় |
| WB4 Language | Phonetic/semantic observations ও bounded corpus | General causal learning specification নেই | Bounded learner ও mapped cortical input | সাধারণ intent/reasoning/ভাষাবোধ প্রতিষ্ঠিত নয় |
| WB5 Sound→meaning | ছোট confirmed audio/text pairs | Existing CTC loss; full human hearing law নয় | Features→baseline; teacher text→bounded semantics | Toy learning/routing; independent general hearing নয় |
| WB6 Recovery | Selected owner/version/clock inventory | Same next input → same restored continuation | Profile-bound membrane/glia; সব region/axon/synapse নয় | Selected-owner process tests; whole-brain continuation নয় |

## এবার পাঁচ ধাপে বাস্তবায়িত mechanism: electrical coupling

### ১. তথ্য

Primary source: Galarreta ও Hestrin, 2002, [Electrical and chemical synapses among parvalbumin fast-spiking GABAergic interneurons in adult mouse neocortex](https://pmc.ncbi.nlm.nih.gov/articles/PMC129463/), DOI `10.1073/pnas.192159599`। Methods-এর conductance estimation ও electrical-coupling Results পর্যালোচিত; পুরো literature review নয়।

প্রস্তুতিটি adult mouse, মানুষ নয়। লেখকেরা isopotential-pair approximation দিয়ে conductance estimate করেছেন। ওই context-এর mean `0.203 nS`, SEM `0.044 nS`, n=14; normalized mean `0.000203 µS`। এই মান human runtime constant হিসেবে বসানো হয়নি।

### ২. সমীকরণ ও parameter

Reduced non-rectifying somatic coupling: `I_A = g (V_B − V_A)`; `I_B = −I_A`।

Unit: `µS × mV = nA`; `nA × ms = pC`। Pair current sum শূন্য। Passive electrical power `V_A I_A + V_B I_B = −g(V_A−V_B)²`; coupling নিজে ATP তৈরি করে না। এটি full ion-species diffusion বা organ-energy model নয়।

Profile-এর `electricalConnections`-এ `cellA`, `cellB`, `conductanceUs` ও evidence দিতে হয়। Regression fixture-এর g=`0.01 µS`, C=`0.1 nF`, leak=`0.001 µS` synthetic numerical control; mouse mean বা human calibration নয়।

প্রতিটি cell-এর incident conductance অনুযায়ী solver step: `h * sum(g) / C <= 0.25`; আগের `h <= 0.1 ms` সীমাও থাকে। `0.25` engineering safety factor, nonlinear active-network convergence-এর সার্বজনীন প্রমাণ নয়। Controller frame-এ 100000-এর বেশি circuit substep লাগলে state এগোনোর আগে budget error হয়।

### ৩. Code

- `ElectricalCoupling.ts`: finite, reciprocal currents।
- `NeuralCircuit.ts`: edges, actual per-cell current ও capacitance-dependent budget।
- `CorticalSubstrate.ts`: endpoint/duplicate/conductance/provenance validation; profile identity-তে electrical parameters।
- `OrganicBrain.ts`: source profile থেকে cortical edge; clock advance-এর আগে budget check। Declared PV-pair readout একই conductance ব্যবহার করে।

### ৪. সংযোগ

`source profile → actual circuit edge → paired currents → CellMembrane.step → actual voltage/owner state`। এটি শুধু synchrony score নয়। Conductance=0 control-এ transfer শূন্য হয়।

Live default fixture-তে অযাচাইকৃত নতুন edge যোগ হয়নি। আগের `GapJunction` score নিজে নতুন current route নয়; opt-in profile-এ electrical edge দিতে হবে। আলাদা conductance-সহ profile-এ partial checkpoint restore reject হয়। Stateless Ohmic edge যোগ হওয়ায় all-owner recovery সম্পূর্ণ হয় না।

Diagnostic কেবল **শেষ circuit substep**-এর current; পুরো controller interval-এর total charge/peak নয়। Spatial dendritic junction, gating/rectification ও পৃথক ion diffusion এখনও নেই।

### ৫. পরীক্ষা

`electricalCoupling.test.ts`-এ সাতটি test: units/current cancellation/passive dissipation; actual reciprocal membrane response ও conductance ablation; passive analytic refinement; tiny-capacitance budget refusal; profile/PV-readout/checkpoint binding; invalid edge rejection; budget error-এর আগে whole-brain clock/membrane অপরিবর্তিত থাকা।

Selected electrical/cortical/axon/calcium/metabolic/ATP/membrane/person-recovery regression 86/86 pass। শেষ PV-readout assertion যোগের পর focused 7/7 ও type-check আবার pass। এগুলো bounded engineering validation, মানব-সমতুল্যতার প্রমাণ নয়।

শেষ code/test পরিবর্তনের পর সম্পূর্ণ নির্বাচিত suite আবার 86/86 pass; type-check এবং live dist-এর বাইরে client build pass। Build-এ বিদ্যমান native-config compatibility, fs/path browser externalization ও large-chunk warning আছে। যাচাইয়ের receipt: workspace `outputs/whole-brain-five-stage-20261022/verification.json`।

## পরবর্তী পাঁচ-ধাপ কাজ

পূর্ণ human endpoints ও cell calibration ছাড়া graph পূর্ণ করা হয়নি। Shared audio/circuit/body scheduler, general learned language/meaning ও all-owner checkpoint এখনও implement/test প্রয়োজন। JSON record-এ প্রতিটির evidence/specification/code/connection/test-এর বাস্তব অবস্থা আলাদা আছে। Eye/Ear/Vocal runtime এই পরিবর্তনে বদলানো হয়নি।
