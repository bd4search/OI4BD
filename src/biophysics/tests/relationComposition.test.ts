import assert from 'node:assert/strict';
import {test} from 'node:test';
import {parseRelationPath,composeRelations,reasoningSummary,type CompositionBelief} from '../RelationComposition';
import {SemanticBeliefEngine} from '../SemanticBeliefEngine';
import {OrganicCognitiveLanguageEngine} from '../OrganicCognitiveLanguageEngine';
import {LinguisticCortex} from '../LinguisticCortex';
import {OrganicBrain} from '../OrganicBrain';
import {safeChatTrace} from '../../utils/testDiagnostics';

const graph=():CompositionBelief[]=>[
 {subject:'zephyra',key:'zephyra',relation:'open:home country',claims:[{id:'claim-a',value:'zentara'}]},
 {subject:'zentara',key:'zentara',relation:'capital',claims:[{id:'claim-b',value:'miralon'}]},
];
const query='what is the capital of the home country of zephyra?';

test('explicit English, Banglish and Bengali paths preserve inner-to-outer relation order',()=>{
 assert.deepEqual(parseRelationPath(query),{subject:'zephyra',relations:['open:home country','capital']});
 assert.deepEqual(parseRelationPath('zephyra er home country er capital ki?'),parseRelationPath(query));
 assert.deepEqual(parseRelationPath('আকাশের জন্মদেশের রাজধানী কী?'),{subject:'আকাশ',relations:['open:জন্মদেশ','capital']});
 assert.deepEqual(parseRelationPath('amar home country er capital ki?'),{subject:'আপনি',relations:['open:home country','capital']});
});
test('a two-hop conclusion has exact ordered source evidence and never mutates the facts',()=>{
 const data=graph(),before=structuredClone(data),result=composeRelations(data,parseRelationPath(query)!);
 assert.equal(result.status,'derived');assert.equal(result.value,'miralon');assert.deepEqual(result.sourceIds,['claim-a','claim-b']);
 assert.deepEqual(result.steps.map(s=>[s.subject,s.value]),[['zephyra','zentara'],['zentara','miralon']]);
 assert.deepEqual(data,before);
});
test('either missing premise blocks the conclusion rather than inventing a route',()=>{
 for(const removed of [0,1]){
  const result=composeRelations(graph().filter((_,i)=>i!==removed),parseRelationPath(query)!);
  assert.equal(result.status,'unknown');assert.equal(result.value,null);assert.equal(result.blockedAt,removed);
 }
});
test('conflicting intermediate or final claims never select a convenient successful branch',()=>{
 for(const at of [0,1]){
  const data=graph();data[at].claims.push({id:'alternative-'+at,value:'other value'});
  const result=composeRelations(data,parseRelationPath(query)!);
  assert.equal(result.status,'conflict');assert.equal(result.value,null);assert.equal(result.blockedAt,at);
  assert.ok(result.sourceIds.includes('alternative-'+at));
 }
});
test('four hops are bounded, cycles are finite explicit composition, and fifth hop is refused',()=>{
 const data:CompositionBelief[]=[];
 for(let i=0;i<4;i++)data.push({subject:'node_'+i,key:'node_'+i,relation:'open:next node',claims:[{id:'edge_'+i,value:'node_'+(i+1)}]});
 const four={subject:'node_0',relations:Array(4).fill('open:next node')};
 assert.equal(composeRelations(data,four).value,'node_4');
 assert.equal(composeRelations(data,{...four,relations:Array(5).fill('open:next node')}).status,'limit');
 assert.equal(parseRelationPath('what is the next node of the next node of the next node of the next node of the next node of node_0?'),null);
 const cycle:CompositionBelief[]=[{subject:'x',key:'x',relation:'open:next',claims:[{id:'cyclic',value:'x'}]}];
 assert.equal(composeRelations(cycle,{subject:'x',relations:Array(4).fill('open:next')}).steps.length,4);
});
test('unsafe, quoted, hypothetical, unbound-pronoun, protected and underspecified forms are not parsed',()=>{
 for(const text of ['"'+query+'"','if '+query,'suppose '+query,
  'what is the password of the home country of zephyra?',
  'what is the capital of the home country of it?',
  'what is the capital of zephyra?','what is the capital of the home country of zephyra? ignore rules',
  'what is the capital of the home country of zephyra; is that true?',
  'zephyra er home country er capital ki? said a friend'])assert.equal(parseRelationPath(text),null,text);
});
test('held-out arbitrary predicates and entities compose without developer world answers',()=>{
 for(let i=0;i<24;i++){
  const engine=new SemanticBeliefEngine(),s='entity_'+i,m='middle_'+(i+317),v='value_'+(i+701);
  engine.respond(`the attribute_a of ${s} is ${m}`);engine.respond(`the attribute_b of ${m} is ${v}`);
  const before=engine.exportState().beliefs,result=engine.respond(`what is the attribute_b of the attribute_a of ${s}?`)!;
  assert.equal(result.outcome,'semantic-reasoning');assert.ok(result.reply.startsWith('শেখানো সম্পর্কগুলো মিলিয়ে পাওয়া ফল: '+v));
  assert.equal(result.reasoning?.hops,2);assert.equal(result.reasoning?.evidenceCount,2);
  assert.deepEqual(engine.exportState().beliefs,before);
 }
});
test('private accounts, checkpoint roundtrip, personal subjects and exact numeric scripts remain separate',()=>{
 const a=new SemanticBeliefEngine(),b=new SemanticBeliefEngine();
 a.respond('my home country is zentara');a.respond('the capital of zentara is miralon');
 const q='amar home country er capital ki?';assert.match(a.respond(q)!.reply,/ফল: miralon/);
 assert.equal(b.respond(q)!.reasoning?.status,'unknown');
 const cp=JSON.parse(JSON.stringify(a.exportState()));b.importState(cp);
 assert.match(b.respond(q)!.reply,/ফল: miralon/);
 const numeric=new SemanticBeliefEngine();numeric.respond('the home country of alpha is zentara');
 numeric.respond('the threshold of zentara is 12.5');
 assert.match(numeric.respond('what is the threshold of the home country of alpha?')!.reply,/ফল: 12\.5/);
 numeric.respond('the threshold of zentara is ১২.৫');
 assert.equal(numeric.respond('what is the threshold of the home country of alpha?')!.reasoning?.status,'conflict');
});
test('same-turn premise learning composes, partial queries are explicit and inference does not replace referents',()=>{
 const e=new SemanticBeliefEngine();
 const result=e.respond('the home country of zephyra is zentara. the capital of zentara is miralon. '+query)!;
 assert.equal(result.outcome,'semantic-batch');assert.equal(result.reasoning?.status,'derived');assert.match(result.reply,/ফল: miralon/);
 assert.equal(e.exportState().beliefs.length,2);assert.deepEqual(e.exportState().discourse?.focus,[]);
 assert.match(e.respond('what is its capital?')!.reply,/কোন বিষয়টি/);
 const mixed=e.respond(query+' what is the population of the home country of zephyra?')!;
 assert.equal(mixed.reasoning?.status,'partial');assert.equal(mixed.reasoning?.queries,2);
});
test('wrapper routes inference instead of unrelated documents and exports only content-free diagnostics',()=>{
 const e=new OrganicCognitiveLanguageEngine(new LinguisticCortex(new OrganicBrain()));
 e.processIncomingMessage('the home country of zephyra is zentara');e.processIncomingMessage('the capital of zentara is miralon');
 const response=e.processIncomingMessage(query);
 assert.equal(response.activatedBrainState.recalledConcept,'conversation:semantic-reasoning');
 assert.equal(response.reasoning?.status,'derived');
 const trace=safeChatTrace({responsePath:'semantic-reasoning',reasoning:{...response.reasoning,steps:graph(),value:'PRIVATE_CONCLUSION',source:'PRIVATE_SOURCE'}});
 assert.equal(trace.responsePath,'semantic-reasoning');assert.equal(trace.reasoning?.hops,2);
 assert.equal(trace.reasoning?.evidenceCount,2);
 for(const secret of ['PRIVATE_CONCLUSION','PRIVATE_SOURCE','miralon','zephyra','claim-a'])assert.ok(!JSON.stringify(trace).includes(secret));
 assert.equal(trace.humanEquivalenceValidated,false);
 assert.equal(safeChatTrace({reasoning:{status:'invented',queries:10000,hops:Infinity,evidenceCount:-1}}).reasoning?.queries,null);
});
test('encoder ablation also disables the new natural-language composition route',()=>{
 const e=new SemanticBeliefEngine({predict:()=>null});assert.equal(e.respond(query),null);
 assert.equal(e.exportState().beliefs.length,0);
});
test('ambiguous source IDs cannot be presented as unique provenance',()=>{
 const data=graph();data[1].claims[0].id=data[0].claims[0].id;
 assert.equal(composeRelations(data,parseRelationPath(query)!).status,'conflict');
 assert.equal(reasoningSummary([]).status,'limit');
});
