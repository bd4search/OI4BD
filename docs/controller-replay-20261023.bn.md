# Controlled controller replay ও দীর্ঘতর audio যাচাই

তারিখ: ২০২৬-১০-২৩। এটি WB6-এর একটি নতুন research recovery path; live chat-person-এর পূর্ণ snapshot নয়।

## কী কাজ হয়েছে

`ReplayableBrainSession` একটি নিজস্ব default OrganicBrain তৈরি করে। তিনটি owned oscillator-এ explicit seed, instance-owned workspace timestamp এবং supported event journal থাকে। সমর্থিত input: সর্বোচ্চ ১ ms controller frame, numeric sensory current, threat/motor target, sleep/wake, reward ও attention। বাইরের caller brain-এর owner সরাসরি mutate করতে পারে না।

Restore-এ checkpoint থেকে private field কপি করে regional state আন্দাজ করা হয়নি। সম্পূর্ণ event history নতুন owners-এ আবার চালিয়ে দেখা হয়। বর্তমান Node/V8/platform/architecture ও flat biophysics source files-এর SHA-256 fingerprint না মিললে reject। শেষে latest controller report, cortical membrane, metabolism, synapse, propagation, body এবং তিন oscillator-এর observed witness digest মেলে কি না যাচাই করে তবেই নতুন session ফেরত আসে। এটিকে প্রতিটি hidden field independently inspected হওয়ার প্রমাণ বলা হচ্ছে না।

নতুন process-এ replay-এর পরে একই পরের frame-এ numerical witness exact মেলার পরীক্ষা আছে। Sleep/wake-সহ ১০৫-event, ২০ ms history ও পরের ২ ms trajectory-ও মেলে। Global Date/Math.random monkeypatch করা হয়নি। প্রথম পরীক্ষায় wall-clock `lastUpdatedAt` আলাদা হওয়ায় replay mismatch ধরা পড়ে; `CognitiveWorkspaceEngine`-এ per-instance timestamp provider দিয়ে কারণ ঠিক করা হয়েছে, mismatch assertion সরানো হয়নি। Live default এখনও wall clock ব্যবহার করে।

`ControllerReplayStore` caller-এর নির্দিষ্ট file-এ journal exclusive create (`wx`), fsync ও close করে। আগের file overwrite করে না। Load-এর size cap ৬৪ MiB; malformed/changed journal সফল recovery হিসেবে ফেরে না। Test temporary journal disk-এ save, overwrite refusal, fresh Node process-এ load ও ভবিষ্যৎ output exact মিলিয়ে দেখেছে। Test fixture পরে মুছে যায়; user account database বদলায়নি। Digest accidental mismatch শনাক্ত করে; cryptographic authentication বা encrypted storage নয়। Private directory-তে রাখতে হবে।

## সীমানা

- এটি **genesis থেকে পুনর্গণনা**, instant checkpoint hydration নয়। Restore করতে আবার CPU সময় লাগে।
- সীমা ২০,০০০ event ও ২,০০০ ms simulated time। এগুলো safety/engineering budget, মানব specification নয়। সাধারণ JSON export এই event data রাখে; raw audio/chat/document text গ্রহণ বা সংরক্ষণ করে না।
- Custom topology, direct memory/document/text training, arbitrary `personEncounter`/world/sensorimotor inputs এবং live account mutation এই wrapper সমর্থন করে না। অন্য code graph/runtime-এর journal নিজে থেকে migrate হয় না।
- Event validation, cancellation/progress callback failure ও digest mismatch-এ partially restored brain caller পায় না। Runtime step ব্যর্থ হলে session unusable হয়; অসম্পূর্ণ state journal হিসেবে save করা যায় না।
- পুরোনো `OrganicBrain.restoreHydratableSnapshot` বা live account persistence-কে এই wrapper silently প্রতিস্থাপন করেনি। Full all-owner live restart ও audio-job resume এখনও খোলা।

## যাচাই

১. Replay + persisted workspace + controller audio/clock + selected body/oscillator regression: **২৭/২৭ PASS**, 9769.0613 ms। এ run-এ প্রথম ৬ replay test ছিল।

২. Disk-backed child-process test ও multi-batch test-সহ latest replay৭ + quotation/transcript-teaching regression৬: **১৩/১৩ PASS**, 6425.5152 ms। এগুলো আগের suite-এর সঙ্গে overlap করে; unique৪০ test দাবি নয়।

৩. `controllerLongRecording.test.ts`: **১/১ PASS**, 32017 samples / 16000 Hz = **2.0010625s** changing synthetic signal, ৬৩ chunk, ২০০২ controller frame। একই owners, aligned audited clocks, nonzero requested current ও no-live-account commit যাচাই। Measured wall time **59850.6587 ms**; suite total 60192.0188 ms। এটি formal benchmark বা real-time নয়।

৪. TypeScript `--noEmit` PASS। পুরোনো workspace persistence test default OS temp-এ প্রথমে 0-vs-1 restore failure দেখিয়েছিল; workspace-এর writable TEMP/TMP দিয়ে পুনরায় PASS হয়েছে। Production assertion দুর্বল করা হয়নি।

৫. বর্তমান source-এর isolated client build PASS: workspace `outputs/controller-replay-build-20261023-a`। Existing large-chunk/browser-externalized fs/path/future config-loader warnings আছে। Browser smoke test হয়নি; live dist overwrite হয়নি।

## এখনও যা শেষ হয়নি

১১.৩৬/২০-second full-controller run, live audio–person all-owner transfer/rollback/restart, সাধারণ ভাষা/reasoning, স্বাধীন speech transcript/meaning, general speaker recognition এবং human calibration হয়নি। ছোট paired corpus-এর সীমা অপরিবর্তিত। Live deployment/server restart করা হয়নি। পূর্বের client build-কে এই নতুন source-এর deployment বলা হবে না।

Scholar Research skill অনুসারে measured behavior, engineering reconstruction ও মানব-সমতুল্যতার অযাচাইকৃত দাবি আলাদা রাখা হয়েছে। Receipt: `controller-replay-verification-20261023.json`।
