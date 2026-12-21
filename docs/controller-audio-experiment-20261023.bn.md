# একই controller-এ ear–circuit–body: সীমিত offline পরীক্ষা

তারিখ: ২০২৬-১০-২৩। WB3-এর একটি পরীক্ষাযোগ্য অগ্রগতি; ছয়টি whole-brain gap সমাপ্ত নয়।

## সমস্যা ও নিরাপত্তা

বর্তমান `alignedEarTask` worker নতুন controller তৈরি করে শুধু নির্বাচিত membrane checkpoint নেয়/ফেরত দেয়। সেখানে পুরো controller চালিয়ে শুধু দুটি membrane ফেরত দেওয়া হলে body, circuit এবং regional dynamic state সংরক্ষিত হবে না। All-owner checkpoint/rollback না হওয়া পর্যন্ত live upload path সেইভাবে পরিবর্তন করা হয়নি।

`OrganicEar.processControllerExperiment(samples, options)` সবসময় নিজস্ব নতুন ear এবং default reduced brain তৈরি করে। Caller-এর ear checkpoint, account বা চলমান brain ব্যবহার/পরিবর্তন করে না। Controller failure হলেও disposable model-টি বাদ যায়; partial rollback-কে full recovery বলা হয় না। সর্বোচ্চ ১৬০০ sample/১০০ ms, ১৬ kHz normalized mono PCM। Live upload-এর আগের ১–২০ সেকেন্ড input validation অপরিবর্তিত।

## কার্যকর সংযোগ

একই filterbank → hair-cell surrogate → nerve spike → delayed route-এর held drive থেকে দুই sensory input current তৈরি হয়। প্রতি সর্বোচ্চ ১ ms interval-এ **একই actual `OrganicBrain.step()`** চলে; আলাদা করে sensory membrane এগোয় না। বিদ্যমান cortical circuit, thalamic gating, body-to-cortical neurovascular input এবং organ-level body update ওই controller path-এ থাকে। শেষ অসম্পূর্ণ interval-ও সঠিক elapsed time পায়।

শেষে actual controller/circuit/body/সব cortical membrane clock পরীক্ষা হয়। Unlisted regional owner-এর clock audit করা হয়নি। `requestedCurrentIntegralNaMs` হলো gating-এর আগের requested current-এর সময়-সমাকলন; এটি delivered charge, ATP conservation বা মানব energy calibration নয়। Controller experiment-এ internal spike counter সংগ্রহ করা হয় না—report-এ সেই সীমা explicit।

## যাচাই

`src/biophysics/tests/controllerAudioExperiment.test.ts`:

- ৫১৩ sample-এ final fractional frame-সহ একই clock advance; body state পরিবর্তন।
- Nerve, প্রথম route এবং cortical input আলাদাভাবে cut করলে requested current শূন্য ও cortical ফল আলাদা হয়; body clock থামে না।
- একই input-এ deterministic result; caller-এর পুরোনো ear state অক্ষত।
- Invalid/over-budget input reject; স্বাভাবিক upload-এর minimum duration দুর্বল করা হয়নি।

চালানোর command (main project folder থেকে):

```powershell
node --import ./node_modules/tsx/dist/loader.mjs --test src/biophysics/tests/controllerAudioExperiment.test.ts
```

এই run-এর ফল: নতুন ৪টি test-সহ selected ear/nerve/controller/regional-clock suite **৪৭/৪৭ PASS**, fail/skip ০, মোট ৭৮৩১৩.৬৭৪৯ ms। `node ./node_modules/typescript/bin/tsc --noEmit` PASS। Full repository suite বা production build চালানো হয়নি; server restart/deploy হয়নি। Verification receipt: `controller-audio-verification-20261023.json`।

## এখনও বাকি

এটি chat-এ সক্রিয় হয়নি এবং full-length recording process করে না। এই run-এ ব্যবহারকারীর voice clip দিয়ে speech validation হয়নি। Full owner-state continuation, worker integration, দীর্ঘ audio-তে performance/stability, regional clock audit এবং energy conservation আরও প্রয়োজন। Full human wiring/active-cell calibration, সাধারণ language/reasoning, নতুন utterance transcription/meaning এবং full recovery খোলা আছে। কোনো external speech service বা pretrained model যোগ করা হয়নি।
