# ভাষা ও মানব calibration: প্রথম implementation ধাপ

তারিখ: ২০২৬-১০-২৪। Live account, server, weights বা deployment পরিবর্তন করা হয়নি।

## আজকের পরিবর্তন

`SpeechHeldOutEvaluation.ts` frozen `SpeechCtc` checkpoint দিয়ে offline test feature sequence decode করে। এটি নতুন speech architecture বা সাধারণ শ্রবণবোধ নয়।

- Training এবং test-এ একই source SHA256 বা original-recording group থাকলে reject। একই recording-এর আলাদা crop/encoding স্বাধীন test হিসেবে নেওয়া যাবে না। Test group duplicate-ও reject।
- Speaker metadata থাকলে disjointness পরীক্ষা; না থাকলে speaker independence দাবি নয়। `requireSpeakerDisjoint:true` দিলে unknown/overlap reject।
- Unicode code-point CER, whitespace-tokenized WER, exact match এবং অজানা alphabet character count। Case, punctuation, combining mark, ASCII/Bengali digit অপরিবর্তিত। Aggregate হলো total edits / total reference units; ছোট-বড় বাক্যের error rate-এর সরল গড় নয়। Error rate ১-এর বেশিও হতে পারে।
- Test-এর সময়ে train/weights update নয়। Transcript hypothesis দিয়ে command চালানো নয়। Report-এ transcript, prediction, source hash বা speaker identity রাখা হয় না।
- Split metadata caller-supplied; original recording বা checkpoint-এর সম্পূর্ণ training history স্বাধীনভাবে যাচাই হয়েছে—এমন দাবি নেই। একই test দেখে hyperparameter tune করলে সেটি independent final test থাকবে না।

## চালানো

Main project directory থেকে:

```powershell
node --import tsx scripts/evaluate-speech-held-out.ts "C:\absolute\private-manifest.json" "C:\absolute\NEW-report.json"
```

Manifest schema `oi.speech-held-out-manifest.v1`; fields:

- `featureAuthority: "caller-supplied-must-match-checkpoint-encoder"`;
- `checkpoint`: actual `SpeechCtcCheckpoint`;
- `trainingSources`: complete declared training list, প্রতিটিতে `sourceHash`, `recordingGroup`, optional `speakerGroup`;
- `heldOut`: একই identity field এবং `frames`, `transcript`;
- optional `requireSpeakerDisjoint` boolean।

Checkpoint-এর encoder, feature scaling, dimension ও context window-এর সঙ্গে test frames এক হতে হবে। আগের isolated 48-dimensional acoustic model ও live 54-dimensional routed-context model একই representation নয়। এই evaluator raw audio থেকে frames বানায় না; upstream encoder provenance বা speaker metadata নিজে সত্যায়ন করে না। Private manifest shareable diagnostic নয়। Output existing হলে overwrite নয়।

## মানব calibration-এর বর্তমান evidence

পাওয়া specimen488386504-এর আগের passive fit নতুন active-human calibration হিসেবে বদলানো হয়নি। `test_recorded_data` + `test_human_passive_fit` আবার চালানো হয়েছে: ১৫/১৫ PASS। এতে provider-dependent scaling, predeclared split, optimizer exclusion ও synthetic RC recovery আছে। নতুন donor, active channel fitting, morphology-aware model বা uncertainty interval এই ধাপে তৈরি হয়নি।

## পরবর্তী বাধা

বাস্তব generalization score-এর জন্য compatible encoder দিয়ে আলাদা recording/speaker-এর verified feature/test corpus এবং actual frozen checkpoint প্রয়োজন। আজকের synthetic fixtures শুধু evaluator-এর correctness পরীক্ষা করে; মানুষের কথা বুঝতে পারার accuracy নয়। Human calibration-এর পরের কাজ available sweeps-এর active/passive identifiability ও uncertainty audit; নতুন parameter বানিয়ে live model-এ বসানো নয়।

Whole-brain wiring, all-owner clock/energy/recovery এবং Eye/Ear/Vocal-এর পূর্ণ অঙ্গ এখনও এই ধাপের বাইরে।
