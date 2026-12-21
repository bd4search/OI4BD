# বাকি কাজ: তিনটি implementation ধারা

2026-10-20। মূল তালিকা: [53-row implementation tracker](organic-brain-implementation.md)। এগুলো তিনটি ছোট patch নয়; প্রতিটি ধারায় একাধিক tested increment লাগবে। মানুষের সমতুল্য বা superhuman হওয়ার guarantee নয়। চোখ/দৃষ্টি (23–29) আগের নির্দেশ অনুযায়ী পরে।

সর্বশেষ অবস্থা: membrane/astrocyte checkpoint এবং truthful chat ATP badge deployed; registry v7, bundle `index-DOqW0j-P.js`, 112/112 tests PASS। নিচের v6/leaf-only বিবরণ ঐতিহাসিক increment। বর্তমান owner coverage ও খোলা ঘাটতি মূল tracker-এর “membrane/astrocyte recovery milestone”-এ। Whole-brain timing, axon/arbor/synapse/other-glia/body recovery এবং biology/ability acceptance এখনও অসম্পূর্ণ।

## ১. অবস্থা, সংরক্ষণ ও সত্যনিষ্ঠ পর্যবেক্ষণ

Audit rows 49–52 এবং প্রতিটি subsystem-এর runtime ownership।

- প্রতিটি mutable owner-এর checkpoint schema, configuration, validation এবং restore API শনাক্ত/যোগ করা; শুধু displayed snapshot ফেরানো যথেষ্ট নয়।
- Substrate ATP/ions, channel gates, calcium/store, mitochondrial fuel/counters, glia, synapse weights/release, region clocks ও pending signals একসঙ্গে compatible checkpoint-এ আনতে হবে।
- Person registry-তে staged restore ও atomic save; পুরোনো memory/document state অক্ষত; অসমর্থিত schema-তে fail closed।
- Browser demo, rule/template display ও measured person state আলাদা থাকবে।
- Resource limits, bounded queues, explicit pause এবং crash recovery যাচাই।

Acceptance: uninterrupted বনাম fresh-process resume একই input-এ একই supported state/output; corrupt/truncated/config-mismatch checkpoint-এ কোনো partial mutation নয়; cross-person isolation; পুরোনো archive/source IDs অক্ষত।

বর্তমান increment: `CellularRespiration.exportCheckpoint/importCheckpoint` দিয়ে fuel pools ও cumulative oxygen/carbon/ATP accounting restore; schema/config/capacity/conservation validation। JSON roundtrip-এর পর 100 successive step-এর exact matching test। এটি leaf-owner implementation, person registry বা mitochondria/substrate restore-এ এখনও wired নয়। পুরো runtime recovery **অসম্পূর্ণ**।

পরবর্তী increment (2026-10-20): উপরের leaf-only সীমা এখন আংশিক অতিক্রম হয়েছে। Mitochondria → authoritative substrate ATP ledger → cortical neuron map → person registry v6 wiring deployed। পুরোনো v1–v5 পড়া যায়; পরবর্তী save v6 লেখে। Fuel/counters/config validation, repeated restore-এ ATP double-credit না হওয়া, circuit-এর সব neuron আগে validate এবং তারপর commit, independent process restart ও person isolation tested। এটি **কেবল cortical neuron energy/fuel**; ion/gate state, glia, synapse, circuit/brain clock/body state ফেরানোর দাবি নয়। পুরোনো v5-তে fuel state ছিল না—migration-এ তা নতুন initial state, historical recovery নয়।

Production-এ graceful save/load roundtrip-এর পরে v6, 1 person/6 neuron metabolic records পাওয়া গেছে; পুরোনো person fields (memory/document/cellular/cognitive) backup-এর সঙ্গে deep-equal। Backup: workspace `.local-runtime/backups/pre-person-metabolic-20261020-174605/` (registry+document jobs only; SQLite/assets আলাদাভাবে copy হয়নি, original অক্ষত)। RunId `610f5d2a-e671-4c37-8d88-469c2b7abffb`, startup `2026-10-20T11:46:42.716Z`। এই roundtrip-এ user chat inject করা হয়নি; nonzero metabolism restart ও continuation isolated fresh-process test-এ যাচাই হয়েছে।

## ২. কোষ → সার্কিট → শরীরের causal integration

Audit rows 1–22 এবং 30–41। আগের সংশোধিত mechanisms রেখে অবশিষ্ট প্রতিটি row-এর units, conservation, feedback এবং timing যাচাই করতে হবে।

- Ion/calcium/pump, dendrite/axon, vesicle/receptor/plasticity, subtype/glia এবং molecular dynamics।
- Vascular/RBC/gas/fuel transport, ATP chemistry এবং heart/lung/organ/hormone/BBB/CSF coupling।
- Regional signal delay queues, afferent gating, action selection/adaptation, sleep/clock ও constrained remodelling।
- Vision বাদে অন্য sensory/motor input-এর বাস্তব বা explicitly configured source; constant demo input-কে perception বলা যাবে না।

Acceptance: causal interventions, no-input/blocked-path negative controls, amount/energy balances, numerical convergence, timing tests এবং reference-calibrated parameters যেখানে পাওয়া যায়। Software test pass-কে সম্পূর্ণ মানব physiology বলা যাবে না।

## ৩. স্মৃতি, শেখা, ভাষা ও বিচারক্ষমতার পরীক্ষা

Audit rows 42–48, document learning এবং row 53-এর evidence boundary।

- Hippocampal capacity/interference; working/episodic memory, correction lineage ও durable replay।
- Document worker trace ও live parent concurrency; resume/deduplication; বৃহৎ document-এর coverage/error reporting।
- বাংলা/ইংরেজি/আরবি comprehension, unseen question, composition/generalization; exact key recall থেকে আলাদা score।
- Reasoning/planning-এর held-out tasks, uncertainty ও permission-bounded action; self/social state-এর causal checks।

Acceptance: predeclared test sets, unseen cases, baseline comparison, correctness/error/latency/resource reports; mobile manual report এবং restart tests। কোনো subsystem-এর test title বা chat success দিয়ে human equivalence বন্ধ করা যাবে না।

## কাজ বন্ধ/সম্পূর্ণ বলার নিয়ম

প্রতিটি increment-এ source changes → isolated tests → regressions/typecheck → প্রয়োজনমতো build → state-preserving deployment → user live test। Result আলাদা থাকবে: implemented, tested, deployed, phone-verified। সব 53 row-এর open acceptance items শেষ না হলে পুরো project complete নয়। Row 53 experimental evidence ছাড়া অপ্রতিষ্ঠিতই থাকবে।

## এই increment-এর যাচাই

- 5 নতুন checkpoint test + 16 metabolic regression + 6 existing persistence test = 27/27 PASS।
- `npm run lint` (`tsc --noEmit`) PASS। Build/deploy এই increment-এ চালানো হয়নি।
- Production server restart/deployment হয়নি; live person memory/schema বদলায়নি।
- Full circuit/person checkpoint wiring, crash-process roundtrip এবং phone runtime-continuity test পরের increment-এ বাকি।

পরবর্তী increment verification: 25 metabolic/checkpoint + 27 cognitive/persistence/supervisor/energy/privacy/HTTP regression = **52/52 PASS**; registry fail-closed verification GREEN; type-check PASS। Backend source runtime-এ deployed; frontend বদলায়নি, নতুন frontend build চালানো হয়নি। Phone-এর নতুন live test বাকি। Full physiological circuit/person checkpoint এবং crash continuity এখনও open।
