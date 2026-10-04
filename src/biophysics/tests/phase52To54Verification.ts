import { LanguageSemanticProcessingEngine } from '../LanguageSemanticProcessingEngine';
import { SocialMentalizingEngine } from '../SocialMentalizingEngine';
import { GoalDecisionIntegrationEngine } from '../GoalDecisionIntegrationEngine';
import { NeuralCircuit } from '../NeuralCircuit';

const assert=(v:boolean,m:string)=>{if(!v)throw new Error(m);};

const lang=new LanguageSemanticProcessingEngine();
const weak=lang.step({dtMs:20,auditoryDrive:0.1,visualOrthographicDrive:0.1,lexicalCue:0.1,memoryContext:0.1,workspaceBroadcast:0.1,attention:0.1,recurrentCortex:0.1,goalStrength:0.1});
const strong=lang.step({dtMs:20,auditoryDrive:0.9,visualOrthographicDrive:0.8,lexicalCue:0.9,memoryContext:0.8,workspaceBroadcast:0.9,attention:0.9,recurrentCortex:0.8,goalStrength:0.8});
assert(strong.semanticActivation>weak.semanticActivation,'Phase 52: stronger linguistic context must increase semantic activation');
assert(strong.contextualMeaning>weak.contextualMeaning,'Phase 52: memory/workspace context must increase contextual meaning');
lang.reset(); assert(lang.getState().semanticActivation===0,'Phase 52: reset failed');

const social=new SocialMentalizingEngine();
const low=social.step({dtMs:20,sensorySocialCue:0.1,languageContext:0.1,defaultModeDrive:0.1,prefrontalControl:0.1,amygdalaSalience:0.1,attention:0.1,memoryContext:0.1,selfRelevance:0.1,externalOutcome:0.2});
const high=social.step({dtMs:20,sensorySocialCue:0.9,languageContext:0.8,defaultModeDrive:0.8,prefrontalControl:0.9,amygdalaSalience:0.7,attention:0.9,memoryContext:0.8,selfRelevance:0.8,externalOutcome:0.9});
assert(high.intentionInference>low.intentionInference,'Phase 53: social cues and PFC must increase intention inference');
assert(high.perspectiveTaking>low.perspectiveTaking,'Phase 53: mental-state integration must increase perspective taking');
social.reset(); assert(social.getState().mentalizingDrive===0,'Phase 53: reset failed');

const decision=new GoalDecisionIntegrationEngine();
const baseline=decision.step({dtMs:20,workspaceBroadcast:0.1,goalStrength:0.1,dopamine:0.05,amygdalaSalience:0.1,interoceptiveUrgency:0.1,pfcControl:0.1,basalGangliaSelection:0.1,motorReadiness:0.1,socialContext:0.1});
const driven=decision.step({dtMs:20,workspaceBroadcast:0.9,goalStrength:0.9,dopamine:0.8,amygdalaSalience:0.2,interoceptiveUrgency:0.1,pfcControl:0.9,basalGangliaSelection:0.9,motorReadiness:0.8,socialContext:0.7});
assert(driven.goalUtility>baseline.goalUtility,'Phase 54: goal/value drive must increase utility');
assert(driven.commitment>baseline.commitment,'Phase 54: convergent evidence must increase commitment');
assert(driven.decisionConfidence>baseline.decisionConfidence,'Phase 54: coherent choice must increase confidence');
decision.reset(); assert(decision.getState().commitment===0,'Phase 54: reset failed');

const circuit=new NeuralCircuit(); circuit.addNeuron('p',true,'Pyramidal');
const state=circuit.step(1);
assert(state.languageSemantic.semanticActivation>=0,'Integrated Phase 52 state missing');
assert(state.socialMentalizing.mentalizingDrive>=0,'Integrated Phase 53 state missing');
assert(state.goalDecision.decisionConfidence>=0,'Integrated Phase 54 state missing');
circuit.reset();
assert(circuit.getLanguageSemantic().getState().semanticActivation===0,'Integrated Phase 52 reset failed');
assert(circuit.getSocialMentalizing().getState().mentalizingDrive===0,'Integrated Phase 53 reset failed');
assert(circuit.getGoalDecision().getState().commitment===0,'Integrated Phase 54 reset failed');
console.log('Phase 52-54 verification passed.');
