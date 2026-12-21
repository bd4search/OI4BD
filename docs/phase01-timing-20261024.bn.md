# Phase 01 — Physical elapsed-time consistency

তারিখ: ২০২৬-১০-২৪। Status: VERIFIED_BOUNDED — নির্ধারিত P01a–P01d scope বাস্তবায়িত ও পরীক্ষিত; full-human timing/calibration নয়।

## Scope / acceptance contract

এটি audit-এ নির্দিষ্ট চার work package: P01a cognitive elapsed time, P01b selected zero-time owners, P01c visual-feature timestep dependence, P01d clock-report coverage। সমস্ত মানব physiology অথবা প্রতিটি regional/molecular solver-এর global convergence এই phase-এর acceptance নয়। Known remaining routing/delay/call-indexed learning P02/P07-এ থাকবে; hidden failure বাদ দিয়ে pass নয়।

## Implemented changes

1. CognitiveMemory, LearningConsolidation, MetacognitiveReasoning ও WholeBrainIntegration-এর minimum0.1ms clamp বাদ। `validateElapsedMs` requested interval-ই ফেরায়; negative/nonfinite/overflow mutation-এর আগে reject; zero-time detached snapshot ফেরায়।
2. Nested WorkingMemoryDynamics, UncertaintyConfidence, SelfEvaluationLearning, ContinualLearning, CognitiveFlexibility এবং ActiveLearningSelection-এ একই correction। Constructor-এর `step(0)` uncertainty/self-evaluation clock আর0.1ms এগোয় না।
3. VestibularProcessing, GliaImmuneMyelinPlasticity, HypothalamicPituitaryIntegration ও SpeechMotorControl-এর minimum-step বাদ; zero-time no-op ও invalid-time rejection। Glial smoother-এর ভেতরের দ্বিতীয় minimum-step clamp-ও সরানো হয়েছে। Scalar Cochlea-এর zero-time frequency-output mutation এবং clock overflow guard সংশোধিত।
4. VisualSensoryProcessing-এর Euler `min(1,dt/20)` response বদলে exact constant-target response `alpha = -expm1(-dt/20)`। Equation: `x_next = target + (x_old-target)*exp(-dt/tau)`; tau20ms অপরিবর্তিত engineering assumption, measured human parameter নয়। Piecewise stimulus-এর প্রতিটি interval-এ target held constant। Controller feedback target প্রতি step-এ বদলালে পুরো nonlinear brain-এর exact partition equality দাবি নয়।
5. Owned-clock report-এ cognition memory/confidence/self-evaluation/learning/reasoning/integration, retina, cochlea, regional connectome, hippocampus ও তিন oscillator-এর actual readout যোগ। Getter clock বানিয়ে বা অন্য owner catch-up করিয়ে drift ঢাকে না। Included IDs এবং unverified groups explicit। `aligned` মানে reported clocks aligned; `allOwnersAudited:false` ও `humanTimingValidated:false` অক্ষুণ্ণ।
6. Expanded diagnostics selected-body checkpoint-এর contract বদলায় না: body recovery anchor এখনও controller/circuit/membrane যাচাই করে; unrelated cognition restore করছে বলে দাবি নয়।

## Tests / methodology

`src/biophysics/tests/phase01ElapsedTime.test.ts`:

- ১৬ owner-এর warm state-এ zero-time no-op, invalid time rejection ও small-positive interval distinction:৩২ test।
- Cognitive constructor/nested clock0→0.1ms; constant-target analytical oracle; visual constant/piecewise subdivision ও independent V1 oracle; expanded clock coverage/real drift/read-only report/selected recovery; overflow-before-mutation:৫ test।
- মোট নতুন৩৭ test। Initial test harness-এর ভুল getter fixture সংশোধিত; ব্যর্থ run-কে pass বলা হয়নি।
- Analytical tolerances1e-13…1e-12 normalized output; clock checks1e-9 বা tighter যেখানে প্রযোজ্য। এগুলো numerical tolerances, human-data error bounds নয়।

## Compatibility / exclusions

- Account data, existing learned memory, service startup, deployment বা account migration করা হয়নি। Old checkpoints স্বয়ংক্রিয় rewind/relabel নয়। Replay journal actual source fingerprint-এ bound হওয়ায় পুরোনো source-এর journal নতুন source-এ incompatible হতে পারে—নীরবে compatibility ঘোষণা নয়।
- Visual response intentional numerical change; former20ms one-step target saturation preserved নয়। Recalibration/meaning validation আলাদা phase।
- Glial/pituitary/speech-motor owner-এ independent accumulated clock readout নেই; zero/invalid-time এবং selected analytical response verified হলেও পুরো history-clock audit নয়। Axon/synapse/dendrite queues, unlisted regional/molecular owners এবং external ear/vocal time report coverage-তে explicitly unverified।
- Regional delay metadata, bAP call-indexed delay, topology/reset semantics এবং পুরো audio-brain-body scheduler P02/পরবর্তী phase-এ খোলা। এই change দিয়ে সেগুলো complete বলা যাবে না।

## Verification results

Focused new suite37/37 PASS। Final combined১৬file suite১৪৫/১৪৫ PASS, failure০, skip০, duration131306.8994ms। TypeScript `tsc --noEmit` exit0। Isolated Vite client build exit0: `outputs/phase01-client-check-3c5ef6ab`; production dist প্রতিস্থাপিত হয়নি। Build-এ future config-loader/__dirname, browser-externalized node:fs/node:path এবং large chunk warning ছিল; সেগুলোকে solved বলা হয়নি।

Fresh observation: দশটি0.01ms frame শেষে controller এবং cognitive/confidence0.09999999999999999ms; expanded report২৫ actual readout দেখায়। Same20ms visual input-এ coarse0.3742680475397419, fine0.37426804753974197, difference5.551115123125783e-17। এটি constant-target numerical result; human visual validation নয়।

Source SHA256, exact test command ও structured result: workspace `research/human-organ-blueprint-20261022/phase01-timing-verification-20261024.json`। পরবর্তী package P02: actual regional/bAP delay, topology/contact, sensory routing ও reset contract। Live deployment করা হয়নি।
