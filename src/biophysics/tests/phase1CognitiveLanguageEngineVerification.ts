import { OrganicBrain } from '../OrganicBrain';
import { LinguisticCortex } from '../LinguisticCortex';
import { OrganicCognitiveLanguageEngine } from '../OrganicCognitiveLanguageEngine';

const cortex=new LinguisticCortex(new OrganicBrain());
const cognitive=new OrganicCognitiveLanguageEngine(cortex);

const learned=cognitive.processIncomingMessage('আমার নাম আকাশ, মনে রাখো');
if(!/আকাশ/.test(learned.brainReply))throw new Error('Phase1 failed to encode user identity');

const direct=cognitive.processIncomingMessage('আমার নাম কী বলো তো?');
if(!/আকাশ/.test(direct.brainReply))throw new Error('Phase1 failed direct identity recall');

const bonglish=cognitive.processIncomingMessage('amar nam ki bolo to?');
if(!/আকাশ/.test(bonglish.brainReply))throw new Error('Phase1 failed Bonglish identity recall');

const paraphrase=cognitive.processIncomingMessage('who am i?');
if(!/আকাশ/.test(paraphrase.brainReply))throw new Error('Phase1 failed paraphrased identity recall');

const recent=cognitive.processIncomingMessage('আমি যে নামটা একটু আগে বলেছিলাম সেটা কী?');
if(!/আকাশ/.test(recent.brainReply))throw new Error('Phase1 failed contextual identity recall');

cognitive.processIncomingMessage('আজকে থেকে তোমার নাম আবু হুরায়রা');
const self=cognitive.processIncomingMessage('তোমার নাম কী?');
if(!/আবু হুরায়রা/.test(self.brainReply))throw new Error('Phase1 failed self identity recall');

console.log('Phase1 cognitive language engine verification: PASS');
