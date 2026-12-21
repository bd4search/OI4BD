# পরীক্ষিত experimental release: local deployment handoff

তারিখ: ২০২৬-১০-২৩। এটি বর্তমান সীমিত experimental software-এর deployment; full human brain/ear/language capability সম্পন্ন করার ঘোষণা নয়।

## Release gate-এর বর্তমান ফল

User terminal-এর `outputs/recovery-http-check-uY9lXQ/receipt.json` ও TAP log সরাসরি পড়ে যাচাই: ৭/৭ PASS, fail/skip০; 18723.8177 ms। Receipt `exitCode:0`, `authenticatedHttpVerified:true`, `permissionDeniedObserved:false`। এটি isolated authenticated test, live deployment নয়।

এই session-এর read-only preflight-এ runtime status running হলেও recorded controller/server PID দেখা যায়নি; localhost request-ও আগের মতো restricted। তাই এখানে কোনও live service বন্ধ/start বা dist promote করা হয়নি। বাইরে সত্যিই চলন্ত process আছে কি না এই restricted visibility দিয়ে ধরে নেওয়া নিরাপদ নয়।

## এখন কী command চালাতে হবে

যেকোনও folder-এর সাধারণ PowerShell থেকে:

```powershell
node "C:\Users\devob\Documents\Codex\2026-10-18\local-persistence-recovery-ai-porjonto-sobe\migration-20261018-135349\projects\main\scripts\deploy-verified-local.mjs"
```

Read-only preflight চাইলে শেষে `--check` দিন। Script firewall/credentials বদলায় না, administrator rights চায় না, browser নিজে থেকে খোলে না।

## Command-এর কাজ

১. File-promotion safety tests ও বর্তমান source-এর isolated HTTP/audio-restart/snapshot verification আবার চালায়। Test gate fail করলে server বন্ধ বা live files বদলায় না।

২. Type-check ও নতুন unique staged build। Source/runtime/lockfile fingerprint বদলালে promotion বাতিল।

৩. চলন্ত controller/server উভয় process-এর ownership/status সামঞ্জস্য থাকলে existing laptop controller দিয়ে graceful stop; timeout-এ force-kill নয়। একটি process জীবিত আর অন্যটি নেই, permission-এর কারণে process visibility অজানা বা port occupied হলে fail। পুরোনো PID দুটিই অনুপস্থিত এবং port free হলে সেটি **unclean offline image**, clean shutdown নয়।

৪. `.local-runtime/backups/verified-release-<unique>/`-এ সম্পূর্ণ data directory ও পুরোনো dist verified copy। বন্ধ SQLite ও WAL/SHM file-ও বাদ যায় না। Offline crash image হলে cold startup-এর আগেই এই copy। পুরোনো runtime status ও hashes private manifest-এ থাকে। Database/log truncate বা auto-restore হয় না।

৫. Hashed assets collision হলে fail; পুরোনো assets রেখে নতুন files আগে এবং index শেষে atomic rename দিয়ে প্রকাশ।

৬. Existing `laptop.mjs serve` hidden background controller চালায়; current integration key/account credentials অপরিবর্তিত। `http://127.0.0.1:3001`-এর served HTML, JS checksum এবং unauthenticated protected-route 401 পরীক্ষা করে তবেই `DEPLOYED` ও `release.json` লিখে। Live account password পড়ে login করা হয় না; authenticated validation isolated fixture-এ হয়।

## Disk space ও failure recovery

বর্তমান data-র মূল SQLite file 22,363,779,072 bytes। Preflight-এ data+dist backup estimate **23,487,113,642 bytes**, margin-সহ minimum **25,902,933,871 bytes**, available 113,511,817,216 bytes ছিল। এগুলো time-specific, script চালালে আবার মাপবে। বড় backup/hash verification-এ কয়েক মিনিট লাগতে পারে। Server বন্ধ করার আগে capacity দ্বিতীয়বার মাপে।

ব্যর্থতায় newer account data-কে backup দিয়ে স্বয়ংক্রিয় overwrite করা হয় না। Promotion-এর পরে ব্যর্থ হলে safe service stop নিশ্চিত করে পুরোনো frontend ফেরানোর চেষ্টা করে। **পুরোনো backend source image নেই**, তাই সম্পূর্ণ backend/service rollback নিশ্চিত বলা যাবে না। Backup/startup log সংরক্ষিত থাকে; failure যদি service stopped অবস্থায় হয় তা স্পষ্ট বলে। Deploy lock শুধু ওই run-এর token মেলালেই সরায়; unrelated process force-kill করা হয় না।

## এই turn-এর যাচাই

- `local-release-files.test.mjs`: **৫/৫ PASS**, 201.4948 ms। Verified backup, promotion/rollback-এ old assets preservation, hash collision/missing-entry refusal, path overlap refusal, stale/partial process record, byte estimate পরীক্ষা হয়েছে।
- `deploy-verified-local.mjs --check`: PASS, `mutationsPerformed:false`, controller/server visible false। Runtime stop/start/promotion end-to-end এই session-এ চালানো হয়নি।
- Node syntax check ও TypeScript `--noEmit`: PASS।
- Fresh isolated client build PASS: workspace `outputs/deployment-ready-build-20261023-a`, entry `index-CIr2tlMW.js`। Existing large-chunk/browser-externalized fs/path/future config-loader warnings বহাল; browser runtime smoke test হয়নি।

Source default script-এর ৬-stage orchestration user terminal-এ বাস্তবে সফল না হওয়া পর্যন্ত deployment complete নয়। শেষে শুধু `release.json` পাঠানো যায়; private data manifest, credentials বা database পাঠাতে হবে না।

Whole-brain all-owner recovery, whole-controller long-audio real-time processing ও সাধারণ speech/meaning অসম্পূর্ণই আছে। এই release-এ পূর্বে পরীক্ষিত selected-owner recovery, snapshot prevalidation ও audio-worker boundary safeguards থাকবে। Scholar Research নির্দেশনা অনুযায়ী tested release facts ও অসম্পূর্ণ capability আলাদা রাখা হয়েছে।
