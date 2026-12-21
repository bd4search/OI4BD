# Shared preview: crash-lock recovery ও bound archive retry

তারিখ: ২০২৬-১০-২৫। Status: VERIFIED_BOUNDED, NOT DEPLOYED। এই package P05-এর দুইটি reliability gap বন্ধ করে; full brain/body hydration, legacy migration বা production promotion নয়।

## ১. যাচাইকৃত offline writer-lock recovery

`SharedBrainPersistence` এখন writer lock v2-তে hostname, PID ও owner token লেখে/fsync করে। Cooperating writer `.recovery` gate-এর আগে ও lock claim-এর পরে পরীক্ষা করে। Open কখনো নিজে পুরোনো lock মুছে দেয় না।

নতুন `recover-shared-writer.mjs` / `recoverSharedWriter.ts` operator tool:

1. Operator-এর explicit absolute snapshot, expected SHA256 ও offline-runtime confirmation লাগে।
2. Same-host lock owner এবং PID-এর নিশ্চিত অনুপস্থিতি যাচাই হয়। Alive বা EPERM/unknown visibility-তে refuse; process kill নয়। পুরোনো hostless lock-এ অতিরিক্ত `--legacy-same-host-confirmed` লাগে—এটি caller assertion, independently established host identity নয়।
3. Snapshot integrity এবং language/document/archive/membrane owners disposable OrganicBrain-এ validate হয়। Existing live owner import/step করে না। CLI model imports-এর data paths temporary isolation-এ থাকে।
4. Explicit sibling recovery directory-তে snapshot ও lock-এর private copy, flush এবং exact read-back verification হয়। তারপরও PID/input bytes আবার যাচাই হয়।
5. শুধু selected stale lock নতুন backup folder-এ quarantine হয়; মূল snapshot moved/rewritten নয়। Receipt-ও read-back verified। Server start/restart/deploy হয় না।
6. Quarantine-এর পরে receipt/verification ব্যর্থ হলে gate retained থাকে; false success বা blind new writer নয়। Interrupted recovery gate স্বয়ংক্রিয়ভাবে reclaim হয় না—backup ও ownership inspect করে operator intervention প্রয়োজন।

Backup root: `<snapshot directory>/.shared-recovery-backups/<operation UUID>/`। `snapshot.json`, `writer-lock.json`, `quarantined-writer.lock`, successful হলে `receipt.json` থাকে। এটি full DB/WAL/artifact backup নয়। Same-host local cooperating filesystem workflow; hostile file mutation protection/signature বা power-loss-across-all-files guarantee নয়। CLI 64 MiB maximum ordinary snapshot ও current supported default brain topology validate করে; unsupported topology/config reject, approximate restore নয়।

### Operator usage—শুধু বেছে নেওয়া offline snapshot-এ

Project-এর `scripts/recover-shared-writer.mjs` ব্যবহার করুন; script অন্য working directory থেকেও নিজের loader resolve করে। উদাহরণের path নিজের প্রকৃত offline copy দিয়ে বদলাতে হবে:

```powershell
node "<project>\scripts\recover-shared-writer.mjs" --check --file "<absolute offline snapshot.json>"
```

এই check snapshot বা lock বদলায় না; validator-এর disposable temporary files তৈরি/পরিষ্কার হয়। Valid হলে returned SHA256 রেখে, runtime অবশ্যই বন্ধ জেনে:

```powershell
node "<project>\scripts\recover-shared-writer.mjs" --recover --file "<absolute offline snapshot.json>" --expected-sha256 "<returned digest>" --offline-runtime-confirmed
```

এই turn-এ commands শুধু disposable test snapshots-এ চালানো হয়েছে। Actual founder/live runtime-এর lock quarantine করা হয়নি।

## ২. Lost acknowledgement-এর জন্য client retry

Shared explicit `remember: key = value` / `মনে রাখো: key = value`-এর নির্দিষ্ট retry contract আছে। Client ও legacy/server parser এখন একই browser-safe command parser ব্যবহার করে; general-language classifier বানানো হয়নি।

- BrainDialogue প্রথমে authenticated account এবং shared-preview runtime contract যাচাই করে। Contract unavailable/old compatibility mode হলে safe replay promise বা retry button দেয় না।
- Request UUID ও exact original text pending component memory-তে থাকে; localStorage/sessionStorage/IndexedDB-তে private text লেখা হয় না। Response অনিশ্চিত হলে user-চাপা retry button থাকে। Automatic network retries নেই। Reload/unmount-এ pending request হারায়—durable outbox নয়।
- Manual replay একই UUID/message ব্যবহার করে, নতুন user bubble যোগ করে না; success-এ সংশ্লিষ্ট pending control সরায়। In-flight ref duplicate clicks আটকে দেয়।
- Retry-এর আগে current verified account/brain আবার মেলে। HTTP expected-account/expected-brain guards account switch between preflight and POST-ও mutation-এর আগে reject করে। Header identity authentication-এর বিকল্প নয়; cookie-verified actor-ই authoritative। Sealed/unavailable store-এ 503 থাকে, ভুলভাবে identity mismatch success/refusal বলা নয়।
- POST 45-second abort limit আছে। Timeout/network/HTTP 5xx/undecodable 200-কে নিশ্চিত rollback বলা হয় না। Same archive operation server-side idempotent, তাই real commit-এর ACK হারালেও retry evidence count বাড়ায় না।
- Auth/binding error-এ request নীরবে অন্য actor/brain-এ rebind হয় না। Existing pending manual retry শুধু original identity ফিরে এলে চলতে পারে।
- Ordinary chat, inquiry answers, audio, document jobs ও সব other side effects এই archive retry contract-এর আওতায় নয়। তাদের generic retry-কে solved বলা হয়নি। UI-তে live browser click/screenshot verification এই turn-এ হয়নি; helper/HTTP flows, TypeScript ও browser build যাচাই হয়েছে।

Chat network diagnostic-এর raw exception logging-ও numeric/category-only metadata দিয়ে বদলানো হয়েছে; private payload retry system-এ executable instruction হিসেবে ব্যবহৃত হয় না।

## যাচাই

Final selected run **96/96 PASS**, failed/skipped 0; duration **61078.2562ms**। New controls **16**: sharedWriterRecovery 10 + archiveChatRetry 6। Existing authenticated HTTP test real server commit-এর পরে response intentionally হারিয়ে actual client helper দিয়ে একই UUID replay করে; saved generation byte-identical ও cross-account retry refused।

Real child writer deliberate `process.exit`-এ close না করে বের হয়েছে; PID absent হওয়ার পরে operator recovery এবং নতুন writer দিয়ে আগের committed archive recall সফল। Backup failure lock অক্ষত রাখে; receipt failure quarantine-এর পরে gate ধরে রাখে। Alive/unknown/foreign host, wrong digest, changed inputs, malformed validation ও competing gate negative controls pass।

Files: sharedWriterRecovery, archiveChatRetry, sharedExplicitArchive, sharedDocuments, sharedBrainPersistence, sharedBrainPreviewHttp, sharedBrainConversation, documentCommitBoundary, documentJobs, documentTraceContinuity, personMetabolicCheckpoint, snapshotRestoreAtomicity, archiveKnowledgeReplay, episodicArchive, testDiagnostics, controllerReplay, manualDiagnosticsHttp। Legacy script internal groups একটি TAP file test হিসেবে counted; previous counts overlap, আবার যোগ হয়নি।

Typecheck exit 0; isolated Vite build exit 0: `outputs/shared-recovery-retry-check-20261025`, bundle `index-DiaPXNjX.js`। Existing native-config __dirname, node:fs/path browser externalization ও large-chunk warnings remain। Selected tracked diff whitespace check pass। Live dist/credentials/Tailscale/SQLite/WAL/founder registry untouched; no live deploy/restart/merge।

## বাকি কাজের বাস্তব boundary

| অংশ | বর্তমান সীমা / required next work |
|---|---|
| Whole-brain joint recovery | এখনো conversation/ear/document/archive + selected membrane/astrocyte generation; controller/circuit/region/body clocks, propagation/synapses/RNG/energy owners একসঙ্গে exact hydrate হয়নি |
| Legacy archive | Read-only preservation আছে; reviewed source-attributed import/replay হয়নি; অন্য account-এর স্মৃতি auto-merge নয় |
| Document biological learning | Abstract records সংরক্ষিত; worker cortical topology/contact/propagation/energy transfer ও full artifact recovery হয়নি |
| Other retry/failure cases | Generic chat/audio/document durable outbox এবং interrupted recovery-gate completion workflow পূর্ণ নয় |
| Human calibration/language/hearing | Generalization data, independent validation ও subtype/wiring calibration open; numerical controls-কে human equivalence বলা হয়নি |
| Eye/Ear/Vocal/Heart/body phases | আগের tracker-এর organ mechanisms/calibration gaps অপরিবর্তিত; এই reliability patch সেগুলো implement করেনি |
| Production promotion | Full offline DB/WAL/artifact backup, staged founder migration/verification, recoverable promotion এবং actual mobile/browser validation required; preview deploy guard বহাল |

এই নোট ও receipt কাজের continuity রাখে; অজানা biological সংখ্যা/সংযোগ বানানো হয়নি, এবং সব বাকি কাজ শেষ হয়েছে বলা হয়নি।
