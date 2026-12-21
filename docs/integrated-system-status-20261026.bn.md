# একত্র system audit, regional recovery ও body-boundary correction — ২০২৬-১০-২৬

## সাতটি পূর্ণ লক্ষ্য এখনও সম্পূর্ণ নয়

এই নোট একত্র acceptance ledger; software test count দিয়ে মানব অঙ্গ/ভাষাবোধের ঘাটতি বন্ধ করা হয়নি। Current source-এ যেটি নেই সেটি স্পষ্টভাবে নেই; কোনো parameter বা anatomical connection-কে অজান্তে measured human data হিসেবে বসানো হয়নি।

| লক্ষ্য | বর্তমান কাজের প্রকৃতি | পূর্ণ লক্ষ্য খোলা কেন |
|---|---|---|
| কান/শ্রবণবোধ | Reduced filter/nerve/routing; confirmed exact-source transcript recall; supervised linear CTC | Full mechanics/kinetics এবং independent নতুন speech→meaning→answer প্রমাণ নেই |
| চোখ/দৃষ্টিবোধ | Scalar production retina, separate spatial retinal proxy ও assembly-feature test; OCR আলাদা | Full optics/phototransduction/retinal circuits, upload→owned spatial eye→grounded object/event অর্থ নেই |
| কথা বলা | Separate reduced oscillator/waveguide/motor-feedback probe | Same-chat learned phoneme/articulator/respiratory control এবং intelligible output নেই |
| Heart/body/energy | Normalized organ proxy, cell-level molecule/ATP accounting ও partial supply coupling | Full cardiac circulation ও finite whole-body O2/glucose reservoir loop নেই |
| সমন্বিত সময় | Reported controller/body/cell clocks; bounded disposable recording test | All-owner coverage ও realtime/long-recording live path নয় |
| পূর্ণ recovery | Selected physicalv10-এ regional delay/weights যোগ | সব cognitive/regional/network/body state ও arbitrary fresh restart anchor নেই |
| যাচাই/deployment | Synthetic/selected regression, isolated authenticated HTTP ও backup preflight | Independent human/unseen-task/end-to-end mobile validation হয়নি |

## এই ধাপে বাস্তবে সমাধান

### Regional network transaction

`OrganicBrain.captureSelectedPhysicalCheckpoint()` এখন **v10**। Actual root `DistributedConnectomeArchitecture`-এর ৮ reduced region, ১৮ projection, plastic weights/traces, metrics ও প্রতিটি physical delay history একই selected transaction-এ রয়েছে। এগুলো হাতে নির্ধারিত reduced graph; মানব wiring/calibration নয়।

- সব owner validate হওয়ার আগে প্রথম import হয় না।
- `region:connectome` clock drift একই controller anchor-এ repair করা যায়। Controller time বা অন্য unselected cognition clock rewrite করা হয় না।
- Sparse history array-তে `.map()` hole skip করার upstream bug সংশোধিত: আগে late import failure-এর আগে region/projection বদলে যেতে পারত। এখন `Array.from` দিয়ে missing entry validation-এই reject।
- Old v1–v9-এ regional history নেই; silent backfill/upgrade নয়, explicit migration refusal। Live account file বা পুরোনো checkpoint rewrite হয়নি। আগের ছয় test-এর কেবল expected schema v9→v10 করা হয়েছে; assertions/threshold/physics অপরিবর্তিত।
- Native network-এর next response/weight/delay fresh independent process-এ একই পাওয়া গেছে। এটি whole-brain next-frame equality নয়।

### Body ও vascular input/time boundary

- Organ-body required drive-এ missing/NaN/Infinity এখন reject; সেগুলোকে নীরবে শূন্য/স্বাস্থ্যকর input বানানো হয় না। Finite normalized proxy-এর পুরোনো calculation অপরিবর্তিত।
- Controller body inputs প্রথম frame preflight-এ stage/validate করে, যাতে downstream body error-এর আগে neural/body clock বা ATP এগিয়ে না যায়। Existing numeric-string conversion compatibility রাখা হয়েছে।
- Vascular `dt=0` এখন exact no-op। Accepted imported flow/diameter relation-কে zero time-এ নতুন steady-flow formula-তে জোর করে project করা হয় না। Read-only `getState()` দিয়ে report পাওয়া যায়।

## বর্তমান recovery coverage-এর বাস্তব inventory

Fresh default OrganicBrain-এ direct root owner ৩৭টি। Manifest এখনও `fullBrainRecovery:false`, nested closure audited নয়। Uncovered/partial root ২৩টি:

`amygdala`, `basalGanglia`, `brainstem`, `brainstemPopulationNetwork`, `cerebellum`, `cognitiveMemory`, `corpusCallosum`, `corticalColumnNetwork`, `corticalLaminar`, `developmentalPlasticity`, `hypothalamus`, `interneuronGapJunction`, `learningConsolidation`, `metacognitiveReasoning`, `molecularRegulation`, `muscle`, `neocortex` (partial), `neuromuscularJunction`, `populationConnectome`, `spinalCord`, `structuralRemodeling`, `thalamus`, `wholeBrainIntegration`।

`declared-owner` কেবল supported selected checkpoint subtree; full human mechanism বা nested all-owner closure নয়। External experimental spatial eye/vocal owners এই default root inventory-এর বাইরে।

## পরীক্ষার evidence

- `regionalNetworkRecovery.test.ts`: ৮/৮ PASS—joint capture, drift repair, sparse/late atomicity, old-format refusal, native next response, independent-process continuation, reset।
- `bodyVascularBoundary.test.ts` + brain-input/network focused run: ১৭/১৭ PASS।
- Earlier integrated selected run: ২৩২/২৩২ PASS। Final body-boundary changes-এর পরে expanded selected rerun: **২৩৬/২৩৬ PASS**, fail/skip/cancelled ০, ২২৯৩৭.৮৯২৩ ms। Log: `outputs/integrated-regression-final-20261026.tap`। Historical totals যোগ করে unique test count দাবি নয়।
- Actual controller recording: ১৬০১৭ PCM samples / ১০০১.০৬২৫ ms requested interval, ৩২ chunks ও ১০০২ controller steps; একই disposable brain/body/ear। প্রথম test processing ২৯০১৮.৩৪ ms; suite ৪/৪ PASS। Realtime বা live account mutation নয়; `allOwnerCheckpointAvailable:false`, `meaningUnderstood:false` অপরিবর্তিত।
- Latest isolated HTTP/guard suite ৩/৩ PASS: normal authenticated server, shared-preview restart/speaker isolation, production-preview refusal guard। এগুলো actual phone test নয়।
- Final type-check ও isolated build PASS: `outputs/regional-network-final-build-20261026/assets/index-D7_PXlPv.js`। Existing config/native loader, browser fs/path externalization ও large-chunk warnings আছে।

## Live preflight

Read-only deployment preflight-এ stale status `running:true`, কিন্তু recorded controller/server PID নেই। Direct local `/api/auth/me` request-এ `ECONNREFUSED`। Backup estimate ২৬,৩৮৬,৪৩৪,৫২৬ bytes; minimum reserve ২৯,০৯২,১৮৬,৮৪৩ bytes; available ৮৫,১০১,৩৩৮,৬২৪ bytes। Preflight কোনো mutation করেনি। এই ফল live deployment বা mobile access সফল বলে গণ্য নয়।

## পরীক্ষিত corrections-এর live deployment outcome

Existing `deploy-verified-local.mjs` সব ছয় ধাপ সম্পন্ন করেছে: isolated recovery/HTTP verification, fresh type-check/build, quiescence, closed database/WAL-সহ verified full backup, old hashed assets preserve করে promotion, controller startup ও served bundle/auth guard smoke verification। Previous clean shutdown unconfirmed হওয়ায় startup-এর আগে crash/WAL image রাখা হয়েছে। কোনো database/log truncation বা automatic brain/account migration হয়নি।

Verified receipt: workspace `.local-runtime/backups/verified-release-9NdkXa/release.json`। `liveDeploymentPerformed`, `dataBackupVerified`, `authenticatedIsolatedHttpVerified`, `liveAnonymousSmokeVerified` true; **`fullBrainRecoveryClaimed:false`**। Source digest `548b706a374832eba392414443c5f8f067f86668f28f2805fbabb90124331612`।

- Local URL: <http://127.0.0.1:3001>।
- Existing private Tailscale URL: <https://dev-obaydulbc.tail1972c9.ts.net:8443/>। Desktop request-এ HTTPS page HTTP200 পাওয়া গেছে। Tailscale configuration বদলানো হয়নি; public Funnel/port/firewall খোলা হয়নি।
- এটি desktop→private proxy verification, actual mobile request নয়। User-কে ফোনে খুলে confirm করতে বলা হয়েছে। নতুন human recordings, unseen task accuracy বা পুরো organ path-এর mobile validation complete নয়।

Deployment হয়েছে **পরীক্ষিত reduced-model corrections-এর**; উপরের সাতটি পূর্ণ capability complete হয়েছে নয়।
