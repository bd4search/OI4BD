# শেখা তথ্যের durable save/restart ও authenticated API — ২০২৬-১০-২৬

## এই ধাপে সম্পূর্ণ করা নির্দিষ্ট পথ

Structured observation → authenticated speaker/publication boundary → actual hippocampal assembly learning → verified atomic single-file commit → fresh-process reopen → একই scoped prediction। এটি shared-preview service-এর end-to-end শেখা-তথ্য persistence package। **পূর্ণ মানব brain/body, সাধারণ ভাষা/শ্রবণবোধ বা exact biological restart সম্পূর্ণ হয়েছে বলা হচ্ছে না।**

আগের joint anatomy/learning package-এ learned graph শুধু native checkpoint-এ ছিল। এবার SharedBrainPersistence-এর **bundlev4**-এ guided associative weights/history এবং automatic assembly history/weights/prototypes পুনর্গঠনের তথ্য আছে। Conversation, speaker context, document/archive ও cortical membranes একই verified file generation-এ থাকে। Existing writer lock, checksum, atomic rename/read-back ও uncertain-commit sealing বজায় আছে। Checksum hostile-file signature নয়।

## Content recovery আর runtime recovery এক নয়

নতুন `exportLearningContent / validateLearningContent / importLearningContent` format শেখা বিষয়/weights রাখে। **Clock ও transient recall drive থাকে না।** Reopen/import গন্তব্যের বর্তমান learning clock অক্ষুণ্ণ রাখে; transient recall drive শূন্য হয়। ফলে learned prediction/পরের weight update ফিরতে পারে, কিন্তু saved পুরো biological next frame ফিরেছে বলা যায় না। পুরোনো exact native checkpoints অপরিবর্তিত boundary-তে আছে: hippocampusv3, selectedv9।

Anatomy-enabled brain এই content-only shared store-এ open করার চেষ্টা করলে file/lock তৈরির আগেই explicit refusal। Pending electrode, cable voltage বা geometry silently বাদ দিয়ে successful full recovery বলা হয় না। Anatomy-র exact domain continuation আগের native checkpoint-এ আছে; durable full-controller/anatomical restart আলাদা unfinished scope।

Legacy shared v1/v2/v3 read-এ original file rewrite হয় না। Documents/archive-এর আগের validated upgrade বজায় রেখে missing learning owner কেবল empty compatible destination-এ যোগ হয়; nonempty নতুন learning-কে অজান্তে merge/overwrite নয়। পরের স্বাভাবিক mutation-এ verified v4 generation হয়। Founder/person registry বা legacy archive file migrate/overwrite করা হয়নি।

## API ও privacy

শুধু existing isolated shared-preview router-এ:

- `POST /api/brain/experience/observe`
- `POST /api/brain/experience/recall`

```json
{
  "id": "sensor-observation-1",
  "visibility": "speaker-private",
  "features": [{"id": "sensor-feature", "activation": 1}]
}
```

Recall-এ `id` থাকবে না; `visibility` এবং `features` থাকবে। এটি structured numeric-feature interface, স্বাভাবিক বাক্য থেকে নিজে meaning extraction নয়। Public route budget1–128টি feature; label/observation ID1–96 character, activation(0,1]। Namespace encoding বড় হলে truncation/hash নয়, explicit rejection।

Actor authentication থেকে আসে; body-তে speakerId/sourceId/brainId ঢোকালে observation validation reject করে। Private feature IDs authenticated account namespace-এ; common pattern-এর নাম একই হলেও অন্য account-এর private assembly পাওয়া যায় না। `shared-general` publication-এ `confirmedGeneral:true` এবং founder review লাগে; service ও HTTP উভয় স্তরে enforce হয়। Authorized অন্য account প্রকাশিত shared feature ব্যবহার করতে পারে। বাংলা/ASCII numeric identity এক করা হয়নি।

Authenticated source মানে কোন account তথ্য দিয়েছে; তথ্যটি independently true প্রমাণ নয়। Returned activation association score, calibrated truth probability নয়।

IDs lossless JSON namespaces, eight-slot hash নয়। Account source attribution durable history-তে থাকে; file recovery-তেও reserved namespaces, account ownership, visibility ও source consistency পুনরায় যাচাই হয়। তবে সব তথ্য file-সহ অধিকারী attacker বদলে দিলে checksum-কে authentication বলা যাবে না। Raw unscoped research observations typed scoped recall-এর fallback নয়।

একই actor/observation ID/payload retry করলে weight, revision বা file generation দ্বিতীয়বার বদলায় না। Payload conflict reject হয়। Recall query read-only: file, revision, learned graph ও recall drive বদলায় না। প্রতিবার persistence acknowledgement real verified file generation-এর পরে আসে। Disk commit-পরবর্তী error-এ memory পিছিয়ে নেওয়া হয় না; service seal হয়, verified reopen দরকার।

## এই পথে ধরা পুরোনো integration defect

Real server HTTP পরীক্ষায় document worker-এর `Document_Afferent` input port `OrganicBrain`-এর strict input-owner boundary-তে অনিবন্ধিত ছিল। Worker তাই “Unresolved cortical input owner” দিয়ে fail করত।

এখন `SensoryAfferents.ts`-এ ওই existing **abstract document-exposure port** explicitভাবে declared। এটি cortical neuron নয়; visual/auditory/retinal signal হিসেবেও map করা হয়নি। Unknown/typo ports এখনও mutation-এর আগে reject। নতুন regression-এ document-exposure input গ্রহণ, clock alignment, retina/cochlea-তে কৃত্রিম signal না যাওয়া এবং typo rejection পরীক্ষা আছে। Guard তুলে দেওয়া বা OCR-কে biological eye বলা হয়নি।

## পরীক্ষা

`sharedLearningContent.test.ts`:10টি নতুন control—content-only clock/drive policy, late-error atomicity, private/shared retrieval, duplicate idempotence, pre-write rollback, source namespace consistency, post-rename uncertainty/sealing, legacy read-only upgrade, anatomy refusal এবং fresh-process recovery।

Existing real `sharedBrainPreviewHttp.test.ts`-এ নতুন endpoints-এর actual401/403/400 handling, source spoof rejection, private isolation, founder-reviewed shared retrieval, read-only query ও real server restart-এর পর retrieval পরীক্ষা যোগ হয়েছে। একই end-to-end test existing documents/archive/audio paths ও original founder/legacy source bytes সংরক্ষণও পরীক্ষা করে।

Final selected regression: **387/387 PASS**,36টি file, fail/skip/cancelled0,115947.9995ms। আলাদা actual HTTP suite: **2/2 PASS**,34892.1896ms। এগুলো distinct runs; historical totals যোগ করে unique count বলা হচ্ছে না। TypeScript exit0। Phase28–30,31–33,58–60 PASS।

Isolated client build exit0: `outputs/learning-content-durable-check-20261026/assets/index-Cgo6HdAq.js`। Existing native loader/__dirname, browser fs/path externalization ও large-chunk warnings আছে। Initial parallel HTTP attempt readiness timeout-এ fail হয়েছিল; unchanged budget-এ subsequent run document-port defect প্রকাশ করে। Defect সংশোধনের পরে final HTTP suite পাস; কোনো failure skip/threshold relaxation হয়নি।

Verification receipt: `research/human-organ-blueprint-20261022/learning-content-durable-verification-20261026.json`। Tests temporary fixtures ও loopback server ব্যবহার করেছে। Current live server restart/deploy, real account mutation, database/WAL truncation বা mobile/browser interaction হয়নি।

## এখনও পুরো প্রকল্প শেষ নয়

Default natural chat-কে এই structured feature API-তে automatic meaning extraction দিয়ে যুক্ত করা হয়নি। General reasoning, reliable unseen speech transcription, full eye/ear/vocal/heart mechanics, human inter-neuron/active-cell calibration, full clock–energy loop ও all-owner exact restart এখনও বাকি। এই package তাদের completion হিসেবে গণ্য হবে না। Shared-preview content persistence পাওয়া মানেই production mode পরিবর্তন/অনুমোদন বা live deployment নয়।
