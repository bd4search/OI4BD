import assert from 'node:assert/strict';
import {test} from 'node:test';
import {waitForLocalHttp,LocalHttpProbeError} from '../../utils/waitForLocalHttp';
const url='http://127.0.0.1:3000/api/auth/me';
const code=(expected:string)=>(e:unknown)=>e instanceof LocalHttpProbeError&&e.code===expected;
test('permission denial is identified immediately, including nested aggregate errors, without private messages',async()=>{
 for(const error of [{code:'EACCES'},{cause:{code:'EPERM'}},{cause:{errors:[{code:'ECONNREFUSED'},{cause:{code:'EACCES'}}]}}]){
  let calls=0;await assert.rejects(()=>waitForLocalHttp(url,{request:async()=>{calls++;throw {...error,message:'PRIVATE'};}}),e=>{
   assert.ok(!String(e).includes('PRIVATE'));return code('network-permission-denied')(e);
  });assert.equal(calls,1);
 }
});
test('transient connection failure retries but success requires a real successful response',async()=>{
 let calls=0;await waitForLocalHttp(url,{intervalMs:0,request:async function(this:unknown){
  assert.equal(this,globalThis);if(++calls===1)throw {cause:{code:'ECONNREFUSED'}};return new Response('{}');
 }});assert.equal(calls,2);
 await assert.rejects(()=>waitForLocalHttp(url,{timeoutMs:5,intervalMs:0,request:async()=>new Response('',{status:503})}),code('not-ready'));
});
test('exited child, abort and invalid target/budgets fail without contacting a remote endpoint',async()=>{
 const request:typeof fetch=async()=>{throw new Error('must not call');};
 await assert.rejects(()=>waitForLocalHttp(url,{hasExited:()=>true,request}),code('server-exited'));
 const c=new AbortController();c.abort();await assert.rejects(()=>waitForLocalHttp(url,{signal:c.signal,request}),code('cancelled'));
 for(const target of ['https://example.com','http://example.com','http://user:secret@127.0.0.1'])await assert.rejects(()=>waitForLocalHttp(target,{request}));
 await assert.rejects(()=>waitForLocalHttp(url,{timeoutMs:Infinity,request}));
});
