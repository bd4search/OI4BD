# কথোপকথনের ঘাটতি: সংশোধন ও সীমা

2026-10-20। ব্যবহারকারীর পাঁচ-turn live transcript-এ ভুল generic comprehension template এবং unrelated OCR recall পাওয়া গেছে। HTTP/pipeline success অর্থ বোঝা বা শিক্ষা সফল হওয়ার প্রমাণ নয়।

## সংশোধন

- না-বোঝা fallback এখন অর্থ বুঝতে না পারার কথা জানায়; spike/voltage বদলকে comprehension বলে না।
- নির্দিষ্ট পুরো-বাক্যের conversational rules শেখানো যায়: Banglish, বাংলা এবং English instruction syntax। arbitrary নতুন trigger/reply কাজ করে; শুধু salam hardcode নয়। Built-in greeting একটি আলাদা scripted social response।
- উদাহরণ: `keo jodi assalamu alaikum bole tahole jobabe bolte hoy oalikumussalam`; এরপর `assalamu alaikum`।
- ইংরেজি: `when I say lunar beacon reply amber signal`; এরপর `lunar beacon`।
- Rule person-scoped phase1 state-এ থাকে; ID/revision/source ও সর্বশেষ 8 correction সংরক্ষিত। একই rule একই reply দিয়ে আবার শেখালে revision বাড়ে না। সর্বোচ্চ 128 rules; নতুন rule-এর সীমা পূর্ণ হলে আগের rule না মুছে স্পষ্ট refusal।
- Trigger normalized পুরো বাক্য মেলাতে হবে, embedded substring নয়। Rule content plain text response, executable command/tool permission নয়। Multi-line/oversized instruction গ্রহণ নয়। Arbitrary natural-language teaching বা নিজে universal grammar আবিষ্কার করার ব্যবস্থা নয়।
- “আমি ভালো আছি” / “i am teaching you” কে নতুন নাম হিসেবে overwrite করা হয় না; identity শেখাতে স্পষ্ট নামের নির্দেশ লাগে।
- Social/repair/learned-rule response document reconstruction দিয়ে override হয় না।
- Legacy document branch zero-score default-first fact আর বেছে নেয় না। Backend reconstruction-ও conservative exact-word evidence gate পেরোয়। Meaningful token overlap কম হলে abstain; Arabic/Bengali/English Unicode tokens বজায় থাকে। এটি OCR correctness/translation/semantic understanding-এর প্রমাণ নয় এবং প্রাসঙ্গিক paraphrase-ও বাদ পড়তে পারে।
- Report responsePath শেখানো নিয়ম/clarification আলাদা করে; completion-এর অর্থ software stage শেষ, semantic correctness নয়—এই scope ও general-language-understanding=false থাকে। Raw rule/chat/source diagnostics-এ নয়।

## পরীক্ষার নির্দেশ

নতুন build Reload → login → উপরের instruction দিন → trigger দিন → Reload করে trigger আবার দিন → report copy করুন। আগের ব্যর্থ instruction retroactively rule-এ রূপান্তর করা হয়নি; আবার শেখাতে হবে। Report নেওয়ার আগে Reload করবেন না; নতুন page-এ trigger করার পর report নিন।

## খোলা ঘাটতি

General Banglish understanding, multilingual semantic generalization, arbitrary conversational fact/rule induction, complex context/coreference, reasoning ও OCR-text truth verification এখনও সমাধান হয়নি। Cell/brain physiological recovery-এর অবশিষ্ট items মূল implementation tracker-এ খোলা। নির্দিষ্ট regression pass সব সম্ভাব্য ভুল নির্মূলের প্রমাণ নয়।
