# Axon ও dendrite-এর actual-owner recovery

পরবর্তী update: [Synaptic-owner recovery](synaptic-recovery-20261023.bn.md)-এ junction/edge-এর checkpoint যোগ হয়েছে। নিচের synapse-missing বক্তব্য এই পুরোনো propagation-only ধাপের সীমা; সব subsystem-এর একত্র recovery এখনও হয়নি।

তারিখ: ২০২৬-১০-২৩। এটি WB6-এর নির্বাচিত component implementation, whole-brain recovery নয়।

## সম্পন্ন component কাজ

1. `AxonSegment`: physical config-bound voltage ও actual IonGates parameter/m/h/n checkpoint। Derived current/report নয়, পরবর্তী step চালানোর actual dynamic owners নেওয়া হয়।
2. `AxonTract`: geometry/solver config, সব segment, clock, current-vs-soma boundary mode, pending input ও শেষ integrated soma-transfer charge। সব segment/config validate হওয়ার আগে কোনো owner import হয় না।
3. `DendriticArbor`: চার voltage, calcium, bAP intensity, pending তিন-slot buffer, spike flag ও clock। `dt=0`-তে আগে buffer shift হতো; এখন no-op। Non-finite/negative elapsed time বা non-finite input mutation-এর আগে reject হয়।
4. `NeuralCircuit`: connection endpoint/type/compartment ও arbor ID-bound `exportPropagationCheckpoint`/`importPropagationCheckpoint`। সব arbor ও axon validate করে তারপর commit; শেষ segment corrupt হলেও আগের owner বদলায় না। Whole-circuit continuation দাবি করা input reject হয়।

এগুলো আলাদা partial checkpoint API। আগের membrane checkpoint-এর schema পরিবর্তন হয়নি। Live account database-এ এই snapshot লেখা/মাইগ্রেশন করা হয়নি। Circuit propagation import ইচ্ছাকৃতভাবে membrane, synapse, circuit/controller clock বা body rewind করে না। তাই এটিকে একা restart token হিসেবে ব্যবহার করা যাবে না।

## যাচাই

নতুন `propagationRecovery.test.ts`-এ ৭টি test:

- Myelinated ও unmyelinated cable-এর JSON restore-এর পর প্রত্যেক tested subsequent segment voltage/gate ও transfer-charge একই।
- নতুন command না দিয়েও soma boundary ও integrated charge ফিরে আসে।
- Late gate corruption, incompatible geometry, conflicting boundary, ভুল topology reject এবং atomicity।
- Pending bAP/calcium-সহ dendrite-এর continuation মিলে যায়।
- Zero-time delay queue জমে থাকে; malformed checkpoint/input কোনো পরিবর্তন করে না।
- Circuit-এর selected owner import পুরো circuit restore বলে ভুল দাবি করে না।

এই run-এ নতুন ৭টিসহ selected propagation/cable/substrate/electrical/clock/regional suite **৬৭/৬৭ PASS**, fail/skip ০; ১৭৭০৬.৫৩৩ ms। TypeScript `tsc --noEmit` PASS। Receipt: `propagation-recovery-verification-20261023.json`। Full repository suite, production build ও server restart হয়নি।

“একই” মানে এই runtime-এ একই model/input/step schedule-এ tested numerical continuation। ভিন্ন CPU/runtime-এর bitwise portability বা biologically exact human continuation দাবি নয়।

## খোলা কাজ

- SynapticJunction-এর actual release/receptor/vesicle/plasticity owners, অন্যান্য regional owners, circuit/controller/body clocks, queues ও RNG-এর একত্র transactional snapshot এখনও নেই।
- Dendritic bAP buffer এখনও তিন **call**-এর engineering model; physical elapsed-time/anatomical delay calibration নয়। Zero-time correction এই partition/timing সীমা সমাধান করে না।
- Full-length audio worker-এর সব owner transfer/rollback এবং energy-loop validation বাকি।
- Wiring/calibration, সাধারণ ভাষাবোধ ও independent speech-to-meaning এখনও WB1–WB5-তে খোলা।
