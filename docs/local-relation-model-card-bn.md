# স্থানীয় সম্পর্ক-শেখা: model card ও acceptance boundary

2026-10-20। Implemented/deployed প্রথম bounded milestone; মানবমস্তিষ্কের executable reconstruction নয়।

## বাস্তবে যা তৈরি হয়েছে

- `LearnedRelationModel.ts`: native TypeScript SGD-trained softmax token-role, speech-act এবং relation classifiers। Subject/relation/value/other token labels এবং assertion/question/reject শেখে। Parameter updates আছে; Bangladesh/kathal-এর facts বা question→answer dictionary model-এ লেখা নেই।
- Training: 1,447 developer-generated synthetic annotated example, 28 epochs, তিন relation family: national-fruit, capital, favorite-color। Grammar/ontology seed মানুষের দেওয়া; model শূন্য থেকে সব ভাষা আবিষ্কার করে না। Grammar features/tokenization/morphological normalization engineered, learned full syntax নয়।
- Entity/value token identity mask করে training-name memorization কমানো হয়েছে। প্রথম prototype-এ unseen-name failure দেখে masking এবং rejected-sentence role training পৃথক করা হয়েছে; thresholds কমিয়ে output জোর করা হয়নি।
- Evaluation: known/seeded grammar-র মধ্যে training-এ না থাকা entity/value এবং alternate query forms; আরও 20 synthetic entity-disjoint pairs। এটি independently sealed benchmark বা unseen universal grammar validation নয়।
- `SemanticBeliefEngine.ts`: user assertion → model-extracted relation → source-bound claim। প্রশ্ন থেকে positive fact তৈরি নয়। নতুন ভিন্ন claim পুরোনোটা মুছে দেয় না; conflict-এ abstain ও clarification। Repetition independent verification নয়।
- Person-scoped phase1 checkpoint-এ beliefs/inquiries; optional field না থাকা পুরোনো state পড়া যায়। Node process restart-এ learned claim এবং alternate-form recall tested; আলাদা owner-এ তথ্য মেশেনি।
- Idle worker প্রতি callback-এ সর্বোচ্চ 8 owner round-robin, owner-পিছু 1 inquiry। Missing fact-এ নিজের belief memory দেখা হয়; evidence না থাকলে প্রশ্ন প্রস্তুত; assertion-এর independent source জানার প্রশ্নও প্রস্তুত হয়। এটি arbitrary documents/web থেকে নতুন সত্য আবিষ্কারের research agent নয়।
- Authenticated read-only `GET /api/brain/inquiries`: নিজের account-এর ready questions, no-store। নতুন input ছাড়াই বাস্তব HTTP test-এ প্রশ্ন ready হয়েছে। App খোলা থাকলে UI 30-second polling-এ সর্বোচ্চ 3 নতুন প্রশ্ন দেখায়; একই page-এ deduplicated। Reload-এ unanswered প্রশ্ন আবার দেখা যেতে পারে। App বন্ধ হলে external notification যায় না।
- DevConsole report-এ `semantic-assertion/semantic-recall/semantic-conflict/semantic-unknown` এবং content-free `inquiry-ready` counts। Raw fact/question/source রিপোর্টে নেই।
- Physical-health-সম্পর্কে legacy wellbeing template-এর “সম্পূর্ণ সুস্থ” দাবি বাদ; welcome text-এ actual সীমা আছে।

## যা এখনও নেই

Language weights initial synthetic training-এর পরে frozen। User বক্তব্য থেকে নতুন source-bound memory হয়, কিন্তু encoder-কে নিজে label বানিয়ে online retrain করা হয় না। Full contextual embeddings, open-ended relation learning, unrestricted Bengali/Banglish/Arabic understanding, coreference, reliable negation in every construction, verified correction/withdrawal, independent source validation এবং broad reasoning এখনও নেই।

শুধু প্রথম clause-এর supported construction process হয়। Rejection controls কয়েকটি পরীক্ষা করা construction-এর জন্য; universal grammar guarantee নয়। Model score softmax score, calibrated truth probability নয়। নামের cross-script translation নিজে শেখে না।

Biophysical membrane/ATP calculation এবং এই role model আলাদা। Parser ablation-এ extraction হারিয়েছে—এটি computational component test, biological synaptic learning বা human equivalence-এর evidence নয়। এই feature কাজ করাতে fake voltage/ATP advance যোগ হয়নি; person snapshot না থাকলে unavailable-ই থাকবে।

Memory budgets: 512 belief records, belief-পিছু 8 ভিন্ন claim, 64 inquiries। নতুন record-এর সীমায় পুরোনো তথ্য silently মুছে ফেলা হয় না; refusal দেখায়। Duplicate assertion repeats counter, নতুন independent evidence নয়। Inquiry worker-এ network/filesystem exploration, account-crossing অথবা external messaging permission নেই।

## ফোনে পরীক্ষা

1. নতুন page Reload/login করুন।
2. স্বাভাবিক বক্তব্য দিন: `bangladesh ar jatio foler nam kathal. ata ki apni janten?`
3. অন্যভাবে প্রশ্ন করুন: `what is the national fruit of bangladesh?`
4. আরেকটি নতুন entity/value দিয়ে রাজধানী বা পছন্দের রং পরীক্ষা করুন; শুধু এই উদাহরণে সীমাবদ্ধ থাকবেন না।
5. Page/server চলতে দিন। Worker উৎস জানতে প্রশ্ন প্রস্তুত করলে page নিজে দেখাবে। সময় life-phase scheduling ও polling-এর ওপর নির্ভরশীল।
6. নতুন chat করার পর Reload না করে safe report copy করুন। Restart recall আলাদা করে যাচাই করতে হবে; আগের failed transcript retroactively retrain হয়নি।

## যাচাই

54 unique automated tests PASS (53-test regression run এবং পরে 10-test semantic run-এ 1 নতুন entity-disjoint test), phase1 language script PASS, registry fail-closed GREEN, typecheck ও production build PASS। Real isolated HTTP idle inquiry, fresh-process memory/rule/membrane continuity, privacy ও tenant isolation checks আছে। Phone UI interaction এখনো ব্যবহারকারী যাচাই করেননি।

Production: runId `3cdc4380-5fae-42a2-8d16-56770f2ace1b`, startup `2026-10-20T13:07:49.462Z`, bundle `index-D665cI8N.js`। Registry schema 7, নতুন optional semantic state; আগের person fields deep-equal backup (নতুন field বাদ দিয়ে), document jobs unchanged। Backup workspace `.local-runtime/backups/pre-semantic-20261020-190625/`: 18 JSON/JSONL ও previous dist, registry SHA256 matches। SQLite ও original artifacts অক্ষত জায়গায়, আবার copy হয়নি। Private page/asset HTTP 200; anonymous inquiries 401। Production account-এ test fact inject হয়নি।
