# Teacher factual admission ও correction — v6

সমস্যা: user-এর `_3_.ndjson`-এ v5-এর ৪০ completed cycle-এ ২৫ archived/readback হলেও mean-এর জন্য দুই measurement এবং Malacca/Asia–Africa-এর ভুল model approve করে রেখেছিল। Readback ও model agreement সত্য যাচাই নয়।

## বর্তমান trust boundary

- Auto storage-তে closed integer arithmetic-এর সরাসরি হিসাব অথবা স্থানীয় curator-reviewed reference-এর exact canonical question/answer দরকার। Model-এর দেওয়া citation/verified flag দিয়ে এই gate এড়ানো যায় না; store boundary-তেও পুনরায় gate আছে।
- Local reference corpus এখন **৭টি primary publisher excerpt / ৯টি curated lesson**। এটি encyclopedia বা যেকোনো বাক্য সত্য যাচাইয়ের ক্ষমতা নয়। নতুন topic source-এর বাইরে হলে proposal `awaiting-evidence`; automatic memory mutation নয়। Arithmetic domain সীমিত integer +,-,* এবং নির্দিষ্ট natural expression; arbitrary code/eval নয়।
- Source rendering-এ assigned canonical lesson ব্যবহৃত হয়। Model যদি key/value বদলায়, raw proposal `proposal-grounded` log-এ থাকে এবং `modelTextStoredAsFact:false`; model নিজে সঠিক উত্তর উদ্ধার করেছে এমন দাবি নয়।
- Novelty-তে পুরোনো model semantic vote দিয়ে আলাদা subject merge করা হয় না। Canonical reference identity/aliases ও arithmetic expression identity দিয়ে dedupe; অপ্রমাণিত প্রস্তাবে general semantic novelty দাবি নেই।
- Reference document SHA256 হল স্থানীয় snapshot অপরিবর্তিত থাকার পরীক্ষা; publisher signature বা বিশ্বসত্যের formal proof নয়। Source URL ও curator authority আলাদা। `independentTruthVerification:false`, `languageWeightsTrained:false` অপরিবর্তিত।

## পুরোনো স্মৃতি

Startup-এর mutation scheduler-এ auto-teacher-এর unsupported applied roots reconciled হয়। নিশ্চিত mean ও Malacca প্রশ্নে source-backed corrected revision; অন্য evidence-হীন auto-claim quarantine/tombstone। Original episode, lesson, receipt ও log history মুছে নয়। User/founder-এর নিজের assertion, নাম/পছন্দ বা পরবর্তী owner correction overwrite নয়। Post-archive/pre-ledger failure-এ একই lineage চেক করে idempotent recovery পরীক্ষা হয়েছে।

Read-only preflight-এ ৫৫ applied auto lesson, missing episode ০, owner mismatch ০। Live startup-এ দুটি পরিচিত ভুলের corrected revision এবং ৫১ unsupported auto-claim quarantine হয়েছে। ৫১টি সব মিথ্যা এমন সিদ্ধান্ত নয়; যথেষ্ট admission evidence পাওয়া যায়নি। Archive ও normal episodic recall পুরোনো evidence-হীন auto-claim-কে current fact হিসেবে ব্যবহার করে না; history inspection থাকে।

## সূত্র

- NIST mean: https://csrc.nist.gov/glossary/term/mean — sum/count; non-empty singleton `[5]`-এর mean `5/1=5`।
- IMO Malacca: https://www.imo.org/en/mediacentre/hottopics/pages/faq-safety-of-straits-used-for-international-navigation-.aspx — Malay Peninsula এবং Sumatra-এর মধ্যবর্তী; Asia–Africa নয়।
- অন্য curated পাঠ: NIST bit, NHLBI heart, USGS condensation, NASA Keplerian orbits, National Archives adoption date। Source files/catalog: `src/server/teacher-evidence/`।

## পরীক্ষা ও storage

- Teacher/evidence/archive/recall regression: ৭৪ PASS (`outputs/teacher-evidence-complete-regression.log`, workspace-relative)।
- Backup/restore tests: ১৩ PASS; gzip corruption/truncation/path traversal/size mismatch/existing-destination refusal এবং SQLite+WAL/Unicode roundtrip আছে।
- Real local model suite: `outputs/teacher-evidence-real-GR1Cgl/verification.json` (project-relative), ৮ case PASS; production account untouched। Failed earlier real runs retained: model source key ভুল কপি করেছিল; source rendering যোগ করে raw proposal ও canonical data আলাদা করা হয়েছে।
- Type-check PASS (`outputs/teacher-evidence-typecheck-release.log`, project-relative)।
- Existing capacity-তে নতুন raw ৩৩-GB image সম্ভব নয়। `gzip-files-v1` full logical image-এ প্রতিটি source file gzip; original ও compressed SHA256, raw byte count এবং decompress করে full hash যাচাই। কোনো table/log truncation, source DB vacuum বা backup deletion নয়। Estimate exact streaming gzip sizes plus 15%/512-MiB reserve; source-before/after consistency checks অপরিবর্তিত।
- পূর্ণ data-র compressed estimate: 33,615,070,384 logical bytes → 5,750,138,154 stored bytes। এটি সব original file/SQLite/WAL রেখে lossless snapshot; tiny semantic export নয়।
- Restore: `node scripts/gzip-release-backup.mjs verify BACKUP` এবং `node scripts/gzip-release-backup.mjs restore BACKUP NEW-DATA-DIR`। নতুন খালি destination ও পূর্ণ uncompressed জায়গা লাগে; existing data overwrite হয় না। Full-size virtual decompression/hash release gate-এ, small actual materialized roundtrip tests-এ। এই কাজকে পুরো human brain recovery বা general reasoning validation বলা হয়নি।

## Live release ও readback

- Release receipt (workspace-relative): `.local-runtime/backups/verified-release-GWnzXN/release.json`। `liveDeploymentPerformed`, `authenticatedIsolatedHttpVerified`, `liveAnonymousSmokeVerified`, `dataBackupVerified`, `compressedFullByteVerification` সব true; পূর্ববর্তী shutdown clean।
- Source digest: `6f2f13c08532768a5cddec2b1151aafce1b0558db1e3f195af4101654f8c916e`। Served bundle `/assets/index-DbTZXTa2.js`, SHA256 `9d5b1d92bff3ce625b77e66e1d1295b5b1ccda79440b5b1068d19100528a7fb8`।
- Desktop `http://127.0.0.1:3001` এবং private Tailscale `https://dev-obaydulbc.tail1972c9.ts.net:8443/` থেকে HTTP 200; HTML ও bundle SHA release-এর সঙ্গে মিলেছে। ফোনের প্রকৃত browser সরাসরি পরীক্ষা হয়নি।
- Mean এবং Malacca-এর active corrected value, source URL ও revision 1 read-only recall-এ যাচাই হয়েছে। মূল এবং corrected উভয় episode append-only history-তে আছে। প্রমাণ: `outputs/teacher-evidence-live-readback.json` ও `outputs/teacher-evidence-live-reconciliation.json` (workspace-relative)।
- Latest recorded admission scan: ৮ active automatic fact-এর মধ্যে production evidence policy-তে invalid ০; school enabled, lastError null, cycles ১২২৩। Snapshot প্রমাণ: `outputs/teacher-evidence-live-admission.json`। এটি নির্দিষ্ট সময়ের scan; ভবিষ্যৎ সব output সত্য হওয়ার দাবি নয়।
- Automatic teachers চালু আছে। সমর্থিত source/arithmetic-এর বাইরে নতুন proposal `awaiting-evidence` থাকবে; finite corpus বাড়ানো ছাড়া সব topic স্বয়ংক্রিয় factual memory হবে না।
- Full-size backup virtual decompression/hash সফল; পুরো ৩৩-GB snapshot নতুন disk-এ materialized restore চালানো হয়নি। এই release universal fact checking, language weight training বা পূর্ণ মানব শেখার প্রমাণ নয়।
