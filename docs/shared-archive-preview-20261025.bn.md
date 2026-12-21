# Shared explicit archive: নতুন স্মৃতি, provenance ও joint recovery

Latest follow-up: [shared-recovery-retry-20261025.bn.md](shared-recovery-retry-20261025.bn.md)—explicit offline crash-lock recovery, volatile account/brain-bound archive retry UI/helper, 96 selected tests PASS। নিচের client uncertain-ACK/crash-lock blanket open statements historical; generic requests, interrupted recovery gate, legacy migration ও full brain/body recovery এখনও open।

তারিখ: ২০২৬-১০-২৫। Status: VERIFIED_BOUNDED_PREVIEW; NOT DEPLOYED। এটি নতুন explicit archive commands-এর shared-owner integration; পুরোনো সব archive import, autonomous cognitive pipeline বা পূর্ণ brain recovery নয়।

## কার্যকর আচরণ

- Chat: `মনে রাখো: নমুনা = শাপলা` / `remember: marker = amber` ব্যক্তিগত explicit claim রাখে। `মনে করো: নমুনা` / `recall: marker` নিজের এবং explicitly published general claims খোঁজে। Source episode ID ও user-asserted/not-independently-verified সীমা জানায়।
- নতুন `SharedExplicitArchive` append-only attributed events, lineage/revision, correction, withdrawal, conflict ও idempotency ধরে। Snapshot এক generation-এ archive events + language/speaker state + document ledger + selected cortical membrane/astrocyte owners রাখে। আলাদা legacy JSONL এবং snapshot-এ dual write করে atomic হওয়ার দাবি নেই।
- Source brainId এবং authenticated actor থেকে speakerId server/service নির্মাণ করে; message/body-এর forged owner/source ব্যবহার হয় না। Account-ভিত্তিক operation UUID ও episode/root ID আলাদা; revision-এ অন্য owner বা visibility বদলানো যায় না।
- Same idempotency UUID + same command একই receipt ফেরায়; evidence বা language revision বাড়ায় না। Same UUID + different payload reject। Correction latest owned episode চায়; stale বা অন্য speaker-এর target reject। Withdrawal tombstone সক্রিয় claim সরায়; ইতিহাস মুছে ফেলার দাবি নয়।
- আলাদা roots-এ বিপরীত values থাকলে conflict/abstention; সংখ্যাগরিষ্ঠ claim-কে সত্য বলা হয় না। Evidence সর্বোচ্চ ৮টি ফেরে, পূর্ণ count ও truncation flag থাকে। Corpus limit 4096 events/8×1024×1024 serialized JavaScript code units; limit-এ reject, silent eviction নয়।
- NFC ও case normalization আছে; ASCII `0` এবং বাংলা `০` আলাদা key থাকে। Archive command-এর private payload সাধারণ semantic extractor-এ ঢোকে না। নতুন archive turn একই speaker-এর stale identity-confirmation/discourse adjacency বাতিল করে, অন্য speaker-এর pending proposal নয়।

## সাধারণ বনাম ব্যক্তিগত তথ্য

Raw remember command private-by-default। সাধারণ তথ্য প্রকাশের জন্য founder/primary-কে `/knowledge/learn`-এ `visibility: shared-general` এবং `confirmedGeneral: true` দিতে হয়। Guest এই grant পায় না। Known first-person/credential key guard আছে, কিন্তু এটি complete privacy classifier নয়। Operator-কে key ও value উভয়ই review করতে হয়; explicit confirmation independent factual verification নয়। General publication-এর title/value raw private conversation auto-share করে না।

একই ordinary key/value store-কে identity recognizer বা general semantic model মনে করা যাবে না। Archive correction নিজে identity/semantic learning model-এ mirrored update করে না; আলাদা মালিকের data নীরবে overwrite করা হয়নি। Existing normal semantic chat facts ও personal identity paths অপরিবর্তিত থাকে।

## HTTP / retry contract

Authenticated shared-preview routes:

- GET `/api/brain/knowledge/status`, `/knowledge/recall?key=...`, `/knowledge/history?episodeId=...`। History শুধু owned lineage-এ।
- POST `/knowledge/learn`: bounded `key`, `value`, optional reviewed publication fields।
- POST `/knowledge/correct`: `episodeId`, `message: remember: key = value`; shared-general correction-এ explicit review আবার প্রয়োজন।
- POST `/knowledge/withdraw`: latest owned `episodeId`।
- `/chat` explicit commands-ও একই archive owner ব্যবহার করে। Write retry-তে `x-idempotency-key` header-এ একই UUID পুনর্ব্যবহার করা যায়। Header না থাকলে server নতুন UUID দেয়; frontend uncertain-ACK retry workflow এই phase-এ তৈরি হয়নি। Other normal chat-এর arbitrary side effects এই idempotency contract-এ অন্তর্ভুক্ত নয়।

Responses no-store; raw error/content console-এ log নয়, existing content-free request correlation থাকে। Generic failure/conflict response থাকলে private diagnostics/status যাচাই করতে হবে; HTTP 503-কে নিশ্চিত disk rollback ধরা যাবে না।

## Legacy / recovery

Bundle v3: `conversation-documents-archive-and-cortical-membranes-not-full-brain`। Exact v1/v2 files read-only অবস্থায় rewrite হয় না; explicit পরের mutation/save নতুন schema লেখে। Legacy archive data invent/import করা হয় না।

Shared preview-এ existing `EpisodicSemanticMemoryEngine` read-only option পায়। Constructor পুরোনো cache migrate/repair/write করে না; encode/append fail closed। Default compatibility server mode আগের writable behavior রাখে। Real HTTP fixture-এ পুরোনো episodic cache ও JSONL এবং founder registry দুই server shutdown/restart-এর পর byte-identical। Actual production files এই phase-এ খুলে migrate করা হয়নি।

Confirmed pre-write failure archive/language/membranes একসঙ্গে rollback করে। Disk write-এর পরে ACK হারালে sealed state, disk-এর পেছনে rewind নয়; verified restart এবং same-key retry-তে এক observation থাকে। Malformed archive checkpoint language/membrane commit-এর আগেই reject। Existing stale-lock policy অপরিবর্তিত: operator verification ছাড়া lock মুছে দেওয়া হয় না।

`/knowledge/replay`, পুরোনো pipeline/memory mutation ও unsupported routes এখনও blocked; legacy archive replay নিজে এই নতুন owner-এ চলেছে বলা হয়নি। পুরোনো তথ্য আনার জন্য reviewed, source-attributed migration এখনও প্রয়োজন।

## যাচাই

Final run **62/62 PASS**, failed/skipped 0, duration 45142.9519ms। New named controls 13; existing real authenticated HTTP fixture extended with private/general archive learning, spoof rejection, foreign/stale correction, history privacy, withdrawal, same-key retry, second process restart এবং original archive/cache preservation।

Files: sharedExplicitArchive, sharedDocuments, sharedBrainPersistence, sharedBrainPreviewHttp, sharedBrainConversation, documentCommitBoundary, documentJobs, documentTraceContinuity, personMetabolicCheckpoint, snapshotRestoreAtomicity, archiveKnowledgeReplay, episodicArchive। শেষ দুই legacy script-এর internal 8 ও 9 groups প্রত্যেকটি একটি TAP file test হিসেবে counted; আলাদা করে 62-এর সঙ্গে আবার যোগ হয়নি। Previous counts overlap।

Typecheck `tsc --noEmit` exit 0। Current-source isolated Vite build exit 0: `outputs/shared-archive-final-check-20261025`, bundle `index-MaG9HT4b.js`। Existing __dirname/native-config, node:fs/path browser externalization এবং large-chunk warnings remain। Live dist overwrite, deploy, production restart বা actual founder/archive migration হয়নি।

## এখনও খোলা

Legacy archive migration/replay review; full cognitive pipeline owners; document biological topology/propagation transfer; founder controller/circuit/body clocks ও energy-owner joint recovery; crash-lock operator workflow; full backup/promotion; frontend uncertain-ACK recovery; general language/hearing/human calibration ও অন্য organ phases। এই explicit ledger numerical tests পূর্ণ মানব brain হওয়ার প্রমাণ নয়।
