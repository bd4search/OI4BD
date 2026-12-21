# Live-path audio boundary ও selected-owner restart verification

তারিখ: ২০২৬-১০-২৩। ব্যবহারকারী এই ধাপে recovery/audio pipeline চালাতে বলেছেন; সাধারণ speech model-এর data/training কাজ স্থগিত রয়েছে।

## সংশোধন

`AlignedEarBoundary.ts`-এ worker input/output-এর shared validation যোগ হয়েছে। Output-এ non-auditory membrane ও astrocyte state অপরিবর্তিত থাকতে হবে; ID/order, selected-owner elapsed time, report-versus-membrane voltage/time, ear sample count এবং finite 18-dimensional semantic frames মিলতে হবে। দুই sensory owner-এর checkpoint নিজস্ব config অনুযায়ী validate হয়। Report-এ transcription/meaning/human-equivalence সত্য করে ফেরানো গ্রহণ করা হয় না।

`runAlignedEar` dispatch-এর আগে PCM/owners ও finite positive timeout (সর্বোচ্চ ৩০ মিনিট) validate করে। Frozen validation anchor থাকে; abort input validation/dispatch-এর মাঝে ঘটলেও terminate/reject হয়। Worker error/deadline/abort কোনও সফল result নয়। সর্বশেষ worker result shared boundary দিয়ে পাস করে তবেই ফেরে।

`OrganicCognitiveLanguageEngine.processAudioAligned`-এ একই validation commit-এর আগে চলে, injected processor-এর ক্ষেত্রেও। Caller-owned PCM-এর private copy রাখা হয়: await-এর মধ্যে source buffer বদলালেও brain integration ও acoustic evidence আলাদা bytes থেকে তৈরি হয় না। Processor নিজের copy পায়; validation anchor mutate করতে পারে না। Existing rollback ও server save-before-reply contract বহাল। Biological equation, timestep বা simulation owner coverage বদলায়নি।

## বাস্তব পরীক্ষা

Final serial suite **২৯/২৯ PASS**, fail/skip ০, 34576.82 ms:

- Boundary৫: authentic output, unrelated-owner corruption, astrocyte/ID/time/voltage/feature tampering, false semantic claim, invalid timeout/PCM/owner, abort race, deadline ও mutable-PCM regression।
- Maximum upload১: 320000 sample = **২০ seconds**, ৬২৫ frame, selected sensory clocks +20000 ms; report/ear/output pass। Latest measured wall **13489.5468 ms**; earlier run 14213.9486 ms। Single-run measurements, formal speed benchmark নয়।
- Account restart১: পৃথক temporary `NW_DATA_DIR`-এ ১s actual worker upload, save; নতুন Node process-এ registry load ও পরের ভিন্ন ১s upload। Ear/filter/nerve/routing state, membrane checkpoints, acoustic reference state ও audio-conversation state uninterrupted path-এর সঙ্গে exact মিলেছে। দ্বিতীয় fixture account-এ প্রথমটির ear state যায়নি। Observation UUID/creation timestamps transcript model-এ স্বাধীনভাবে তৈরি হয়; সেগুলো exact recovery দাবি করা হয়নি।
- Existing timed-audio/language৯, client-failure৮ ও clean-chat৫ regression PASS। সাধারণ speech understanding validation নয়।

TypeScript `--noEmit` PASS। Isolated client build PASS: workspace `outputs/aligned-audio-recovery-build-20261023-a`। Existing large chunk, browser-externalized fs/path ও future config-loader warnings বহাল। Live `dist` overwrite হয়নি; browser runtime smoke test হয়নি।

## HTTP যাচাইয়ের বাধা

`manualDiagnosticsHttp.test.ts`-এর readiness assertion fail করেছে; এটিকে PASS হিসেবে গণনা করা হয়নি। পৃথক temporary server probe startup/listening log দিয়েছে, কিন্তু এই restricted session থেকে `127.0.0.1:39871/api/auth/me` request-এ **EACCES** এসেছে। Probe server বন্ধ করে process আর নেই যাচাই হয়েছে। তাই authenticated HTTP/save-failure end-to-end suite এই turn-এ verified নয়; পরীক্ষার assertion দুর্বল করা বা sandbox bypass করা হয়নি।

## কোন recovery ও timing এটি নয়

২০-second run-এ **ear + দুই sensory membrane** এগিয়েছে; controller/body-এর ২০ seconds advance হয়নি। আগের full reduced-controller 2.001s run-এর ~59.9s-কে এর সঙ্গে সরাসরি speedup হিসেবে তুলনা করা যাবে না। Microphone streaming, arbitrarily long input বা full-brain real-time processing সমাধান হয়নি। Upload limit এখনও ১–২০ seconds। Shared mutation queue-এর দীর্ঘ audio operation-ও এখনও global serialization ধরে।

Person registry format v7 unchanged। এটি existing selected-owner recovery-র stronger verification; full brain/body regional hidden state-এর cold continuation নয়। No live account data migration, live service restart বা deployment হয়েছে। নতুন source-এ পুরোনো source-bound research replay journal reject হওয়া expected; সেগুলো নিঃশব্দে migrate/overwrite করা হয়নি।

General language, independent speech transcript/meaning, whole-brain recovery ও মানব calibration এখনও অসম্পূর্ণ। Scholar Research নির্দেশনা অনুযায়ী observed behavior, unverified HTTP path ও biological claim আলাদা রাখা হয়েছে। Receipt: `aligned-audio-recovery-verification-20261023.json`।
