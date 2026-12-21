# কানের waveform → মূল sensory কোষ: সীমিত বাস্তবায়ন

## কী যুক্ত হয়েছে

`POST /api/brain/audio` → ব্যক্তিগত cognitive owner → `OrganicEar` → সেই ব্যক্তির `OrganicBrain.getNeocortex()`-এর বিদ্যমান `Sensory_A1` / `Sensory_A2` membrane owner। এগুলো নতুন আলাদা demo কোষ নয়। অন্য ব্যক্তির কোষে কাজ হয় না।

Normalized 16 kHz mono PCM থেকে DC rejection, damped low-pass middle-ear approximation, 80–6000 Hz-এর 16 logarithmic channel-এ দুই-stage complex resonator, envelope compression ও slow hair-cell adaptation হয়। এরপর আগের reduced auditory population relay, তারপর দুই কোষে band-weighted current। এটি experimental DSP/biophysical proxy; calibrated human anatomy, cochlear mechanics বা পূর্ণ mechanotransduction নয়। Physical sound pressure/dB SPL মাপা হয়নি।

আগের legacy feature/reference classifier অপরিবর্তিত। তার `song`/`voice` সিদ্ধান্ত এই নতুন কান বা কোষ থেকে তৈরি নয়। `semanticDecisionDrivenByEar:false`, `meaningUnderstood:false`। নতুন connection মানে ভাষার অর্থ শেখা হয়েছে নয়। API-র `auditory` এখন নতুন ear-owned relay থেকে; legacy audio checkpoint সামঞ্জস্যের জন্য আগের ব্যক্তিগত reference/features owner অক্ষত থাকে।

## সময় ও শক্তি

প্রতি সর্বোচ্চ 512-sample audio block-এ ear filter প্রকৃত sample অনুযায়ী চলে। কিন্তু দুই membrane-এ শুধু দশটি .02 ms substep (মোট .2 ms) চলে। 20 s অডিওতে 625 block → 125 ms cellular simulation। `realTimeEquivalent:false`। Audio/cell clock জোর করে সমান দেখানো হয়নি। Full cortical circuit/axon/synapse/body clock চালানো হয় না; complete causality/realtime human hearing দাবি নেই।

কোষের authoritative membrane/ion/pump/ATP owner-এই কাজ হয়, baseline dynamics-সহ ATP খরচ হয়। নতুন ear filter computation-এর জন্য biological ATP budget নেই; file amplitude থেকে physical energy calibration নেই; full oxygen/blood/body pathway বন্ধ হয়নি কিন্তু এই request-এ তা advance করা হয়নি। `beforeAtp/afterAtp` মডেলের unit, মানব দেহের পরিমাপ নয়।

## সংরক্ষণ ও ব্যর্থতা

Ear filter delays, adaptation, sample counter ও relay ব্যক্তিগত `phase1.organicEar`-এ optional checkpoint। পুরোনো state-এ field না থাকলে ear uninitialized থাকে। Target membrane checkpoints আগের registry v7-এর `membranes` owner-এ থাকে। Voice/song reference বদলায় না, raw audio রাখা হয় না।

Filter এবং target cells detached staging-এ চলে; সব validate হলে commit হয়। Cognitive processing failure-এ ear/reference/selected membranes rollback। API save failure-এ আগের cognitive ও membrane checkpoint restore। Full brain state recovery দাবি নেই। UI বন্ধ/timeout মানেই server request commit হয়নি—এমন দাবি করা যাবে না; পরে persistence check লাগতে পারে।

## পরীক্ষা ও সীমা

Frequency পরিবর্তনে ভিন্ন channel peak, connected বনাম zero-current disconnected control-এ actual sensory membrane পার্থক্য, silence, per-person isolation, exact JSON restoration/continuation, invalid/late validation failure-এ no mutation, এবং 20 s upper-bound processing পরীক্ষা রয়েছে। HTTP authentication/persisted ear sample counter ও fresh-process person ear checkpoint পরীক্ষাও আছে। এটি synthetic waveform/software evidence, physical calibrated ear বা unseen speech understanding benchmark নয়।

অবশিষ্ট: external/middle-ear detailed mechanics, calibrated basilar traveling waves/OHC feedback, detailed stereocilia/MET/electrochemistry, hair-cell synapses ও auditory-nerve spikes, bilateral timing/spatial hearing, efferent feedback/reflexes, full brainstem/thalamic neuronal circuits, real-time full-network coupling, phoneme/word learning/transcription/meaning ও broad song comprehension। 16 kHz mono input-এ পুরো human hearing bandwidth বা stereo যাচাই করা যায় না। এই সীমাগুলো খোলা রাখা হয়েছে; সব ear/brain gap বন্ধ ঘোষণা নয়।

## ফোনে পরীক্ষা

আগের URL reload করে 📎-এ MP3/WAV দিন, `শুধু পরীক্ষা`। ফলের নিচে কানের পথ সক্রিয় লেখা এবং JSON-এ `earBrainConnection` খুঁজবেন। কোষের before/after/peak, channel drive, timing ও connection flag একসঙ্গে রিপোর্টে থাকবে। ফল দেখার পরে গান/voice ও নতুন/পুরোনো পরিচয় দিয়ে একত্রিত রিপোর্ট পাঠান। এই প্রথম নতুন সংযোগের Android live test এখনও বাকি।
