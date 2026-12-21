# Metabolic support recovery — ২০২৬-১০-২৬

## এই ধাপে সম্পন্ন

ছয়টি বিদ্যমান reduced engine-এর actual retained state checkpoint যোগ হয়েছে; সমীকরণ, threshold, input path বা timestep বদলানো হয়নি:

1. CellularEnergyIntegrationEngine: activity/demand/supply/stress-এর retained report।
2. MitochondrialQualityControlEngine: mitophagy lag-সহ quality/fusion/fission/damage/healthy/capacity।
3. MetabolicFailureRecoveryEngine: failure/recovery lag, deficit/reserve/ion-homeostasis।
4. NeurovascularCouplingEngine: inherited circuit-এর lagged flow/tone/delivery।
5. OxygenGlucoseDynamicsEngine: inherited normalized regulator histories।
6. MetabolicStressRecoveryEngine: stress/failure/reserve/adaptive recovery histories।

এগুলো actual ATP ও molecule ledger-এর বিকল্প নয়। Mitochondria/CellularRespiration-এর আগের owner অপরিবর্তিত; normalized oxygenPool-কে molecule stock বলা হয়নি। Source-এর hardcoded equations/config পরিবর্তন করলে schema compatibility পুনর্বিবেচনা করতে হবে; API presence একা cross-version recovery proof নয়।

## সংযোগ ও recovery boundary

Base NeuralCircuit-এ energy-regulator group এবং inherited NeuralCircuit67to69-এ metabolic-routing group। একই existing clock anchor-এ প্রতিটি child-এর strict shape/schema/finite [0,1] range আগে validate হয়; শেষে import। Energy group exact neuron ID/order/subtype profile bind করে; profile immutable, restore-এ subtype rewrite হয় না।

OrganicBrain selected physical format এখন **v5**, নতুন metabolicSupport-এ দুই group-ই যুক্ত। v1–v4-তে নতুন state অনুপস্থিত; explicit migration-required refusal, default/guessed state নয়। সব selected group validation প্রথম import-এর আগে হয়; late malformed stress-এ membrane/body/আগের fluid state-ও আংশিক বদলায় না। latestState report invalidate করার আগের নিয়ম বজায় আছে।

Clock teleport নেই; fresh process-এর zero-time controller-এ পরবর্তী-time checkpoint import হয় না। একই-clock repair ও existing-anchor constructor experiment-কে full restart বলা হয়নি। এই synchronous transaction file/crash atomicity প্রমাণ নয়। Production/shared-preview bundle v3, accounts, database/WAL, Tailscale, server এবং live deployment বদলানো হয়নি।

## পরীক্ষা

নতুন metabolicSupportRecovery.test.ts: **১৯টি test**। ছয় engine-এর driven JSON continuation/reset ও malformed/missing/extra/negative/nonfinite/detached controls। Hidden lag দিয়ে পরের quality/failure trajectory প্রভাবিত হয়; unsupported ATP field যোগ হয়নি। Immutable subtype/order/config guard, group anchor, late-error no-partial-write এবং incomplete v4 refusal পরীক্ষা হয়েছে।

Causal routing test: checkpointed পূর্বের cerebralBloodFlow 0 বনাম1 রেখে একই next real inherited-circuit step-এ actual deliveredOxygenMolecules এবং deliveredGlucoseMolecules আলাদা হয়। এগুলো explicit initial-state interventions, natural learning বা human calibration-এর প্রমাণ নয়।

Final নির্বাচিত regression: **১৮৪/১৮৪ PASS**, fail/skip/cancelled0; ২১টি file, duration45107.8857ms। নতুন১৯ এই total-এর অন্তর্ভুক্ত, আগের totals যোগ নয়। TypeScript --noEmit exit0। phase28To30Verification, phase34To36Verification, phase67To69Verification: PASSED। Isolated Vite build exit0:
outputs/metabolic-support-recovery-check-20261026/assets/index-Ihoisd3Z.js।

Existing Vite __dirname/native-loader, browser node:fs/node:path externalization ও large-chunk warnings রয়ে গেছে। Targeted git diff --check exit0; Windows LF/CRLF warnings। Test harness চালাতে initially nonexistent getTimeMs reference কাজ শুরুর সময় ধরা পড়ে existing getOwnedClockReadout দিয়ে সংশোধিত; আর owner-inventory output প্রথম capture-এ tool truncation হওয়ায় পুনরায় বড় read budget-এ সংগ্রহ হয়েছে। Failing assertion ঢাকতে threshold/tolerance বদলানো হয়নি।

Exact command, source hashes ও results: workspace research metabolic-support-recovery-verification-20261026.json।

## এখনকার owner matrix ও খোলা কাজ

Actual newly constructed default controller inventory: ৩৭ direct object root; cortical inherited object-এর ১৫৭ own field। ২৫ controller root partial/uncovered এবং ১২৩ cortical field partial/uncovered আছে। এই সংখ্যা ১২৩ missing organ নয়: field-এ map, configuration ও nested subsystem আছে; method presence এবং declared coverage থেকে full closure প্রমাণ হয় না। Machine-readable ID/class/coverage/API matrix research/metabolic-support-owner-matrix-20261026.json-এ আছে, কোনো private chat/state content নেই।

পরের bounded group: inherited astrocyte/microglia/myelin populations-এর cell maps, microglial registered-synapse IDs/ledgers এবং population clocks। এরপর অন্য regional/cognition/memory owners ও hippocampus internals-এর dependency closure। সব owner না মিটিয়ে durable full restart বা exact next whole-controller trajectory দাবি করা হবে না।

Existing model issues recovery patch-এর বাইরে স্পষ্ট রাখা হয়েছে: MetabolicStressRecoveryEngine এখনও dt-তে 0.1ms floor ব্যবহার করে; CellularEnergy/quality/failure-এর কিছু instantaneous field dt=0-তেও recompute হয়। এই checkpoint package timestep invariance বা human parameter calibration সমাধান করেনি। General ভাষা/শ্রবণবোধ, পূর্ণ human wiring এবং eye/ear/vocal reconstruction-ও সম্পূর্ণ হয়নি। Full suite/browser/mobile/HTTP/live deployment এ ধাপে যাচাই হয়নি।
