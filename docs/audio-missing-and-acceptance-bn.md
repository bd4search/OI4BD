# অডিও/brain-এর খোলা কাজ ও গ্রহণযোগ্যতার পরীক্ষা

এটি বর্তমানে যাচাই করা পরিচিত ঘাটতির engineering তালিকা; মানব মস্তিষ্কের প্রতিটি অজানা mechanism-এর সম্পূর্ণ catalog বা শূন্য bug-এর নিশ্চয়তা নয়। আগের `outputs/human-brain-gap-audit-20261021.md` ও 53-row tracker বহাল।

| ক্ষেত্র | এখনও যা অসম্পূর্ণ | যাচাই ছাড়া complete নয় |
|---|---|---|
| কান | বাহ্যিক/মধ্যকর্ণের বিস্তারিত mechanics, calibrated traveling wave, OHC feedback | measured transfer/level/frequency response |
| Hair cell/nerve | reduced pool/LIF spike encoder ও relay cut-test আছে; stereocilia/MET/ionic transduction ও detailed synapses নেই | measured nerve responses, stochastic dynamics, calibration ও ablation |
| Range/calibration | normalized 16 kHz mono, 80–6000 Hz proxy channels; dB SPL calibration নেই | calibrated input/output, ঘোষিত bandwidth |
| সময় | nerve audio-time-এ tick করে; target cortical cells এখনও প্রতি audio block .2 ms; full circuit clock নয় | aligned clocks বা declared multirate fidelity experiment |
| Neural routing | দুই generic sensory membrane, full brainstem/thalamic/cortical network নয় | relay/circuit ablations, correct delays ও own state recovery |
| স্থানিক শ্রবণ | stereo/binaural phase/time cues ও localization নেই | independent left/right source tests |
| Acoustic robustness | overlapping speakers, noise/reverb, silence ও music/speech mixtures | source-disjoint, noise-stratified tests ও abstention |
| Voice ধরন | female/male/child classifier নেই; pitch threshold দিয়ে identity/age বানানো নয় | consented labeled examples, held-out coverage/error ও calibrated abstention |
| Speech representation | isolated own linear CTC baseline আছে; phonetic/general decoder অসম্পূর্ণ | paired audio/transcript corpus, train/dev/test source separation |
| Transcript | ASR নেই; এখন text reply acoustic status-এর template | held-out transcription, character/word error, silence hallucination tests |
| ভাষা/অর্থ | generic multilingual meaning, arbitrary context, reasoning incomplete | previously unseen utterance ও multi-turn reasoning/attribution tests |
| Learning | summary counter/reference enrollment শব্দ/অর্থ শেখা নয় | supervised weight change, loss/retention ও held-out improvement |
| ভুল সংশোধন | uncertainty, speaker attribution ও correction সম্পূর্ণ general নয় | conflicting/incorrect/noisy transcripts preserve source lineage |
| সম্পূর্ণ স্মৃতি | ear/selected membranes/কিছু memory persist; সব owners/clocks/queues নয় | complete owner inventory ও fresh-process exact continuation |
| Biology | full blood/body/glia/axon/synaptic coupling নেই; proxy stages আছে | conservation/units/timing ও measured causal tests |
| Eye/voice output | eye deferred; isolated reduced oscillator/tube→ear→motor feedback loop আছে, meaningful speech নেই | sensory/articulation calibration, learned target ও intelligibility acceptance |
| UI/transport | 8 MiB MP3/WAV ও first 20 s, page-local chat/log, account/permission সীমা | streaming/chunking, cancellation/retry, privacy/retention tests |
| General capability | general recognition, human/superhuman equivalence প্রতিষ্ঠিত নয় | predefined independent external evaluation; module-name/test-count যথেষ্ট নয় |

## নির্বাচিত speech-training পথ

ব্যবহারকারী 2026-10-21-এ নিজেদের speech model শেখানোর পথ বেছেছেন এবং একটি WAV-এর জন্য বাংলা transcript দিয়েছেন। এটি user-supplied, independently decoded/verified নয়। বাইরের pretrained weights/cloud API যোগ করা হয়নি। Female description user label, inferred classifier result নয়। নতুন isolated CTC/vocal গবেষণা ও বাস্তব ব্যর্থতা-সহ মাপ: `docs/speech-vocal-research-bn.md`। Training loss কমলেও CER প্রায় 85.11%; general ASR ও vocal speech এখনও অসম্পূর্ণ।

পরবর্তী ক্রম: (1) consented paired corpus/owner/retention ও fixed holdout, (2) নিজেদের acoustic sequence model-এর reproducible training ও loss/retention checks, (3) measured transcript → source-tagged language interpretation → learning/action policy, (4) end-to-end held-out response tests। Corpus বা training ছাড়াই UI-এর নতুন auto-upload-কে এই চার ধাপের completion বলা যাবে না। ছোট corpus থেকে সব ভাষা/কণ্ঠ বোঝার নিশ্চয়তা নেই।

## বর্তমান UI কাজ

পরবর্তী nerve/feedback/input-failure milestone: `docs/organic-audio-loop-audit-bn.md`। সীমিত nerve spike encoding ও causal vocal feedback যোগ হলেও কোনো full human-equivalence row বন্ধ হয়নি।

Normal chat-এ upload নির্বাচন করলেই analysis-only request শুরু হয়। কোনো label enrollment header নেই। সংক্ষিপ্ত ও সৎ reply chat-এ; debug, numeric ear/cell report, reference enrollment, weights supervision ও replay DevConsole-এ। ভুল/অজানা recognition-কে নিজে সঠিক ধরে train করা বন্ধই আছে। DevConsole share report-এ সর্বশেষ 10 bounded audio diagnostics; raw recording, filenames, hash, acoustic vectors, transcript/identity বাদ। Page reload/clear-এ log history যায়। Audio snapshot/observation memory আছে; এটি speech model নয়।
