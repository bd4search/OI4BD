# Open relation increment — 2026-10-21

পরবর্তী সংযোজন: [confirmed-experience role learning](experience-role-learning-bn.md)। Seed model অপরিবর্তিত/সবার জন্য cloneable থাকে; explicit user-confirmed supervision থেকে পৃথক person encoder-এর numeric weights এখন bounded SGD-তে বদলাতে পারে। নিচের ordinary-chat/seed-only সীমাবর্ণনা সেই আগের milestone-এর। General/autonomous language learning এখনও খোলা।

## Scope

আগের fixed national-fruit/capital/favorite-color encoder রাখা হয়েছে। নতুন `OpenRelationModel` দিয়ে ঘোষিত relational grammar-এ নতুন predicate label আলাদা enum/answer entry ছাড়া তৈরি হয়। উদাহরণ: favorite food, home planet, activation threshold বা আগে না-দেখা attribute_317। এটি general language understanding, human brain replication বা arbitrary concept acquisition নয়।

## Model এবং সত্যিকারের শেখার সীমা

- নিজস্ব স্থানীয় supervised softmax slot tagger, S(subject)/R(relation)/V(value)/O(other)। 168 synthetic annotated example, 32 SGD epoch; labels ও feature/grammar design developer-written। Subject/predicate/value training words masked as CONTENT; কোনো বাস্তব দেশ, খাবার বা উত্তর training fact হিসেবে দেওয়া হয়নি।
- Structural marker-এর আপেক্ষিক position/zone, grammatical token ও প্রতিবেশী feature থেকে token roles predict করে। Contiguous slot/length/confidence guard না পেরোলে ফল নেয় না। Softmax score uncalibrated model confidence; factual truth probability নয়।
- Predicates fixed ontology-র বাইরে `open:<normalized predicate>` হিসেবে state-এ থাকে। পুরোনো তিন family-র পরিচিত aliases সেই পুরোনো key-তেই map করে; পুরোনো source ID/claim বা value rewrite করা হয় না।
- Grammar উদাহরণ: `the [property] of [subject] is [value]`, `[subject]'s [property] is [value]`, `what is the [property] of [subject]?`, `what is [subject]'s [property]?`, `[subject] er [property] holo [value]`, `[subject] er [property] ki?`, `আমার [সম্পর্ক] হলো [তথ্য]`, `আমার [সম্পর্ক] কী?`। My/amar/আমার এবং `what is my ...?` personal-subject path-এ যায়।
- এই grammar ছাড়া marker-less `amar priyo khabar biryani`, arbitrary word order, complex condition/negation, unrestricted quotation, nested clauses, ambiguous punctuation সব বুঝতে পারে না। Original discourse guards ও bounded coreference এখনও প্রযোজ্য।
- ব্যবহারকারীর input **claim graph ও relation vocabulary records বাড়ায়**, encoder weights online update করে না। এটি seed-trained role generalization + new symbolic memory, নিজে নিজে language representation শেখার পূর্ণ সমাধান নয়।
- নতুন বাংলা/Banglish/English predicate-এর automatic translation/alias discovery নেই। একই ব্যক্তি নতুন নামে পরিচিত হলে arbitrary entity linking-ও সম্পূর্ণ নয়।

## Memory/safety

- Per-person existing SemanticBeliefEngine state-এই নতুন relation, original source/span এবং encoderRevision থাকে। একই input পুনরাবৃত্তি independent verification নয়। Conflicting value দুটোই থাকে; auto-overwrite নয়।
- স্পষ্ট My/amar/আমার statement `self-report` হিসেবে চিহ্নিত; এর জন্য automatic external-source inquiry তৈরি করে না। এটি subjective emotion diagnosis নয়, সত্য যাচাই নয়; self-report ভুল/পরিবর্তনশীলও হতে পারে। অন্যের বিষয়ে assertion এখনও unverified user assertion।
- Identity/credential-এর কয়েকটি protected predicate generic memory route-এ নেওয়া হয় না; authoritative identity confirmation path আলাদা। এটি সব sensitive data শনাক্ত করার universal detector নয়।
- Questions, selected negations, quotations, reported/hypothetical/modal forms-এর controls; unsupported বা uncertain input refuse করতে পারে। Single quoted whole utterance-ও সরাসরি identity/fact হয় না।
- ASCII ও Bengali digits এক করা হয় না; 12.5 ও ১২.৫-এর text form অক্ষত/পৃথক থাকে। সাধারণ natural text NFKC/lowercase normalization পায়; পুরো original source আলাদাভাবে রক্ষিত।
- Open keys/sourceKind/encoderRevision import-এর সময় validate হয়। পুরোনো state-এ optional fields না থাকলেও পড়ে; corrupted input আগে validate হয়ে live state বদলানো বন্ধ হয়। নতুন open keys থাকলে পুরোনো binary-তে downgrade করার আগে matching code/data backup দরকার।
- Shared diagnostics-এ raw predicate, food/preference, subject বা source যোগ হয়নি। কোনো নতুন cloud API/service/dependency যোগ করা হয়নি। OCR-এর মতো পূর্বের third-party local dependency এই কাজ থেকে আলাদা।

## Tests

নতুন grammar/role tests, 24 held-out synthetic predicate/entity pairs, formerly unsupported national-bird positive test, negatives/quote/questions unchanged controls, source/conflict/repetition, personal isolation, decimal/numeric script distinction, import corruption এবং encoder ablation। আগের negative fixture-তে national bird কেবল fixed three-family সীমার কারণে unsupported ছিল; সেটি এখন আলাদা positive capability test, অন্য negative control বাদ দেওয়া হয়নি।

Isolated HTTP-তে নতুন personal relation→save→recall এবং fresh independent process-এ same-account recall/other-account isolation যাচাই করা হয়। Passing grammar/entity tests মানে unseen universal syntax বা all-language cognition নয়।

## Phone test

দুটি আলাদা message দিন:

```text
amar priyo khabar holo biryani
amar priyo khabar ki?
```

চাইলে একই grammar-এ নিজের অন্য খাবারের নাম দিন—biryani কোনো built-in answer নয়। পরে `tar priyo khabar ki?` প্রশ্নে স্পষ্ট active subject থাকলে একই saved claim পাওয়া উচিত। অন্য account-এ এই তথ্য আসা উচিত নয়। Report-এ semantic-assertion/semantic-recall এবং personMemorySaved true দেখা যেতে পারে; এগুলো human equivalence নয়।

## Open audit items

L08 নতুন relation vocabulary রাখায় আংশিক এগিয়েছে; L09 online representation learning, L05 emotion, L06 song/audio perception, L11 reasoning, L15 generative articulation, E01 biological-language causal bridge এবং অন্য জৈব/whole-brain acceptance খোলা। এই increment কোনো full audit row complete ঘোষণা করে না।
