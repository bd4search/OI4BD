# Controller hot-path optimization — ২০২৬-১০-২৩

## পরিবর্তন

CPU profiling অনুসারে তিনটি calculation-preserving optimization:

- CellularSubstrate: single-ion current transport-এ আট concentration copy না করে পরিবর্তিত দুই concentration prevalidate করে commit; multi-ion atomic path ও public overrides বহাল। Zero-cost ATP ledger call বাদ যায়নি।
- IonGates: একই exponential formula module-level helper-এ, প্রতি step-এ closure allocation নয়।
- CellMembrane: native RK4-এর চার evaluation-এর মধ্যে ions/gates বদলায় না, তাই reversal sync একবার। Public derivative override থাকলে আগের চার call বহাল।

Timestep, সমীকরণ, biological update, operator ordering বা depletion validation শিথিল হয়নি।

## ফল

`hotPathParity.test.ts` ৭/৭ PASS: চার ion, signed/zero current, unequal volume, invalid/depleted transport atomicity, active/passive/area-density membrane-এর সম্পূর্ণ numerical checkpoint, override ও gate formula parity। Reference path পুরোনো generic transport/repeated-sync calculation চালায়। Exact deep equality, tolerance বাড়ানো হয়নি।

Combined selected recording/transport/membrane/calcium/energy/synapse/propagation/body/oscillator suite **৯৩/৯৩ PASS**, fail/skip ০; ৩৯০২৮.২৬৩১ ms। TypeScript `--noEmit` PASS। পুরো repository suite নয়।

অতিরিক্ত clock/routing/default-ear/elapsed-time suite **৩৩/৩৩ PASS**, fail/skip ০, 9228.1239 ms। দুই suite মিলে ১২৬ passing entry। Isolated client production build PASS: workspace `outputs/controller-performance-build-20261023-a`; existing large-chunk, browser-externalized fs/path ও future config-loader warnings বহাল। Browser runtime smoke test হয়নি; live dist বদলায়নি।

একই CPU-profiler command-এ ৩২টি ১ ms controller step: আগে 2879.8121 ms, পরে 1425.3336 ms; উভয় run-এ owned clocks aligned। Profiles: workspace `outputs/controller-performance-20261023/baseline.cpuprofile`, `optimized.cpuprofile`। একটি cold run করে, repeated statistical benchmark নয়।

আগের recording fixture (১৬০১৭ samples, ১৬ kHz, ১.০০১০৬২৫ seconds, একই disposable controller) নতুন test-এ **31339.1571 ms**, আগে **75271.8739 ms**। Harness/concurrent load আলাদা হতে পারে; guaranteed speedup নয়। এখনও প্রায় ৩১ seconds processing per second audio, real-time নয়। Parent responsiveness, abort/timeout ও unchanged live-state tests-ও PASS।

## বাকি সীমা

২০-second full-controller run বা user-এর ১১.৩৬-second voice এই optimized path-এ যাচাই হয়নি। Worker deadline ১৮০ seconds; দীর্ঘ recording timeout করতে পারে। নতুন full-controller path live account route-এ নয়। All-owner cold restart, সাধারণ ভাষাবোধ/reasoning, independent transcript/meaning ও human calibration এই optimization সমাধান করেনি। Live dist overwrite, server restart, account migration বা deployment হয়নি।

Scholar Research skill-এর evidence-versus-inference separation অনুযায়ী observed timing, engineering parity ও unvalidated biological claims আলাদা রাখা হয়েছে। Receipt: `controller-performance-verification-20261023.json`। পুরোনো recording receipt historical baseline হিসেবে অক্ষত।
