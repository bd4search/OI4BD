# Upload → জৈব-অনুপ্রাণিত শ্রবণ → vocal feedback: পুনঃবিশ্লেষণ

**2026-10-22 update:** নিচের nerve-loop milestone ঐতিহাসিক। নতুন production audio path-এ নির্বাচিত A1/A2 পূর্ণ audio interval integrate করে এবং delayed routing/confirmed transcript learning bridge আছে; sync/vocal research এখনও compressed হতে পারে। বর্তমান সীমা ও আসল WAV-এর ব্যর্থ recognition ফল: [timed-audio-language-bn.md](timed-audio-language-bn.md)। Whole-brain timing/স্বয়ংক্রিয় ভাষাবোধ এখনও পূর্ণ নয়।

Upload কেবল digital sensory input। নাম-দেওয়া class বা মসৃণ activation সংখ্যাকে পূর্ণ অঙ্গ বলা যাবে না। এই review-তে audio intake, OrganicEar, auditory relay, membrane coupling, speech-motor ও vocal source/tube-এর সরাসরি wiring দেখা হয়েছে; সব শতাধিক module বা মানব biology-এর সব অজানা প্রক্রিয়ার পূর্ণ audit নয়। পুরোনো 45-gap এবং 53-row তালিকা বহাল।

## এই ধাপে যা বদলেছে

1. Upload failure আর শুধু `unknown` নয়: validation, file-read, decode, transport, HTTP, response, persistence/cancellation-এর fixed code DevConsole report-এ। Raw error message/URL/filename/transcript/credential export নয়। `audio-start` আছে, ফলে request শুরুও আলাদা দেখা যাবে।
2. Browser WAV decoder ব্যর্থ হলে নিজস্ব PCM16 RIFF parser + 64-tap windowed-sinc resampler fallback। 1–8 channel, 8–96 kHz integer PCM16, 8 MiB encoded limit, 1–600 s source এবং প্রথম সর্বোচ্চ 20 s বিশ্লেষণ; অন্য WAV encoding/MP3-এর নিজস্ব decoder নয়। MP3 এখনও browser codec-নির্ভর। Header byte-rate অসংগত হলে validated block alignment/sample layout থেকে সময় মেপে static warning রাখা হয়; original file বদলায় না। এটি digital input adapter, biological ear নয়।
3. পুরোনো compressed hair-cell drive-এর পরে নতুন 16-fiber resource-pool + deterministic leaky-integrate-and-fire nerve encoder। Resource depletion/replenishment, threshold/reset ও 16-sample refractory আছে। Nerve sample clock 16 kHz; `.0625 ms` প্রতি tick। Actual spike counts এখন relay ও দুই owned sensory membrane-এর current-এ প্রভাব ফেলে। Nerve-to-relay cut-এ এই current বন্ধ হয়। আগের song/voice classifier এখনও আলাদা; অর্থ বোঝার সিদ্ধান্ত nerve দিয়ে চালিত নয়।
4. `VocalFeedbackLoop` isolated causal experiment: explicit pressure/tension/area command → reduced two-mass source/tube → own resampling + declared gain → ear → nerve/relay/membranes → motor feedback correction → পরের pressure। Feedback বন্ধ করলে পরের command বদলায়; প্রথমে তৈরি শব্দ retroactively বদলায় না। এটি learned sentence planning, speech recognition বা ভাষা বোঝা নয়।
5. Legacy ear checkpoint-এ nerve না থাকলে পুরোনো ear sample boundary থেকে নতুন nerve-এর clock শুরু হয়—পুরোনো spike history বানানো হয় না। Corrupt nerve/clock reject হয় staged commit-এর আগে। Loop checkpoint-এ selected ear/nerve/motor/vocal/membrane owners একসঙ্গে validate হয়। পুরো brain-state recovery নয়।

## Mechanism ও প্রমাণের সীমা

| স্তর | এখন কী আছে | এখনও খোলা |
|---|---|---|
| শব্দ ঢোকা | uploaded waveform → bounded PCM | streaming/microphone, সব format ও calibration |
| বাহ্যিক/মধ্যকর্ণ | DC rejection ও damped filter | eardrum/ossicle mechanics ও measured acoustic transfer |
| Cochlea/OHC | 16 resonator channels + compression/adaptation | calibrated traveling wave, active OHC mechanics, level tuning |
| IHC/MET | compressed relative drive | stereocilia, MET/Ca chemistry ও real receptor physiology |
| Synapse/nerve | relative pool + actual deterministic spike encoder | stochastic vesicle release, spontaneous fibers, conduction/fiber diversity, measured human validation |
| Brainstem/thalamus | reduced population relay affected by spikes | explicit CN/SOC/IC/MGB circuits, true axonal delays ও synaptic networks |
| Cortex | owned A1/A2 membrane current | full cortical representation; nerve clock audio-time হলেও cortical clock এখনও compressed |
| শব্দ → অর্থ | ছোট separate acoustic/reference ও language experiments | phoneme/word recognition, source-disjoint validation, grounded meaning ও autonomous learning |
| Vocal source | reduced coupled oscillator | calibrated lung flow/pressure, tissue/contact mechanics, Bernoulli coupling |
| Vocal articulation | tube area waveguide | tongue/lip/velum/nasal/consonant control, phoneme timing ও intelligibility |
| Feedback | sound-derived motor correction changes next pressure | learned auditory target, cerebellar/somatosensory learning, full self-correcting speech |
| সঞ্চয় | selected owner recovery | all cells/regions/axon/synapse/body clocks/queues-এর পূর্ণ continuation |

Pool state 0–1 relative resource; এটি vesicle count বা ATP ledger নয়। LIF voltage/rest/reset/threshold ও gain parameters engineering fixtures, human measurement fit নয়। No-spontaneous firing ও deterministic encoding মানুষের পূর্ণ auditory nerve নয়। .2 ms cortical step প্রতি সর্বোচ্চ 32 ms audio block এখনও আগের মতো; nerve-time alignment-কে পুরো-brain time alignment বলা যাবে না।

Vocal loop-এ 1 s control update, engineering microphone gain 32, এবং probe-supplied articulatory command আছে। কোনো speech transcript বা biological speaker identity সেখান থেকে উদ্ধার হয় না। Generated waveform local experiment-এ ফেরত আসে; live chat voice playback/meaningful speech হিসেবে চালু নয়।

## মূল গবেষণা বনাম নিজেদের approximation

Zilany, Bruce, Nelson & Carney (2009), *A phenomenological model of the synapse between the inner hair cell and auditory nerve: long-term adaptation with power-law dynamics*, JASA 126(5), 2390–2412, DOI [10.1121/1.3238250](https://pubmed.ncbi.nlm.nih.gov/19894822/)। এটি computational model paper; adaptation ও nerve-output stages আলাদা মডেল করার প্রাসঙ্গিক উৎস। Abstract/index record যাচাই হয়েছে; full text retrieval বাধাগ্রস্ত। আমাদের one-pool deterministic LIF **তাদের power-law/stochastic model-এর reproduction নয়**, তাদের validation ফল নিজেদের জন্য ব্যবহার করা হয়নি।

কণ্ঠের source/tube গবেষণা mapping ও own CTC baseline-এর প্রকৃত ভুলের হিসাব আগের `speech-vocal-research-bn.md`-তে। নতুন কোনো external ASR/TTS service বা pretrained model যোগ হয়নি। Existing runtime/browser/dependencies এখনও ব্যবহার হয়; সম্পূর্ণ software stack third-party-free নয়।

## ব্যবহারকারীর WAV-এর বর্তমান পরীক্ষা

Original 11.36 s mono 24 kHz PCM16 WAV, unchanged। Node-এ browser codec ছাড়া own fallback সফল, inconsistent byte-rate warning আছে। 355 audio blocks → nerve-এ 11360 ms, কিন্তু target cortical membrane-এ মাত্র 71 ms simulation। এই recording-এ 34196 reduced-model spikes; এটি তথ্য/শব্দ/বাক্য বোঝার সংখ্যা নয়। Ear/nerve ও selected membranes JSON-restored instance-এ একই পরবর্তী report দেয়। Source user-supplied; independent transcript এখানে তৈরি হয়নি।

Controlled self-feedback probe-এ দ্বিতীয় cycle-এর pressure feedback-connected প্রায় .98722, cut প্রায় .91547; এটি automatic control-এর causal effect, learned speech বা biological accuracy নয়। Private probe: workspace-root `.local-runtime/nerve-vocal-probe-20261021-v1/`। Personal production memories খোলা/শেখানো হয়নি।

## এখন live পরীক্ষায় কী দেখতে হবে

নতুন bundle নিয়ে WAV upload; normal chat-এ সংক্ষিপ্ত সৎ উত্তর, সব numeric report DevConsole-এ। Success হলে `audio-result`, `ear.nerve.available:true`, spike count ও nerve simulation time পাওয়া যাবে। Failure হলে `audioFailure.stage`, `code`, `httpStatus` পাঠাতে হবে। শুধু `learning:completed` বা সুন্দর reply দিয়ে understanding প্রতিষ্ঠিত নয়। Mobile/browser interaction এই unit/HTTP test-এর বিকল্প নয়।

সব ঘাটতি পূরণ হয়েছে বলা হচ্ছে না। পরবর্তী মৌলিক কাজ detailed cochlear/IHC mechanisms, real timing/routing, learned sound–meaning representation এবং intelligible articulatory speech; শুধু upload UI ঠিক করলে এগুলো আসে না।
