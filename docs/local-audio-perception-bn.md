# আসল অডিও intake ও ব্যক্তিগত acoustic reference — 2026-10-21

## বাস্তব দুই ফাইলের ফল

ব্যবহারকারী সরাসরি নিশ্চিত করেছেন: `করুণার_ডোরে.mp3` ইসলামিক গান, `Generated Audio … .wav` শুধু voice। এগুলো **recording-level user labels**, প্রত্যেক সময়াংশের আলাদা human annotation নয়। Filename দেখে classifier label বানায় না।

স্থানীয় browser codec দিয়ে MP3-এর duration 166.7656875 s, 2 channels এবং WAV-এর duration 16.04 s, 1 channel পাওয়া গেছে। Analysis 16 kHz-এ সর্বোচ্চ প্রথম 20 s, সর্বাধিক energy-র একটি channel-এ সীমিত; গানটি পুরো বিশ্লেষণ হয়নি। Browser সম্পূর্ণ encoded file decode করে, তারপর এই অংশ বেছে নেয়। 8 MiB encoded limit এবং decoded 600 s limit আছে; decode-পরবর্তী duration check peak browser memory পুরোপুরি আগাম আটকায় না।

প্রতি recording-এর 0–6 s দিয়ে reference, 8–14 s এবং 14–min(20,duration) s দিয়ে temporal holdout। **চারটি held-out অংশের একটিতে voice-reference সাদৃশ্য পাওয়া গেছে; তিনটিতে uncertain।** গান শনাক্তকরণ সম্পূর্ণ হয়েছে বা 112টি software test মানে 112টি বাস্তব গান সঠিক চিনেছে—কোনোটিই বলা হয়নি। এটি মাত্র দুই source recording; source-disjoint বা speaker/song-disjoint generalization পরীক্ষা নয়। User label-ও independently verified class annotation নয়।

Private full reports workspace `.local-runtime/audio-real-clips-20261021-v1.json` ও `audio-real-clips-20261021-v2.json`-এ retained। প্রথম baseline অক্ষত। V2-তে principled DC-offset rejection এবং envelope-derived temporal drive ঠিক করা হয়েছে; distance/margin acceptance thresholds প্রথম audio decode-এর আগেই .18/.025 নির্ধারিত ছিল, ফল মেলাতে বদলানো হয়নি। দুই পরীক্ষাতেই 1 reference-label match, 3 abstention। Raw PCM এই report-গুলোতে নেই; original attachments অপরিবর্তিত।

## কী তৈরি হয়েছে

`LocalAudioPerception.ts` নিজস্ব Hann-window FFT, normalized band energy, spectral centroid/flatness/flux, zero-crossing ও সীমিত autocorrelation descriptors বের করে। Pitch descriptor octave/harmonic ভুল করতে পারে; এটি validated pitch/note recognizer নয়। Digital amplitude threshold hearing threshold নয়। Acoustic reference তুলনা nearest descriptor-distance; probability বা general song recognizer নয়।

প্রতি account-এ 16টি explicit song/voice reference-এর সীমা। শুধু একটি class থাকলে insufficient-references, নীরব/DC signal-এ insufficient-signal, weak match-এ uncertain। একই PCM digest-এর conflicting label প্রত্যাখ্যান; overflow-এ পুরোনো source মুছে না। **Classification optional training-এর আগে**, তাই সদ্য ঢোকানো example-কে test success বলে না। Exact trained clip পুনরায় মেলা memorization control, independent evaluation নয়।

Signal-derived intensity, spectral centroid ও envelope change থেকে পৃথক reduced auditory population owner drive হয়। Mono/selected-channel থেকে spatial direction মাপা হয়নি; spatial cue zero এবং attention/feedback controlled defaults। এই owner person-scoped optional Phase1 checkpoint-এ restore হয়। এটি OrganicBrain-এর সব cochlear cell, nerve, cortex, language, emotion বা ATP owner-এর causal integration নয়।

## ব্যবহার

Brain chat-এর **অডিও পরীক্ষা — MP3/WAV** প্যানেল খুলুন। MP3/WAV সর্বোচ্চ 8 MiB নির্বাচন করুন। `শুধু বিশ্লেষণ/তুলনা` default; সংরক্ষণ চাইলে নিজের নিশ্চিত `গানের reference` বা `শুধু voice reference` label বেছে বোতাম চাপুন। নির্বাচিত PCM নিজের laptop server-এ যায়; কোনো cloud audio service, microphone permission বা playback লাগে না। Browser decoder তৃতীয় পক্ষের স্থানীয় codec implementation; MP3 codec আমাদের নিজস্ব লেখা দাবি নয়।

Intake সর্বোচ্চ 1–20 s normalized 16 kHz float32 mono PCM। Server finite/range/size validation ও নিজের SHA-256 করে; source-file duration/codec/metadata server independently decode করে যাচাই করে না। Raw PCM disk-এ রাখে না; reference hash/descriptors/label/timestamp এবং selected auditory state রাখে। এগুলো ব্যক্তিগত data; checkpoint plaintext, encryption-at-rest দাবি নেই। নিজের identity/lyrics facts বা language-model weights এই reference থেকে আপনা থেকে শেখানো হয় না।

`POST /api/brain/audio` authentication ও current account ownership boundary-তে। Successful response-এর আগে person save; error-এ staged cognitive state rollback। Document job চললে existing mutation guard প্রযোজ্য। Save failure-এর সব power-cut/storage scenario এই isolated tests দিয়ে certified নয়।

Copy box-এ detailed descriptors থাকে। Mobile DevTools share report-এ শুধু `audio-result`, duration/frame count, bounded status/label/reference count/persisted flag থাকে—filename, waveform, hash, descriptors বা raw voice নেই।

## যাচাই ও সীমা

10 নতুন software tests + existing HTTP intake/auth/invalid-PCM persistence এবং independent-process audio checkpoint restore। Final targeted suite 112 tests; typecheck/build ও Phase1/Phase2 checks আলাদা software evidence। Browser-এ দুই real file decode→PCM→নিজস্ব analysis বাস্তবে চালানো হয়েছে; নতুন main panel-এর actual Android interaction ব্যবহারকারী দিয়ে যাচাই বাকি। Production account-এ এই lab-এর references/recordings inject করা হয়নি—live reference রাখতে প্যানেলে explicit label দিয়ে file দিতে হবে।

Transcript, lyrics, melody/meaning understanding, arbitrary music/speech discrimination, emotion এবং মানব hearing equivalence এখনও প্রতিষ্ঠিত নয়। L06 ও biological input path কেবল আংশিক এগিয়েছে; full audit row বন্ধ হয়নি। শক্তিশালী classifier-এর জন্য আরও independently labelled, ভিন্ন গান/কণ্ঠ, noise ও recording-disjoint validation প্রয়োজন; শুধু threshold ঢিলে করে অনিশ্চয়তাকে success বানানো হয়নি।
