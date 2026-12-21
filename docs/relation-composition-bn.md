# উৎসসহ সম্পর্ক জুড়ে সিদ্ধান্ত — 2026-10-21

এটি সাধারণ reasoning-এর **সীমিত relational-composition অংশ**। Arbitrary predicate ও entity-র শেখানো সম্পর্ক মিলিয়ে দুই থেকে চার ধাপের স্পষ্ট প্রশ্নের ফল বের হয়। World-fact answer hardcode করা হয়নি; কিন্তু question grammar developer-defined। এটি unrestricted reasoning, পূর্ণ ভাষাবোধ, মানব মস্তিষ্ক বা neural circuit থেকে reasoning জন্মানোর প্রমাণ নয়।

## ফোনে পরীক্ষা

একই account-এ আলাদা তিনটি message দিন; চাইলে নতুন নাম/সম্পর্ক ব্যবহার করুন:

```text
the home country of zephyra is zentara
the capital of zentara is miralon
zephyra er home country er capital ki?
```

তৃতীয়টির ফল `miralon`; reply-এ দুই ধাপ এবং প্রতিটি ব্যবহৃত claim-এর source ID থাকার কথা। ইংরেজিতেও প্রশ্ন করা যায়:

```text
what is the capital of the home country of zephyra?
```

বাংলা উদাহরণ: `আকাশের জন্মদেশ হলো কল্পদেশ`, `কল্পদেশের রাজধানী হলো নতুনপুর`, তারপর `আকাশের জন্মদেশের রাজধানী কী?`। এটি অনুবাদের পরীক্ষা নয়; একই relation label বা আগে ঘোষিত alias মেলানো হয়। English/Banglish/Bengali সব শব্দের স্বতঃসিদ্ধ অর্থ বোঝার দাবি নেই।

এবার একই বিষয়ে অন্য দাবি শেখান, যেমন `the home country of zephyra is quillora`। পুরোনোটি মুছে একটিকে সত্য ধরে নেওয়া হবে না; nested প্রশ্নে conflict বলে থামা উচিত। শুধুই শেষ উত্তর ফিরেছে দেখে source chain পরীক্ষা বাদ দেবেন না।

## কীভাবে কাজ করে

- `RelationComposition.ts` explicit path parse করে: English outer `of` relations উল্টে inner-to-outer order, Banglish/Bengali genitive marker থেকে forward order। Unknown/malformed/quoted/selected hypothetical/protected identity/credential forms refuse করে। Policy/grammar gates সব natural-language ambiguity ধরতে পারে না।
- `SemanticBeliefEngine` শুধু বর্তমান person-এর সর্বোচ্চ 512 belief থেকে lookup করে। প্রতি ধাপে ঠিক এক belief এবং এক source claim চাই; কোনো source-এর মান মিলে পরের subject হয়। Confidence বা repetition দিয়ে conflict জেতানো হয় না। Ambiguous source IDs-তেও থামে।
- দুই premises-এর কোনোটি বাদ দিলে conclusion পাওয়া যায় না। সর্বোচ্চ চার hop; explicit cycle হলেও fixed hop count-এ থামে, unbounded recursion নয়। এটি relation transitivity স্বয়ংক্রিয় ধরে নেওয়া নয়: A parent B, B parent C থেকে A parent C বানায় না। ব্যবহারকারী চাইলে parent-of-parent path-এর ফল পাওয়া আলাদা ব্যাপার।
- ফল **শর্তাধীন derivation**। Source claims user assertions, independently verified facts নয়। সিদ্ধান্তকে নতুন asserted belief হিসেবে write-back করে না; পরে source বদলালে/বিরোধ হলে পুনরায় হিসাব হয়। Canonical relation labels পুরোনো three-family keys-এর সঙ্গে সামঞ্জস্যপূর্ণ।
- Same-turn supported premise sentences-এর পর প্রশ্নও চলে। মিশ্র success/unknown প্রশ্নে summary `partial`; অচেনা অংশ শেখা হয়েছে বলে দাবি করে না। Derived value-কে নীরবে নতুন conversational referent বানায় না। Nested pronoun resolution, punctuation-less mixed statements এবং arbitrary syntax এখনও অসম্পূর্ণ।
- Encoder ablation দিয়ে সব parsing বন্ধ করলে নতুন inference route-ও বন্ধ থাকে। Seed/confirmed role weights এবং biological state আলাদা; এই inference নিজে neuron/ATP dynamics চালিত নয়।

## লগ ও privacy

HTTP reply private chat-এ step/source IDs থাকে। Mobile DevTools-এর share report-এ `responsePath: semantic-reasoning`, `reasoning.status`, `queries`, `hops`, `evidenceCount`, `maxHops` এবং সীমাবদ্ধ scope থাকে। Statement, subject, conclusion, source IDs বা raw proof share report-এ নেই। `evidenceCount` প্রতি query-তে পরীক্ষিত source IDs-এর সংখ্যা; conflict-এ সেগুলো সিদ্ধান্তে ব্যবহৃত সফল premise নাও হতে পারে। `personMemorySaved:true` মানে person state save হয়েছে, inference নতুন সত্য হিসেবে save হয়েছে নয়।

এই অংশে checkpoint schema বদলানো হয়নি; পুরোনো source-bound premises restart-এর পর পুনরায় composition-এ ব্যবহৃত হয়। Actual authenticated isolated HTTP test এবং fresh independent-process test দিয়ে সেটা যাচাই করা হয়। Production account-এ test fact ঢোকানো হয়নি।

## যাচাই ও বাকি কাজ

12 নতুন focused tests: parse/order, proof/read-only, দুই premise ablation, দুই জায়গায় conflict, four-hop budget/cycle, unsafe input, 24 held-out synthetic entity/predicate pairs, account isolation/restore/numeric distinction, same-turn/partial/context, real wrapper/privacy এবং duplicate-source refusal। Existing HTTP ও independent-process tests-এ নতুন query path যোগ হয়েছে। এগুলো statistical human-equivalence বা universal reasoning benchmark নয়।

L11 কেবল bounded relation composition-এ আংশিক এগিয়েছে। সাধারণ deduction/abduction, arbitrary counterfactual, planning, causal/world models, learned generative language, subjective emotion, song/real waveform perception ও biological-language causal bridge এখনও খোলা। গান/কথার ছোট real audio clip ব্যবহারকারী দেবেন বলেছেন; clip এখনো পাওয়া/পরীক্ষা হয়নি। পূর্ণ human-equivalence row বন্ধ হয়নি।
