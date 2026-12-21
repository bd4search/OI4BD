# Snapshot prevalidation ও local HTTP verification gate

তারিখ: ২০২৬-১০-২৩।

## Recovery bug সংশোধন

`OrganicBrain.restoreHydratableSnapshot()` আগে প্রথমে controller time/sleep/gating এবং তারপর একে একে অঞ্চল hydrate করত। শেষের neurovascular/neuromodulator state অবৈধ হলে আগের owner-গুলো ইতিমধ্যে বদলে যেতে পারত। এখন caller snapshot clone করে একই cortical profile-এর disposable brain-এ **সব সমর্থিত hydration import আগে চালিয়ে validate** করে; সফল হলে স্থিতিশীল copy live owners-এ প্রয়োগ হয়। Invalid late state-এ live core, sleep modes, selected membranes, body ও synapse/RNG observation অপরিবর্তিত থাকার পরীক্ষা আছে।

এটি malformed snapshot-এর prevalidation repair, full transaction rollback বা all-owner cold continuation নয়। Unsupported regional dynamics/queues, whole brain/body ও cortical clock continuation এতে যোগ হয়নি। Valid restore-এর পরে unrelated membrane/body owner বদলায় না; তাই full clock alignment-ও দাবি নয়। Supervisor success message এখন স্পষ্ট করে শুধু supported snapshot layers-এর কথা বলে।

প্রথম নতুন assertion-এ প্রত্যেক `exportState()` call-এর fresh metadata `capturedAt` আলাদা হওয়ায় test fail করেছিল। Owner-state comparison-এ এই wall-clock envelope বাদ দিয়ে সম্পূর্ণ biological state/checkpoints exact compare করা হয়েছে; neural-value tolerance বাড়ানো হয়নি।

## HTTP বাধার নির্দিষ্ট diagnosis

পুরোনো HTTP readiness loop সব fetch error গিলে শেষে “server ready হয়নি” বলত। নতুন `waitForLocalHttp` nested/aggregate `EACCES`/`EPERM` চিনে **network-permission-denied হিসেবে fail করে**; request denied হলে success/skip নয়। `ECONNREFUSED`-এর মতো transient error bounded retry হয়; child exit, timeout, abort ও non-success response fail। Probe শুধুমাত্র credential-free loopback HTTP URL নেয়; test server-ও explicit loopback-এ bind হয়।

বর্তমান restricted session-এ real isolated HTTP suite আবার চালিয়ে `Local HTTP probe blocked by execution permissions (EACCES/EPERM)` এসেছে। Source code বদলে OS/session security permission দেওয়া যায় না। Firewall, proxy, sandbox policy বা execution privileges পরিবর্তন করা হয়নি।

## ব্যবহারকারীর সাধারণ PowerShell-এ পরের পরীক্ষা

Workspace root থেকে:

```powershell
node .\migration-20261018-135349\projects\main\scripts\verify-recovery-http.mjs
```

Runner নিজে main project directory নির্ধারণ করে, workspace `outputs/recovery-http-check-<unique>/`-এ temporary data/TAP log/receipt রাখে। Existing output overwrite হয় না। Tests আলাদা account/data directory ও random temporary server ব্যবহার করে; live account data বা live server restart/deploy করে না। Script administrator rights চায় না এবং security settings পরিবর্তন করে না। এখানেও permission denied হলে error থাকবেই; তা গোপন করার fallback নেই।

শেষে তৈরি `receipt.json` পাঠাতে হবে। `exitCode:0` হলে তবেই ওই run-এ authenticated HTTP যাচাই সত্য। `authenticatedHttpVerified:false` হলে deployment-ready বলা যাবে না। প্রথম runner-এ Windows absolute ESM loader path-এর bug ধরা পড়েছিল; loader এখন `pathToFileURL` দিয়ে লোড হয়, এবং একই script-এ subsequent unit/worker tests বাস্তবে চলেছে।

## যাচাইয়ের ফল

- New probe৩ + snapshot prevalidation২: **৫/৫ PASS**, 1636.7244 ms; TypeScript PASS।
- Selected regional/supervisor/probe/prevalidation regression: **১৫/১৫ PASS**, 11287.8189 ms।
- পুরোনো hypothalamus fixture 1500 ms এক call-এ দিচ্ছিল, যা আগের controller contract `(0,100] ms` ভাঙে। একই 1500 ms এখন ১৫টি 100 ms frame-এ; clock 1501 ms হওয়ার বাড়তি assertion আছে। **১/১ PASS**, 37595.3758 ms suite; full elapsed trajectory কমানো হয়নি।
- Successful sleep-mode restoration-এর বাড়তি assertion-সহ focused snapshot suite পুনরায় **২/২ PASS**, 1596.2802 ms। এসব entry overlap করে; সব run-এর সংখ্যা যোগ করে unique test দাবি নয়।
- Fixed Windows runner-এর unit/worker/recovery **৬ PASS**, authenticated HTTP **১ FAIL** permission-denied, 14507.3293 ms। Receipt workspace `outputs/recovery-http-check-X9ZBIs/receipt.json`; HTTP verified false।
- Isolated client build PASS: workspace `outputs/recovery-prevalidation-build-20261023-a`; existing large chunk/browser-externalized fs/path/future config-loader warning আছে। Browser runtime smoke test হয়নি; live dist বদলায়নি।

এই turn-এ পূর্ণ brain restart recovery, সাধারণ ভাষা/শ্রবণবোধ বা live deployment সম্পন্ন হয়নি। Scholar Research নির্দেশনা অনুসারে code-tested behavior, environmental blocker ও unvalidated completeness claim আলাদা রাখা হয়েছে।
