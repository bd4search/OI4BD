import {parseMemoryCommand} from './explicitMemoryCommand';
export interface ArchiveChatRetry {operationId:string;message:string;accountId:string;brainId:string;}
type Fetcher=(input:string,init?:RequestInit)=>Promise<Response>;
export function archiveRetryEligible(message:string,inquiryId?:string){return inquiryId===undefined&&parseMemoryCommand(message)?.kind==='learn';}
export async function archiveRetryBinding(fetcher:Fetcher=fetch){
  const options={credentials:'same-origin' as const,cache:'no-store' as const,signal:AbortSignal.timeout(8000)};
  const [auth,contract]=await Promise.all([fetcher('/api/auth/me',options),fetcher('/api/brain/runtime-contract',options)]);
  if(!auth.ok||!contract.ok)throw new Error('Archive retry binding unavailable');
  const a=await auth.json(),c=await contract.json();
  if(typeof a?.account?.id!=='string'||!a.account.id||typeof c?.brainId!=='string'||!c.brainId||
    c.mode!=='shared-preview'||c.explicitArchiveIdempotency!=='v1')throw new Error('Archive retry contract unconfirmed');
  return {accountId:a.account.id as string,brainId:c.brainId as string};
}
/** Volatile caller-owned request only: never writes text to browser storage.
 * No automatic retry, cross-account fallback or provider substitution. */
export async function postArchiveChat(request:ArchiveChatRetry,retry=false,fetcher:Fetcher=fetch){
  if(!archiveRetryEligible(request.message)||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/u.test(request.operationId)||
    !request.accountId||!request.brainId)throw new Error('Invalid archive retry request');
  if(retry){const current=await archiveRetryBinding(fetcher);if(current.accountId!==request.accountId||current.brainId!==request.brainId)throw new Error('Archive retry identity changed');}
  return fetcher('/api/brain/chat',{method:'POST',credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(45000),
    headers:{'Content-Type':'application/json','x-idempotency-key':request.operationId,'x-oi-expected-account':request.accountId,'x-oi-expected-brain':request.brainId},
    body:JSON.stringify({message:request.message})});
}
export const uncertainArchiveResponse=(httpStatus:number)=>httpStatus===0||httpStatus===200||httpStatus>=500;
