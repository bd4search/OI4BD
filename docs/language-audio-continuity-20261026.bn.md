# ভাষা ও audio→chat continuity — ২০২৬-১০-২৬

## সমাপ্তির সঠিক সীমা

এই package **পূর্ণ ভাষাবোধ/reasoning বা পূর্ণ মানব কান নয়**। এটি বিদ্যমান bounded language ও supervised speech পথের কিছু বাস্তব সংযোগ/validation defect মেরামত। নতুন কথার independent transcription, emotion understanding, পূর্ণ cochlear mechanics বা human-calibrated auditory cortex তৈরি হয়েছে বলা যাবে না। কোনো hosted speech service বা pretrained model যোগ হয়নি।

## বাস্তবে পরিবর্তন

1. একই turn-এ punctuation/newline দিয়ে আলাদা, ইতিমধ্যে সমর্থিত পরিচয়/social/audio প্রশ্ন থাকলে প্রতিটি clause ক্রমানুসারে প্রক্রিয়াকরণ। যেমন `কেমন আছো তুমি? আমার নাম আকাশ। আমার নাম কী বলো তো?`—একটি greeting দিয়ে বাকি প্রশ্ন ঢেকে যায় না। এটি নতুন arbitrary grammar parser নয়। সব clause এই bounded path-এ সমর্থিত না হলে existing semantic parser/abstention বজায়। মূল relation-batch source spans অপরিবর্তিত। Quoted/reported/hypothetical turn এই নতুন path দিয়ে command/identity শেখাতে পারে না। Late failure-এ language/distributed state ও legacy identity views ফেরানো হয়; body rollback দাবি নয়।
2. বর্তমান audio-র exact decoded-PCM SHA256 এবং একই speaker-context-এর আগে নিশ্চিত করা example মিললে তার teacher-confirmed transcript chat-এ স্মৃতি হিসেবে ফেরে। `generation=user-confirmed-exact-source-recall`; `transcriptionPerformed=false`, `meaningUnderstood=false` বজায়। Filename, acoustic similarity বা CTC hypothesis-কে এই স্মৃতির বিকল্প করা হয়নি। SHA256 trusted server PCM boundary-তে গণনা করা হয়; এটি স্বাধীন ভাষা শনাক্তকরণ নয়।
3. `কি শুনলে?` / `what did you hear?`-এ একই নিশ্চিত পাঠ ফেরে; নতুন source, absent context বা অন্য speaker-এর জন্য পুরোনো পাঠ দেখানো হয় না। Gender/age প্রশ্নে পাঠকে speaker-category answer বানানো হয় না। Replay/প্রশ্নে retraining, semantic assertion replay বা audio-র command execution হয় না।
4. Synchronous ear path-ও এখন routed private semantic frames capture করে। প্রথম নতুন test-এ pending teaching observation পাওয়া যাচ্ছিল না; কারণ ওই path capture option দিত না। Option যোগ করে upstream defect মেরামত হয়েছে; test/threshold দুর্বল করা হয়নি। Raw feature sequence public audio report-এ ঢোকেনি।
5. Audio finalization ব্যর্থ হলে cognitive audio-language pending/latest state-ও আগের ear/membrane state-এর সঙ্গে ফেরানো হয়। Sparse/null/non-number vectors reject; future-dated confirmation reject; unknown/stale latest readback reference import-এ reject। Quoted/unsupported transcript থাকাকে `semanticApplied=true` বলা বন্ধ।

## Recovery ও compatibility

Existing AudioLanguageState v1-এ optional `latestSourceHash` রাখা হয়, যা pending source অথবা (pending না থাকলে) stored confirmed example-এর সঙ্গে bound হতে হবে। পুরোনো state-এ field না থাকলে pending source দিয়ে কেবল available confirmed match উদ্ধার করা যায়; pending-ও না থাকলে কোন পুরোনো example সর্বশেষ ছিল অনুমান করা হয় না। নতুন confirmation latest source bind করে। এই content ব্যক্তিগত speaker context-এর অংশ, general shared facts নয়। এটি **সব brain/body owner-এর exact restart নয়**।

## যাচাই

- নতুন `languageAudioContinuity.test.ts`: ১০টি case—mixed intent, correction adjacency, quoted/report refusal, late rollback, Unicode digits, read-only replay, malformed frames, speaker isolation, recovery এবং future clock।
- নতুনসহ ৭টি নির্বাচিত test file: ৬২/৬২ PASS, fail/skip/cancelled ০।
- Latest readback-binding change-এর পরে নতুন ১০ case + existing real HTTP suites একত্রে ১৩/১৩ PASS।
- HTTP assertions আরও বাড়ানো হয়েছে: normal authenticated readback, shared-preview founder readback, guest non-disclosure এবং fresh-process restore-এর পরে একই boundary। চূড়ান্ত পৃথক rerun: ৩/৩ PASS (৩১.৩৭ সেকেন্ড), fail/skip/cancelled ০। এর মধ্যে ২টি actual server integration test ও ১টি production deployment refusal guard।
- TypeScript ও isolated Vite build PASS। Build output `outputs/language-audio-continuity-build-20261026`; production `dist` promote হয়নি। Existing native-config, fs/path externalization এবং large-chunk warning আছে।

## এখনও খোলা acceptance criteria

- সাধারণ প্রশ্ন/বক্তব্য/উদ্ধৃতি/আবেগ/learning-intent-এর robust learned representation; arbitrary reasoning ও evidence-preserving factual correction। নতুন bounded batch dispatcher এগুলোর সমাপ্তি নয়।
- Current linear CTC baseline-এর বাইরে নির্ভরযোগ্য নতুন speech recognition; বিভিন্ন speaker/recording ও exact transcript-এর training corpus, frozen unseen test এবং measured CER/WER। Stored exact-source পাঠ ফিরিয়ে এই test পাস বলা যাবে না।
- Pinna/eardrum/ossicles/fluid/hair-cell/ribbon/nerve/feedback-এর পূর্ণ measured mechanics ও calibration; current ১৬-channel engineering ear ও selected routing এর সমান নয়।
- Cortical audio থেকে স্বাধীনভাবে grounded meaning→learning→answer, all-owner clock/energy/recovery এবং পুরো live/mobile validation।

কোনো live server restart/deployment, বাস্তব account migration বা database/WAL truncation হয়নি। HTTP tests isolated temporary data ও local ephemeral server-এ।
