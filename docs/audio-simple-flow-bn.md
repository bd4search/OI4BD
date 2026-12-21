# এক ফাইল-বোতাম ও সহজ অডিও ফল — 2026-10-21

ব্যবহারকারী জানান আলাদা প্যানেল/বড় JSON বুঝতে অসুবিধা হয়েছে। এখন chat-এর একই 📎 ফাইল-বোতামে PDF, ছবি, লেখা, MP3/WAV বাছা যায়। Audio নির্বাচন করলে আলাদা website নয়, এই chat-এর মধ্যেই অডিওর কাজ ও ফল আসে। ডকুমেন্টের OCR settings ঐচ্ছিক/ভাঁজ করা; document pipeline ও audio pipeline প্রযুক্তিগতভাবে আলাদা আছে, শুধু unified entry দেওয়া হয়েছে। এটি সব biological subsystem এক causal mechanism হয়েছে—এমন দাবি নয়।

সাধারণ ফল বাংলায়: পরিচিত গানের/voice নমুনা মেলা, নিশ্চিত মিল না পাওয়া, পর্যাপ্ত দুই ধরনের নমুনা না থাকা, দুর্বল signal, নতুন নমুনা রাখা এবং duplicate-এর অর্থ। Duplicate কোনো error নয়; আগেরটি রেখে নতুন কপি না বাড়ানোর ফল। Technical JSON `বিস্তারিত রিপোর্ট`-এর নিচে default বন্ধ থাকে; privacy-filtered DevTools export আগের মতো আছে।

নতুন ফাইল ও সফল request-এর পরে default `শুধু পরীক্ষা`। Reference রাখতে চাইলে স্পষ্ট `এটি গান`/`এটি শুধু voice` বাছতে হয়। File বদলালে পুরোনো result সরায়; নতুন নির্বাচন component remount করে, pending fetch close/unmount-এ abort হয়। Browser decoding নিজে cancellable নয়, তবে cancelled decode-এর পরে নতুন upload শুরু করা হয় না।

User-provided reports-এ stored two references-এর সঙ্গে song/voice দুইটিই distance 0 match দিয়েছে; production registry-তেও দুইটি reference-এর labels voice এবং song পাওয়া গেছে। এটি browser reload-এর পরে familiar-reference matching-এর user evidence, নতুন গান/কণ্ঠ সাধারণীকরণ নয়। আগের real temporal holdout-এর training ছিল প্রথম 6 s, test ছিল অন্য সময়াংশ; তার **1 match / 3 uncertain** ফল অপরিবর্তিত। বর্তমান familiar-file repeat সেই benchmark-এর বিকল্প নয়।

AudioSummary full বনাম partial duration আলাদা করে; 166.77 s গানের প্রথম 20 s পড়াকে পুরো গান পড়া বলে না। Persistence না জানলে success বলে না, raw-recording flag অনুপস্থিত হলে recording রাখা হয়নি দাবি করে না। গানের কথা/অর্থ বা general hearing claim নেই। Acoustic thresholds, descriptors, stored references ও backend API এই পরিবর্তনে বদলায়নি।

চারটি নতুন UI tests: posted song/voice + duplicate explanation, train-before-compare, partial/unknown/invalid fields, raw vectors ছাড়া summary ও default-collapsed technical details। Current main Android click flow নতুন UI-তে ব্যবহারকারী দিয়ে যাচাই বাকি; SSR/typecheck/build সম্পূর্ণ interaction-এর বিকল্প নয়।

## পরবর্তী পরীক্ষা: নতুন recording, ফলের পরে পরিচয় — 2026-10-21

উপরের আগের snapshot-এর পরে ব্যবহারকারী Android screenshots ও JSON দিয়েছেন: analysis-only ফলের referenceStatus `not-requested`, পরিচিত voice/song মিলে গেছে। এটি পরিচিত নমুনা ও সহজ ফলের user evidence; unseen-audio benchmark নয়।

এখন অন্য একটি MP3/WAV (8 MiB-এর মধ্যে) একই 📎 দিয়ে দিন। `শুধু পরীক্ষা` রেখে বোতাম চাপুন। ফলের **পরে** `অডিওটি আসলে কী?` ও `আগে নমুনা রেখেছিলেন?` পূরণ করুন। `একসঙ্গে কপি করে পাঠান` ঘরের রিপোর্ট পাঠাবেন। নতুন ফাইলের প্রথম সর্বোচ্চ 20 s মূল্যায়িত হবে। মিশ্র গান/কথা বা সন্দেহজনক label হলে গান/voice জোর করে বাছবেন না; নতুন পরিষ্কার নমুনা দিন।

Review স্থানীয় page state-এ থাকে; reload/close-এ মুছে যায়। নতুন শেখানো/weights পরিবর্তনের request পাঠায় না। পরিচিতি মেলা, অমিল, abstention ও enrolling আলাদা outcome। `new` ব্যবহারকারীর দাবি, independently source-disjoint verified নয়। দুই ফাইল বা একটি সঠিক ফল থেকে general recognition দাবি নেই। পুরোনো 1 match/3 uncertain temporal probe অপরিবর্তিত।

তিনটি নতুন pure review tests এবং আগের summary/acoustic tests মিলিয়ে 17/17 PASS; TypeScript PASS; production build PASS (direct Vite CLI)। প্রথম npm argument forwarding চেষ্টা output path-কে entry ধরে ব্যর্থ হয়েছিল; code বদলানো ছাড়াই direct CLI-তে build সফল। নতুন দুই select-এর বাস্তব Android interaction এখনও ব্যবহারকারীর পরীক্ষার অপেক্ষায়। Classifier, thresholds, backend ও stored references বদলায়নি।
