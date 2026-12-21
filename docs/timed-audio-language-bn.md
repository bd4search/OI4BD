# অডিওর সময়, signal routing ও নিশ্চিত পাঠ শেখানোর সংযোগ

পরবর্তী 2026-10-22 update: chat-এর audio reply-তেও “সঠিক পাঠ যুক্ত করুন” → পাঠ review → explicit confirmation যোগ হয়েছে; DevConsole-এর আগের পথও আছে। Peace/quotation থেকে sleep-control bug-এর safeguard ও বড় biological comparison: [নতুন focused audit](../outputs/organic-brain-human-comparison-20261022.md)। নিচের original timing milestone-এর তথ্য ঐতিহাসিক; general recognition এখনও সফল নয়।

## কী বাস্তবে যোগ হয়েছে

Live audio API-র নতুন পথ: PCM → নিজের ear filters/hair-drive → নিজের reduced nerve spikes → sample-clock delayed queues/synaptic conductance → দুই authoritative sensory membrane → private temporal features। আলাদা worker-এ পূর্ণ audio interval ধরে ঐ দুই কোষের বিদ্যমান chemistry/membrane integrator চলে; শুধু clock label বাড়ানো হয়নি। Worker result validate হওয়ার পরে live owners বদলায় এবং account state save সফল হলেই HTTP 200। Abort/worker failure/save failure হলে selected owners rollback হয়। Main event loop সচল থাকে; shared mutation queue অপেক্ষা করে, ফলে দীর্ঘ অডিও চলাকালে অন্য chat mutation-ও দেরি হতে পারে।

চার queue-র নাম CN/IC/MGB/cortex; এগুলো ঐ অঞ্চলের পূর্ণ neuron circuit নয়। মোট 6 ms delay ও 1 ms held readout **engineering parameters**, মানব conduction measurement দিয়ে calibrated নয়। প্রতি sample 16 kHz nerve/route tick, নির্বাচিত membrane-এর actual integration 1 ms windows ও file-ending partial window; ভেতরে বিদ্যমান সর্বোচ্চ .02 ms integration থাকে। Future window দিয়ে অতীত cell current তৈরি হয় না।

সব audio callers বদলানো হয়নি: sync গবেষণা/পুরোনো fixtures ও vocal feedback probe-এ explicit legacy-compressed path বহাল। Production `/api/brain/audio` নতুন aligned worker নেয়। `realTimeEquivalent:false` বহাল: whole brain/body/global clocks সমান সময়ে চলছে না; processing wall-clock-ও audio duration-এর সমান নয়। Cell spike counter শুধু owner-step endpoint sample; সব internal spike গণনা নয়।

## শব্দ–পাঠ–অর্থ: কোন অংশ যুক্ত, কোনটি নয়

Aligned routed conductance-এর 16 মান ও দুই membrane voltage থেকে 18-feature frame; neighbouring three-frame context দিয়ে নিজের 54-input linear CTC learner। এটি নতুন revision; পুরোনো 48-input research weights নীরবে reuse হয় না। Automatic অর্থ বোঝার প্রমাণ নয়।

অডিও upload হওয়ার পর DevConsole → **শোনা অডিওর নিশ্চিত পাঠ শেখানো** খুলুন → **সর্বশেষ শোনা অডিওর শেখার অবস্থা দেখুন** → নিজে যাচাই করা সঠিক পাঠ দিন → **আমি পাঠটি শুনে যাচাই করেছি—জুড়ে শেখান**। আপনার নিশ্চিত করা পাঠকে source-bound pair ধরে নিজের weights train হয়। বিদ্যমান bounded semantic parser বাক্যটি নিতে পারলে সেই user assertion-ও স্মৃতিতে যায়; পরে সাধারণ chat থেকে প্রশ্ন করা যায়। এটি নিজের কানে উদ্ধার করা transcript নয়।

শুধু ছোট নিয়ন্ত্রিত connection test-এর উদাহরণ: একটি অডিও ও সত্যিই সেই অডিওতে বলা `the capital of z is q` নিশ্চিত করুন; তারপর chat-এ `what is the capital of z?`। Automated test-এ synthetic tone-কে supervised label দেওয়া হয় শুধু wiring যাচাই করতে—tone সত্যিই ঐ কথা বলে না, তাই সেটি speech-recognition benchmark নয়।

Model hypothesis ব্যক্তিগত DevConsole-এ অযাচাইকৃত অনুমান হিসেবে দেখা যায়; সেটি নিজে থেকে facts/commands/identity হিসেবে চালানো হয় না। 24 finite loss-decreasing training steps, সর্বোচ্চ 8 distinct source pairs, latest pending pair 24 ঘণ্টার মধ্যে নিশ্চিত করতে হবে। একই source-এর conflicting transcript reject; duplicate-এ weights আবার বদলায় না। Whitespace trim/collapse হয়, বাংলা/ASCII সংখ্যা ও Unicode characters fold হয় না। Corpus replay আছে; পুরোনো সব শব্দ মনে রাখা বা নতুন বক্তায় generalization পরীক্ষিত নয়।

## আপনার আসল WAV-এ ফল

Original file অপরিবর্তিত; নিজস্ব PCM16 fallback-এ 11.36 s decode (header byte-rate warning)। Isolated run, production registry খোলা হয়নি:

- nerve, route ও নির্বাচিত A1/A2 interval: **11360 ms**; পুরোনো compressed cortical interval ছিল 71 ms।
- দুই cell-এর actual checkpoint clock শেষে প্রায় 11360.000000155 ms।
- এই run-এ 34196 reduced-model nerve spikes; chosen দুই কোষের ATP প্রায় 7497.74/10000 হয়েছে। এটি পুরো-brain fuel supply model দিয়ে সমন্বিত নয়।
- Ear processing সময় প্রায় 80.8 s (training বাদে, ঐ run-এর load-সহ); live একই সময়ের নিশ্চয়তা নয়। Client/worker deadline 180 s; সর্বোচ্চ প্রথম 20 s বিশ্লেষণ ও 8 MiB encoded upload limit বহাল।
- আপনার দেওয়া পাঠে 24 weight updates: loss 957.273 → 448.629। কিন্তু greedy transcript **খালি**; 141/141 character edits, training CER **100%**। এই সংযোগ speech recognition সফল করেনি।
- আপনার দীর্ঘ বাংলা ধর্মীয় বাক্যে `semanticApplied:false`; স্বয়ংক্রিয় অর্থ বোঝা হয়নি। Selected speech/ear state JSON restore exact ছিল।

এখানে ধর্মীয় উদ্ধৃতি স্বাধীনভাবে যাচাই বা অডিও থেকে transcribe করা হয়নি। Source আপনার দেওয়া audio ও transcript। Private probe workspace-root `.local-runtime/aligned-language-probe-20261021-v1/`; public report-এ লেখা/recording/feature arrays/weights নেই।

## যাচাই ও live সংস্করণ

নির্বাচিত 160 tests final serial run-এ pass, 0 fail; নতুন 9 timing/bridge tests-সহ। পুরো project suite নয়। Auth/no-store, source confirmation, invalid pair rejection, save-failure rollback, route-cut causal effect এবং fresh-process account isolation/recovery tested। একটি আগের HTTP startup-readiness failure-এর পরে unchanged standalone ও final full selected run pass; readiness assertion/timeouts দুর্বল হয়নি। TypeScript ও Vite build pass; পুরোনো build warnings বহাল।

20 s synthetic-tone maximum-duration probe-এ nerve/route/two-cell interval 20000 ms, wall time প্রায়157.0 s; 180 s worker deadline-এর মধ্যে। এটি speech বা human calibration test নয়।

18 JSON/JSONL এবং পুরোনো dist backup নিয়ে clean stop/start হয়েছে। SQLite ও document assets original স্থানে অক্ষত; বড় SQLite copy হয়নি। Restart-এর পরে whole person registry ও document jobs hash backup-এর সমান। নতুন client `index--GQX-sfi.js`; local ও Tailscale page/asset 200, login ছাড়া private review 401। ফোনে নতুন interface interaction এখনও user retry-তে যাচাই করতে হবে। Evidence: `../outputs/timed-audio-verification-20261022.json`।

## Privacy ও recovery

Raw recording রাখা হয় না; কিন্তু derived neural/acoustic features ও confirmed transcript private account checkpoint-এ রাখা হয়। এগুলোও ব্যক্তিগত তথ্য হতে পারে—“raw recording নেই” মানে “কোনো ব্যক্তিগত তথ্য নেই” নয়। Authenticated review API ব্যক্তিগত; copyable safe DevConsole report-এ শুধু bounded timing/count/loss/status থাকে।

Fresh-process registry recovery-তে paired features, transcript/weights, delayed queues ও authoritative membrane owners পরীক্ষা করা হয়। এটি whole-brain/body/axon/synapse/circuit recovery নয়। নতুন source failure বা অসম্ভব CTC alignment-এ half-trained state save করা হয় না।

## খোলা ঘাটতি

Human-calibrated outer/middle/inner ear mechanics, stochastic nerves, reconstructed brainstem/thalamus/cortex circuits ও whole-system timing; phoneme/speech recognition; all-language comprehension; speaker category inference; unrestricted reasoning; body/metabolic coupling; learned intelligible articulation/vocal planning এবং all-owner recovery এখনও অসম্পূর্ণ। CN নামের queue বা কমে যাওয়া loss দিয়ে এগুলো সম্পূর্ণ দাবি করা হচ্ছে না। নতুন external ASR/TTS service বা pretrained model যোগ হয়নি; existing runtime/browser/npm dependencies বহাল।
