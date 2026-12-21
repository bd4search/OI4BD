import assert from 'node:assert/strict';
import {test} from 'node:test';
import {ExperienceRoleLearner,type ConfirmedRoleExample} from '../ExperienceRoleLearner';
import {SemanticBeliefEngine} from '../SemanticBeliefEngine';
import {Softmax} from '../LearnedRelationModel';
const example:ConfirmedRoleExample={text:'the favorite food of zephyra is noodles',roles:['O','R','R','O','S','O','V'],confirmed:true};

test('confirmed experience changes actual parameters, decreases role loss and retains seed accuracy',()=>{
 const learner=new ExperienceRoleLearner(),before=learner.exportState();
 const result=learner.learn(example);
 assert.equal(result.accepted,true);assert.ok(result.lossAfter!<result.lossBefore!);assert.ok(result.weightDeltaL1!>0);
 assert.equal(result.retentionAccuracyAfter,result.retentionAccuracyBefore);
 assert.notDeepEqual(learner.exportState().weights,before.weights);
 assert.equal(learner.summary().updates,1);
 assert.equal(learner.predict('what is the favorite food of zephyra?')?.relation,'open:favorite food');
});
test('deduplication and contradictory labels do not reinforce or overwrite supervision',()=>{
 const learner=new ExperienceRoleLearner();learner.learn(example);const before=learner.exportState();
 assert.equal(learner.learn(example).reason,'duplicate');
 const conflicting={...example,roles:['O','R','R','O','V','O','S']};
 assert.equal(learner.learn(conflicting).reason,'conflicting-labels');assert.deepEqual(learner.exportState(),before);
});
test('unconfirmed, malformed and regression-causing labels leave the model unchanged',()=>{
 const learner=new ExperienceRoleLearner(),before=learner.exportState();
 for(const bad of [null,{...example,confirmed:false},{...example,roles:['S']},{...example,roles:['O','R','R','O','S','O','?']}]){
  assert.throws(()=>learner.learn(bad));assert.deepEqual(learner.exportState(),before);
 }
 assert.equal(learner.learn({...example,roles:['O','S','S','O','R','O','V']}).accepted,false);
 assert.deepEqual(learner.exportState(),before);
});
test('durable weights restore exact probabilities and deterministic next updates without shared-account mutation',()=>{
 const a=new ExperienceRoleLearner(),b=new ExperienceRoleLearner();a.learn(example);
 const untouched=b.exportState();b.importState(JSON.parse(JSON.stringify(a.exportState())));
 assert.deepEqual(b.exportState(),a.exportState());assert.deepEqual(b.predict(example.text),a.predict(example.text));
 const next:ConfirmedRoleExample={text:'amar priyo khabar holo biryani',roles:['S','O','R','R','O','V'],confirmed:true};
 assert.deepEqual(b.learn(next),a.learn(next));assert.deepEqual(b.exportState(),a.exportState());
 assert.deepEqual(new ExperienceRoleLearner().exportState(),untouched);
});
test('invalid checkpoint is atomic, detached and bounded',()=>{
 const l=new ExperienceRoleLearner();l.learn(example);const before=l.exportState();
 for(const mutate of [(s:any)=>s.weights[0][1][0]=null,(s:any)=>s.weights[0][1][0]=Infinity,
   (s:any)=>s.weights.push(s.weights[0]),(s:any)=>s.updates++,
   (s:any)=>s.examples[0].confirmed=false,(s:any)=>s.weights=[]]){
  const bad=structuredClone(before);mutate(bad);assert.throws(()=>l.importState(bad));assert.deepEqual(l.exportState(),before);
 }
 const cp=l.exportState();cp.examples[0].roles[0]='S';cp.weights[0][1][0]=55;assert.deepEqual(l.exportState(),before);
});
test('person-scoped belief checkpoint restores trained encoder but normal chat is not self-labeled training',()=>{
 const a=new SemanticBeliefEngine(),b=new SemanticBeliefEngine();
 a.respond(example.text);assert.equal(a.roleLearningSummary().updates,0);
 assert.equal(a.learnConfirmedRoles(example).accepted,true);
 assert.equal(b.roleLearningSummary().updates,0);
 const restored=new SemanticBeliefEngine();restored.importState(JSON.parse(JSON.stringify(a.exportState())));
 assert.deepEqual(restored.exportState(),a.exportState());assert.equal(restored.roleLearningSummary().updates,1);
 assert.match(restored.respond('what is the favorite food of zephyra?')!.reply,/^noodles/);
 assert.equal(a.exportState().beliefs.length,1); // No new fact inferred just from supervised roles.
 const legacy=new SemanticBeliefEngine();legacy.importState(b.exportState());assert.equal(legacy.exportState().roleLearning,undefined);
});
test('numeric scripts remain distinct in supervised experience and weight restoration rejects invalid dimensions',()=>{
 const l=new ExperienceRoleLearner();
 for(const value of ['12.5','১২.৫'])assert.equal(l.learn({text:'the threshold of quillora is '+value,roles:['O','R','O','S','O','V'],confirmed:true}).accepted,true);
 assert.equal(l.summary().examples,2);
 const m=new Softmax(['a','b']);m.fit(['x'],'a',.1);const before=m.exportWeights();
 assert.throws(()=>m.importWeights([['x',[1,2,3]]]));assert.deepEqual(m.exportWeights(),before);
});

test('confirmed experience learns a new question structure and recalls a held-out subject and relation',()=>{
 const engine=new SemanticBeliefEngine();
 const question='tell me the threshold of quillora?';
 assert.equal(engine.respond('the threshold of quillora is amber').outcome,'semantic-assertion');
 assert.notEqual(engine.respond(question)?.outcome,'semantic-recall');
 const teach=(relation:string,subject:string)=>engine.learnConfirmedRoles({
  text:'tell me the '+relation+' of '+subject+'?',
  roles:['O','O','O','R','O','S','O'],confirmed:true,
 });
 assert.equal(teach('capital','zephyra').accepted,true);
 assert.notEqual(engine.respond(question)?.outcome,'semantic-recall');
 assert.equal(teach('temperature','moren').accepted,true);
 const checkpoint=engine.exportState();
 const restored=new SemanticBeliefEngine();
 restored.importState(checkpoint);
 assert.match(restored.respond(question)!.reply,/^amber/);
 for(const different of ['tell me the mass of quillora?','tell me the threshold of quillora not?','tell me the threshold of quillora, and why?']){
  assert.notEqual(restored.respond(different)?.outcome,'semantic-recall');
 }
 const withoutExperience=new SemanticBeliefEngine();
 delete checkpoint.roleLearning;
 withoutExperience.importState(checkpoint);
 assert.notEqual(withoutExperience.respond(question)?.outcome,'semantic-recall');
});
