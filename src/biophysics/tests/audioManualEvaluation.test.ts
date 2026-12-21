import assert from 'node:assert/strict';
import {test} from 'node:test';
import {evaluateAudioManually} from '../../utils/audioManualEvaluation';
const report={referenceStatus:'not-requested',comparison:{status:'reference-similarity',label:'song',distance:0}};
test('manual labels after prediction evaluate a match and mismatch without mutating the report',()=>{
 const before=structuredClone(report);
 assert.equal(evaluateAudioManually(report,'song','new').outcome,'matched-user-label');
 assert.equal(evaluateAudioManually(report,'voice','new').outcome,'different-from-user-label');
 assert.deepEqual(report,before);
});
test('missing review, uncertainty, and enrolling are never counted as successful tests',()=>{
 assert.equal(evaluateAudioManually(report,'','new').outcome,'not-reviewed');
 assert.equal(evaluateAudioManually(report,'song','').outcome,'not-reviewed');
 assert.equal(evaluateAudioManually({...report,comparison:{status:'uncertain',label:'song'}},'song','new').outcome,'abstained');
 assert.equal(evaluateAudioManually({...report,referenceStatus:'stored-user-label'},'song','new').outcome,'enrollment-not-test');
 assert.equal(evaluateAudioManually(null,'voice','unknown').outcome,'enrollment-not-test');
});
test('exact familiar matches and claimed new files never establish source-disjoint or general recognition',()=>{
 for(const exposure of ['new','previously-saved','unknown'] as const){
  const review=evaluateAudioManually(report,'song',exposure);
  assert.equal(review.priorExposure,exposure);assert.equal(review.sourceDisjointnessVerified,false);
  assert.equal(review.generalRecognitionValidated,false);assert.equal(review.trainedFromReview,false);
  assert.match(review.labelAuthority,/user-asserted-after-prediction/);
 }
});
