# সীমিত discourse foundation — 2026-10-21

ঐতিহাসিক milestone note: পরে [open-relation increment](open-relation-model-card-bn.md) যোগ হয়েছে। নিচের three-family সীমা এই আগের increment-এর সময়কার; নতুন predicate grammar coverage/model card বর্তমান অবস্থার জন্য দেখুন। General understanding/online-weight-learning সীমা এখনও প্রযোজ্য।

ভিত্তি: [45-gap audit](../outputs/human-brain-gap-audit-20261021.md)। এই milestone L02/L03/L04/L07-এর কিছু acceptance case পূরণ করে; কোনো পুরো row বা human-equivalence goal complete নয়।

## বাস্তব পরিবর্তন

- একটি input-এর প্রথম বাক্যেই থেমে না থেকে সর্বোচ্চ আটটি sentence/semicolon/newline-bounded অংশ process করা হয়। একই বার্তায় শেখানো supported claim পরে একই বার্তার query-তে পাওয়া যায়। পুরো message ও নির্বাচিত clause-এর code-unit span provenance-এ থাকে।
- না-বোঝা অংশের সংখ্যা উত্তরে বলা হয়; সেগুলো শেখানো হয়েছে বলে দাবি করে না। আটটির বেশি হলে কোনো claim আংশিক commit হয় না। Predictor exception হলে আগের claims/inquiries/context rollback হয়। Capacity refusal এখনও explicit per-clause result; সব batch-কে transactionally successful বলা হয় না।
- Decimal-এর মাঝখানে sentence split হয় না; quoted sentence boundary track হয়; unclosed double-quote input থেকে দাবি শেখানো হয় না। এটি সব abbreviation, punctuation, locale ও nested quotation-এর পূর্ণ parser নয়।
- English `what is its capital?`, `what is the capital of it?`, Banglish `tar/etar/otar ... ki?`, Bengali `তার/এটার/ওটার ... কী?` ধরনের supported question-এ একটিমাত্র unambiguous active subject থাকলে reference resolve হয়। Fixed fact/answer lookup নয়; query-টি একই trained relation encoder-এ যায়। English grammar transform ও referent policy অবশ্যই developer-written, learned universal coreference নয়।
- এক turn-এ একাধিক subject, unknown topic switch, greeting/identity/repair turn, দুই মিনিটের বেশি stale state বা clock rollback হলে পুরোনো referent ধরে উত্তর দেয় না। Explicit subject question দিয়ে প্রসঙ্গ নতুন করে সংকীর্ণ করা যায়। Pronoun-bearing assertion rewrite করে claim বানানো হয় না।
- Marked hypothetical/reported statement/uncertain scenario থেকে direct claim promotion আটকানোর conservative policy আছে। সম্পূর্ণ attribution/negation/pragmatics বোঝার classifier নয়; কিছু genuine statement-ও refuse করতে পারে।
- Primary identity parser-এর বাইরে legacy fallback-এ embedded identity phrase থেকে নাম শেখানোর ফাঁক বন্ধ। Whole-utterance quoted name বা question দিয়ে নাম পরিবর্তন হয় না। সীমিত Arabic identity assignment-ও primary confirmation path-এ যায়; এটি Arabic general comprehension নয়।
- Optional person-scoped discourse checkpoint ও optional sourceSpan old semantic state version 1-এর সঙ্গে backward-compatible। Corrupt spans/context আগে validate হয়, অন্য account-এর context ব্যবহার হয় না। Updated software নতুন fields রেখে save করতে পারে; পুরোনো binary-তে downgrade করার আগে matching backup/schema compatibility দরকার।
- Safe diagnostics responsePath-এ semantic-batch/semantic-context আছে; raw source, sentence বা focus name share report-এ ঢোকে না।

## যা বদলায়নি

Relation ontology এখনও তিনটি: national-fruit, capital, favorite-color। Seed-trained encoder weights কথোপকথনে online retrain হয় না। নতুন relation শেখা, emotion/music interpretation, general answer generation, reasoning, active evidence search, biological-language causal bridge এবং অন্যান্য biological/whole-brain recovery gap এখনও খোলা। Coreference-এ lexical grammar আছে; এই milestone-কে মানুষের মতো নিজে সব বোঝা বলা যাবে না।

## ফোনের পরীক্ষা

একটি supported বক্তব্য লিখুন, যেমন `bangladesh ar jatio foler nam kathal`; পরের turn-এ `tar jatio fol ki?`। এই নির্দিষ্ট grammar-এ আগের বিষয়টি ধরে saved claim পাওয়া উচিত; independent truth verification নয়।

এক বার্তায় দুটি কাল্পনিক test fact-ও দিতে পারেন: `the capital of quillora is moren. the capital of zentara is miralon.` তারপর `what is its capital?` দিলে অস্পষ্ট subject-এর জন্য জানতে চাওয়া উচিত, অনুমান নয়। `what is the capital of zentara?` দিয়ে বিষয়টি নির্দিষ্ট করুন; তারপর `what is its capital?`-এ miralon পাওয়া উচিত।

স্বতন্ত্র account, fresh-process context recovery, old-state compatibility, invalid state rejection, predictor failure rollback, held-out synthetic entity tests এবং shared-report privacy—সব verification-এর অংশ। কোনো একটি passing example থেকে arbitrary ভাষাবোধের দাবি নয়।
