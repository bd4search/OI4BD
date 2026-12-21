# Anatomy-ভিত্তিক wiring ও calibration: বর্তমান বাস্তব অগ্রগতি

পরবর্তী integration update: [ক্ষমতা–শেখা–wiring বর্তমান অবস্থা](capacity-learning-and-wiring-status-20261026.bn.md)। এখন explicit opt-in-এ anatomy actual controller-এর owned child হতে পারে; নিচের standalone-only বিবরণ এই আগের calibration package-এর historical সীমা। পূর্ণ human wiring/energy/calibration এখনও complete নয়।

**পূর্ণ মানব brain wiring/calibration সম্পূর্ণ হয়নি।** এই ধাপে একটি মানব cell-এর সংগৃহীত morphology থেকে executable passive cable forest ও recording-based fitting/held-out পরীক্ষা তৈরি হয়েছে। নতুন module research/explicit experiment API; existing live ছয়-cell circuit, chat, shared persistence ও production bundle-তে বসানো হয়নি। Build-এ একই client bundle থাকা প্রত্যাশিত: browser নতুন module import করে না।

## তথ্য যাচাই ও নতুন finding

Allen specimen `488386504`-এর SWC এবং NWB-এর SHA-256 আগের acquisition receipt-এর সঙ্গে মেলানো হয়েছে। Passive-fit source NWB hash-ও একই। Public metadata-তে IFG/layer3 এবং aspiny dendrite tag আছে। Aspiny দেখে PV/SST/VIP subtype, transmitter বা cortical role অনুমান করা হয়নি। এটি অন্য specimen `486940963`-এর metadata নয়।

SWC-তে ১২,৯৭৫টি point, ১২,৯৫৩টি parent edge এবং **২২টি বিচ্ছিন্ন tree** আছে। Soma root1-এর সঙ্গে ৯,২২০টি point সংযুক্ত; ৩,৭৫৫টি নয়। এগুলো এক cell-এর reconstruction point/fragment; ১২,৯৭৫টি neuron নয়। Disconnected fragment nearest-neighbour দিয়ে জোড়া হয়নি। কোনো নতুন synapse বা conduction delay বানানো হয়নি।

## নতুন code

`src/biophysics/MorphologyCable.ts`:

- Exact string ID, parent topology ও radius ধরে SWC parser; reordered nodes সমর্থিত। Cycle, missing/self parent, duplicate IDs, invalid radius/length, sparse holes ও unsupported type reject। Max50000 node এবং20MB text engineering budget; truncation নয়।
- Parent–child geometry-তে tapered frustum; surface area অর্ধেক করে দুই endpoint-এ lumped। প্রতিটি disconnected root-এ sealed sphere model assumption। Source coordinate-কে um ধরে conditional model; dataset-specific physical scale independently remeasured নয়।
- `C_nF = area_um2 * Cm_uF/cm2 * 1e-5`;
  `gLeak_uS = area_um2 * gLeak_mS/cm2 * 1e-5`;
  `gAxial_uS = 100*pi*r_parent*r_child/(rho_ohm_cm*length_um)`।
- Passive cable equation:
  `C_i*dV_i/dt = I_i - gLeak_i*(V_i-ELeak) + sum_j g_ij*(V_j-V_i)`।
- Backward-Euler implicit tree elimination, O(nodes) per frame। এটি first-order time discretization: dt/2 sensitivity পরীক্ষা আছে; exact timestep-partition invariance দাবি নেই। No active HH gates বা source-model code reuse।
- Explicit per-node current ports, detached state/geometry, configuration-bound checkpoint, late-error atomic rejection এবং same-model exact next-step continuation। Unknown port/invalid frame আগে reject।

## Cell-specific fitting ও স্বাধীনতার সীমা

`research/.../verify-anatomy-cable-20261026.ts` matched source ব্যবহার করে। পূর্বের apparent RC fit থেকে initial density; নতুন distributed morphology response দিয়ে **শুধু training sweep23/25/27**-এ ছয়টি পূর্বনির্ধারিত3×3 grid, মোট54 candidate। Fixed axial resistivity150 ohm·cm একটি assumption, measured value নয়। Uniform density, soma-connected response এবং0.5ms training solver-ও explicit assumptions। এটি সব cell/channel/type-এর fit নয়।

Selected density: apparent Cm **0.847507882713811 uF/cm2**, apparent leak **0.11249567545057905 mS/cm2**। শেষ চার local grid-এ best interior candidate ছিল; তবুও finite grid search global optimum, confidence interval বা parameter identifiability প্রমাণ নয়। Model units/geometry/axial assumption বদলালে fit বদলাতে পারে।

Held-out sweep24/26/28 training-এ ব্যবহার হয়নি। 2–50ms window, actual solver0.1ms:

| Sweep | Model voltage RMSE mV | No-response baseline RMSE mV | dt0.05ms RMSE mV |
| --- | ---: | ---: | ---: |
| 24 | 0.216236 | 9.344667 | 0.221010 |
| 26 | 0.314837 | 5.546080 | 0.314122 |
| 28 | 0.248446 | 1.295157 | 0.247977 |

Baseline প্রতিটি trial-এর আগের median; held-out response দিয়ে parameter নির্বাচন হয়নি। এটি একই cell-এর আলাদা sweep, **independent cell/donor নয়**। Temperature, junction correction ও physical scale independently verified নয়। Recording মূলত clinical human preparation; healthy human population norm নয়। Unconnected fragments soma trace দিয়ে calibrated নয়।

আগের active-current fit-এ nonnegative Na/K coefficients zero boundary-তে ছিল এবং control-এর চেয়ে উন্নতি হয়নি। নতুন passive response fit সেটিকে active-channel success-এ রূপান্তর করে না। সেই failed fit live gate parameter হিসেবে বসানো হয়নি।

## Verification

নতুন synthetic/analytic tests9টি: geometry/unit conversion, independent dense Gaussian matrix oracle, branch-to-soma effect এবং cut control, disconnected silence, charge balance, temporal convergence, zero-time/no-mutation, malformed input ও exact checkpoint continuation। বাস্তব-data tests4টি: source hash/topology এবং তিন held-out sweep-এর reproducible error/fragment isolation/checkpoint continuation।

Final combined selected **66/66 PASS**, fail/skip/cancelled0,9টি file,6040.419ms। এর মধ্যে নতুন13টি আছে। TypeScript `npx tsc --noEmit` exit0। Isolated Vite build exit0, `outputs/anatomy-cable-check-20261026/assets/index-DplMhLke.js`। Existing __dirname/native loader, node:fs/path browser externalization ও large-chunk warning আছে। Full suite/browser/HTTP/deployment verification নয়।

Final fit receipt: `research/human-organ-blueprint-20261022/anatomy-cable-calibration-20261026-b.json`। প্রথম18-candidate receipt-a historical; b-তে acquisition SHA matching ও54-candidate training search আছে। Fit run77.2187246s; realtime/live-ready দাবি নয়। Accounts, database/WAL, deployed server এবং legacy source state বদলানো হয়নি।

## Brain wiring-এর যে কাজগুলো এখনও বন্ধ হয়নি

1. H01 structural edges এবং একই cell-এর physiology/geometry-এর verified join নেই। Allen specimen-কে H01 neuron ID-তে বসানো যাবে না। সংগ্রহ করা bounded synapse prefix পুরো connectome নয়।
2. Actual inter-neuron contacts-এর receptor/sign, strength, release dynamics, delay, subcellular location ও conditions-এর matched measured calibration বাকি। Structural endpoints থেকে এগুলো পাওয়া যায় না।
3. Cell/subtype-specific active channels, spatial distribution, calcium/pump/glia/energy parameters এবং biological temperature/state-এর fit বাকি।
4. Detailed anatomy circuit-কে main controller-এর shared clock/energy ও checkpoint owner হিসেবে safely integrate করা বাকি। এই research cable live brain-এর নীরব replacement নয়।
5. Independent preparations/donors, additional stimulation protocols এবং synaptic/circuit readout দিয়ে acceptance criteria আগে ঠিক করে পরীক্ষা বাকি।

## Primary sources

[Allen Cell Types format/access documentation](https://alleninstitute.github.io/AllenSDK/cell_types.html): morphology এবং electrophysiology single-cell access, complete human wiring নয়। [H01 released-data manifest](https://h01-release.storage.googleapis.com/data.html): proofread geometry ও synaptic annotations আলাদা data products। [Hines1984](https://pubmed.ncbi.nlm.nih.gov/6698635/): branched nerve-equation tree solving-এর numerical rationale; আমাদের passive discretization তাঁর full active implementation replication নয়। Scholar Research find-sources skill উৎস ও assumption আলাদা রাখতে ব্যবহার হয়েছে; third-party hosted AI বা pretrained model যোগ হয়নি।
