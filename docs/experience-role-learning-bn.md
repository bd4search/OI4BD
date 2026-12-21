# নিশ্চিত অভিজ্ঞতা থেকে role weights শেখা — 2026-10-21

এটি **সীমিত supervised role learning**, সাধারণ language model, পূর্ণ মানব মস্তিষ্ক বা autonomous understanding নয়। আবেগ, গান/audio, সাধারণ reasoning এবং বাকি জৈব সংযোগ এই increment-এ সম্পূর্ণ হয়নি। কোনো পূর্ণ human-equivalence audit row বন্ধ করা হয়নি।

## কী বদলেছে

আগে chat থেকে source-bound facts জমত, encoder weights seed training-এর পর অপরিবর্তিত থাকত। এখন প্রতিটি account-এর নিজস্ব `ExperienceRoleLearner` আছে, প্রয়োজন হলে lazy তৈরি হয়। ব্যবহারকারী normalized শব্দের S=বিষয়, R=সম্পর্ক, V=তথ্য, O=সংযোগ ভূমিকা দেখে **স্পষ্ট নিশ্চিত** করলে SGD-তে প্রকৃত numeric role weights বদলায়। এটি বাক্যের সত্যতা যাচাই নয়। কোনো API/cloud model লাগে না।

সাধারণ chat-কে নিজে থেকেই gold training label ধরে নেওয়া হয় না। পর্যালোচনার প্রস্তাব seed encoder থেকে আসে; এটি স্বয়ংক্রিয়ভাবে সঠিক নয়। ব্যবহারকারী ভুল label নিশ্চিত করতে পারেন; retention gate সব ধরনের poisoning শনাক্ত করে না।

প্রতি প্রস্তাবে আটটি bounded training epoch; পুরোনো confirmed examples এবং original synthetic grammar replay হয়। নতুন example-এ cross-entropy কমা, role accuracy 1, আগের confirmed examples-এর accuracy না কমা, seed accuracy না কমা এবং seed loss সর্বোচ্চ .02 drift-এর gate পাস না করলে candidate commit হয় না। Seed gate training examples পুনর্ব্যবহার করে; independent universal-generalization validation নয়। Held-out existing tests আলাদাভাবে চলে।

এক account-এ সর্বোচ্চ 32 unique confirmed examples। Duplicate আবার reinforce করে না; একই tokens-এর conflicting labels প্রত্যাখ্যান করে। Capacity হলে পুরোনোটি সরিয়ে ফেলা হয় না। Numeric script/decimal আলাদা থাকে। Feature templates, tokenizer এবং grammar guards এখনও নির্দিষ্ট; নতুন weights দিয়ে guards অতিক্রম বা সব syntax শেখা যায় না। Output মূলত আগের roles আরও নির্ভরযোগ্য করা; প্রকৃত improvement held-out tasks-এ আলাদা মাপতে হবে। এটি cell/synapse-driven language learning নয়।

## ব্যবহার

1. Login করে chat-এ `amar priyo khabar holo biryani`-এর মতো সমর্থিত একটি নতুন সম্পর্ক দিন।
2. **ভাষার weights শেখা / পর্যালোচনা** বোতাম খুলুন। এটি বর্তমান account-এর সর্বশেষ সর্বোচ্চ তিনটি eligible saved claim-এর প্রস্তাব দেখায়। Identity/password বা অচেনা grammar-এ প্রস্তাব নাও আসতে পারে।
3. প্রতিটি শব্দের ভূমিকা পড়ুন; ভুল হলে dropdown বদলান। নিশ্চিত না হলে শেখাবেন না। Tokenizer-এ possessive/genitive/speaker normalization দেখা স্বাভাবিক।
4. **ভূমিকা ঠিক আছে—weights শেখান** চাপুন। `accepted:true`, `updates`, `weightDeltaL1>0`, `lossAfter<lossBefore` দেখুন। `accepted:false` হলে পরিবর্তন রাখা হয়নি।
5. Report textarea নির্বাচন করে copy করুন, অথবা Mobile DevTools-এর share report দিন; সেখানে `language-feedback` event-এ content-free metrics আছে। Raw source/roles/weights report-এ নেই।

ফোনে নতুন UI-এর interaction ব্যবহারকারী দিয়ে যাচাই বাকি; typecheck/build বা HTTP test সেটির বিকল্প নয়। Session হারালে পুনরায় login করুন। এই বোতাম বা normal reply-এর সাফল্য পূর্ণ মানবসুলভ বোঝাপড়ার প্রমাণ নয়।

## Persistence, ownership, privacy

Person semantic checkpoint-এর optional `roleLearning` field-এ numeric weights, revision এবং confirmed examples থাকে। পুরোনো checkpoint-এ field তৈরি/পরিবর্তন বাধ্যতামূলক নয়। Restore-এ dimensions, finite/bounded weights, unique features/examples, revision ও retention gate পরীক্ষা হয়; invalid import live owner আংশিক বদলায় না। Accepted update-এর HTTP success দেওয়ার আগে person checkpoint save হয়। Save failure-এ live cognitive owner rollback হয়; এটি সব I/O failure বা power-cut-এর সর্বাঙ্গীণ guarantee নয়।

`GET /api/brain/language-learning` authenticated/private/no-store; review-এর জন্য ব্যক্তিগত source text ফেরায়। `POST /api/brain/language-feedback` explicit confirmed text+roles নেয়, account request body থেকে নেয় না। Shared initial weights clone হয়; অন্য account-এর parameter mutation হয় না। ব্যক্তিগত checkpoint-এর examples plaintext এবং disk permissions/backups-এর সুরক্ষা প্রয়োজন। No encryption-at-rest claim।

## এখনও খোলা পাঁচটি ক্ষেত্র

| ক্ষেত্র | বর্তমান / প্রয়োজনীয় পরের প্রমাণ |
|---|---|
| Grammar ও ভাষা | নির্দিষ্ট relational grammar; unseen syntax, context, meaning, multilingual generalization ও generative response-এর broad held-out evaluation বাকি |
| আবেগ | response labels/মডেল counters আছে; event appraisal, memory/body coupling এবং causal intervention validation বাকি; subjective feeling দাবি নয় |
| গান | text-কে গান বলা acoustic perception নয়; real waveform, pitch/rhythm/voice discrimination এবং noisy held-out recordings প্রয়োজন |
| সাধারণ reasoning | retrieval/rules সাধারণ inference নয়; novel multi-step tasks, contradictions, counterfactuals এবং traceable correctness tests প্রয়োজন |
| অভিজ্ঞতার weights + biology | confirmed role SGD হয়েছে; autonomous representation learning, plasticity-to-language causal bridge, অন্য bio owners ও whole-state continuation বাকি |

এই বড় ক্ষেত্রগুলোর সব অজানা/ভুল শেষ হয়েছে বা নির্দিষ্ট দুই/তিন ধাপেই পূর্ণ মানব সমতা পাওয়া যাবে—এমন প্রতিশ্রুতি দেওয়া হয়নি।
