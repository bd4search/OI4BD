import { DistributedAssociativeMemoryEngine } from '../DistributedAssociativeMemoryEngine';
import { OrganicBrain } from '../OrganicBrain';
import { LinguisticCortex } from '../LinguisticCortex';
import { OrganicCognitiveLanguageEngine } from '../OrganicCognitiveLanguageEngine';

const memory=new DistributedAssociativeMemoryEngine();

const akash=memory.encode({
  concept:'আকাশ',
  context:['আমার নাম আকাশ','user identity','personal identity'],
  associations:['user_identity'],
  salience:.95,
});
memory.encode({
  concept:'আকাশের পরিচয়',
  context:['আমার নাম আকাশ','user identity','personal identity'],
  associations:['user_identity'],
  salience:.9,
});
memory.encode({
  concept:'ঢাকা',
  context:['শহর','স্থান','geography'],
  associations:['place'],
  salience:.4,
});

const matches=memory.retrieve('আমার নাম আকাশ',['user identity','personal identity']);
if(!matches.length)throw new Error('Phase2 failed associative retrieval');
console.log('Phase2 retrieval ranking',matches.map(m=>({concept:m.engram.concept,score:m.score,semantic:m.semanticSimilarity,context:m.contextualSimilarity,association:m.associationBoost})));
if(matches[0].engram.id!==akash.id)throw new Error('Phase2 failed strongest distributed identity retrieval');
if(matches[0].semanticSimilarity<=0)throw new Error('Phase2 failed distributed vector similarity');
if(matches[0].associationBoost<=0)throw new Error('Phase2 failed associative cue boost');

const replayed=memory.replay(8);
if(replayed<1)throw new Error('Phase2 failed memory replay');
const consolidated=memory.consolidate();
if(consolidated<1)throw new Error('Phase2 failed memory consolidation');

const exported=memory.exportState();
const restored=new DistributedAssociativeMemoryEngine();
restored.importState(exported);
const restoredMatches=restored.retrieve('আমার নাম আকাশ',['user identity','personal identity']);
if(!restoredMatches.length||restoredMatches[0].engram.concept!=='আকাশ'){
  throw new Error('Phase2 failed distributed memory persistence');
}

const cortex=new LinguisticCortex(new OrganicBrain());
const cognitive=new OrganicCognitiveLanguageEngine(cortex);
cognitive.processIncomingMessage('আমার নাম আকাশ, মনে রাখো');
const languageMatches=cognitive.retrieveDistributedMemory('আমার নাম আকাশ',['user identity','personal identity']);
if(!languageMatches.length||languageMatches[0].engram.concept!=='আকাশ'){
  throw new Error('Phase2 failed language-to-distributed-memory integration');
}

const phase2=cognitive.exportPhase2State();
const cognitiveRestored=new OrganicCognitiveLanguageEngine(new LinguisticCortex(new OrganicBrain()));
cognitiveRestored.importPhase2State(phase2);
const restoredLanguageMatches=cognitiveRestored.retrieveDistributedMemory('আমার নাম আকাশ',['user identity','personal identity']);
if(!restoredLanguageMatches.length||restoredLanguageMatches[0].engram.concept!=='আকাশ'){
  throw new Error('Phase2 failed cognitive distributed-memory state restoration');
}

console.log('Phase 2 distributed associative memory verification: PASS');
