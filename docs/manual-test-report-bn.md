# Organic Brain: ফোন থেকে manual test report

## ব্যবহার

1. নতুন সংস্করণ নিতে পেজটি একবার Reload করুন এবং login করুন।
2. Organic Brain-কে প্রশ্ন করুন; শেখানো/মনে রাখা/ভুল সংশোধনের মতো ছোট পরীক্ষা করুন।
3. **মোবাইল DevTools** খুলে diagnostic scan চালান। Scan simulation এগিয়ে দেয় না; browser workbench checks ও person server snapshot আলাদা।
4. **নিরাপদ report কপি** চাপুন এবং report পাঠান। Clipboard কাজ না করলে **JSON** download অথবা **Report দেখুন** → text box-এ long-press করে copy করুন।
5. কী পরীক্ষা করেছেন, কী ফল আশা করেছিলেন এবং কী ভুল দেখেছেন আলাদা করে লিখুন। Chat-এর লেখা privacy-এর জন্য স্বয়ংক্রিয় report-এ নেই।

## Report-এ কী আছে

- Schema `oi.mobile-test-report.v1`, UTC export time, client/server request IDs, HTTP status এবং elapsed time।
- Chat response path: dialogue-rule/template, document reconstruction অথবা archive memory command।
- Person memory records save হয়েছে কি না; এটি পুরো brain-এর প্রত্যেক physiological state save হওয়ার দাবি নয়।
- Cognitive pipeline stage-এর completed/failed/skipped status ও duration।
- পাওয়া গেলে latest person-scoped simulation time, modeled ATP ও cumulative metabolic counters। এগুলো **ওই নির্দিষ্ট উত্তরের causality বা মানব মস্তিষ্ক হওয়ার প্রমাণ নয়**। Unready snapshot-এ unavailable/null; reply-এর hardcoded ATP=100 থেকে মাপ নেওয়া হয় না।
- Client error-এর bounded category, line/column এবং log error/warning counts। Raw exception text, stack বা arbitrary console text share report-এ নেই।
- Browser workbench-এর voltage/RC numerical snapshot আলাদা label-এ থাকে; person server metrics-এর সঙ্গে মেশানো হয় না। পাওয়া গেলে frontend bundle filename-ও report-এ থাকে।

## সীমা ও গোপনীয়তা

- Chat text, reply text, PDF text/title, account identity, password/token/cookie share report-এ intentionally বাদ। Legacy panel-এর free-text logs-ও বাদ; শুধু summary counts থাকে। Structured fields strict allowlist দিয়ে তৈরি।
- সর্বশেষ **100 test event**, সর্বশেষ 300 legacy log-এর summary থাকে। Overflow হলে dropped count আছে। প্রতি chat সাধারণত start+result দুই event তৈরি করে। Clear বা Reload করলে page-এর event buffer মুছে যায়, তাই আগে report কপি করুন। Server memory/document এতে মুছে যায় না।
- Report-এ failure দেখলে error সবসময় ঠিক হয়ে গেছে বলা যাবে না। HTTP 200-ও শেখা বা biological correctness-এর প্রমাণ নয়; save ফল, stage ফল এবং প্রশ্নের বাস্তব উত্তর মিলিয়ে দেখতে হবে।
- কোনো নতুন cloud service যোগ হয়নি। Scan নিজস্ব `/api/auth/me`, `/api/brain/runtime-contract` ও authenticated `/api/brain/test-diagnostics` ব্যবহার করে; পুরোনো Cloudflare/Kosh endpoints নয়।
- Phone clipboard/download এই device-এ প্রত্যক্ষভাবে যাচাই করা হয়নি; unit/render tests ও isolated authenticated HTTP tests আছে।
