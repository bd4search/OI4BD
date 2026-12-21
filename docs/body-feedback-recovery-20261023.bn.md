# Selected body–feedback bundle ও oscillator RNG recovery

তারিখ: ২০২৬-১০-২৩। WB6/WB3-এর সীমিত implementation; পুরো brain–body restart নয়।

## নতুন actual-owner checkpoint

- `OrganicBodySystemEngine`: সব organ signal, energy/glucose/hydration/fatigue এবং actual clock। Reset-এর extra undefined `recoveryCapacity` key সরানো হয়েছে; new/reset state এখন একই canonical shape।
- `InteroceptiveEncodingEngine`: encoding/prediction/arousal/coherence ও clock।
- `BrainBodyClosedLoopEngine`: autonomic/endocrine/correction/allostatic state ও clock।
- `BrainBodyHomeostasisEngine`: integrated homeostatic state। এই model-এ নিজস্ব clock field নেই; clock বানিয়ে দেওয়া হয়নি।
- `WholeOrganismHomeostasisEngine`: homeostatic/integration state ও clock।

`BodyLoopRecovery.ts`-তে পাঁচটি owner-এর strict detached checkpoint, normalized signal range এবং reference-time validation আছে। সব owner validate হওয়ার পর commit হয়। Late invalid organism field, unknown field, clock mismatch বা `allBrainOwnersIncluded:true` দিলে আগে owner বদলায় না।

## Controller-এ সংযোগ ও নিরাপত্তা

`OrganicBrain.exportBodyLoopCheckpoint()` এবং `importBodyLoopCheckpoint()` actual owner-গুলো ব্যবহার করে। Import-এর reference time হলো চলমান controller-এর **আসল** clock। Cortex/cell clock drift থাকলে import reject হয়; শুধু body/feedback-এর drift থাকলে একই reference-time-এর পুরোনো selected bundle restore করা যায়। Controller/circuit time বাড়িয়ে snapshot-এর সঙ্গে মিলিয়ে দেওয়া হয় না। পুরোনো সময়ের body bundle বর্তমান controller-এ বসানোও reject হয়।

Selected import-এর পরে latest report-এর পাঁচটি physiology field নতুন owner readout দিয়ে refresh হয়। অন্য brain subsystem restore হয়েছে—এমন দাবি করা হয় না। Clock audit এখন interoception, closed-loop এবং organism-homeostasis-এর actual clock-ও পড়ে। `allOwnersAudited:false` বহাল।

এটি cold restart-এর complete token নয়। নতুন zero-time brain-এ nonzero-time body snapshot বসিয়ে পুরো brain recovery বলা যাবে না। সব cortical, hippocampal, thalamic, neuromodulatory, regional ও body owner-এর সমন্বিত checkpoint/validation/commit এখনও প্রয়োজন।

## Sleep-wave randomness

`NeuralOscillator`-এর sleep ripple আগে প্রতি step-এ global `Math.random()` ব্যবহার করত। এখন optional uint32 seed-সহ owned LCG32 generator ব্যবহৃত হয়; mode, clock, population state, LFP, initial seed, generator state এবং draw count checkpoint হয়। Default constructor একবার random initial seed নেয়; পরে ripple draw সব owner-এর অধীনে। Reset একই owned seed-এ ফিরে যায়। Mode reset-এর আগের আচরণ অপরিবর্তিত।

এটি engineering pseudorandom sequence—মানব neural noise-এর calibration নয়, cryptographic generator-ও নয়। `dt=0` বা invalid frame draw consume করে না। অন্য subsystem-এর random IDs/queues বা external effects এই checkpoint-এ ঢোকেনি। Class-টির একাধিক instance থাকলে প্রতিটির checkpoint আলাদা করে aggregate করতে হবে; account snapshot-এ স্বয়ংক্রিয়ভাবে যোগ হয়নি।

## যাচাই

- `bodyLoopRecovery.test.ts`: ৭টি test। Prescribed external brain drives-এ পাঁচটি actual owner coupled করে ৪০০ ms warm-up, JSON restore, তারপর variable elapsed time-এ ১২০টি continuation step exact compare; late corruption/clock guards/reset shape/report freshness এবং actual regional drift audit। এটি পুরো `OrganicBrain`-এর numerical continuation test নয়।
- `oscillatorRecovery.test.ts`: ৪টি test। Different-seed target-এ JSON restore-এর পর ৩০০টি sleep ripple sample exact match; zero/invalid time, reset sequence, seed independence এবং corrupt RNG/mode rejection।
- নতুন ১১টিসহ selected suite **৬৮/৬৮ PASS**, fail/skip০, ২৪৩৪৫.৩৪৬৩ ms। `tsc --noEmit` PASS। Receipt: `body-feedback-recovery-verification-20261023.json`।

## এখনও খোলা

পূর্ণ all-owner recovery coordinator ও live persistence integration হয়নি। দীর্ঘ recording-এর full-controller audio worker, performance/stability/energy validation এবং সাধারণ language/independent speech-to-meaning এই ধাপে বাস্তবায়িত হয়নি। User-এর voice recording দিয়ে নতুন speech validation হয়নি। Full repository suite/build/server restart/deploy বা account migration করা হয়নি।
