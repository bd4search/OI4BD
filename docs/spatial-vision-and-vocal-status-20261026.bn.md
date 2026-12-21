# Spatial vision ও vocal motor: কাজ ও সীমা — ২০২৬-১০-২৬

## সম্পূর্ণ চোখ বা বোধগম্য কথা বলা হয়নি

User-এর দুটি পূর্ণ acceptance goal এখনও খোলা। এই package-এ একটি spatial retinal signal owner ও দুটি upstream vocal validation fix হয়েছে। **নতুন owner default OrganicBrain/controller, web image upload অথবা chat-person recovery-তে স্বয়ংক্রিয়ভাবে বসানো হয়নি।** Native eye checkpoint-কে whole-brain checkpoint বলা হচ্ছে না। Chat-এর লেখা থেকে intelligible voice তৈরি করার নতুন ক্ষমতাও আসেনি।

## গবেষণা ও engineering assumption আলাদা

- Webvision, *How the Retina Works*: <https://www.ncbi.nlm.nih.gov/books/NBK610611/>। Search-index text-এ photoreceptor/bipolar/ganglion ও center–surround organisation দেখা হয়েছে; direct page open-এ browser challenge এসেছে। এই উৎসকে full human optics, kinetics বা আমাদের numerical parameter-এর প্রমাণ বলা হয়নি।
- Julius O. Smith, *Kelly-Lochbaum Scattering Junctions*: <https://www.dsprelated.com/freebooks/pasp/Kelly_Lochbaum_Scattering_Junctions.html>। Existing vocal waveguide-এর mathematical scattering basis পুনঃপড়া হয়েছে; layered vocal tissue/glottal aerodynamics/intelligibility-এর প্রমাণ নয়।

## নতুন spatial retinal signal

`SpatialRetinalField.ts` normalized **linear RGB array** গ্রহণ করে। sRGB bytes সরাসরি দিলে physically correct irradiance পাওয়া যাবে না; browser image decoder বা calibration এখানে যোগ হয়নি।

- Position-preserving 2D field; rods এবং তিনটি RGB cone-proxy response আলাদা। এগুলো measured human L/M/S sensitivity, wavelength spectrum বা photon count নয়।
- Supplied Gaussian blur PSF, edge-normalized; full cornea/pupil/lens/accommodation/ray tracing নয়।
- Rod saturation `light/(0.1+light)`; rod/cone/adaptation default time constants 80/25/100 ms। এগুলো explicit engineering choice, fitted human parameter নয়।
- Independent first-order response: `x += (target-x)*(-expm1(-dt/tau))`। Constant frame-এর জন্য arbitrary timestep partition-এ একই state; adaptation readout gain-এ ব্যবহৃত হয়। Full phototransduction/visual cycle নেই।
- Neighbour contrast থেকে ON/OFF field; uniform image/boundary-তে artificial edge এড়াতে neighbour differences সরাসরি যোগ করা হয়। এটি full horizontal/amacrine/ganglion circuit বা optic-nerve spikes নয়।
- Nonzero response-এর sparse feature-এ x/y/channel identity থাকে। Synthetic test-এ এই features **বিদ্যমান OrganicBrain assembly learner**-এ observe/recall করা হয়েছে। এটি explicit engineering projection; retinogeniculate anatomical wiring, object name বা event semantics আবিষ্কার নয়। Production sensory owner এখনও আগের scalar Retina।
- Per-pixel state-এর native strict checkpoint, compatible config, reset, next-frame continuation; zero-time no-op, malformed/sparse frame rejection এবং resource bounds আছে। Default 8×8; configurable grid সর্বোচ্চ 4096 sample position—computational budget, human cell count নয়।

## আগের কাজে পাওয়া vocal defect

`SpeechMotorControlEngine.step` missing/NaN/Infinity upstream signal পেলে live motor fields-এ NaN ঢোকাতে পারত। এখন প্রতিটি required signal প্রথমেই validate হয়; invalid call কোনো motor field বদলায় না। Zero-time call-এও invalid signal গ্রহণ নয়।

`ReducedVocalTract.render`-এর sparse `areas` array `.some()` এড়িয়ে যেতে পারত; পরের integration-এ সমস্যা ধরা পড়ত। এখন dense numeric area validation input boundary-তেই হয়। আগের sample-exact continuation ও scheduled controls অপরিবর্তিত আছে।

VocalFeedbackLoop এখনও নিজের disposable brain/ear দিয়ে experiment। এটিকে existing live chat-brain-এ বসিয়ে পূর্ণ recovery/energy loop এড়িয়ে যাওয়া হয়নি। Respiratory pressure, layered vocal folds, tongue/lips/jaw/velum/nasal coupling, learned phoneme gestures ও intelligibility test এখনও দরকার।

## চালানো পরীক্ষা

- `spatialVisionMotor.test.ts`: ৯টি direct/integration/reset/invalid-input test PASS। Position, blur, uniform field, zero-time, partition, checkpoint, existing assembly learning এবং motor validation। Synthetic spatial fixtures, independent human recording নয়।
- চারটি focused file একত্রে ২৬/২৬ PASS।
- আটটি selected regression file একত্রে **৫১/৫১ PASS**, fail/skip/cancelled ০; ৩৮.০৬ সেকেন্ড। এর মধ্যে পুরোনো language/audio continuity, selected physical recovery, brain-input boundary, retina timing, actual local OCR fixture suite ও vocal continuation রয়েছে। OCR pass-কে spatial vision pass বলা হয়নি।
- `phase52To54Verification.ts` এবং `phase55To57Verification.ts`: PASS।
- `npx tsc --noEmit`: PASS। Isolated Vite build PASS: `outputs/spatial-vision-motor-build-20261026`, bundle `index-92aEQ_dN.js`। Existing native-config/fs/path-externalization/large-chunk warnings আছে।
- No live server restart, production dist promotion, mobile test বা account/database mutation।

## খোলা acceptance work

পূর্ণ optics/spectral phototransduction/retinal circuit calibration; upload pixels→owned eye→LGN/V1→grounded object/event learning; same-chat intention→phoneme/articulation→respiration/vocal plant→auditory/somatosensory correction; all-owner persistence ও measured independent visual/intelligibility evaluation—সবই এখনও অসম্পূর্ণ। Model নাম ও software test দিয়ে এসব ঘাটতি বন্ধ করা যাবে না।
