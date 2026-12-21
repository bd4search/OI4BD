# অর্থ শেখা ও নিজে জানতে চাওয়া: research-to-code gap analysis

2026-10-20। Trigger/reply rule milestone সাধারণ ভাষা বোঝার সমাধান নয়। এই নথি গবেষণা ও code inspection; নিচের প্রস্তাবিত নতুন architecture এখনও implemented/deployed নয়। বর্তমান স্মৃতি, server ও শেখানো rules এই ধাপে পরিবর্তন হয়নি।

পরবর্তী implementation update: প্রস্তাবের একটি সীমিত subset এখন [local relation + inquiry milestone](local-relation-model-card-bn.md)-এ deployed। তিন seeded relation family-এর locally supervised role model, source-bound claim memory ও bounded idle question delivery হয়েছে; পুরো architecture বা online semantic representation learning হয়নি। উপরের “এখনও implemented নয়” কথাটি গবেষণা-ধাপের ঐতিহাসিক অবস্থা।

## গবেষণা থেকে যা নেওয়া যায়, আর যা দাবি করা যায় না

1. Huth et al. (2016), মানুষের narrative-listening fMRI-তে distributed semantic selectivity map করেছেন। অর্থের representation বহু cortical অঞ্চলে ছড়ানো থাকার evidence; এটি প্রত্যেক বাক্যের অর্থ শেখার complete causal algorithm নয়। [মূল গবেষণা](https://www.nature.com/articles/nature17637)।
2. Schapiro et al. (2017)-এর hippocampal neural-network model-এ separate pathways দিয়ে individual episodes এবং statistical regularities শেখার computational account পরীক্ষা করা হয়েছে। Model result-কে সব মানব learning mechanism-এর প্রমাণ হিসেবে ব্যবহার নয়। [মূল গবেষণার abstract](https://pubmed.ncbi.nlm.nih.gov/27872368/)।
3. Van Lieshout et al. (2018)-এর behavioral/fMRI experiment uncertainty ও curiosity/information seeking-এর সম্পর্ক পেয়েছে। এ থেকে unknown শনাক্ত → প্রশ্ন নির্বাচন → নতুন evidence দিয়ে update-এর software hypothesis নেওয়া যায়; মানুষের ইচ্ছা/চেতনা code-এ তৈরি হয়েছে বলা যায় না। [মূল গবেষণার abstract](https://pubmed.ncbi.nlm.nih.gov/29439166/)।

PMC full-page open-এ anti-bot বাধা পাওয়া গেছে; মূল গবেষণার searchable abstract/primary publisher results ব্যবহার করা হয়েছে। সম্পূর্ণ supplementary methods পড়া হয়েছে বলে দাবি নেই।

## বর্তমান কোডে যাচাইকৃত ফাঁক

| অংশ | বর্তমানে আসলে কী করে | প্রয়োজনীয় পরিবর্তন |
|---|---|---|
| ConversationRules | নির্দিষ্ট instruction grammar ও normalized exact trigger → stored reply | Compatibility aid হিসেবে রাখুন; general semantic learner হিসেবে নয় |
| PredictivePerceptionEngine.observe | event type-এর পুনরাবৃত্তি দিয়ে novelty/confidence; payload আছে কি না ছোট score | Content-conditioned learned predictions ও calibrated error; একই event type-এর ভিন্ন তথ্য আলাদা করা |
| AdaptiveLearningEngine.learn | action execution ratio/reliability, counter ও lesson string আপডেট | অর্থ/সম্পর্কের representation শেখার objective, optimizer, training examples এবং held-out evaluation |
| ActionPlanningEngine | goal label অনুযায়ী আগে লেখা action list | নির্দিষ্ট knowledge gap, available evidence ও expected information gain অনুযায়ী plan |
| SafeActionExecutionEngine.executeOne | risk-free action-এর জন্য বাস্তব handler ছাড়াই generic executed result ফেরাতে পারে | Registered handler/result evidence ছাড়া completed দাবি নয়; no-handler → skipped/unavailable; অনুমতি ও regression contract বজায় রেখে migration |
| AutonomousLifeLoop/server.onIntent | clock-based intent/cycle এবং নির্দিষ্ট consolidation callback | Person-scoped inquiry queue, approved local-source search, answer evaluation, learning ও UI question delivery |
| ভাষার পুরোনো templates | wellbeing-এর কিছু পথে এখনও শরীর/সুস্থতা বিষয়ে অতিরঞ্জিত লেখা | Legacy response paths-এর claim audit; variable/model-state feedback থেকে medical/human claims নয় |

এখানে module-এর নাম বা positive score কার্যক্ষমতার evidence নয়। ATP বা membrane voltage বদলালে semantics তৈরি হয়েছে বলে ধরে নেওয়া যাবে না।

## পরবর্তী implementation-এর সংযুক্ত architecture — প্রস্তাব

Observation → learned contextual representation → episodic source record → candidate subject/relation/object beliefs → prediction/retrieval → uncertainty/correction → answer অথবা knowledge-gap queue।

Idle inquiry worker: নিজের account-এর unresolved gap → অনুমোদিত local evidence খোঁজা → evidence থাকলে provenance-সহ update → না থাকলে একটি নির্দিষ্ট প্রশ্ন UI inbox-এ রাখা। কোনো নতুন user input ছাড়াই queue process করা যাবে; কিন্তু evidence না থাকলে নিজে অনুমান করে সত্য বানানো যাবে না।

### A. Language representation ও source-bound belief learning

- নতুন কথার exact sentence নয়, entity/relation/context representation শেখাতে হবে। Encoder/training objective ও trainable parameters থাকতে হবে; নতুন দেশের/ফলের নাম code-এ বসানো চলবে না।
- প্রথমে statement-এর source-bound candidate belief রাখা; user assertion, question, quote, negation ও correction আলাদা করতে হবে। বাংলা/Banglish alias ও paraphrase শেখার evidence চাই।
- “বাংলাদেশের জাতীয় ফল কাঁঠাল”—এটি ব্যবহারকারী বলেছেন, সেই provenance ধরে রাখা; আগে জানত কি না prior state দেখে উত্তর, পরে সম্পর্কিত প্রশ্নে source-aware recall। একই সম্পর্কের নতুন অজানা উদাহরণে test। শুধু এই বাক্যের regex হলে acceptance fail।
- Source/episode memory-এর সঙ্গে slower representation updates/replay সংযোগ; replay নিজে correctness verification নয়।
- স্থানীয় software/training ব্যবহার করলে cloud service প্রয়োজন নয়। কিন্তু architecture code লিখলেই trained language competence তৈরি হয় না; local examples, feedback, compute এবং evaluation লাগে। ব্যবহারকারীর data/শব্দনাম training/test split-এ leak করা যাবে না।

### B. Curiosity: label নয়, কার্যকর evidence loop

- Actual unresolved belief/contradiction থেকে durable per-person question তৈরি; response generation বা clock tick থেকে random প্রশ্ন নয়।
- Read-only approved local memory/documents ব্যবহার; অন্য account/অজানা private directory বা বাইরের network নিজে scan নয়।
- Result ছাড়া executor success নয়। প্রতিটি attempt-এর evidence IDs, status, uncertainty before/after এবং budget থাকবে।
- Question deduplication, cooldown, queue cap, pause/resume এবং CPU/time budget। Worker চালু থাকা মানেই মানুষের মতো সচেতন কৌতূহল নয়।
- UI delivery ও chat permission scoped থাকবে; user অনুপস্থিত থাকলে প্রশ্ন জমবে, বারবার notification নয়।

### C. যে পরীক্ষাগুলো ছাড়া complete বলা যাবে না

1. Train-এ না থাকা entity ও paraphrase-এ relation শেখা/উদ্ধার; template/keyword baseline-এর সঙ্গে তুলনা।
2. Question/negation/quotation-কে ভুল assertion হিসেবে না শেখা; correction/conflict history রাখা।
3. Grounded reply-তে claim/source IDs; unknown-এ abstain। Unknown facts নিজে বানিয়ে reward পাওয়া যাবে না।
4. Same event type + different content → content-sensitive novelty; same meaning + paraphrase → calibrated similarity।
5. No user input test: unresolved gap থেকে worker local evidence খুঁজবে অথবা UI inquiry তৈরি করবে; queue evidence ছাড়া completed নয়।
6. Worker-এর authority/resource limits, account isolation, crash/restart এবং পুরোনো archive/source IDs অক্ষত।
7. Synaptic/subsystem model contribution ablation: learning layer বন্ধ করলে কোন measured ability হারায়? কোনো causal contribution না থাকলে biological names দিয়ে linkage দাবি নয়।

## বর্তমান সিদ্ধান্ত

আগের rule patch-এর সফলতা নির্দিষ্ট rule storage/application পর্যন্ত সীমিত। এখন priority semantic-learning architecture ও evidence-backed inquiry path, আরও greeting aliases নয়। একটি complete human brain-এর executable theory পাওয়া গেছে বা সব capability implement করা সম্ভব হয়েছে—এমন দাবি নেই। এই গবেষণা/code audit-এর পরও implementation ও empirical testing বাকি।
