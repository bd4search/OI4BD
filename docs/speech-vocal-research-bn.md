# নিজেদের speech learning ও vocal mechanics: প্রথম বাস্তব পরীক্ষা

এটি সম্পূর্ণ মানব কান/মস্তিষ্ক/কণ্ঠ নয়। নতুন গবেষণা-কোড ও বাস্তব supplied pair-এর ফল; live chat-এ সফল ASR/TTS হিসেবে চালু করা হয়নি। কোনো full human-equivalence audit row বন্ধ নয়।

## ব্যবহৃত তথ্য ও গোপনীয়তা

ব্যবহারকারীর নতুন WAV ও সঙ্গে দেওয়া বাংলা passage-কে একটি supervised pair হিসেবে নেওয়া হয়েছে। পাঠটি ব্যবহারকারীর দেওয়া; অডিও থেকে স্বাধীনভাবে উদ্ধার, timing-aligned, বা ধর্মীয় উদ্ধৃতির শুদ্ধতা যাচাই করা হয়নি। Original WAV ও transcript অপরিবর্তিত; training target-এ শুধু repeated whitespace এক করা হয়। Unicode combining signs, বাংলা/ASCII সংখ্যা ও punctuation আলাদা থাকে। Raw WAV আবার copy হয়নি।

ফাইলের SHA-256 আগের 11.36 s WAV-এর একই: এটি নতুন independent example নয়। Mono PCM16 24 kHz layout অনুযায়ী সময় 11.36 s; header byte-rate 96000, যেখানে layout অনুযায়ী 48000 প্রত্যাশিত। Default reader এটি reject করে। এই hash-checked manifest-এ explicit exception দিয়ে warning-সহ actual sample layout থেকে decode হয়েছে; original file ঠিক করা হয়নি। Partial 20 s truncation করে পুরো transcript train করার অনুমতি নেই।

Private manifest/checkpoint/prediction ও reports workspace root-এর `.local-runtime/speech-research-20261021/`-এ; web public folder, chat বা DevConsole-এ নয়। Windows file protection inherited ACL-নির্ভর; encryption বা নতুন private ACL তৈরি হয়েছে বলা হচ্ছে না। Public report-এ original transcript, raw features বা prediction নেই।

## গবেষণার সূত্র ও আমাদের নিজস্ব নকশার পার্থক্য

1. Graves, Fernández, Gomez & Schmidhuber (2006), ICML, *Connectionist Temporal Classification: Labelling Unsegmented Sequence Data with Recurrent Neural Networks*. Primary author PDF: <https://www.cs.toronto.edu/~graves/icml_2006.pdf>। Blank/repetition collapse ও sequence likelihood-এর objective ব্যবহার করেছি। আমাদের baseline **linear classifier, RNN নয়**; paper-এর reported benchmark ফল আমাদের ফল নয়।
2. Julius O. Smith III, *Physical Audio Signal Processing*, Kelly-Lochbaum scattering junctions: <https://www.dsprelated.com/freebooks/pasp/Kelly_Lochbaum_Scattering_Junctions.html>। Tube junction-এ pressure-wave reflection/transmission-এর নীতি থেকে নিজস্ব 12-section lossy implementation।
3. Ishizaka & Flanagan (1972), *Synthesis of Voiced Sounds From a Two-Mass Model of the Vocal Cords*, BSTJ 51(6), 1233–1268, DOI <https://doi.org/10.1002/j.1538-7305.1972.tb02651.x>। Abstract-এ coupled masses/source–tract নকশা প্রাসঙ্গিক। পূর্ণ paper-এর calibrated equations পুনরুৎপাদনের দাবি নেই। আমাদের air drive dimensionless, phenomenological negative damping; Bernoulli/contact/body-cover physiology সমাধান নয়।

নিজেদের TypeScript implementation; pretrained model, cloud ASR/TTS, external training API বা third-party neural runtime যোগ হয়নি। বিদ্যমান Node/browser/development libraries ব্যবহার হয়; পুরো stack শূন্য third-party software নয়।

## বর্তমান কার্যকর পথ

Training: WAV → local resampler → existing OrganicEar-এর 16-channel temporal rates → তিন-frame acoustic context → 48-feature linear softmax → log-domain CTC → supervised gradient update → checkpoint। Label/filename/hash model input feature নয়। Capture sequence opt-in; normal API response ও share logs অপরিবর্তিত।

এই acoustic-rate learner মূল sensory-cell spikes দিয়ে সিদ্ধান্ত নেয় না; পূর্ণ neural language routing এখনও অনুপস্থিত। CTC objective গাণিতিক sequence-learning method, মানুষের learning mechanism-এর পূর্ণ প্রতিরূপ নয়।

Vocal probe: existing speech-motor scalar model-এ explicit probe controls → normalized pressure → coupled oscillators → 12-section waveguide → WAV → isolated ear → sensory membrane। Motor plan text/meaning থেকে শেখা নয়। তৈরি শব্দ একটি 2-second mechanics demo; প্রদত্ত passage পড়া, speech synthesis, speaker cloning বা female/male/child classification নয়। Calibrated Pa, anatomy dimensions, physical tissue units, nonlinear glottal aerodynamics, phoneme controller, consonants/nasal branch ও feedback learning নেই।

## supplied pair-এর মাপা ফল

- 355 acoustic frames; target 141 Unicode code points; 160 accepted weight updates।
- Training negative log likelihood: 957.0760469558946 → 415.26788085638117। এটি probability/confidence/accuracy শতাংশ নয়।
- Greedy prediction: 21 code points, edit distance 120/141; **training CER প্রায় 85.11%**। অর্থাৎ এই নমুনার কথাও সঠিক লেখা যাচ্ছে না।
- Independent held-out pair নেই; generalization ফল নেই। Same pair-এর কম loss-কে speech recognition সফল বলা যাবে না।
- JSON-restored speech weights দিয়ে loss/decode হুবহু সমান; এটি speech checkpoint, পুরো brain recovery নয়।
- Vocal demo থেকে ear relay peak প্রায় .06124 এবং summed injected current proxy প্রায় 8.32005। এই sum সময়-সমাকলিত charge নয়, whole-brain understanding নয়।

## পুনরায় চালানো

Main project folder-এ:

```powershell
node --import tsx --test src/biophysics/tests/speechResearch.test.ts
node --import tsx scripts/train-speech-pair.ts C:/absolute/private/pair.json C:/absolute/private/NEW-run-folder
```

Manifest schema `oi.user-speech-pair.v1`: absolute `audioPath`, exact `sourceSha256`, `transcriptAuthority: user-supplied-not-independently-transcribed`, এবং exact `transcript`। Byte-rate exception কেবল known inconsistent source-এর explicit opt-in; স্বাভাবিক ফাইলে দেবেন না। Script existing output folder overwrite করে না। Generated `private-training.json`-এ target/prediction/weights থাকে—share report নয়। `verification.json` ও `vocal-mechanics-demo.wav` আলাদা।

## পরের গ্রহণযোগ্যতার শর্ত

আরও consented short audio ও exact transcripts; speaker/recording/source-disjoint train/dev/test; উন্নত নিজের temporal acoustic model ও held-out CER/WER; silence/noise/unknown ভাষায় hallucination/abstention পরীক্ষা; তারপর source-tagged transcript → existing semantic system এবং end-to-end chat পরীক্ষা। Vocal-এর জন্য phoneme/articulator targets, learned timing, measured spectrum/transfer response এবং intelligibility evaluation চাই। Simple pitch দিয়ে লিঙ্গ/বয়স সত্য হিসেবে বের করা হবে না। এই কাজগুলো এখনও খোলা।
