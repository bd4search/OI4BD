# Whole-brain: স্বাধীন calculation ও actual circuit পরীক্ষা

তারিখ: ২০২৬-১০-২৩। Scope: WB2-এর apparent passive electrical calibration এবং WB1 electrical-coupling calculation যাচাই। পূর্ণ active মানব neuron বা Whole-brain নয়।

## পদ্ধতি

Published observation, paper-এর estimation/model, আমাদের derived calculation, synthetic control এবং actual code output আলাদা রাখা হয়েছে। কোনো paper-এর result অন্ধভাবে সঠিক ধরা হয়নি; আবার simulation-এ পার্থক্য পেলেই experiment ভুল বলা হয়নি। মূল measurement ভুল কি না বুঝতে একই raw data, protocol ও instrument calibration প্রয়োজন।

### ১. তথ্য ও source সীমা

Primary source: [Galarreta ও Hestrin, 2002](https://pmc.ncbi.nlm.nih.gov/articles/PMC129463/), DOI `10.1073/pnas.192159599`। এটি adult mouse-এর experiment; human parameter নয়। Methods-এর isopotential-pair estimate ও Results-এর aggregate values আলাদা রেকর্ড করা হয়েছে। এ turn-এ paired raw recordings সংগ্রহ হয়নি।

Paper-এ apparent input resistance, time constant এবং coupling coefficient ব্যবহার হয়। Apparent input resistance-কে anatomical membrane-specific resistance বা সব cell-এর population norm হিসেবে ধরা হয়নি।

### ২. স্বাধীন সমীকরণ ও unit

Passive isopotential RC approximation:

- `g_leak[µS] = 1 / R[MΩ]`।
- `C[nF] = τ[ms] / R[MΩ]`।
- `V(t) = Vrest + I[nA] R[MΩ] (1 − exp(−t/τ))`, resting state থেকে held current-এর জন্য।
- General passive voltage update: `Vnew = Vold + (Vrest − Vold + I/g) * (−expm1(−dt*g/C))`।

Gap estimate independently rearranged as `g_gap[µS] = CC / (R[MΩ] (1−CC))`; CC fraction, percentage নয়। তাই `1.53%` মানে `0.0153`। Code-এ ভুল percentage input reject হয়।

Published aggregate input `R=89.2 MΩ` এবং `CC=0.0153` ব্যবহার করলে derived estimate `0.17418976711397385 nS`। Reported per-pair conductance mean `0.203 nS`। এগুলোকে contradictory matched calculations বলা হয়নি: nonlinear transform-of-means সাধারণত mean-of-transforms নয়; resistance aggregate ও paired-coupling sample-ও একই matched data হিসেবে পাওয়া যায়নি। এই হিসাব human runtime constant হিসেবে বসানো হয়নি।

### ৩. Code

`PassiveCalibration.ts`-এ units/provenance-সহ apparent passive fit, derived C/g এবং gap-conductance estimator আছে। Output সবসময় `activeHumanCellCalibrated:false`, `sourceIndependentlyVerified:false`, `populationNorm:false` বলে। `originalProtocolVerified` source metadata মাত্র, স্বাধীন verification নয়।

`CellMembrane.ts`-এর **explicit passiveParameters** path এখন exact exponential voltage update ব্যবহার করে। Active channel RK4 path অপরিবর্তিত। Fixed 0.02-ms RK4 step খুব ছোট supplied passive tau-এর তুলনায় বড় হলে numerical divergence হতে পারত। Exact passive update সেই সীমিত linear equation-এ এই ঝুঁকি সরায়; সব biological/active equation exact হয়েছে নয়।

### ৪. সংযোগে ধরা সমস্যা ও সংশোধন

প্রথম independent circuit test-এ expected voltage `−64.99900049983337 mV`, actual `−64.99562643733327 mV` হয়েছিল। কারণ ছিল শুধু rounding নয়: explicit passive cell-এও circuit-এর active nonlinear dendritic surrogate current যোগ হচ্ছিল।

`NeuralCircuit` এখন explicit passive-testbench owner-এর ক্ষেত্রে unconfigured nonlinear dendritic current যোগ করে না। Caller-এর explicit external, synaptic, axonal ও electrical current বাদ যায়নি। Active cell-এর আগে থেকে থাকা dendritic path অপরিবর্তিত। Passive voltage control-কে active dendritic neuron হিসেবে উপস্থাপন করা হয় না।

Source-profile circuit-এ derived C/g বসিয়ে actual owned membrane voltage এখন independent RC prediction-এর সঙ্গে পরীক্ষা করা হয়। পরীক্ষার tolerance বাড়ানো হয়নি।

Whole-brain controller-এর পরপর তিনটি frame-এ thalamic gating-এর পর দেওয়া current ব্যবহার করেও independent RC prediction actual cortical owner-এর সঙ্গে মেলানো হয়েছে। এটি thalamic model-এর biological accuracy যাচাই নয়; ঘোষিত input থেকে passive voltage-এর integration check।

### ৫. পরীক্ষা

`passiveCalibration.test.ts`-এ আটটি test:

- Unit conversion actual membrane C/g/τ-তে পৌঁছায়।
- তিন R × তিন τ × তিন current = 27 synthetic case-এ independent analytic response।
- Tiny-τ/coarse-interval stability control।
- Passive voltage partition agreement এবং JSON restore-এর পর same-step continuation।
- Actual source-profile circuit-এর independent RC comparison।
- Gap estimate-এর আলাদা BigInt integer-rational arithmetic oracle।
- Nonlinear transform-of-means বনাম mean-of-transforms পার্থক্য।
- Wrong units, incomplete provenance, invalid data ও percent/fraction error rejection।

এগুলো research paper-এর test code কপি করে তার ফলের সঙ্গে তারই মিল নয়। তবে analytic formula-র assumptions-ও সীমিত: finite isopotential passive RC, held current; বাস্তব active neuron-এর সম্পূর্ণ আচরণ নয়। Calcium/GPCR ও অন্যান্য chemistry-র সর্বমোট partition invariance এই voltage test দিয়ে প্রতিষ্ঠিত হয়নি।

## পরিবর্তনের সীমা

Eye/Ear/Vocal runtime, live server, account topology বা production data বদলানো হয়নি। Human active-channel kinetics, সব subtype calibration, shared audio–brain–body scheduler, general meaning learning এবং all-owner recovery এখনও বাকি। Verification receipt: workspace `outputs/whole-brain-independent-calculation-20261023/verification.json`।

নির্বাচিত regression 99/99 pass; শেষে whole-brain gated-current assertion-সহ focused test 8/8 এবং type-check pass। Isolated client build pass; Vite native-config compatibility, browser fs/path externalization ও large-chunk warning আছে। কোনোটিই live deployment নয়।
