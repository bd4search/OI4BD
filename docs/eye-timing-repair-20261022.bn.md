# Eye: retinal timing সংশোধন

তারিখ: ২০২৬-১০-২২। Scope: বিদ্যমান scalar `Retina`-র সময়-নির্ভর update। সম্পূর্ণ মানব চোখ নয়।

## ঠিক করা হয়েছে

1. `dtMs = 0` হলে সব retinal state অপরিবর্তিত থাকে। নতুন light/background থাকলেও instantaneous ON/OFF/contrast/adaptation বদলায় না। Returned state detached copy।
2. প্রতি call-এ `0.85 * adaptation + 0.15 * background` বাদ দিয়ে elapsed-time exponential adaptation হয়েছে।
3. Photoreceptor, bipolar, ganglion ও optic-nerve scalar response-এর time-varying target-কে শুধু শেষ মুহূর্তের adaptation দিয়ে আনুমানিক update করা হয় না; exponential target-এর exact convolution ব্যবহার হয়। একই piecewise-constant stimulus schedule ও মোট সময়ে controller partition বদলালেও regression tolerance-এর মধ্যে একই ফল আসে।
4. কাছাকাছি/equal time constant-এর জন্য numerical limit এবং `expm1` ব্যবহার করা হয়েছে। বিশাল finite interval ও অবৈধ input-এর test আছে। Invalid stimulus, dt বা time constant state বদলানোর আগে reject হয়।

সমীকরণ: `da/dt = (b-a)/tauA`; প্রতিটি filtered scalar response-এর জন্য `dx/dt = (target(a)-x)/tauR`। বর্তমান target-গুলো adaptation-এর affine function হওয়ায় এই সীমিত model-এ analytic update সম্ভব।

`adaptationTauMs=100`, `responseTauMs=25` engineering defaults; মানব rod/cone-এর measured kinetics নয়। আগের model-এ physical adaptation time constant-ই ছিল না। Constructor-এ explicit override দেওয়া যায়; numerical bounds `[1e-6, 1e12] ms`, biological calibration নয়। পুরোনো per-call ফল ইচ্ছাকৃতভাবে পরিবর্তিত হয়েছে।

## যা এখনো হয়নি

- Cornea, pupil, accommodation ও lens থেকে spatial/spectral retinal irradiance-এর calibrated optical pipeline।
- পৃথক rods/cones, phototransduction biochemistry, bleaching/regeneration ও visual cycle।
- Spatial bipolar/amacrine/horizontal/ganglion circuitry, receptive fields ও optic-nerve spike coding।
- সেই signal দিয়ে পূর্ণ brain visual routing, recognition, learning ও language-grounded scene understanding।
- Uploaded image/PDF-কে এই biological pathway-এ যুক্ত করা। বর্তমান text extraction/OCR আলাদা software route; এই patch সেটি পরিবর্তন করেনি।

## যাচাই

`retinaTiming.test.ts`: পাঁচটি test; exact zero-time no-op, constant/piecewise stimulus subdivision, equal/near-equal time constants, invalid input atomicity, bounded response ও reset।

Selected suite: `retinaTiming.test.ts`, `corticalSubstrate.test.ts`, `metabolicCoupling.test.ts` — 31/31 pass; `tsc --noEmit` pass। Peripheral integration script `p1PeripheralSensorimotorVerification.ts`-ও GREEN। আলাদা output directory-তে client build pass; native-config compatibility, fs/path browser externalization ও large-bundle warning আছে। Receipt: workspace `outputs/eye-timing-repair-20261022/verification.json`। এগুলো পূর্ণ human-eye validation নয়।

Server restart/deployment হয়নি; account data বদলানো হয়নি। Whole-brain-এর বাকি কাজও এই Eye timing patch দিয়ে সম্পূর্ণ হয়নি।
