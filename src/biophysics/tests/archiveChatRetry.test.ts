import assert from 'node:assert/strict';
import {test} from 'node:test';
import {archiveRetryBinding,archiveRetryEligible,postArchiveChat,uncertainArchiveResponse,type ArchiveChatRetry} from '../../utils/archiveChatRetry';
const request:ArchiveChatRetry={operationId:'12345678-1234-4234-8234-123456789abc',message:'মনে রাখো: সংখ্যা ০ = বাংলা শূন্য',accountId:'alice',brainId:'main'};
const response=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}});
test('only explicit learn commands without inquiry context are eligible for manual archive retry',()=>{
  assert.equal(archiveRetryEligible(request.message),true);assert.equal(archiveRetryEligible('remember: marker 0 = zero'),true);
  for(const text of ['hello','recall: marker','remember: empty = ','document: marker'])assert.equal(archiveRetryEligible(text),false);
  assert.equal(archiveRetryEligible(request.message,'inquiry-1'),false);
});
test('a successful verified binding is read-only and carries no private text',async()=>{
  const seen:string[]=[];const result=await archiveRetryBinding(async(url,options)=>{
    seen.push(url);assert.equal(options?.credentials,'same-origin');assert.equal(options?.cache,'no-store');assert.equal(options?.body,undefined);
    return response(url==='/api/auth/me'?{account:{id:'alice'}}:{mode:'shared-preview',brainId:'main',explicitArchiveIdempotency:'v1'});
  });assert.deepEqual(result,{accountId:'alice',brainId:'main'});assert.equal(seen.length,2);
});
test('network failure never triggers automatic replay; manual replay preserves exactly the UUID and message',async()=>{
  const posts:RequestInit[]=[];
  await assert.rejects(postArchiveChat(request,false,async(_url,init)=>{posts.push(init!);throw new TypeError('lost acknowledgement');}));assert.equal(posts.length,1);
  const answer=await postArchiveChat(request,true,async(url,init)=>{
    if(url==='/api/auth/me')return response({account:{id:'alice'}});
    if(url==='/api/brain/runtime-contract')return response({mode:'shared-preview',brainId:'main',explicitArchiveIdempotency:'v1'});
    posts.push(init!);return response({success:true});
  });assert.equal(answer.status,200);assert.equal(posts.length,2);assert.equal(posts[0].body,posts[1].body);
  for(const p of posts){const headers=new Headers(p.headers);assert.equal(headers.get('x-idempotency-key'),request.operationId);assert.equal(headers.get('x-oi-expected-account'),'alice');assert.equal(headers.get('x-oi-expected-brain'),'main');}
});
test('account or brain change stops replay before any private POST',async()=>{
  for(const change of [{account:'bob',brain:'main'},{account:'alice',brain:'other'}]){
    let posts=0;await assert.rejects(postArchiveChat(request,true,async url=>{
      if(url==='/api/auth/me')return response({account:{id:change.account}});
      if(url==='/api/brain/runtime-contract')return response({mode:'shared-preview',brainId:change.brain,explicitArchiveIdempotency:'v1'});
      posts++;return response({});
    }),/identity changed/);assert.equal(posts,0);
  }
});
test('missing auth or idempotency contract never permits a claimed safe replay',async()=>{
  await assert.rejects(archiveRetryBinding(async()=>response({},401)),/unavailable/);
  await assert.rejects(archiveRetryBinding(async url=>response(url==='/api/auth/me'?{account:{id:'alice'}}:{mode:'compatibility',brainId:'main'})),/unconfirmed/);
  let touched=false;await assert.rejects(postArchiveChat({...request,operationId:'invalid'},true,async()=>{touched=true;return response({});}));assert.equal(touched,false);
});
test('failure classification distinguishes uncertain commit from validation/auth/binding rejection',()=>{
  for(const status of [0,200,500,503])assert.equal(uncertainArchiveResponse(status),true);
  for(const status of [400,401,403,409,422])assert.equal(uncertainArchiveResponse(status),false);
});
