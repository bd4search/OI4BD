# Recording-length controller audio experiment ও release readiness

তারিখ: ২০২৬-১০-২৩। WB3-এর execution path; live account integration বা speech recognition নয়।

## নতুন execution path

`OrganicEar.processControllerRecording()` এবং `runControllerRecording()` ১৬ kHz mono normalized PCM নেয়। Input সীমা আগের মতো ১–২০ সেকেন্ড। আলাদা worker-এ **একটি নতুন brain ও একটি নতুন ear** তৈরি হয়; ৫১২-sample chunk বদলালেও একই owner-গুলো চলতে থাকে। প্রত্যেক controller frame সর্বোচ্চ ১ ms, শেষ fractional interval-ও রাখা হয়। প্রতিটি chunk শেষে actual controller, circuit, body, feedback-clock ও cortical-membrane time পরীক্ষা হয়।

এটি আগের সর্বোচ্চ ১০০ ms disposable experiment-এর পাশাপাশি নতুন recording API; পুরোনো live `/api/brain/audio` worker-এর selected-membrane commit path বদলায়নি। নতুন path account file/database/network access করে না এবং all-owner restart token ফেরত দেয় না।

Progress-এ sample count ও bounded clock values যায়—raw audio বা transcript নয়। Parent event loop চলে, mid-run cancel, hard worker timeout ও progress callback failure-এ worker terminate হয়। Caller-এর account বা brain এতে commit হয় না। Result-এ `allOwnerCheckpointAvailable:false`, `transcriptionPerformed:false`, `meaningUnderstood:false` থাকে। Internal spike count সংগ্রহ না করার সীমাও explicit।

## বাস্তবে কতটুকু যাচাই হয়েছে

`controllerRecording.test.ts`-এ **৪/৪ PASS**, মোট ৮৮৭০৭.৭৯২২ ms:

- ১৬০১৭ sample = **১.০০১০৬২৫ সেকেন্ড** synthetic tone, ৩২ chunk, ১০০২ controller frame; একই owner history ও fractional tail, nonzero requested input, সব listed clock মিলেছে। Host timer কাজ করেছে।
- এই test-এর wall time **৭৫২৭১.৮৭৩৯ ms**। এটি real-time নয়; প্রায় ৭৫ সেকেন্ড CPU/wall processing-কে এক সেকেন্ড hearing speed বলা হচ্ছে না। Concurrent verification/build-ও এই run-এর wall time প্রভাবিত করতে পারে; এটি formal benchmark নয়।
- Progress-এর পরে abort, pre-abort, ১ ms worker deadline, invalid size/timeout ও throwing observer reject হয়েছে।
- Live brain-এর checkpoint অপরিবর্তিত।

**২০ সেকেন্ড input গ্রহণের সীমা মানে ২০ সেকেন্ড recording-এর full-controller run পরীক্ষিত নয়।** ১১.৩৬ সেকেন্ডের user voice file এই path-এ চালানো হয়নি। Default worker deadline ১৮০ সেকেন্ড; বর্তমান ধীরগতিতে বড় recording timeout করতে পারে। Performance optimization ও বড়-recording stability এখনো release blocker।

অতিরিক্ত selected regression suite **৪৪/৪৪ PASS**, fail/skip০, ২৮৮৩৯.৭৪৬৭ ms। TypeScript check PASS। পৃথক test run-এর মোট ৪৮ passing entry; পুরো repository suite নয়।

## Build ও deployment

Isolated production client build সফল: workspace `outputs/controller-recording-build-20261023-c2`; final metadata update-এর পর `outputs/controller-recording-build-20261023-c3`-তেও পুনরায় PASS। Live `dist` overwrite, server restart বা account migration হয়নি। Build-এ existing large-chunk, browser-externalized node:fs/node:path এবং config-loader warning আছে; browser runtime smoke test হয়নি। প্রথম build-এ ভুল relative output path workspace-এর বাইরে resolve হয়ে EPERM-এ ব্যর্থ হয়েছিল; target directory তৈরি হয়নি। এরপর absolute, workspace-bound, non-existing output path যাচাই করে build হয়েছে।

Production build পাস **live deployment বা end-to-end acceptance নয়**। New worker এখনও chat route-এ চালু নয়। Release-এর আগে full owner-state transfer/rollback/restart, long-audio performance, authenticated chat-route testing এবং browser smoke test প্রয়োজন।

Verification receipt: `controller-recording-verification-20261023.json`।

পরবর্তী optimization-এ একই recording fixture-এর নতুন test wall time 31339.1571 ms; selected suite ৯৩/৯৩ PASS। এখনও real-time নয়। [Performance follow-up](controller-performance-20261023.bn.md); উপরের পুরোনো timing baseline হিসেবে রাখা হয়েছে।

## এই কাজ যা করেনি

সাধারণ ভাষা/context/reasoning, নতুন বক্তা/বাক্যের স্বাধীন transcript ও অর্থ শেখা, speaker categorization বা মানব ear reconstruction যোগ হয়নি। User-confirmed tiny CTC learner-এর সীমা বহাল। নতুন model/data বা third-party speech service ব্যবহার করা হয়নি।
