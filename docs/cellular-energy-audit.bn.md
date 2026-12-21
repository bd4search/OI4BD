# ধাপ ১ — কোষের শক্তি, আয়ন ও ঝিল্লির সংযোগ

| মানব কার্যপ্রক্রিয়া | কোডে পর্যবেক্ষণ | যাচাইয়ের অবস্থা |
|---|---|---|
| গ্লুকোজ ও অক্সিজেন সরবরাহ এবং ATP উৎপাদন | NeuralCircuit জ্বালানি সরবরাহ করে। CellularRespiration সীমিত জ্বালানি ব্যবহার করে। Mitochondria একই CellularSubstrate ATP ledger-এ উৎপাদন যোগ করে। | মডেলে জ্বালানি বন্ধ করে ATP উৎপাদন বন্ধ হওয়ার পরীক্ষা আছে। জ্বালানি সরবরাহ ও ATP yield পূর্ণ মানব-ক্যালিব্রেটেড নয়। |
| Na⁺/K⁺ পাম্প | NaKAtpase ATP ও আয়নের প্রাপ্যতা দিয়ে turnover সীমিত করে। প্রতি চক্রে ৩ Na⁺ বাইরে, ২ K⁺ ভেতরে। CellMembrane সম্পন্ন চক্রের চার্জ একবার প্রয়োগ করে। | চক্রের stoichiometry, আয়ন সংরক্ষণ, ATP ব্যয় ও ভোল্টেজের দিক পরীক্ষিত। পাম্পের turnover মডেলে baseline ও চ্যানেলের চাহিদা থেকে আসে। মানব isoform-এর পূর্ণ binding ও kinetics এতে নেই। |
| চ্যানেল কারেন্ট ও আয়ন স্থানান্তর | CellMembrane-এর সক্রিয় RK4 পথে এখন একই stage-weighted কারেন্ট দিয়ে ভোল্টেজ ও আয়ন পরিবহন হিসাব হয়। পাম্পও ওই ধাপের গড় কারেন্ট পায়। | leak ও transporter বন্ধ রেখে এক ধাপে capacitance × voltage change এবং আয়নের বহন করা চার্জের হিসাব মিলেছে। |
| ঝিল্লির বাকি পরিবেশ | Leak এখনো সমতুল্য বৈদ্যুতিক conductance। ATP-নির্ভর gate speed একটি মডেল parameterization। | Leak-এর আয়নভিত্তিক ভাগ, মানব cell subtype অনুযায়ী gate/pump calibration এবং শক্তির ঘাটতি থেকে দীর্ঘমেয়াদি spike পরিবর্তন মাপা বাকি। |

মানব পাম্পের কাঠামো এবং ATP-চালিত পরিবহনের প্রমাণ [মানব Na⁺/K⁺-ATPase গবেষণা](https://www.nature.com/articles/s41467-022-32990-x)। চ্যানেলের চার্জের পরীক্ষাটি সফটওয়্যার হিসাবের সামঞ্জস্য যাচাই করে।

কোড পরীক্ষা energy ownership, metabolic coupling, cellular foundation, membrane checkpoint ও hot-path parity suite-এ চালানো হয়েছে। TypeScript check পাস করেছে। লাইভ সার্ভারে এই পরিবর্তন দেওয়া হয়নি।

## জ্বালানি বিচ্ছিন্নতার পরীক্ষা ও ATP-এর শেষ সীমা

- NaKAtpase-এ ATP থেকে pump cycle এবং আবার ATP এককে যাওয়ার floating-point round trip শেষ মুহূর্তে উপলব্ধ পরিমাণ ছাড়াতে পারত। এখন ATP-সীমিত অবস্থায় ledger-এর শেষ পরিমাণ সরাসরি খরচ হয়। Regression fixture 4.1e-7 ATP unit-এ আগের rounding সমস্যা পুনরুৎপাদন করে এবং সংশোধনের পরে ATP ও আয়ন হিসাব পরীক্ষা করে।
- ৫০০ ms একই pulse input ও ০.১ প্রাথমিক ATP unit দিয়ে দুটি model cell চালানো হয়। জ্বালানি বিচ্ছিন্ন কোষে ATP উৎপাদন ও শেষ ধাপের পাম্প turnover শূন্য ছিল। সরবরাহ থাকা কোষে মোট প্রায় ১০ ATP unit উৎপাদিত হয় এবং শেষ ধাপে পাম্প চলে। ০ mV অতিক্রম করা সাড়া উভয় কোষেই দুবার ছিল। এই পরীক্ষা পাম্পের নির্ভরতা প্রতিষ্ঠা করে এবং নির্বাচিত সময়সীমায় spike count-এর পার্থক্য দেখায়নি।
- Leak এখনো একক equivalent conductance। পৃথক আয়নের conductance ও মানব কোষের kinetics-এর জন্য পরিমাপযোগ্য parameter এবং দীর্ঘ সময়ের membrane/ion/ATP trace দরকার।

## দীর্ঘ পরীক্ষা ও এককের সংশোধন

৫ s জ্বালানি বিচ্ছিন্নতার পুনরাবৃত্তিতে ০.১ প্রাথমিক ATP unit ও একই pulse input ব্যবহার করা হয়েছে। সরবরাহসহ মোট প্রায় ১০০ ATP unit তৈরি হয়েছে, সরবরাহ ছাড়া শূন্য। উভয় অবস্থায় দুইটি ঊর্ধ্বমুখী ০ mV crossing ছিল। পৃথক resting probe-এ বাহ্যিক কারেন্ট শূন্য, প্রাথমিক ATP ১০,০০০ এবং জ্বালানি সরবরাহ চালু ছিল। ৫ s-এ কোষের ভেতরে Na প্রায় ২৯৮.৫৪ mM, K প্রায় ১২.৫৬ mM ও ATP প্রায় ৮,৯৯৮.৬৯ unit হয়েছে। তাই বর্তমান default resting ion homeostasis যাচাইয়ে ব্যর্থ। পরের অডিটে resting channel flux, pump throughput, compartment volume ও ATP supply/demand পৃথক perturbation দিয়ে পরীক্ষা করতে হবে। ফলটি একক কোনো parameter-কে কারণ হিসেবে চিহ্নিত করে না।

ক্যালসিয়ামের inward charge (pC) এবং decaying ATP expenditure accumulator আগে একসঙ্গে যোগ হচ্ছিল। এখন দুটির হিসাব পৃথক। পুরোনো checkpoint field-এর নাম ও format বহাল আছে। পুরোনো accumulator-এ মিশে থাকা অংশ আলাদা করে পুনর্গঠন করা যায়নি। Cellular foundation, energy ownership, metabolic checkpoint ও membrane checkpoint suite এবং TypeScript check পাস করেছে।

## বিশ্রামের আয়ন বিচ্যুতি এবং পৃথক leak পরিবহন

একই প্রাথমিক state থেকে ১ s বাহ্যিক কারেন্ট শূন্য রেখে perturbation করা হয়। ফল mM, ভোল্টেজ mV।

| অবস্থা | Na ভেতরে | K ভেতরে | ভোল্টেজ |
|---|---:|---:|---:|
| শুরু | 12 | 140 | -65 |
| lumped reference | 98.506 | 8.277 | -11.841 |
| lumped, পাম্প বন্ধ | 98.519 | 8.277 | -11.841 |
| lumped, জ্বালানি বন্ধ | 98.506 | 8.277 | -11.841 |
| lumped, সক্রিয় চ্যানেল বন্ধ | 12.000 | 140.000 | -65.000 |
| area-density | 12.161 | 138.658 | -65.020 |

Lumped শুরুতে K channel current প্রায় ১১.০১ nA এবং equivalent leak প্রায় −৯.২২ nA। পুরোনো leak বৈদ্যুতিক সমীকরণে আছে কিন্তু পৃথক আয়ন ledger-এ নেই। তাই বৈদ্যুতিক স্রোতের আংশিক ভারসাম্যকে রাসায়নিক ভারসাম্য হিসেবে ধরা যায় না।

CellMembrane এখন ঐচ্ছিক ionicLeakConductanceUs-এ Na/K/Cl-এর whole-cell conductance নিতে পারে। প্রতিটি কারেন্ট বর্তমান Nernst reversal থেকে বের হয় এবং RK4 ভোল্টেজ ও ion transfer-এ একই ধাপের কারেন্ট ব্যবহার হয়। পরীক্ষায় নির্দিষ্ট K leak দিয়ে compartment conservation, Faraday charge, voltage direction ও restart parity মিলেছে। পরীক্ষার conductance মানব calibration নয়। মানুষের cell subtype অনুযায়ী মান এবং পূর্ণ resting equilibrium পরের কাজ। পুরোনো configurations equivalent leak পথ ব্যবহার করে।

## বিশ্রামের ভারসাম্য পরীক্ষা এবং মানব parameter-এর সীমা

প্রথম ধাপের lumped K channel current ১১.০১ nA প্রায় ৬.৮৭ কোটি একযোজী আয়ন/ms-এর সমতুল্য। পাম্পের default সর্বোচ্চ ২,২০০ cycle/ms হলে K ফিরতে পারে সর্বোচ্চ ৪,৪০০ আয়ন/ms। একই K বাজেটে এই ব্যবধানটি বড়। একই সঙ্গে Na/K/Cl leak ভাগ এবং চ্যানেল কারেন্টের ভারসাম্যও দরকার। সর্বোচ্চ পাম্প গতি একা বাড়িয়ে মানব calibration দাবি করা হয়নি।

CellMembrane-এ পৃথক intracellular/extracellular volume এবং aggregate Na/K pump kinetics দেওয়ার পথ যোগ হয়েছে। ATP conversion আলাদা করে override করা যায় না। নিয়ন্ত্রিত fixture-এ ১০০ cycle/ms পাম্পের বিপরীতে Na leak-এ ৩০০ আয়ন/ms ভেতরে ও K leak-এ ২০০ আয়ন/ms বাইরে রাখার conductance হিসাব করা হয়। ১০০ ms-এ দুই আয়ন ও ভোল্টেজ নির্ধারিত tolerance-এর মধ্যে স্থির ছিল। একই input-এ পাম্প বন্ধ করলে Na বাড়ে ও K কমে। Checkpoint থেকে পরের ধাপের ফল মেলে। এই fixture-এ অন্য সক্রিয় চ্যানেল ও calcium transport বন্ধ এবং parameter কৃত্রিম।

সংগৃহীত Allen specimen 488386504-এর apparent passive fit-এ C≈০.০৫৩৭২ nF ও মোট conductance≈০.০০৮৯১৩ µS পাওয়া গেছে। এগুলো individual Na/K/Cl leak, cell volume বা pump kinetics আলাদা করে শনাক্ত করে না। আগের active fit গ্রহণযোগ্য conductance দেয়নি। সংশ্লিষ্ট নথি research/human-organ-blueprint-20261022-এর HUMAN-PASSIVE-FIT-20261023.bn.md ও ACTIVE-CURRENT-FIT-20261024.bn.md। Default human resting equilibrium এখনও যাচাই হয়নি।

## বিশ্রামের পরিবহন বাজেট ও geometry update

১০০ ms জুড়ে বাহ্যিক কারেন্ট ছাড়া একই ধাপের প্রকৃত channel transport জমা করা হয়েছে। Lumped reference-এ প্রায় ৮৯.৭ কোটি Na আয়ন প্রবেশ ও ৬৭১.৭ কোটি K আয়ন বের হয়েছে। Area-density-তে যথাক্রমে প্রায় ১.০৩ কোটি এবং ৮.১৪ কোটি। উভয় ক্ষেত্রেই পাম্প ২.২ লাখ cycle সম্পন্ন করে, যা configured সর্বোচ্চ। ফলে পাম্প K ফেরত দেয় ৪.৪ লাখ। দুই ধরনের আয়নের net channel flux অনুপাতও পাম্পের ৩:২ অনুপাতের সঙ্গে মেলে না। তাই একটি pump-rate parameter বদলে উভয় আয়নের net balance একসঙ্গে মেলানো যায় না। এই বাজেটে channel transport এবং Na/K pump আলাদা ধরা হয়েছে। NCX ও অন্যান্য প্রবাহ পৃথক।

Geometry update-এ মাপা whole-cell ionic leak-এর মোট conductance ভুল করে density-derived মান দিয়ে বদলে যেত। কারেন্ট ও displayed resistance তখন ভিন্ন conductance ব্যবহার করত এবং checkpoint validation ব্যর্থ হতে পারত। এখন area ও capacitance update-এ explicit ionic conductance বজায় থাকে। Geometry, cellular foundation, checkpoint, hot-path parity এবং TypeScript check সফল।

## একই মোট conductance-এর ভিন্ন আয়ন প্রবাহ

CellMembrane এখন activeConductanceUs দিয়ে একই কোষে whole-cell Na/K/Ca/Cl channel maxima নিতে পারে। Geometry বদল ও checkpoint restore-এ explicit মান বজায় থাকে। Passive RC testbench ও অকার্যকর মানের জন্য validation আছে। বিদ্যমান area-density সূত্রও পরীক্ষায় আছে।

Specimen 488386504-এর apparent passive fit থেকে শুধু মোট g=0.00891255 µS নিয়ে দুটি কৃত্রিম leak mixture তৈরি করা হয়েছে। মডেলের -65 mV-এ উভয়ের শুরুতে net leak প্রায় শূন্য। একটিতে Cl share শূন্য, অন্যটিতে ৫০%। ১০০ ms পরে intracellular Na যথাক্রমে +0.225390 ও +0.109374 mM, K -0.225549 ও -0.113625 mM, Cl 0 ও -0.004196 mM। Voltage প্রায় -65.01535 ও -65.00524 mV। Probe-এ active channels এবং Na/K ও plasma-membrane calcium transport বন্ধ। এটি মানব cell fit নয়। একই মোট g ও একই initial net current দিয়ে ion-specific decomposition নির্ধারিত হয় না। পরবর্তী fitting-এ ion-specific বা pharmacological current measurements দরকার।

## মানব cortical K চ্যানেলের inactivation

DataverseNL DOI 10.34894/L5J0SD version 3 থেকে Fig. 2-এর Na/K summary tables ও নির্বাচিত source model files নেওয়া হয়েছে। ছয়টি file size ও repository checksum মিলেছে। ডেটা ও manifest research/human-organ-blueprint-20261022/wilbers-voltage-clamp-এ আছে। K table-এর human specimen rows, human AP waveform ও AP1-normalized column-এ ১৪টি পর্যবেক্ষণের median AP1=1.000, AP10=0.65991, AP200=0.39133। এটি command waveform replay fitting নয়।

IonGates-এ opt-in wilbers-human-k-h1 profile যোগ হয়েছে। Dataverse file 318627-এর activation, partial inactivation, recovery, temperature scaling ও m² conductance exponent ব্যবহার করা হয়। Singular trap rate-এর analytic limit ব্যবহার করা হয়েছে। CellMembrane-এর নির্বাচিত profile বাস্তব membrane current path ও checkpoint-এ যুক্ত। Test-এ দীর্ঘ depolarization-এ K current কমে, hyperpolarization-এ availability ফেরে ও restart continuation মেলে। পরীক্ষার conductance মানব fit নয়। AP waveform holdout, Na gating fit, resting balance এবং free-running cell calibration বাকি। এই profile live default নয়।

[প্রবন্ধ](https://pmc.ncbi.nlm.nih.gov/articles/PMC10569700/) · [ডেটাসেট](https://doi.org/10.34894/L5J0SD)

## প্রকাশিত voltage command replay

মূল গবেষণার AP-clamp command H_wide.csv, human K amplitude table amps_k.csv এবং protocol scripts checksum দিয়ে যাচাই করা হয়েছে। verify-k-ap-clamp.mts মূল IonGates runtime-এর উভয় profile-এ প্রথম পাঁচটি AP চালায়। Ideal voltage clamp-এ 0.008 ms sample, 34 °C, EK=-101 mV ও AP1 normalization ব্যবহার করা হয়েছে। একই source family-র প্রকাশিত model ও observation তুলনা করা হয়েছে, তাই independent validation নয়। NEURON electrode dynamics বা whole-cell metabolism replay হয়নি।

| ফল | AP1 | AP2 | AP3 | AP4 | AP5 | normalized RMSE |
|---|---:|---:|---:|---:|---:|---:|
| পর্যবেক্ষণ | 1.000 | 0.867 | 0.796 | 0.737 | 0.721 | |
| legacy | 1.000 | 1.436 | 1.382 | 1.320 | 1.281 | 0.514 |
| মানব উৎসের K profile | 1.000 | 1.049 | 0.992 | 0.948 | 0.913 | 0.175 |

প্রোফাইলের ব্যবধান কমেছে, তবে response decline যথেষ্ট হয়নি। এই ফলের ভিত্তিতে live default profile নির্বাচন করা হয়নি। Release gate-এ কোষ, শক্তি, checkpoint, geometry ও ভাষা-শেখার regression suites যোগ হয়েছে।

## ২০০ AP replay ও মুক্তভাবে চলা কোষের বিশ্রাম পরীক্ষা

verify-k-ap-clamp.mts এখন ২০০টি AP-এর প্রতিটির K peak প্রথমটির সঙ্গে normalize করে amp table-এর human series-এ তুলনা করে। একই protocol-এ পুরো train-এর normalized RMSE legacy 0.724, human K h1 profile 0.272। AP200-এ observed 0.42745, legacy 1.17521, h1 0.73218। amp CSV-এর series আগের ১৪টি specimen-এর median থেকে পৃথক। প্রতি AP-এর ফল full-train-replay.json-এ আছে।

একই area-density কোষে পূর্ণ ATP থেকে, বাহ্যিক কারেন্ট শূন্য ও জ্বালানি চালু রেখে ১ s free-running পরীক্ষা করা হয়েছে। শুরু Na 12 mM, K 140 mM, V -65 mV। Legacy শেষে Na 12.16057, K 138.65783 ও V -65.02023। h1 শেষে Na 12.15289, K 139.38253 ও V -65.20778। উভয়ের পাম্প পুরো interval-এ সর্বোচ্চ 2,200,000 cycle এবং ATP প্রায় 9,799.79। h1 K drift কমায়, কিন্তু আয়ন স্থির হয়নি। Clamp observation একই গবেষণা থেকে, আর resting probe model-only। Live default বদলানো হয়নি।

## দ্রুত ও ধীর K inactivation একসঙ্গে

DataverseNL v3 file 318647 (SHA1 d299b3430ecda7a94f6d1c37ac76b2878052c7d5) অনুসারে opt-in wilbers-human-k-h1-h2 profile যোগ হয়েছে। h1/h2 conductance contributions, slow inactivation 450 ms ও slow recovery 2789.793 ms source model থেকে এসেছে। h1-h2 profile-এ h1-only-এর তুলনায় published fast-rate parameter ও fraction-ও বদলায়। ফলে এই তুলনা শুধু h2-এর বিচ্ছিন্ন প্রভাবের পরিমাপ নয়। Test-এ 450 ms update analytic exponential-এর সঙ্গে মেলে, recovery, reset এবং restart continuation যাচাই হয়েছে।

একই ideal clamp-এ ২০০ AP normalized RMSE legacy 0.724, h1 0.272, h1+h2 0.244। AP5-এ measured 0.721, h1 0.913, h1+h2 0.940। AP200-এ measured 0.427, h1 0.732, h1+h2 0.675। এক সেকেন্ড free-running area-density rest probe-এ h1+h2 Na 12.154 ও K 139.349 mM। h1 ছিল Na 12.153 ও K 139.383 mM। তাই long-train error কমলেও প্রথম দিকের response ও resting K balance উন্নত হয়নি। Reference waveform replay-তে electrode dynamics এবং independent donor validation নেই। Live default নির্বাচন করা হয়নি।

## ধীর গেটের পৃথক কার্যকারণ পরীক্ষা

একই দুই-গেট profile, waveform, temperature, conductance ও initial state রেখে শুধু h2 প্রতি ধাপের পরে initial equilibrium-এ ফেরত রাখা হয়েছে। দ্রুত গেটের state অপরিবর্তিত update পায়। ২০০ AP-এর normalized RMSE চলমান h2-এ 0.24366, স্থির h2-এ 0.35508। AP200-তে observed 0.42745, চলমান h2 0.67530 ও স্থির h2 0.81224। অর্থাৎ ধীর গেটের সময়নির্ভর পরিবর্তন long-train response কমাতে কার্যকর।

এক সেকেন্ড zero-injection resting probe-এ K চলমান h2-এ 139.34858 mM, স্থির h2-এ 139.34861 mM। উভয় পাম্প একই সর্বোচ্চ 2,200,000 cycle সম্পন্ন করে। এই সময়সীমায় resting drift-এর বড় অংশকে h2 দিয়ে ব্যাখ্যা করা যায়নি। পরের অডিটে প্রকাশিত clamp protocol-এর আদর্শ voltage command বনাম electrode dynamics এবং resting Na/K flux/pump budget আলাদা পরীক্ষা করতে হবে। Ablation গবেষণা runner-এ আছে, production path-এ নয়।

## বিশ্রাম অবস্থায় Na/K পরিবহনের পৃথক হিসাব

verify-resting-transport.mts runtime channel ও explicit leak flux, সম্পন্ন Na/K pump cycle এবং NCX Na import আলাদা করে হিসাব করে। তিনটি ১০০ ms model-only probe-এ concentration থেকে স্বাধীনভাবে বের করা net Na/K-এর সঙ্গে residual 0.013 ion-এর কম। Equivalent leak-এর কোনো Na/K mass transfer নেই। দুই-গেট area-density profile-এ channel Na প্রবেশ প্রায় 9.95 million, K বহির্গমন 39.78 million, pump Na বহির্গমন 0.66 million ও K প্রবেশ 0.44 million। NCX Na প্রবেশ প্রায় 2.13 ions। সব ক্ষেত্রেই pump configured ceiling-এ চলেছে।

Illustrative explicit Na/K leak দিয়ে শুরুতে একই equivalent leak conductance ও একই net leak current মেলানো হয়েছে। তারপর ১০০ ms-এ Na leak দিয়ে আরও 77.11 million প্রবেশ এবং K leak দিয়ে আরও 49.54 million বহির্গমন হয়েছে। ফলে voltage কাছাকাছি থাকলেও আয়ন balance খারাপ হয়েছে। এই mixture কোনো মানব fit নয়। বর্তমান resting voltage-এ Na leak inward ও K leak outward, তাই উভয় conductance যোগ করে এই net drift উল্টানো যায় না। পরের model experiment-এ calibrated active conductance, pump ও অন্যান্য পরিবহন একসঙ্গে constrained fit বা প্রত্যাখ্যান করতে হবে।

## Constrained resting balance ও voltage perturbation

verify-constrained-resting-balance.mts একই দুই-গেট K profile-এর একটি synthetic active Na/K membrane-এ নির্দিষ্ট 100 cycle/ms pump থেকে 3:2 ion flux ও net charge balance বের করে। নির্বাচিত leak fractions 0.2, 0.5, 0.8, 0.95-এ বাকি active conductance unit-current থেকে গণনা করা হয়েছে। Plasma membrane calcium transport, active Ca/Cl ও Cl leak এই নির্দিষ্ট পরীক্ষায় বাদ। কোনো fitted human parameter দাবি করা হয়নি।

২ s-এ চারটির baseline balance tolerance 1e-6 mM এবং 0.001 mV-এর মধ্যে ছিল এবং pump বিচ্ছিন্ন করলে Na বেড়ে K কমেছে। তবে প্রথম তিনটি candidate ±5 mV perturbation-এর উভয় দিক থেকে baseline-এর দিকে ফেরার শর্ত পাস করেনি। 95% leak candidate-এ +5 mV এবং -5 mV শেষে যথাক্রমে -60.239 ও -69.153 mV হয়। এটি 2 s finite-time contraction, পূর্ণ recovery বা global stability নয়। সব branch-এ checkpoint continuation মেলে।

একই reversal potential, resting voltage, শুধু Na/K, অন্য transport শূন্য এবং legacy pump ceiling 2200 cycle/ms ধরলে সর্বোচ্চ Na/K leak conductance 0.00003152 µS। Allen specimen-এর apparent passive total 0.00891255 µS। তাই ওই অনুমানগুলোর মধ্যে passive total-কে পুরো Na/K leak হিসেবে বসানো feasible নয়। অন্য ion-specific pathways ও conductance constraints আলাদা evidence দিয়ে যাচাই করতে হবে। Candidate runtime default নয়। Report constrained-resting-balance.json।

## K–Cl cotransport

মানব KCC গবেষণার ১:১ electroneutral stoichiometry অনুসরণ করে optional KCC-like membrane transport যোগ হয়েছে। Model force concentration-product gradient থেকে আসে এবং বড় step-এ equilibrium অতিক্রম আটকানো হয়। এটি সরাসরি ATP খরচ বা membrane current যোগ করে না। প্রতি pair-এ K ও Cl একই দিকে যায়। পরে নতুন concentrations Nernst reversal-এ প্রভাব ফেলে। Rate parameter reduced model-এর, measured human KCC2 kinetics নয়।

Outward/inward direction, equilibrium bound, compartment conservation, zero-time, ATP/voltage neutrality এবং checkpoint continuation পরীক্ষিত। Rate কেবল explicit config-এ চালু হয়। Resting model-এর অতিরিক্ত K বহির্গমন KCC export দিয়ে পূরণ হয় না। পূর্ণ chloride balance-এর জন্য NKCC1, chloride leak এবং inhibitory synapse-এর chloride driving force একসঙ্গে যাচাই দরকার।

[মানব KCC গবেষণা](https://pmc.ncbi.nlm.nih.gov/articles/PMC7732191/)

## NKCC-like transport এবং GABA-A chloride readout

একই reversible cotransport solver-এ NKCC-like 1 Na : 1 K : 2 Cl pathway যোগ হয়েছে। Configured capacity-তে concentration products transport direction নির্ধারণ করে। এটি charge-neutral, সরাসরি ATP খরচ করে না এবং membrane step-এ actual ion ledger বদলায়। Rate fit করা হয়নি।

chlorideSynapsesEnabled থাকলে inhibitory GABA-A contact circuit target-এর pre-step voltage ও বর্তমান Cl reversal ব্যবহার করে। একই weighted current target voltage injection এবং ওই interval-এর chloride transfer-এ যায়। Control-এ 4 mM ও 40 mM intracellular Cl-এ current ও chloride flux বিপরীত হয়েছে। Test-এ presynaptic terminal drive নিয়ন্ত্রিত ছিল। GABA-A হিসাবটি chloride-only এবং soma compartment-এ; bicarbonate, dendritic ion gradients, measured transport rates ও যৌথ resting equilibrium পরের validation। Electrical step ও chloride transfer operator-split। Default live configuration-এ feature চালু করা হয়নি।

[মানব NKCC1 এবং KCC2 গবেষণা](https://pubmed.ncbi.nlm.nih.gov/33597714/)

## চারটি chloride পথ একসঙ্গে পরীক্ষা

verify-joint-chloride-balance.mts একটি circuit-এ ২০ ms বিশ্রাম, ৪০ ms পুনরাবৃত্ত GABA-A stimulation এবং ৪০ ms recovery চালায়। সব pathway চালু এবং প্রতি pathway আলাদাভাবে বাদ দিয়ে মোট পাঁচটি trial। Rates কৃত্রিম, terminal voltage পরীক্ষায় নিয়ন্ত্রিত, target-এর active channels, Na/K pump ও calcium membrane transport বন্ধ। তাই এটি isolation experiment, স্বাভাবিক human resting cell নয়।

সব চালু অবস্থায় intracellular Cl 4 থেকে 6.82126 mM। Cumulative KCC -0.43935 mM, NKCC +3.26902 mM, leak -0.00144 mM, GABA-A -0.00697 mM। KCC বাদে final 7.25604, NKCC বাদে 3.81816, leak বাদে 6.82253, GABA-A বাদে 6.82319 mM। চারটি pathway-এর যোগফল actual concentration delta-এর সঙ্গে 1e-9 mM tolerance-এ মেলে। Total intracellular+extracellular chloride সংরক্ষিত। Rates নির্বাচিত অবস্থায় balance সৃষ্টি করেনি। Joint steady-state fitting-এ Na/K pump ও active currents ফেরাতে হবে, measured transporter rates বা independent observations প্রয়োজন। রিপোর্ট joint-chloride-balance.json। এই দফায় গবেষণা পরীক্ষা যোগ হয়েছে।

## তিন আয়নের যৌথ বিশ্রাম ও stimulus পরীক্ষা

verify-three-ion-equilibrium.mts-এ Cl reversal -65 mV-এ বসিয়ে, 100 Na/K pump cycle/ms ও 10 NKCC inward cycle/ms নির্ধারণ করা হয়েছে। Cl balance-এর জন্য KCC 20 outward cycle/ms, Na inward channel+leak 290 ions/ms এবং K outward channel+leak 190 ions/ms হিসাব হয়েছে। Na/K-এর প্রয়োজনীয় conductance-এর 95% leak, 5% active। Ca transport ও Ca/Cl active current বন্ধ। হারগুলো synthetic, কোনো মানব fit নয়।

২ s-এ Na, K, Cl প্রত্যেকটি 1e-6 mM tolerance-এর মধ্যে স্থির এবং voltage -65.0000024 mV। পাম্প বিচ্ছিন্ন করলে Na বাড়ে ও K কমে। KCC বন্ধে Cl বাড়ে, NKCC বন্ধে কমে। পৃথক circuit stimulus-এ ৫০ ms নিয়ন্ত্রিত terminal train ও .0005 nA target input, তারপর ১৫০ ms recovery। GABA-A চালু থাকলে V -64.99929 mV-এ আসে, GABA-A weight শূন্যে -62.96588 mV। GABA-A চালু অবস্থায় Cl 9.664426 থেকে 9.664685 mM; ১৫০ ms-এ Cl baseline-এ ফেরেনি। রিপোর্ট three-ion-equilibrium.json। Human rates, calcium, dendritic chloride এবং দীর্ঘ পুনরুদ্ধার এখনও যাচাই বাকি।

## ৫ s chloride recovery এবং Ca compartment budget

আগের synthetic three-ion fixture-এ ৫০ ms stimulus-এর পরে ৫ s recovery চালানো হয়েছে। PMCA/NCX off-এ Cl start 9.664426, stimulus শেষে 9.664683, ৫ s শেষে 9.664685 mM। PMCA/NCX on-এ ৫ s শেষে Cl 9.664687 mM ও Vm -64.91783 mV। Off-এ Vm -64.99945 mV। তাই tested timescale-এ Cl baseline recovery পাওয়া যায়নি।

২ s rest-এ PMCA/NCX on অবস্থায় প্রায় 427 Ca ions PMCA ও 3758 Ca ions NCX দিয়ে বাইরে গেছে, NCX দিয়ে প্রায় 11273 Na ions ঢুকেছে। Volume-weighted cytosol+buffer+ER calcium-এর ক্ষতি এবং extracellular calcium-এর লাভ measured extrusion-এর সঙ্গে মিলেছে। PMCA/NCX off অবস্থায় মোট intracellular calcium সংরক্ষিত ছিল, কিন্তু ৫ s recovery-তে cytosolic Ca 0.0001 থেকে 0.01957 mM এবং ER Ca 0.5 থেকে 0.11028 mM হয়েছে। Off বলতে plasma-membrane PMCA/NCX বন্ধ, intracellular ER release, buffering ও SERCA চালু। পরের audit-এ ওই internal pathways আলাদা করে resting drift-এর কারণ মাপতে হবে। সব assertions পাস। Production code বা live configuration এই পরীক্ষায় বদলায়নি।

## ER gradient, buffer ও Gq সময়ধাপের সংশোধন

পরবর্তী মূল কোডে IP3R নিঃসরণ positive ER–cytosol gradient অনুযায়ী কমে। Reference gradient 0.5 mM একটি reduced-model normalization। CellularSubstrate passive release-এ দুই compartment-এর volume ধরে equilibrium পর্যন্ত transfer সীমিত হয়। এই পথে আলাদা ER voltage নেই।

CalciumBuffering-এ reversible binding-এর isolated mass-action equation সরাসরি সমাধান করা হয়েছে। 1000 ms এক ধাপ এবং 100টি 10 ms ধাপে একই free/bound calcium, conservation ও final equilibrium যাচাই হয়েছে। Completed binding/unbinding fields এখন net directional transfer বোঝায়, requested fields initial gross rates থেকে হিসাব হয়।

GqProtein-এ loading ও hydrolysis একই সময়ে চলে এমন equation ব্যবহার হয়। 100 ms এক ধাপ ও 1000টি 0.1 ms ধাপে basal signal, strong signal এবং washout-এর state ও integrated reaction totals মেলে। Repeated turnover-এর total population fraction একের বেশি হতে পারে। GPCR report-এ activeFractionBefore এখন সংরক্ষিত প্রকৃত pre-step value।

এই সংশোধনের পরে calciumSignalling-এর 20টি এবং selectedPhysicalRecovery/wholeBrainInputBoundary-এর 14টি test পাস। TypeScript check ও three-ion-equilibrium experiment পাস। এই checks conservation, transport ও numerical invariance যাচাই করে; বিশ্রামের Ca tolerance-কে ওই experiment pass criterion করা হয়নি।

Joint fixture-এ 2 s পরে free Ca 0.0001 থেকে 0.010165703 mM হয়েছে। IP3R release 17552460.11 ions এবং SERCA uptake 7233.57 ions। Gq activation বন্ধের control-এ IP3R release শূন্য, free Ca 0.00000245029 mM। তাই সময়ধাপের সংশোধন সত্ত্বেও baseline signaling, pump capacity ও initial buffer occupancy একসঙ্গে fit করার কাজ খোলা। Human calibration ও live deployment হয়নি।

## PLC production/decay ও cell-specific initial conditions

PLC-তে উৎপাদিত সব IP3-কে ধাপের শুরুতে উপস্থিত ধরে decay করা হতো। এখন constant PLC activation-এর ক্ষেত্রে PIP2 depletion পর্যন্ত continuous production ও simultaneous exponential decay সমাধান হয়। 1, 100 এবং 1000 ms interval প্রতিটি 1000 ভাগে চালিয়ে IP3, PIP2, উৎপাদন ও decay-এর সমান ফল যাচাই হয়েছে।

CellMembrane configuration-এ sercaKinetics, ip3ReceptorKinetics, gpcrKinetics এবং initialCalciumBufferBoundMm যুক্ত। এগুলো সংশ্লিষ্ট actual owners-এ যায়। Initial bound calcium একটি explicit additional reservoir; free baseline থেকে তা কেটে নেওয়া হয় না। Reset ওই initial reservoir ফেরায় এবং checkpoint matching configuration-এ একই next step ফেরায়। Shared SERCA ATP conversion এই configuration দিয়ে বদলানো যায় না।

Buffer baseline 0.02 * 0.0001 / (0.0001 + 0.0005) mM ও GPCR basalActivityFraction=0 দিয়ে control test-এ 200 ms free calcium শুরুর মাত্রার 1%-এর মধ্যে থাকে। এরপর 20 ms ligand stimulation-এ calcium বাড়ে এবং ER calcium কমে। এটি zero-basal signaling control; constitutive human receptor activity-এর measured fit নয়। Existing defaults বজায় রয়েছে। Calcium tests 23/23, selected recovery/input tests 14/14 এবং TypeScript check পাস।

Updated three-ion-equilibrium experiment-ও পাস। এই initial-buffer/zero-basal control-এ 2 s পরে free Ca 0.1 থেকে 0.099934289 µM হয়েছে, পরিবর্তন প্রায় -0.0657%। SERCA uptake 799.52 ions, PMCA 83.31 ও NCX 246.93 ions exported। Initial bound reservoir-এর জন্য এই control-এর initial total calcium আগের control-এর চেয়ে বেশি; তুলনাটি একই total calcium ধরে করা হয়নি। Constitutive default-এ একই 2 s পরে Ca 10.166406 µM, তাই default-এর joint resting calibration এখনও খোলা। Latest report three-ion-equilibrium.json-এ উভয় configuration-এর initial/final compartments ও transport ledger আছে।

## Basal activity চালু রেখে ক্যালসিয়ামের ভারসাম্য

CellMembrane-এর ionic leak configuration এখন Ca conductance নেয়। একই RK4 current voltage ও দুই compartment-এর Ca transport-এ যায়। আলাদা পরীক্ষায় voltage change, charge এবং মোট Ca conservation মিলেছে।

Model-এর GPCR, desensitization, Gq ও PLC rate থেকে basal IP3 প্রায় 0.144803 µM হিসাব হয়েছে। ওই অবস্থায় SERCA-এর 0.4 ions/ms uptake-এর সঙ্গে মেলাতে IP3R capacity 15.579565 ions/ms নির্ধারণ করা হয়েছে। Ca leak 2.681929e-10 µS দিয়ে PMCA/NCX-এর basal export পূরণ হয়। NCX যত Na আনে, তার সমান inward current Na leak থেকে কমানো হয়েছে। এই হিসাব PIP2 উপলব্ধ থাকার ওপর নির্ভর করে।

1% basal GPCR activity রেখে 2 s-এ free Ca 100 থেকে 99.998218 nM হয়েছে। IP3R দিয়ে প্রায় 769 আয়ন বেরিয়েছে এবং SERCA প্রায় 800 আয়ন ER-এ ফেরত নিয়েছে। 100 ms ligand pulse-এ free Ca প্রায় 0.028 nM বেড়েছে এবং ER Ca কমেছে। এই ক্ষুদ্র pulse amplitude মানব neuron-এর মাপ দিয়ে fit করা হয়নি। পরীক্ষার profile three-ion-equilibrium.json-এ আছে। 38টি regression test, TypeScript check এবং যৌথ experiment পাস।

মানব cortical L2/3 neuron-এর গবেষণায় উদ্দীপিত calcium transient আপেক্ষিক fluorescence দিয়ে প্রকাশিত হয়েছে। এই profile-এর absolute basal flux ও response amplitude ওই মাপ থেকে নির্ধারণ করা যায়নি। [মূল গবেষণা](https://www.frontiersin.org/journals/synaptic-neuroscience/articles/10.3389/fnsyn.2026.1769881/full)

## ২০২৬-১১-১৯ — দীর্ঘ signalling ও finite precursor supply

PhosphoinositideSynthesis owner-এর দুটি kinase ধাপ CellMembrane.step ও actual NeuralCircuit membrane-এ যুক্ত। PI থেকে PI4P এবং PI4P থেকে PIP2 তৈরি হয়। প্রতিটি phosphorylation-এর জন্য reference-volume অনুযায়ী এক ATP লাগে। PI এবং PI4P সরবরাহ finite। PI4P pool-এর explicit capacity অতিরিক্ত precursor conversion সীমিত করে। ATP না থাকলে উৎপাদন বন্ধ হয়। Actual substrate-এর ATP ledger-এ cost যায়।

নতুন owner-টি configuration-এ সক্রিয় হলে তার precursor state membrane checkpoint-এ যুক্ত হয়। Malformed pool import-এর আগে সব owner validate হয়। পুরোনো configuration-এ নতুন child যোগ হয় না। নতুন owner-সহ fresh process-এ একই পরবর্তী তিনটি event-এর checkpoint hash মিলে গেছে। HTTP/audio restart পরীক্ষায় পাওয়া signed-zero ত্রুটিও ER release-এর report-এ ঠিক হয়েছে।

গবেষণায় PLC depletion-এর পরে PIP2 পুনর্গঠনের জন্য PI4K ও PIP5K প্রয়োজন হয়েছে। এখানে ব্যবহৃত finite-pool rate, concentration ও cytosolic-reference-volume mapping পরীক্ষার নির্বাচিত parameter। DAG থেকে PI recycling, inositol/CTP metabolism এবং membrane-area lipid density এই owner-এ যুক্ত হয়নি। [মূল গবেষণা](https://pmc.ncbi.nlm.nih.gov/articles/PMC2812502/)

verify-calcium-long-loop.mts বর্তমান three-ion-equilibrium.json-এর reference profile নিয়ে 30 s চালায়। 5, 15 ও 25 s-এ 100 ms ligand pulse দেয়। Supply-on, lipid-synthesis-off এবং energy-delivery-off control-এ একই pulse sequence থাকে। প্রতিটি sampled interval-এ lipid total ও ATP balance যাচাই হয়। Synthetic precursor pool PI=100 µM, PI4P=5 µM, PI4P capacity=20 µM। Rates যথাক্রমে 0.0001 ও 0.01 প্রতি ms।

লিপিড synthesis চালু অবস্থায় তিনটি pulse-এই calcium বাড়ে এবং process restart-এর continuation মেলে। 30 s-এ Ca প্রায় 100.626 nM, PIP2 প্রায় 12.272 µM, ATP মাত্র 0.004 unit। Synthesis বন্ধে PIP2 শূন্য। Energy delivery বন্ধে ATP শূন্য এবং PIP2 প্রায় 3.577 µM। কাজেই substrate conservation ও তিনটি response পাওয়া গেলেও sustained energy এবং PIP2 baseline criteria ব্যর্থ। Report-এ sustainedEnergetics এবং pip2WithinFivePercent আলাদা false flag হিসেবে থাকে।

ATP উৎপাদনের বর্তমান mitochondrial ceiling 20 units/s। Kinase demand এই stress protocol-এ ওই supply ছাড়িয়ে গেছে। Rate বাড়িয়ে এই ঘাটতি ঢাকা হয়নি। Long-term profile-এর পরের প্রয়োজন measured supply capacity ও lipid turnover একসঙ্গে fit করা এবং DAG/PI recycling-এর আরও resource owner যুক্ত করা। এই পরিবর্তন local source ও isolated build-এ আছে। Live defaults বা mobile deployment এই পর্যায়ে হয়নি।

Final verification-এ 45টি selected regression এবং 7টি isolated HTTP/audio restart পরীক্ষা পাস। Root OrganicBrain.step-এ configured lipid owner চলে এবং পরীক্ষায় cortical/body clocks aligned থাকে। TypeScript ও isolated production build পাস। Build-এ আগের node:fs/node:path browser externalization এবং বড় bundle warning আছে। HTTP receipt outputs/recovery-http-check-eiw3Mb/receipt.json। Long-loop ফল research/human-organ-blueprint-20261022/wilbers-voltage-clamp/calcium-long-loop.json-এ আছে। ওই report-এ sustainedEnergetics=false, pip2WithinFivePercent=false এবং restingCalciumWithinOnePercent=true।

## ২০২৬-১১-১৯ — recycling ও cell-specific metabolic supply

Optional recycling-এ DAG kinase, PA থেকে CDP-DAG তৈরি এবং CDP-DAG থেকে PI তৈরির ধাপ যুক্ত হয়েছে। DAG kinase প্রতি lipid-এ এক ATP খরচ করে। CDP-DAG তৈরিতে finite CTP লাগে এবং pyrophosphate জমা হয়। PI তৈরিতে finite inositol লাগে এবং CMP জমা হয়। এরপর আগের PI4K/PIP5K ধাপ চলে। নতুন pool-গুলো checkpoint-এ ফেরে। Import-এর আগে total lipid, cytidine এবং inositol balance পরীক্ষা হয়। [মূল গবেষণা](https://pmc.ncbi.nlm.nih.gov/articles/PMC9253762/)

CellMembrane-এর metabolicSupply configuration actual Mitochondria ও CellularRespiration owner-এ যায়। ATP ledger ও molecule conversion একই থাকে। Mitochondrial capacity বাড়ালেও fuel delivery কম হলে ATP উৎপাদন সীমিত থাকে। Unit test-এ 100 ms-এ একই 1000-unit/s capacity-এর ক্ষেত্রে বেশি fuel delivery-তে 100 ATP unit এবং আগের সীমিত delivery-তে 3 unit তৈরি হয়।

দীর্ঘ পরীক্ষার প্রথম প্রচেষ্টায় ছোট ATP transfer-এর rounding error পাওয়া যায়। consumeAtp/regenerateAtp এখন ATP pool-এর actual representable delta counter-এ লেখে। 20000টি ক্ষুদ্র debit/refill cycle-এ কোনো net energy drift হয়নি। Long-loop-এর আগের 1e-6-unit tolerance বজায় রেখেই পরীক্ষা পাস।

পরীক্ষার explicit supply rate 1000 ATP units/s, O2 delivery 2400 molecules/ms এবং glucose delivery 400 molecules/ms। এই হারগুলো engineering stress-test parameter। পূর্বের 20-unit/s preset-ও পৃথক control হিসেবে চালানো হয়েছে। এই হার মানব neuron-এর measured calibration হিসেবে ব্যবহৃত হয়নি।

30 s ও তিনটি ligand pulse-এর পরে configured supply/recycling-এ ATP 10000 unit, PIP2 প্রায় 19.999971 µM, free calcium প্রায় 100.506482 nM এবং DAG প্রায় 0.144818 µM। প্রতিটি pulse-এ Ca বেড়েছে। CTP 200 থেকে প্রায় 105.203669 µM ও inositol 200 থেকে প্রায় 105.348457 µM হয়েছে। এগুলো finite external precursor input। Endogenous inositol ও CTP regeneration এবং molecular membrane transport এই model-এ যোগ হয়নি।

Recycling বাদ দিলে DAG প্রায় 95.085938 µM হয়। Energy delivery বাদ দিলে ATP ও PIP2 শূন্য হয়। আগের সীমিত metabolic preset-এ ATP প্রায় 0.004 unit এবং PIP2 শূন্য। Supported profile-এ sustainedEnergetics, pip2WithinFivePercent ও restingCalciumWithinOnePercent তিনটি flag true। Fresh-process restart-এর পর একই next-event checkpoint hash মিলে গেছে।

50টি selected regression, TypeScript ও isolated build পাস। C drive পূর্ণ হয়ে একবার HTTP/build ENOSPC-তে ব্যর্থ হয়েছিল। Generated build/test cache পরিষ্কার করে চালানোর পরে 7টি HTTP/audio restart test পাস। Receipt outputs/recovery-http-check-BTyeHi/receipt.json। Full human wiring, measured biological calibration ও whole-body blood delivery reconstruction এই ফলের সীমার বাইরে রয়েছে।

### Deployment gate-এ পাওয়া ATP compatibility defect

প্রথম rounding সংশোধনে pool-এর rounded delta খরচের counter-এ লেখা হয়েছিল। বিস্তৃত release gate-এ Na/K pump-এর দুটি strict stoichiometry পরীক্ষা ব্যর্থ হয়। চূড়ান্ত সংশোধনে নির্ধারিত reaction cost বজায় রেখে ATP pool, consumed counter ও regenerated counter-এ compensated summation ব্যবহার হয়েছে। আগের 1e-6-unit long-loop tolerance বজায় আছে। Source checkpoint-এ তিনটি numerical compensation রাখা হয়। Missing numerical fields-সহ legacy energy checkpoint zero compensation দিয়ে migrate হয়। অন্য missing/extra fields-এর validation বহাল।

Corrected implementation-এ 73টি cellular/energy/calcium/lipid test পাস। Legacy numerical-field migration, zero-time no-op এবং matched numerical ownership পরীক্ষা হয়েছে। Full deployment gate-এর model regressions এবং HTTP/audio gates পাস করার পরে source build ও offline backup ধাপ শুরু হয়েছে।

পুরোনো verified-release-kW9hRL মুছতে আগে verified-release-yEjxpN-এর 1604টি compressed file-এর প্রতিটি reconstructed byte যাচাই করা হয়েছে। রাখা yEjxpN ও 5deQGc manifest-এ পুরোনো backup-এর 1593টি data path-এর সবগুলো পাওয়া গেছে। আগের cleanup অনুমতি অনুযায়ী kW9hRL সরানো হয়েছে। এরপর C drive-এ প্রায় 15 GiB জায়গা পাওয়া যায়। নতুন release-এর পূর্ণ offline image তৈরি হওয়ার পরে startup/URL result এই নোটে যোগ হবে।

Browser Use এবং native Computer Use—দুটি helper initialization-এই failed to write kernel assets ত্রুটি এসেছে। তাই browser screenshot/visual verification হয়নি। Direct HTTP URL check প্রথমে local ECONNREFUSED ও Tailscale 502 দেখিয়েছে। Offline runtime-এর নতুন release startup-এর পরে URL check আবার করতে হবে।

### নতুন release চালু ও URL যাচাই

verified-release-F3h0o4 release সফলভাবে চালু হয়েছে। Source, regression, isolated authenticated HTTP, type-check, build ও full offline compressed backup verification gate পাস। Receipt .local-runtime/backups/verified-release-F3h0o4/release.json। আগের shutdown clean ছিল কি না নিশ্চিত হয়নি, তাই startup-এর আগে SQLite ও WAL-সহ সম্পূর্ণ offline image রাখা হয়েছে।

পুনরায় direct check-এ desktop http://127.0.0.1:3001/ এবং private Tailscale https://dev-obaydulbc.tail1972c9.ts.net:8443/ উভয়েই HTTP 200 দিয়েছে। Browser rendering এবং বাস্তব ফোনের interaction এই session-এ যাচাই হয়নি।

নতুন metabolic/recycling configuration code-এ উপলব্ধ। 30 s পরীক্ষার জন্য নির্বাচিত rates এবং precursor pools ব্যবহার হয়েছে। চলমান account-এর saved biological configuration-ই release-এ রাখা হয়েছে। কাজেই controlled profile-এর সফলতা দিয়ে live default-এর human calibration বা পূর্ণ human brain equivalence প্রতিষ্ঠিত হয় না।
