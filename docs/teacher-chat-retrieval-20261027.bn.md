# Teacher memory থেকে স্বাভাবিক chat প্রশ্ন — ২০২৬-১০-২৭

## ধরা পড়া ফাঁক

আগের Teacher Lab অনুমোদিত key/value বিদ্যমান founder archive-এ রাখত। Chat-এর `মনে করো:` কমান্ড exact key খুঁজত; সাধারণ বাংলা প্রশ্ন অন্য ইংরেজি key-তে পৌঁছাত না। তাই exact recall পাস করলেও “চোখ কীভাবে দেখতে সাহায্য করে?” প্রশ্নে উত্তর পাওয়া যায়নি। Teacher দিয়ে তথ্য রাখা ও সাধারণ প্রশ্নে সেই তথ্য ব্যবহার করা আলাদা পরীক্ষা।

## বর্তমান পথ

আগের conversation/identity/audio/reasoning/document পথ আগে চলে। শুধু `unrecognized-input` বা `semantic-unknown` ফল হলে এবং explicit learn/recall command না থাকলে নতুন bounded fallback চলে। আগে থেকেই সফল উত্তর, নাম, সামাজিক উত্তর, safety বা পরস্পরবিরোধী semantic ফলকে এই পথ overwrite করে না।

১. বর্তমান authenticated account-এর replay শেষ হওয়া archive থেকে সর্বশেষ সর্বোচ্চ ৬৪টি teacher-origin key/value নেওয়া হয়। পরস্পরবিরোধী ও withdrawn রেকর্ড বাদ পড়ে। পুরোনো syllabus/placeholder-এর quality screen আবার প্রয়োগ হয়; মূল স্মৃতি মোছা হয় না।

২. বর্তমান প্রশ্ন ও এই অনুমোদিত পাঠগুলো local `bge-m3:567m` encoder দিয়ে vector-এ রূপান্তর হয়। Cosine similarity অন্তত 0.55 এবং ভিন্ন উত্তর থেকে margin অন্তত 0.05 লাগবে। একই exact উত্তরসহ দুই paraphrased key-কে competing answer ধরা হয় না। এই সংখ্যা engineering gate; probability, মানব calibration বা সব ভাষায় accuracy-র প্রমাণ নয়।

৩. Qwen3 শুধু বর্তমান message ইংরেজিতে অনুবাদ করে। সব requested part, function বনাম mechanism, negation এবং quotation ধরে রাখতে বলা হয়েছে। এটি প্রশ্নের factual উত্তর লেখে না। Granite শুধু অনুবাদ করা প্রশ্নের উত্তর saved text-এ আছে কি না পরীক্ষা করে; নতুন factual উত্তর লিখতে দেওয়া হয় না। প্রাথমিক বাস্তব পরীক্ষায় model অযথা বেশি detail চেয়েছিল এবং translation প্রশ্নের চাহিদা বাড়িয়েছিল; সেগুলো diagnostic-সহ রাখা হয়েছে এবং prompt সংশোধিত হয়েছে।

৪. Inference চলাকালে স্মৃতি বদলেছে কি না fresh exact recall দিয়ে আবার পরীক্ষা হয়। তখনও একই known value থাকলে সেটিই source attribution-সহ ফেরে। Source value ইংরেজিতে থাকলে উত্তরও সেই ইংরেজি লেখা; নতুন বাংলা factual answer তৈরি হয় না।

## Privacy, ব্যর্থতা ও recovery

সব model আগের cloud-disabled `127.0.0.1:11435` runtime-এ চলে। শুধু বর্তমান message এবং নিজের অনুমোদিত teacher facts যায়; পুরোনো chat-history, নাম/পছন্দের সাধারণ private memory বা অন্য account-এর facts পাঠানো হয় না। বর্তমান প্রশ্নটি local translation model-এ যায়—এটি নতুন chat fallback-এর অংশ। Teacher curriculum generation-এর আগের no-history নিয়ম বদলায়নি।

একসঙ্গে একটি retrieval; ৪৫ সেকেন্ড total inference budget। Busy, unavailable, low margin, unsupported question, changed/conflicting memory বা pending replay হলে জোর করে উত্তর দেওয়া হয় না। Model package অনুপস্থিত থাকলে generic fallback অক্ষত থাকে। Shutdown চলমান retrieval abort করে এবং নতুন retrieval শুরু হতে দেয় না।

এই derived vector representation persist করা হয় না; restart-এ archive থেকে আবার হিসাব হয়। Original memory/provenance-ই সত্যের উৎস। Model runtime version/name স্থানীয় installation-এর উপর নির্ভর করে; cloud fallback নেই। Response limit teacher JSON-এ ১ MiB, সর্বোচ্চ ৬৫টি embedding-এর response-এ ২ MiB; malformed/non-finite/dimension-mismatched vectors প্রত্যাখ্যাত হয়।

DevConsole trace-এ `teacher-semantic-recall` এবং sanitized retrieval status/candidate count/score/margin যায়। Question, source value, account identity বা translation share-safe diagnostic-এ ঢোকে না। Score truth probability নয়।

## Model

- `bge-m3:567m`, 1,157,672,605 bytes; digest `7907646426070047a77226ac3e684fbbe8410524f7b4a74d02837e43f2146bab`। Official local runtime pull সফল হয়েছে; আগে আংশিক download হলে সেটি resume হয়েছে।
- Multilingual encoder documentation: https://ollama.com/library/bge-m3
- এটি একটি pretrained স্থানীয় model দিয়ে memory retrieval-এর সহায়তা। Organic Brain-এর নিজের language weights শেখা, পূর্ণ মানব ভাষাবোধ, সাধারণ reasoning বা sensory meaning learning সম্পূর্ণ হয়েছে—এমন দাবি নয়।

## যাচাইয়ের শর্ত

Isolated authenticated HTTP test একই তিনটি public teacher fact দিয়ে exact recall, বাংলা/ইংরেজি paraphrase, unsupported requests, account boundary ও fresh-process restart পরীক্ষা করে। Fixture-এর নিজের credential/data directory ব্যবহৃত হয়; main account-এর session তৈরি বা impersonate করা হয় না। Actual phone test আলাদা। Final verification ও deployment receipt নিচে যোগ করতে হবে; শুধু unit test পাস করাকে live chat পাস বলা হবে না।

Final source-এ `outputs/teacher-chat-final-regression-20261027.tap`: ৪১/৪১ পাস। `outputs/teacher-chat-http-tzHg5F/verification.json`: ১১টি বাস্তব HTTP observation-সহ পাস। Exact command, বাংলা প্রশ্নের তিন রূপ, bicycle query, English paraphrase, unsupported medical/compound/quoted input, অন্য account এবং fresh-process restart পরীক্ষা হয়েছে। প্রকৃত local models ব্যবহার হয়েছে। প্রথম ব্যর্থ qualifier/translation প্রচেষ্টাগুলোর public fixture output-ও রাখা আছে; assertion দুর্বল করে পাস করানো হয়নি। এই অল্প কয়েকটি পরীক্ষা সাধারণ ভাষাবোধ বা সব unseen প্রশ্নে accuracy প্রমাণ করে না।

## Final deployment

Deployment receipt: `E:\OrganicBrain-Verified-Backups\verified-release-SkMES3\release.json`। পূর্ণ data backup যাচাই, পরিষ্কার graceful shutdown, isolated recovery HTTP gate, type-check/build, bundle checksum ও live anonymous smoke পাস। নতুন bundle `/assets/index-B5yGWMfr.js`।

Desktop থেকে `http://127.0.0.1:3001` এবং `https://dev-obaydulbc.tail1972c9.ts.net:8443` দুটিতে page HTTP 200 এবং নতুন bundle reference মিলে গেছে। Teacher status ও log export anonymous HTTP 401। Served bundle-এ নতুন `teacher-semantic-recall` diagnostic path আছে। Loopback runtime-এ তিনটি প্রয়োজনীয় model পাওয়া গেছে। Production founder-এর credential/session ব্যবহার করে chat পরীক্ষা করা হয়নি; authenticated actual-model chat পরীক্ষা isolated fixture-এ হয়েছে। Actual mobile retest ব্যবহারকারীর browser-এ করতে হবে।

আগের teacher facts মুছিনি বা পুনরায় encode করিনি; chat প্রশ্নের retrieval সংযোগ বদলেছে। নতুন mobile test-এ refresh/login করে সাধারণ প্রশ্ন দিন; exact command দিয়ে পুনরায় শেখাতে হবে না।
