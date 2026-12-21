# Document worker commit: validation ও detached candidate

পরবর্তী implemented scope: [shared-documents-preview-20261025.bn.md](shared-documents-preview-20261025.bn.md)—private text-document records এখন shared v2 generation-এ যায় এবং chat থেকে lexical retrieval হয়; biological topology/general document sharing/archive এখনও অসম্পূর্ণ। এই নোটের 39-test result historical; latest selected run 47/47।

তারিখ: ২০২৬-১০-২৫। Status: VERIFIED_BOUNDED; NOT DEPLOYED। এটি P05 worker-boundary hardening, shared document integration বা পূর্ণ brain recovery নয়।

## পরিবর্তন

- `validateDocumentCommit` worker result-এর version 2, document/fact shape ও count, 8-dimensional finite vectors, প্রয়োজনীয় cellular fields ও duplicate concept/synapse IDs পরীক্ষা করে। NaN/Infinity, unsupported version, malformed nested data বা অতিরিক্ত processing budget নীরবে clamp/truncate না করে প্রত্যাখ্যান করে। Engineering limits: 2048 documents, 2 million visited nodes, depth 40; biological constants নয়।
- Worker data এবং previous cortex/cognitive/document state-এর detached candidate ব্যবহার হয়। Caller-এর retained nested object পরে বদলালেও acknowledged memory বদলায় না। Rejected result নতুন person runtime তৈরি করে না; caller-কে বিদ্যমান authenticated owner দিতে হয়। এই method নিজে authentication দেয় না।
- একই actual biological brain object থাকে। নতুন brain বানিয়ে আংশিক state copy-কে exact continuation বলা হয়নি। Current document/cellular import metadata-only; code inspection ও tests-এ membrane/topology mutation প্রমাণিত হয়নি। প্রথম আশঙ্কা ছিল failed save-এ topology leak; সেটি confirmed bug হিসেবে রাখা হয়নি। Confirmed problem হলো unvalidated/aliased input boundary।
- Save ব্যর্থ হলে previous runtime ফিরে আসে; একাধিক document-এর partial acknowledgement হয় না। Existing atomic registry writer অপরিবর্তিত। এটি multi-file, hostile external writer, directory-fsync/power-loss বা unknown-ACK recovery সমাধান নয়।
- Completed document job এখন `commitScope: document-and-abstract-cellular-records-not-worker-biological-state` দেয়। Worker-এর `materializedAssemblies`/ATP report worker-local; তার cortical neurons/contact/membranes IPC result-এ নেই। `persisted: true` সেই biological worker state ফেরত আসার প্রমাণ নয়।

## পরীক্ষা

Final selected run: **39/39 PASS**, fail/skip 0, duration 38917.5003ms; new named controls 4। Files: documentCommitBoundary, documentJobs, documentTraceContinuity, sharedBrainPersistence, sharedBrainPreviewHttp, sharedBrainConversation, personMetabolicCheckpoint, snapshotRestoreAtomicity। documentJobs script-এর ভিতরের assertions একটি TAP file test হিসেবে গণনা হয়েছে। Earlier 217-test run-এর সঙ্গে overlap আছে; 39 যোগ করে নতুন মোট বলা হয়নি।

Controls: invalid version/nonfinite/duplicate/malformed vectors; unknown owner rejection; successful commit-এর পর caller mutation isolation; same actual brain and unchanged membrane checkpoint; actual registry path write failure ও multi-document rollback; new registry instance থেকে restored document/cellular data। Existing suites actual worker, bounded timeout, process crash, multipart resume, fresh-process audio continuation, two-account authenticated HTTP এবং joint save/rollback আবার চালিয়েছে।

প্রথম test run-এ validator ভুল করে legitimate `prototype` vector key আটকে দিয়েছিল; positive fixture এবং real worker test সেটি ধরেছে। Validator সংশোধনের পর উপরোক্ত final run সম্পূর্ণ পাস।

`tsc --noEmit`: exit 0। Isolated Vite build: exit 0, `outputs/document-boundary-check-20261025`, bundle `index-MaG9HT4b.js`। Existing native-config `__dirname`, node:fs/path browser externalization ও large-chunk warnings রয়ে গেছে। Live dist overwrite, deployment, restart, founder migration বা real memory merge হয়নি।

## এখনও required

1. Shared owner-এ document/artifact visibility policy, worker baseline concurrency checks, actual topology/propagation transfer এবং এক generation-এ commit/recovery। Preview document routes এখনও fail closed।
2. Archive JSONL/derived checkpoint/cognitive pipeline-এর coordinated transaction ও provenance-preserving replay। Legacy archive content স্বয়ংক্রিয়ভাবে shared নয়।
3. Founder circuit/controller/body clocks ও energy owners-এর joint recovery; verified crash-lock recovery, backup এবং recoverable production promotion।
4. General language/hearing, human wiring/calibration ও অন্য organ phases অপরিবর্তিত খোলা।

Founder/main primary; সাধারণ তথ্য shared, ব্যক্তিগত নাম/পছন্দ/context speaker-local—user-এর সিদ্ধান্ত বহাল।
