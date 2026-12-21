export type ExpectedAudioKind=''|'song'|'voice';
export type AudioPriorExposure=''|'new'|'previously-saved'|'unknown';

// This review is collected AFTER prediction. It never trains or changes the prediction.
export function evaluateAudioManually(report:unknown,expected:ExpectedAudioKind,exposure:AudioPriorExposure){
 const r=report&&typeof report==='object'?report as Record<string,any>:{};
 const c=r.comparison&&typeof r.comparison==='object'?r.comparison:{};
 const expectedLabel=expected==='song'||expected==='voice'?expected:null;
 const priorExposure=['new','previously-saved','unknown'].includes(exposure)?exposure:null;
 const predictedLabel=c.status==='reference-similarity'&&(c.label==='song'||c.label==='voice')?c.label:null;
 const analysisOnly=r.referenceStatus==='not-requested';
 const reviewed=expectedLabel!==null&&priorExposure!==null;
 const outcome=!reviewed?'not-reviewed':!analysisOnly?'enrollment-not-test':predictedLabel===null?'abstained':predictedLabel===expectedLabel?'matched-user-label':'different-from-user-label';
 return {schema:'oi.audio-manual-review.v1',expectedLabel,priorExposure,predictedLabel,outcome,
  labelAuthority:'user-asserted-after-prediction-not-independently-verified',analysisOnly,
  sourceDisjointnessVerified:false,generalRecognitionValidated:false,trainedFromReview:false};
}
