# ক্ষমতা ও অভিজ্ঞতাভিত্তিক association — ২০২৬-১০-২৬

পরবর্তী integration update: [ক্ষমতা–শেখা–wiring বর্তমান অবস্থা](capacity-learning-and-wiring-status-20261026.bn.md)। Target ছাড়া pattern-assembly allocation এবং opt-in anatomy→learning path এখন আছে। নিচের v8 ও supervised-only package historical; সাধারণ semantics ও পূর্ণ human calibration এখনও সমাধান নয়।

## বাস্তবে যা যুক্ত হয়েছে

GrowingAssociativeMemory এখন HippocampusCircuit-এর owned child। OrganicBrain.learnExperience দিয়ে structured cue/target শেখানো এবং recallExperience দিয়ে উদ্ধার করা যায়। Controller-এর hippocampal step-এ এই child's clock ও recall-drive decay এগোয়। Recall drive বাস্তব Associative_B1 cortical membrane-এর existing feedback-current port-এ যায়; শুধু UI label নয়।

নতুন পথে feature ID সরাসরি sparse registry-তে থাকে; আটটি slot-এ hash/projection হয় না। অভিজ্ঞতায় প্রয়োজনীয় feature node ও cue→target edge তৈরি হয়। ৬০০ অভিজ্ঞতায় ৬০২ feature ও ৬০১ connection থাকে; প্রথম ও শেষ অভিজ্ঞতার cue দুটোই উদ্ধার হয়। পুরোনো আট-feature EC/DG/CA3 ও document vector, এবং max256 trace substrate compatibility-এর জন্য অপরিবর্তিত আছে। অর্থাৎ সব representation পরিবর্তিত হয়েছে বলা হচ্ছে না।

## সমীকরণ ও সীমা

প্রতিটি coactive cue a ও supervised target b-এর update:

`w_next = w + learningRate * a.activation * b.activation * (1 - w)`

একাধিক cue-এর weighted outgoing connections দিয়ে target score পাওয়া যায়। এটি bounded local coactivation learning; full spiking/dendritic learning, timing-dependent plasticity অথবা মানব-পরিমাপের সমীকরণ নয়। অদেখা context-এ পরিচিত cue থাকলে association transfer হয়; সম্পূর্ণ অপরিচিত cue-তে উত্তর বানায় না। একই অভিজ্ঞতার ID আবার দিলে reinforcement হয় না। পৃথক ID বাস্তব independent evidence-এর প্রমাণ নয়। sourceId attribution সংরক্ষণ করে; স্বাধীন সত্যতা বা authenticated source প্রতিষ্ঠা করে না।

Default engineering budget: 65536 feature, 1000000 connection, 100000 experience; learningRate0.2, recall decay20ms, cortical feedback gain0.5। এগুলো human calibration নয়। Constructor-এ budget বেছে নেওয়া যায়। প্রয়োজনমতো allocation এই বাজেটের মধ্যে; অসীম capacity, RAM-independent performance বা স্বয়ংক্রিয় runtime budget migration নয়। Budget overflow হলে mutation-এর আগেই explicit rejection; silent truncation/eviction নেই।

## Validation ও recovery

Duplicate/overlapping feature, sparse holes, nonfinite/out-of-range activation, conflicting experience ID এবং unsupported checkpoint fields reject হয়। Numeric scripts আলাদা থাকে। Export detached; import graph/history/config/time validate করে তারপর replace করে। Outgoing index validated graph থেকে rebuild হয়। Connection weight interventions অনুমোদিত, কিন্তু episode evidence ও edge observation counts মিলতে হয়।

Hippocampus checkpoint v2 নতুন child রাখে; selected physical owners v8-এ সেটি nested। পুরোনো v1–v7 selected formats guessed state দিয়ে upgrade হয় না। এটি same-anchor selected physical recovery; full-controller restart নয়। Standalone learner-এর fresh Node process-এ পরের learning update/recall সমান পাওয়া গেছে। Production shared/personal persistence নতুন child স্বয়ংক্রিয়ভাবে save করছে—এমন দাবি নেই।

## পরীক্ষা

নতুন growingExperienceLearning.test.ts: ১২/১২ PASS। Growth, held-out cue/context combination, learned-edge ablation, duplicate idempotence/order canonicalization, bounded strengthening, atomic resource rejection, numeric identity, malformed inputs, detached exact continuation, invalid checkpoint, actual cortical feedback-current causality এবং fresh-process continuation।

Combined selected regression: **311/311 PASS**, 28 test file, fail/skip/cancelled0, duration105952.3419ms। এই total-এর মধ্যেই নতুন12টি আছে। TypeScript এবং isolated build-এর ফল verification receipt-এ আছে। Phase28–30,31–33,58–60 verification PASS। Full suite, mobile/browser interaction বা live deployment পরীক্ষা নয়।

Isolated build: `outputs/growing-experience-learning-check-20261026`, bundle `index-DplMhLke.js`। Existing Vite native-config/__dirname, browser fs/path externalization ও chunk-size warning আছে। Production dist/live server, accounts ও database/WAL বদলানো হয়নি।

## এখনও প্রয়োজন — এই পরিবর্তনকে পূর্ণ ভাষা/মানব brain বলা যাবে না

- Feature/target ID perception অথবা supervision থেকে দিতে হয়; নতুন শব্দের অর্থ, স্বতন্ত্র ধারণা ও ontology নিজে আবিষ্কার হয়নি। Named-feature allocation ≠ জৈব neurogenesis।
- Chat/audio/eye থেকে স্বয়ংক্রিয় representation extraction, held-out natural-language/speech generalization এবং durable shared-writer transaction integration বাকি। নতুন API আছে বলেই live chat এই নতুন পথে শিখছে না।
- Inhibition/homeostasis, dendritic credit assignment, contradictory context discrimination, sleep-driven consolidation এবং learning-এর metabolic cost এই নতুন graph-এ পূর্ণাঙ্গ নয়।
- Every organ/mechanism, মানব wiring/calibration, সব অংশের exact recovery বা মানুষের সমান বুদ্ধি প্রতিষ্ঠিত নয়।

## গবেষণার সঙ্গে সম্পর্ক

[Berron et al., 2016](https://pubmed.ncbi.nlm.nih.gov/27445136/) human dentate-gyrus pattern separation-এর evidence দেয়; এই sparse graph-এর parameter/calibration দেয় না। [Mikulasch et al., 2021](https://pubmed.ncbi.nlm.nih.gov/34876505/) computational spiking networks-এ local dendritic balance নিয়ে কাজ করে এবং pairwise Hebbian learning-এর সীমা দেখায়। এখানে তাদের dendritic equations বাস্তবায়িত হয়নি। গবেষণার এই পার্থক্যগুলো missing mechanism শনাক্ত করতে ব্যবহৃত হয়েছে, মানব-equivalence দাবি করতে নয়।
