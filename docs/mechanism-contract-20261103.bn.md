# Mechanism contract — A0-এর প্রথম implementation package

তারিখ: ২০২৬-১১-০৩। ভিত্তি: workspace `research/mechanism-causality-audit-20261103/MECHANISM-AUDIT.bn.md`।

## কী সংশোধিত

1. `OrganicCognitiveLanguageEngine`-এর দ্রুত উত্তরে স্থির dopamine .15 / ATP100 / gate1 বসানো হতো। এখন `OrganicBrain.getCurrentDialogueState()` actual current controller modulator/gate, amygdala এবং owned cortical membrane ATP-এর mean পড়ে। Membrane audio-worker import অথবা ATP পরিবর্তনের পরে পুরোনো materialized snapshot থেকে ভুল মান নেয় না। এটি normalized reduced model-এর readout; পুরো মানুষের ATP বা emotion measurement নয়।
2. `LinguisticCortex`-এর empty-input reply এবং shared fallback/explicit-memory reply-তেও একই current-owner readout। Sampling-এর জন্য `step()` চালানো, clock catch-up, restimulation বা new materialized state তৈরি হয় না।
3. `MechanismEvidence` text operation-এর আগে/পরে declared owner clocks এবং declared symbolic stores পর্যবেক্ষণ করে। Response-এর numerical observations আলাদা: `controllerDeltaMs`, `changedClockOwners`, `reportedClocksAligned`, `symbolicStoreChanged`।
4. কোন path উত্তর নির্ধারণ করেছে: `symbolic-language-state`, `legacy-language-path`, `teacher-assisted-memory`, `explicit-archive`, `document-memory`, `relationship-policy`। HTTP answer পরে archive/document/teacher থেকে বদলালে চূড়ান্ত source attribution-ও বদলায়; আগের controller activity-কে ওই নতুন উত্তরের কারণ বলা হয় না।
5. `observationBoundary=cognitive-language-call`: clock/store observation কেবল synchronous cognitive language call-এর জন্য। পুরো HTTP pipeline, archive commit বা external inference-এর সময়কে এর মধ্যে বলা হচ্ছে না। এমন observation না থাকলে `unobserved` এবং null; বানানো zero নয়।
6. `languageAnalysisProvided` মানে local language-analysis object call-এ দেওয়া হয়েছিল; সেটি ব্যবহারের causal proof নয়।
7. `testDiagnostics.mechanism` এবং safe mobile report-এ কেবল bounded সংখ্যা/boolean ও নির্দিষ্ট enum। Text, identity, owner names, role/model weights, snapshot বা learned content export হয় না। Caller-supplied proof flags strip হয়। Chat reply-তে debug block যোগ হয়নি।

## পরীক্ষায় কী প্রতিষ্ঠিত

- বর্তমান supported semantic fact path controller cut করেও উত্তর দিতে পারে—নতুন metadata সেটি ঢাকে না। Tests-এ learning/recall delta0, learning-এর symbolic change true, read-only recall false।
- Controller এগোলেও `neuralNecessityEstablished=false`, `allOwnersAudited=false`, `humanEquivalenceValidated=false`। Clock advancement biological semantic learning-এর যথেষ্ট evidence নয়।
- Actual ATP/modulator value, materialized snapshot-এর পরে ATP change, empty response, detached metadata, checkpoint/restored conversation ও shared ownership পরীক্ষা হয়েছে।
- Final answer source override এবং malicious/private diagnostic input tests হয়েছে।
- Authenticated isolated HTTP test-এ source/observation/privacy এবং saved memory continuity পাস।
- Regression: `outputs/mechanism-contract-regression-20261103.tap`, **66/66 PASS**, fail/skip0; type-check PASS। Earlier focused53 result final regression-এর সঙ্গে overlapping; 119টি আলাদা test বলা হচ্ছে না।

## কী অপরিবর্তিত/এখনও অসম্পূর্ণ

এই প্যাকেজ neural semantic learning চালু করে না। Symbolic store-এ fact থাকার সঙ্গে neural representation/learning/readout-এর causal connection এখনও তৈরি করতে হবে। শুধু নতুন clock tick বা অতিরিক্ত score দিয়ে dependency বানানো হয়নি।

- WB07: supported semantic path-এর biological replacement এবং grounded neural learning open।
- SYS01/SYS02: same-owner full clock/resource graph এবং all-owner exact restart recovery open। নতুন diagnostics mutable biological owner যোগ করে না; পুরোনো checkpoint format বদলায় না।
- Eye/Ear/Vocal/Heart human calibration, complete physical mechanics, autonomous new speech/visual understanding ও independent validation open।
- A0–A6 audit matrix অক্ষত; প্রথম engineering package-কে সব35 gap বন্ধ বলা যাবে না।

## Release evidence

Workspace `Deploy-Mechanism-Contract.mjs` existing verified deployer চালায়। Deployer নিজেই capacity, regressions, isolated authenticated HTTP/restart/snapshot, type-check/build, owned clean stop, full compressed backup byte verification ও live served-bundle/auth guard যাচাই করে। Optional আলাদা dry-run পুনরাবৃত্তি ছাড়া একই required checks চলে।

Log: workspace `outputs/mechanism-contract-20261103/deployment.log`, error log এবং task metadata একই directory-তে। সফল release receipt ও live proof আলাদাভাবে যোগ হবে; শুধু background task শুরু হওয়া deployment success নয়। Existing founder/private history ও backups সংরক্ষিত।

## Live release verification

Release receipt: E:\OrganicBrain-Verified-Backups\verified-release-Z9pB5T\release.json
Clean shutdown and full compressed backup byte verification passed.
Local HTTP and private Tailscale HTTPS returned 200 with matching release bundles. Anonymous teacher routes returned 401 on both. Teacher school was enabled and active in the read-only check. The phone browser itself was not tested.
