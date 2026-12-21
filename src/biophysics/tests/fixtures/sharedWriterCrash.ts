import path from 'node:path';
import {OrganicBrain} from '../../OrganicBrain';
import {SharedBrainConversationEngine} from '../../SharedBrainConversationEngine';
import {SharedBrainPersistence} from '../../SharedBrainPersistence';
const file=process.argv[2];if(!file||!path.isAbsolute(file))throw new Error('Absolute fixture path required');
const runtime=new SharedBrainConversationEngine('main',['alice','bob'],new OrganicBrain());
const store=await SharedBrainPersistence.open(runtime,{primaryAccountId:'alice',file,initializeIfMissing:true});
await store.chat('alice','remember: crash marker = original generation');
// Deliberately do NOT close the writer: emulate abrupt process termination.
process.exit(0);
