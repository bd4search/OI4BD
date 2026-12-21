# Whole-brain clock audit — ২০২৬-১০-২৩

## পরীক্ষায় ধরা ও সংশোধিত bug

আগে `OrganicBodySystemEngine.step(.01 ms)`-এ body clock ০.১ ms এগোত। দশবারে brain/controller ০.১ ms কিন্তু body ১ ms হতো। `dt=0`-তেও state বদলাত। নতুন তিনটি regression test প্রথমে তিনটিই fail করেছে; runtime সংশোধনের পরে pass। Test tolerance শিথিল করা হয়নি।

সংশোধন: elapsed time আর minimum-step clamp দিয়ে বাড়ানো হয় না। Relaxation fraction এখন `-expm1(-dt/tau)`; এটি একই exponential equation-এর numerically stable রূপ, নতুন human parameter নয়। Invalid/negative/overflowing time mutation-এর আগে reject; zero elapsed time exact no-op। Nonlinear target প্রতি frame-এ পুনর্গণিত হয়, তাই body-এর সব state exact partition-invariant দাবি করা হচ্ছে না।

## Actual owner audit

`OrganicBrain.getOwnedClockReport()` controller, base cortical circuit, body এবং প্রতিটি cortical membrane-এর actual clock পড়ছে। ১e-৬ ms comparison tolerance engineering roundoff tolerance, physiological latency নয়। Detached report কোনো clock catch-up বা state recovery করে না। দুই sensory owner আলাদাভাবে advance হলে drift ধরা পড়ে। এটি বর্তমানে programmatic diagnostic API; chat UI-তে debug output যোগ করা হয়নি।

## এখনও খোলা

- Ear worker শুধু selected membrane checkpoint ফেরায়; controller, full circuit ও body একই audio interval advance করে না।
- প্রথম run-এ InteroceptiveEncodingEngine, BrainBodyClosedLoopEngine, BrainBodyHomeostasisEngine, WholeOrganismHomeostasisEngine এবং WholeSystemHomeostasisEngine-এর minimum timestep clamp খোলা ছিল। পরের run-এ ওই পাঁচটি এবং OrganicBodyStateEngine সংশোধিত হয়েছে; নিচে নতুন verification আছে। অন্য সব regional model-এর সময়/feedback audit এখনও শেষ নয়।
- Clock report unlisted regional owners, synapse queues, axon propagation clocks, perfusion clocks বা RNG audit করে না। `allOwnersAudited=false` ও `humanTimingValidated=false`।
- Full human wiring/cell calibration, general language/reasoning, independent sound-to-meaning ও all-owner exact recovery এখনও অসম্পূর্ণ। মূল তালিকা `organ-open-gaps-20261022.bn.md`।

## এই run-এর verification

৮টি test file-এ ৬২/৬২ pass, ০ fail, ০ skip; duration ১৩৫৩৭.০৬৫৪ ms। Files: wholeBrainClock, passiveCalibration, corticalRoles, corticalSubstrate, metabolicCoupling, energyOwnership, earDefaultClock, retinaTiming (`src/biophysics/tests/*.test.ts`)। নতুন timing file-এ ৫টি test: requested interval, zero/invalid time, actual controller/circuit/body/membrane agreement, isolated sensory-clock drift এবং small-step relaxation convergence।

`node ./node_modules/typescript/bin/tsc --noEmit`: exit 0। Full test suite ও production deployment চালানো হয়নি। Account data, SQLite, live server বা default circuit topology বদলানো হয়নি।

## পরের run: regional elapsed-time correction

ছয়টি model এখন `elapsedTime.ts`-এর একই elapsed-time validation ব্যবহার করে। ছোট positive dt বাড়ানো হয় না; zero dt exact state no-op; negative/non-finite dt এবং clock-bearing owner-এ overflow mutation-এর আগে reject। Exponential relaxation-এ `expm1` ব্যবহার করা হয়েছে; target equation ও existing time-constant বদলানো হয়নি। এগুলি reduced regulatory score/model, নতুন মানব calibration নয়।

`regionalElapsedTime.test.ts`-এ:

- ছয়টি model-এর zero-time/invalid-time ও short-interval behavior।
- প্রতি model-এর একটি নির্বাচিত response-এর independent analytic equation এবং দশটি ছোট ধাপের comparison। পুরো nonlinear system-এর exact partition invariance দাবি নয়।
- Controller ও cortex-এর reported body/interoception/closed-loop/organism clocks একই requested interval এগোনোর integration test।
- Elapsed-time helper-এর tiny interval এবং overflow rejection।

প্রথম regression run: ১৩টি test-ই fail। Runtime correction-এর পরে নতুন analytic checks-সহ এই file-এ ২০/২০ pass। পূর্বের আটটি file-সহ ৯টি file-এ মোট **৮২/৮২ pass, ০ fail, ০ skip**, duration ১৪৭২২.৭৫৩৮ ms। TypeScript `--noEmit` exit 0; targeted `git diff --check` exit 0 (শুধু Windows newline warning)। Full suite, production build বা deployment নয়।

এই run-এ wiring/calibration, general language/reasoning, speech-to-meaning বা full state recovery সম্পূর্ণ হয়নি। Audio worker এখনও selected membranes-এর পথে; এই পরিবর্তন সেটিকে full shared-clock audio pipeline বানায় না।
