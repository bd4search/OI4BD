# Whole-brain foundation: বাস্তব সংশোধন ও খোলা সীমা

২০২৬-১০-২৩-এর independent-calculation ও passive-circuit correction: `whole-brain-independent-calculation-20261023.bn.md`।

সর্বশেষ পাঁচ-ধাপ trace ও actual electrical-coupling implementation: `whole-brain-five-stage-20261022.bn.md`। আগের role-mapping কাজের পর opt-in explicit electrical edge থেকে প্রকৃত membrane current যোগ হয়েছে; full human wiring বা shared whole-brain scheduler এখনও সম্পূর্ণ নয়।

তারিখ: ২০২৬-১০-২২। এটি সীমিত engineering implementation; সম্পূর্ণ মানব মস্তিষ্ক নয়।

## এবার যা বাস্তবায়িত হয়েছে

- `OrganicBrain({corticalSubstrate: profile})` দিয়ে fixed six-cell fixture-এর পরিবর্তে ছোট, স্পষ্টভাবে দেওয়া cortical circuit তৈরি করা যায়। সাধারণ constructor ও live account আগের fixture-তেই থাকে।
- প্রতিটি cell-এর source identity, subtype, parameter evidence এবং পরীক্ষার conditions বাধ্যতামূলক। বড় source ID string হিসেবে অক্ষত থাকে।
- Area-density mode-এ area, specific capacitance ও leak density স্পষ্ট দিতে হয়; অথবা explicit passive RC parameters দিতে হয়। এগুলো actual membrane constructor-এ যায়, শুধু UI label নয়।
- প্রতিটি সংযোগের source synapse ID, polarity, normalized weight, compartment ও bounded axon discretization লাগে। Imported inhibitory weight actual current multiplier-এ ব্যবহৃত হয়। পুরোনো caller-এর multiplier 1 অপরিবর্তিত।
- অনুপস্থিত endpoint, duplicate identity/edge, conflicting transmitter/receptor, negative conductance, non-finite value ও unsafe ID প্রত্যাখ্যাত হয়।
- Profile-bound **partial membrane** checkpoint অন্য profile-এর একই নামের cell-এ restore হতে পারে না। সব owners validate হওয়ার পরই membrane/glia restore হয়। এটি axon/synapse/brain-controller continuation নয়।
- Invalid controller dt, non-finite sensory current/threat/motor input clock বা subsystem এগোনোর আগেই প্রত্যাখ্যাত হয়। অন্য nested input-এর পূর্ণ validation বা arbitrary runtime failure-এর rollback এখানে দাবি করা হয়নি।

Profile source/evidence metadata ব্যবহারকারীর সরবরাহ করা; এটি independent verification নয়। Runtime-এ এখনও default gates, pumps, dendrites ও glia আছে বলে `allowModelAssumptions: true` স্পষ্ট অনুমোদন লাগে। `false` দিলে measured-only human reconstruction হিসেবে চালু করা হয় না।

## ছয়টি মূল ঘাটতির অবস্থা

| ঘাটতি | এই কাজের পর অবস্থা | এখনও যা প্রয়োজন |
|---|---|---|
| মানব wiring | Source-bound ছোট circuit-এর প্রবেশপথ হয়েছে; default ছয় কোষ অপরিবর্তিত | যাচাইকৃত human endpoints, geometry units, cell mapping, conductance, delay, feedback এবং regional readout binding |
| Cell-specific calibration | Per-cell electrical config actual membrane-এ যায় | সব subtype-এর kinetics, calcium, pump, metabolism ও glial calibration |
| সময় ও শক্তি | Invalid controller frame আগে ঠেকে | Audio worker ও পূর্ণ circuit/body/perfusion-এর একক scheduler, timing convergence ও energy conservation যাচাই |
| সাধারণ ভাষাবোধ | এই patch-এ সম্প্রসারিত হয়নি | উন্মুক্ত ভাষা, intent, quotation, emotion ও context শেখার স্বাধীন পরীক্ষা |
| শব্দ থেকে অর্থ | এই patch-এ স্বাধীন speech recognition তৈরি হয়নি | নতুন speaker/utterance-এ held-out transcription, meaning, correction ও learning পরীক্ষা |
| Full recovery | Profile-bound cortical membrane checkpoint হয়েছে | Axon, synapse/plasticity, all regional owners, pending events, clocks ও RNG-সহ exact continuation |

কোনো সারিকে সম্পূর্ণ মানব-সমতুল্য হিসেবে বন্ধ করা হয়নি।

## ব্যবহার ও সুরক্ষা

প্রবেশপথ `src/biophysics/CorticalSubstrate.ts`; synthetic উদাহরণ `src/biophysics/tests/corticalSubstrate.test.ts`। Fixture-এর সংখ্যাগুলো মানব তথ্য নয়। Validated profile-এর একটি pair-এ একটিমাত্র connection, সর্বোচ্চ 32 neurons এবং 128 connections সমর্থিত। এটি full connectome loader নয়।

`inspectStructuralConnections` কেবল endpoint completeness পরীক্ষা করে। Structural synapse record থেকে নিজে weight/delay বানিয়ে executable circuit তৈরি করে না। এতে `runnableElectricalCircuit: false` থাকে।

Custom profile এখন person registry বা aligned-audio worker-এ পাঠানো হয় না। Audio-র `Sensory_A1/A2` এখনও legacy নামনির্ভর। Brain controller-এর sensory/association/PV readout ও linguistic sensory-input path এখন optional explicit `roles` mapping অনুসরণ করে; mapping না থাকলে সেই role unbound থাকে। তাই এই profile API দিয়ে arbitrary human cells বানালেই integrated hearing/meaning পাওয়া যাবে না।

`exportCorticalMembraneCheckpoint()` / `importCorticalMembraneCheckpoint()` কেবল profile ও cortical membrane/astrocyte owners-এর জন্য। `wholeBrainContinuation: false` ইচ্ছাকৃত। Validated recipe comparison-এ JSON object key order গুরুত্বপূর্ণ নয়; source identity, role assignment, array order ও physical configuration অবশ্যই মিলতে হবে। পুরোনো unbound membrane API বিদ্যমান callers-এর জন্য রয়ে গেছে; নতুন guard-কে সব legacy restore path-এর সুরক্ষা বলা যাবে না।

## পরের নির্ভরশীল কাজের ক্রম

1. Known-small circuit-এর role binding ও owner inventory সম্পূর্ণ করে সব readout প্রকৃত cell owner-এ যুক্ত করা। অনুপস্থিত anatomy বানানো নয়।
2. একই input-এ timestep refinement, audio/controller clock alignment এবং body-to-neuron fuel conservation দিয়ে shared scheduler যাচাই করা। শুধু দীর্ঘ সময় step করাকে সমাধান বলা নয়।
3. সেই scheduler-এর সব state owners-এর export/validate/import ও নতুন process-এ exact continuation test যোগ করা।
4. নিজস্ব paired audio/transcript training-এর আলাদা train/validation/test split এবং নতুন utterance/speaker পরীক্ষা; মুখস্থ reference match-কে স্বাধীন ভাষাবোধ বলা নয়।

এই কাজ চলমান server restart, account migration বা production database modification করেনি। Isolated build live `dist`-এর বাইরে রাখা হয়েছে। যাচাইয়ের receipt workspace-এর `outputs/whole-brain-foundation-20261022-v1/verification.json`-এ।

## পরবর্তী Whole-brain-only সংশোধন: explicit cortical roles

`roles` object-এ canonical controller role-এর সঙ্গে actual source-cell ID bind করা যায়। Allowed roles: `Sensory_A1`, `Sensory_A2`, `Associative_B1`, `Associative_B2`, `Inhibitory_PV1`, `Inhibitory_PV2`। এটি anatomy discovery নয়; সরবরাহ করা engineering assignment। Existing profile-এর জন্য field optional, default fixture-এ আগের ছয়টি binding অপরিবর্তিত।

- Unresolved target, unknown role, এক cell-এ একাধিক role, excitation/inhibition mismatch ও PV-role-এ non-PV subtype reject হয়।
- Mapped sensory voltage bilateral controller readout-এ, mapped association voltage hippocampal cue-তে এবং mapped association owner feedback-current target-এ যায়। এগুলো আগের reduced controller logic; নতুন anatomical circuit নয়। Gap-junction score-এ mapped PV voltage ব্যবহৃত হয়; এই mapping patch নতুন physical gap-junction transport যোগ করে না।
- Linguistic input mapped sensory owner-এ পৌঁছায়; legacy cell না থাকলেও তার নামে current হারিয়ে যায় না। এটি ভাষার অর্থ শেখার নতুন model নয়।
- Role অনুপস্থিত হলে missing-role list থাকে; অনুপস্থিত sensory role থেকে 0.05 fabricated readout বা অনুপস্থিত PV pair থেকে perfect synchrony দেখানো হয় না। অন্যান্য regional proxy/baseline এখনও আছে।
- Custom circuit-এ unresolved injected owner clock/owner এগোনোর আগে reject হয়। তিনটি বিদ্যমান explicit afferent controller input আলাদা label হিসেবে অনুমোদিত।
- Partial checkpoint-এ role identity-ও বাঁধা থাকে; অন্য role map-এ restore reject হয়। একই recipe-এর JSON key order বদলালে আর অকারণে reject হয় না।

যাচাই: আটটি নতুন role-binding test-সহ নির্বাচিত regression 70/70 pass; type-check এবং isolated client build pass। Build-এ Vite native-config compatibility, browser fs/path externalization ও large-chunk warning আছে। Receipt: workspace `outputs/whole-brain-roles-20261022/verification.json`।

এখনও খোলা: পূর্ণ human wiring ও subtype calibration; সব regional owner-এর causal routing; shared audio/circuit/body scheduler ও energy delivery; সাধারণ ভাষা/শব্দ-অর্থ শেখা; all-owner exact recovery। Live account এখনও legacy fixture; custom profile ওই account-এ deploy/migrate করা হয়নি।
