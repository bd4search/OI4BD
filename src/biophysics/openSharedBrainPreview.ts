import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {SharedBrainConversationEngine} from './SharedBrainConversationEngine';
import {SharedBrainPersistence} from './SharedBrainPersistence';
import type {PersonBrainSessionEngine} from './PersonBrainSessionEngine';
const hash=(s:crypto.BinaryLike)=>crypto.createHash('sha256').update(s).digest('hex');
/** Explicit non-production route integration using a verified offline stage.
 * Source registry is read-only; only the NEW shared file is authoritative for
 * this preview's declared owners. No outside-account memories are merged. */
export async function openSharedBrainPreview(input:{stageFile:string;dataDirectory:string;founderAccountId:string;
  authenticatedAccountIds:string[];primary:ReturnType<PersonBrainSessionEngine['get']>}){
  if(!path.isAbsolute(input.stageFile)||!path.isAbsolute(input.dataDirectory))throw new Error('Explicit absolute preview paths required');
  const bytes=fs.readFileSync(input.stageFile),ready=JSON.parse(fs.readFileSync(path.join(path.dirname(input.stageFile),'READY.json'),'utf8'));
  if(ready.schema!=='oi.shared-primary-staging-receipt.v1'||ready.artifactSha256!==hash(bytes)||ready.liveMigrationApplied!==false)throw new Error('Invalid offline stage completion/integrity receipt');
  const staged=JSON.parse(bytes.toString('utf8')),source=fs.readFileSync(path.join(input.dataDirectory,'person_brain_engrams.json'));
  if(staged.schema!=='oi.shared-primary-staging.v1'||staged.liveMigrationApplied!==false||staged.fullBrainRecovery!==false||
    hash(source)!==staged.sourceRegistrySha256||staged.sourceRegistrySha256!==ready.sourceRegistrySha256||
    staged.primaryRecord?.id!==input.founderAccountId||staged.plan?.selectedPrimary?.runtimeKey!==input.founderAccountId||
    hash(JSON.stringify(staged.primaryRecord))!==staged.plan.selectedPrimary.sha256)throw new Error('Stage does not match the verified founder/source registry');
  const cp=staged.sharedConversation;
  if(cp?.brainId!=='legacy-runtime:'+input.founderAccountId||!Array.isArray(cp.allowedAccounts)||
    cp.allowedAccounts.some((id:string)=>!input.authenticatedAccountIds.includes(id)))throw new Error('Unknown staged account or brain binding');
  const runtime=new SharedBrainConversationEngine(cp.brainId,cp.allowedAccounts,input.primary.brain);
  await runtime.restore(cp);
  return SharedBrainPersistence.open(runtime,{primaryAccountId:input.founderAccountId,
    file:path.join(input.dataDirectory,'shared_brain_session.json'),initializeIfMissing:true});
}
