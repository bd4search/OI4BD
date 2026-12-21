# ক্ষমতা, শেখা ও anatomy wiring — একত্র বর্তমান অবস্থা

পরের completed package: [learning-content durability ও real HTTP restart](learning-content-durability-and-http-20261026.bn.md)। Shared preview bundlev4 এখন scoped শেখা content ধরে রাখে; anatomical runtime/full restart নয়। নিচের “production persistence হয়নি” সীমা default/live mode-এর জন্য এখনও সত্য।

এই নোট আগের growing-experience ও anatomy-calibration package-এর পরে করা সংযোগগুলোর বর্তমান হিসাব। **পূর্ণ মানব brain wiring, সব cell subtype-এর calibration বা সাধারণ ভাষা/অর্থ শেখা সম্পূর্ণ হয়নি।** নিচের completed অংশ এবং অবশিষ্ট অংশ আলাদা। Live app deploy বা account/data migration করা হয়নি।

## এবার যে integration ঘাটতি বন্ধ হয়েছে

### ১. আগে থেকে target/category না দিয়েও pattern assembly

`AdaptiveAssemblyMemory` নতুন অভিজ্ঞতার sparse feature দেখে cosine prototype similarity দিয়ে একটি existing assembly নেয় অথবা নতুন `@assembly:N` ID তৈরি করে। Category name, উত্তর বা label দিতে হয় না। পরে actual learned cue→assembly weights দিয়ে recall হয়; prototype similarity কেবল eligible context বাছাই করে। Learned edges zero করলে একই history/prototype রেখেও recall হারায়।

এটি automatic **feature-pattern grouping**, স্বাধীন অর্থবোধ নয়। Sensor feature দিতে হয়; “soft”, “দেশ”, “নাম” ইত্যাদির অর্থ নিজে বোঝে—এমন দাবি নেই। নতুন internal ID মানেই biological neuron জন্ম বা ধারণার মানবসম অর্থ তৈরি নয়। Cosine threshold0.65, local learning rate, gain ও feature scale engineering assumptions।

নতুন পথে8-slot hashing বা256-episode eviction নেই।300টি disjoint observation-এ300 assembly এবং600 feature থাকে। একই ID আবার দিলে weight বাড়ে না; source/payload conflict reject হয়। পরিচিত feature নতুন context-এ match করতে পারে; অচেনা/অসঙ্গত pattern-এ abstain হয়। Distinct observation ID সত্য/independent evidence প্রমাণ নয়।

`OrganicBrain.observeExperience({id,sourceId,features})` ও `recallAssembly(features)` actual owned hippocampal assembly memory ব্যবহার করে। Guided `learnExperience` আগের মতো আছে। Legacy আট-feature EC/CA3/document parser এবং capped trace path বাদ বা নীরবে বদলানো হয়নি। Guided ও unlabelled learner-এর budgets আলাদা; RAM অসীম নয়।

### ২. Anatomy আর disconnected research module-ই নয়

`AnatomicalLearningBridge` constructor-এ **explicit opt-in** করলে MorphologyCable-কে actual OrganicBrain-এর hippocampus owner-এর child হিসেবে রাখে। Current-electrode input→native cable voltages→signed sparse node features→assembly recall/learning→existing hippocampal feedback→actual Associative_B1 membrane injected current—এই causal path আছে। এটি measured human tract mapping নয়; source cell-এর neuron subtype/role ধরে নেওয়া হয়নি এবং existing cortical cell প্রতিস্থাপন হয়নি।

```ts
const brain = new OrganicBrain({
  anatomicalLearning: {
    profile: sourceBoundPassiveProfile,
    readoutNodes: ['1', '2'],
    activationScaleMv: 10,
    minimumActivation: 0.00001,
  },
});
brain.queueAnatomicalInput(new Map([['1', -0.01]]), true);
brain.step(0.1); // ms; এক-frame input consume হয়
brain.queueAnatomicalInput(new Map([['1', -0.01]]), false);
brain.step(0.1); // শেখা ছাড়াই পরের response recall
```

এটি simulation electrode current (nA), chat text বা raw MP3 decoder নয়। `true/false` explicit learning mode। Input না দিলে pending electrode current শূন্য হয়; cable voltage নিজস্ব passive dynamics-এ চলতে থাকে। First exposure-তে আগে থেকে শেখা দাবি করা হয় না: recall learning-এর আগে হয়। নতুন frame শেখা পরের উপযুক্ত cue-তে কাজে লাগে।

Feature extraction-এ configured baseline থেকে deltaV-এর sign ও scaled magnitude ব্যবহার হয়। এটি spike coding, human receptive-field physiology বা calibrated synaptic route নয়। Silent/below-floor input-এ নতুন assembly হয় না। Disconnected SWC fragment নিজে থেকে অন্যটির সঙ্গে যুক্ত হয় না।

### ৩. Shared clock ও joint selected checkpoint

Anatomical cable, assembly learner ও parent hippocampus একই requested interval এগোয়; clock report-এ `anatomy:cable` এবং `learning:assemblies` আছে। Prepare phase cable solve/learning capacity checks detached state-এ করে; budget বা malformed input ব্যর্থ হলে controller/body clock এগোনোর আগেই rejection হয়। Unexpected downstream biological failure-এর full rollback দাবি নেই।

Hippocampus checkpoint **v3**, selected physical owners **v9**। Cable voltages, source-bound geometry/parameters, readout configuration, pending electrodes/learning mode, ordered observation evidence, learned weights এবং assembly prototype পুনর্গঠনের তথ্য jointly থাকে। Optional anatomy enabled/disabled configuration mismatch reject। পুরোনো selected v1–v8 explicit migration-required refusal পায়; invented/default owner state দিয়ে upgrade নয়।

এক regression-এ দেখা যায় নতুন reported clocks-কে selected owner হিসেবে classification করা হয়নি, যদিও checkpoint child-এ ছিল। তাই valid hippocampal drift repair প্রত্যাখ্যাত হচ্ছিল। এখন কেবল checkpointed `learning:assemblies` ও `anatomy:cable` clocks explicit selected হিসেবে চিহ্নিত; controller/unselected clocks teleport করার অনুমতি দেওয়া হয়নি। Existing failing test অপরিবর্তিত রেখে code সংশোধন ও নতুন anatomy-drift test যোগ হয়েছে।

## Real-data পরীক্ষা কী প্রতিষ্ঠা করেছে

আগের matched Allen specimen488386504-এর12975-point,22-root passive forest actual OrganicBrain-এর opt-in child হিসেবে চালানো হয়েছে। Readout1/2/9221-এ soma-connected দুই port response দেয়; disconnected root9221 feature বানায় না। Controller/anatomy clock মেলে; source voltage থেকে target-label ছাড়া assembly তৈরি ও পরের response recall হয়। Joint checkpoint দিয়ে একই পরের anatomy/learning state পাওয়া গেছে।

আগের তিন held-out sweep-এর conditional passive voltage fit এখনও আলাদা evidence; এই integration তার equations বা fitted density পাল্টায়নি। সেটি active human-cell, independent donor অথবা complete brain wiring validation নয়। Source unit scaling, axial resistivity ও missing morphology fragment-এর uncertainty বজায় আছে।

## এখনও খোলা — পুরো দুটি লক্ষ্য complete বলা যাবে না

| অংশ | অবশিষ্ট |
| --- | --- |
| সাধারণ শেখা | Text/audio/image থেকে ব্যাপক semantic feature discovery, causal/world-model reasoning এবং নতুন ধারণার ভাষাগত অর্থ বোঝা হয়নি। New assembly ID-কে factual answer করা হয়নি। |
| Biological learning | Dendritic credit assignment, inhibition/homeostatic regulation, full STDP, structural growth, replay এবং learning-এর metabolic cost নতুন graph-এ পূর্ণ নয়। |
| Human wiring | সব অঞ্চলের measured inter-neuron contacts, verified same-cell geometry/physiology join, sign/receptors/strength/delay ও feedback calibration অনুপস্থিত। Allen cell-কে H01 neuron ID বলে mapping করা হয়নি। |
| Cell-specific active dynamics | সব neuron/glia subtype-এর gates, channels, calcium/pump/temperature-dependent parameters এবং spatial channel distribution fitted নয়। Passive fit তার বিকল্প নয়। |
| Energy ও deployment | Cable-এর electrical current ATP/vascular supply-এর সঙ্গে mechanistically সম্পূর্ণ coupled নয়; report-এ `energyLoopIntegrated:false`। Default chat/server explicit opt-in নেয়নি; production durable shared/person persistence নতুন owner save করছে না। |
| Recovery | এই selected same-anchor joint continuation ও nested-owner fresh-process replay; পুরো controller/brain–body exact restart নয়। |

## Verification ও পরিবর্তনের সীমা

`anatomicalLearning.test.ts`-এ11টি নতুন পরীক্ষা: automatic allocation/held-out context,300-assembly growth, lesion, source/id guards, context abstention, prototype reconstruction, detached staging, actual cortical-current effect, pre-clock budget failure, pending-electrode exact continuation, drift repair এবং fresh-process next response/learning। Real-data test-এ actual human morphology controller ownership-এর নতুন case আছে।

বড় regression, TypeScript ও isolated build-এর final ফল `research/human-organ-blueprint-20261022/capacity-wiring-joint-verification-20261026.json`-এ। Full suite/browser/mobile/live deployment পরীক্ষা নয়। আগের notes/receipts historical; সেগুলোর “standalone only”,v8 ও counts বর্তমান package-এর ফল নয়। Production dist, accounts, database/WAL ও live server বদলানো হয়নি। Hosted AI, third-party speech recognition বা pretrained model যোগ হয়নি।

Final selected regression: **340/340 PASS**,32টি file, fail/skip/cancelled0,105102.8489ms। TypeScript exit0। Final isolated build exit0: `outputs/anatomy-learning-joint-final-check-20261026/assets/index-CLVIvHpG.js`। Phase28–30,31–33,58–60 verification PASS। Existing Vite native-config/__dirname, browser fs/path externalization ও chunk-size warnings আছে।
