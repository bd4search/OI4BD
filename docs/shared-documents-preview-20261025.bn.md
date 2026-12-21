# Shared document owner: worker → generation → chat উদ্ধৃতি

Latest follow-up: [shared-archive-preview-20261025.bn.md](shared-archive-preview-20261025.bn.md)—v3 generation-এ নতুন explicit archive claims/history যুক্ত; read-only legacy startup, 62 selected tests PASS। এই নোটের v2 ও 47-test তথ্য historical; biological topology/legacy replay/general document projection এখনও open।

তারিখ: ২০২৬-১০-২৫। Status: VERIFIED_BOUNDED_PREVIEW; NOT DEPLOYED। আগের document-boundary validation-এর পরে এখন সীমিত plain-text document পথ shared persistence-এ যুক্ত। এই package পূর্ণ P05/whole brain completion নয়।

## কার্যকর পথ

Authenticated founder → `/api/brain/learn-document` → actual isolated DocumentJobService worker → validated result + per-speaker document revision → SharedBrainPersistence-এর এক generation → private document recall in chat। Existing founder-only write permission বজায়; allowed guest-এর read-ও নিজের document-এ সীমাবদ্ধ। Body-র forged accountId/visibility permission বদলায় না।

Preview request: `{ "title": "নোট", "text": "কমপক্ষে ১৫ অক্ষরের সাধারণ লেখা", "fileType": "text/plain" }`। Text maximum 256000 JavaScript characters। অন্য attachment modes, PDF/image/chunk upload/resume/artifact routes এখনও fail closed; unsupported document payload 400, unsupported routes 503। এটি deployed mobile UI-তে সক্ষমতা যোগ করার দাবি নয়।

Chat-এ `document: violet lanterns` অথবা `ডকুমেন্ট: প্রশ্নের শব্দ` দিলে নিজের document-এ lexical matches থেকে সর্বোচ্চ তিনটি উদ্ধৃতি, title ও conceptId ফেরে। Normal unknown chat স্বয়ংক্রিয়ভাবে পুরোনো account documents-এ fallback করে না। উদ্ধৃতি independently verified truth বা সাধারণ reasoning নয়। সঠিক document match না পেলে তা জানায়।

## Persistence / worker safety

- Bundle v2: `conversation-documents-and-cortical-membranes-not-full-brain`। Language, ear, selected membrane/astrocyte ও private abstract document records একই atomic generation-এ আছে। Full biological worker state নেই।
- Exact old v1 bundle read-only অবস্থায় untouched থাকে; explicit পরের mutation/save v2 লিখে। Old founder/other account documents auto-import/share নয়; legacy registry অপরিবর্তিত।
- `SharedDocumentMemory`-তে owner account, host-generated jobId, uploaded text SHA256 ও `authenticated-upload-not-independent-verification` authority থাকে। Source hash original input চিহ্নিত করে, extraction-এর factual correctness বা humanity প্রমাণ করে না।
- Worker-এর seed revision শুধু document generation-এর। আলাদা chat চললে seed invalid হয় না; নতুন document commit হলে পুরোনো worker result reject হয়। একই job-এর একই result replay idempotent; altered replay reject। Caller buffer ও returned views detached।
- Per-owner maximum 128 jobs, combined ledger serialization maximum 32×1024×1024 JavaScript code units; limit-এ explicit failure, silent eviction নয়। Existing worker-boundary node/depth/vector checks-ও কার্যকর।
- Confirmed pre-write failure joint rollback করে। Disk already changed কিন্তু acknowledgement হারালে service seal হয়; disk-এর পেছনে memory rewind নয়। Verified restart-এ committed document পাওয়া যায়। Late malformed document checkpoint language/membrane restore-এর আগেই reject হয়।
- Job metadata file আলাদা, atomic multi-file transaction নয়। HTTP job status-এর `persisted` authoritative shared-generation ledger থেকে নির্ণীত; শুধু job file-এ completed লেখা থাকলে shared learning confirmed হয় না। Ledger commit আছে কিন্তু crash-এর জন্য job metadata interrupted হলে generation অনুযায়ী completed/persisted দেখায়। Original job metadata entry না থাকলে নতুন entry বা permission বানায় না।

## Privacy / policy

Founder/main primary এবং general-shared/personal-speaker-local policy অপরিবর্তিত। Arbitrary raw document-এ personal text থাকতে পারে; এই bounded path তাই private রাখে। সাধারণ তথ্য বাছাই করে shared learning-এ publish করার reviewed projection এখনও হয়নি। Existing ordinary general chat facts আগের মতো shared থাকে। No source document text is used as executable instruction।

## Verification

Final run **47/47 PASS**, failed/skipped 0, duration 42709.9347ms। New named sharedDocuments controls 8; existing real authenticated HTTP test-এ actual document worker upload, founder authorization, forged owner/visibility, private retrieval, second server process restart ও legacy registry-byte preservation যুক্ত হয়েছে।

Files: sharedDocuments, sharedBrainPersistence, sharedBrainPreviewHttp, sharedBrainConversation, documentCommitBoundary, documentJobs, documentTraceContinuity, personMetabolicCheckpoint, snapshotRestoreAtomicity। Earlier counts-এর সঙ্গে overlap আছে; 47 নতুন independent human tests নয়।

`tsc --noEmit` exit 0; isolated Vite build exit 0: `outputs/shared-documents-check-20261025`, `index-MaG9HT4b.js`। Existing __dirname/native-config, node:fs/path browser externalization ও large-chunk warnings unchanged। Selected tracked diff whitespace check pass। All server/data/account fixtures disposable local test directories; real founder data/SQLite/WAL/Tailscale/runtime untouched।

## Open work—not counted complete

1. Actual worker cortical topology/contact/propagation/energy state transfer; current abstraction is document + concept/hippocampal records, not worker brain continuation।
2. Reviewed general-fact projection, source/artifact policy, shared PDF/image/chunk resume and original founder document migration।
3. Archive JSONL/derived checkpoint/cognitive pipeline joint transaction and provenance-preserving replay।
4. Full circuit/controller/body clocks and energy-owner recovery, verified crash-lock operator workflow, backup/promotion, client uncertain-ACK recovery। Production deploy guard remains enabled।
5. General language, independent speech understanding, human wiring/calibration and other organ roadmap gaps remain open।
