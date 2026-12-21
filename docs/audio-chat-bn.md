# একই chat-এ অডিও ও text reply — সীমিত বাস্তবায়ন

## সর্বশেষ পরিবর্তন: normal chat বনাম DevConsole

নিচের প্রথম implementation-এর manual test controls এখন normal chat থেকে সরেছে। 📎 দিয়ে audio বাছলেই `ChatAudioUpload` auto-process করে; নতুন label নিজে enroll হয় না। Chat reply সংক্ষিপ্ত; বোঝেনি হলে তা জানায়। `ফল যাচাই`, raw technical JSON, model ATP badges, weights review ও replay controls chat-এ নেই। DevConsole-এ audio diagnostics/নমুনা শেখানো/ভাষার learning debugging ও replay আছে। নিরাপদ report copy-তে numeric audio diagnostics যুক্ত। বিস্তারিত open work: `audio-missing-and-acceptance-bn.md`।

এই auto-upload সংস্করণের 136 targeted tests, TypeScript ও build PASS। Client request/cancellation/privacy/console rendering পরীক্ষা হয়েছে। এই turn-এ browser inventory খালি, তাই নতুন auto-upload-এর browser/Android click-flow ও screenshot QA সম্পন্ন নয়; আগের manual-button browser test নতুন flow-এর বিকল্প নয়।

📎 → MP3/WAV → user-এর audio message bubble → `শুধু পরীক্ষা`। আলাদা top-level audio panel নয়; upload controls নিজের message-এর মধ্যে থাকে। Server সফলভাবে save করার পরে `oi.audio-dialogue.v1`-এর বাংলায় সীমা-সহ text reply brain message হয়। Review/JSON ভাঁজ করা `ফল যাচাই / একত্রিত রিপোর্ট কপি`-তে থাকে।

`কি শুনলে?`, `এই অডিওতে কী বলেছে?`, `what did you hear?`-এর মতো নির্দিষ্ট follow-up-এ সর্বশেষ acoustic observation ফেরত আসে। এটি explicit bounded intent matching ও summary generation, general language understanding বা neural speech decoding নয়। Voice-to-text নেই; speaker female/male/child অনুমান করা হয় না। File title থেকে transcript বা label বানানো হয় না। নিজে শুনে অর্থ শেখার ক্ষমতা যোগ হয়নি।

`phase1.audioConversation` optional checkpoint-এ শুধু count ও latest duration/signal/reference-match/connection boolean থাকে। Raw recording, transcript, speaker identity বা age/gender রাখা নেই। আগের audio references অক্ষত। Corrupt state rejection, save failure rollback ও person isolation আগের owner staging-এর সঙ্গে যাচাই করা হয়েছে। Chat bubbles/প্রযুক্তিগত রিপোর্ট page-local; reload করলে UI history চলে যায়, কিন্তু শেষ acoustic observation ব্যক্তিগত checkpoint থেকে follow-up-এ পাওয়া যায়। এটি full conversational episodic memory নয়।

ব্যবহারকারীর supplied WAV: PCM16, mono, 24000 Hz, 11.36 s, 545324 bytes। তাঁকে female voice বলা হয়েছে user description হিসেবে, independently inferred নয়। Isolated custom WAV/windowed-sinc probe এবং browser-local codec দিয়ে আসল authenticated fixture API-তে একই ফাইল পরীক্ষা হয়েছে; production account স্পর্শ হয়নি, raw audio নতুন করে সংরক্ষণ হয়নি। দুই decoder-এর ফল অভিন্ন দাবি নেই। কোষের সীমিত সংযোগ আছে; শব্দ/বাক্যের transcript ও অর্থ উদ্ধার হয়নি।

131 targeted serial tests PASS, নতুন audio-chat tests 5। Browser fixture-তে shared paperclip upload → user bubble → successful brain text reply → `কি শুনলে?` follow-up DOM text দিয়ে দেখা হয়েছে। প্রথম development fixture blank/timeout হয়েছিল; staged production-build fixture সফল। Screenshot capture ব্যর্থ হয়েছে, তাই visual/pixel QA সম্পন্ন বলা যায় না। শেষে review collapse ও truthful progress/header copy পরিবর্তনের focused tests/typecheck/build আবার চালানো হয়েছে। নতুন Android flow ব্যবহারকারীর পরীক্ষা বাকি।

সম্পূর্ণ মানব কান এখনও নয়; বিশদ mechanics, hair-cell/nerve spikes, full network timing, bilateral localization, learned speech representation, transcription, অর্থ ও speaker classification খোলা কাজ। উচ্চ pitch-কে সরাসরি female/child label বানিয়ে সীমা আড়াল করা হয়নি। Vocal output/cord deferred; cloud API/model/service যোগ করা হয়নি।
