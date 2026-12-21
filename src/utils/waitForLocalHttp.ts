export type LocalHttpProbeCode='network-permission-denied'|'server-exited'|'not-ready'|'cancelled';
export class LocalHttpProbeError extends Error {
 constructor(public readonly code:LocalHttpProbeCode){
  super(code==='network-permission-denied'?'Local HTTP probe blocked by execution permissions (EACCES/EPERM).':`Local HTTP probe: ${code}`);
  this.name='LocalHttpProbeError';
 }
}
function permissionDenied(error:unknown,seen=new Set<unknown>()):boolean{
 if(!error||typeof error!=='object'||seen.has(error)||seen.size>16)return false;seen.add(error);
 const e=error as {code?:unknown;cause?:unknown;errors?:unknown};
 return e.code==='EACCES'||e.code==='EPERM'||permissionDenied(e.cause,seen)||
  (Array.isArray(e.errors)&&e.errors.some(x=>permissionDenied(x,seen)));
}
/** Read-only loopback readiness check. Denial is a failure, never a skipped/pass test. */
export async function waitForLocalHttp(url:string,options:{timeoutMs?:number;attemptTimeoutMs?:number;intervalMs?:number;
 signal?:AbortSignal;hasExited?:()=>boolean;request?:typeof fetch}={}):Promise<void>{
 const target=new URL(url);
 if(target.protocol!=='http:'||!['127.0.0.1','localhost','[::1]'].includes(target.hostname)||target.username||target.password)
  throw new Error('HTTP probe requires a loopback URL without credentials');
 const timeout=options.timeoutMs??10000,attempt=options.attemptTimeoutMs??500,interval=options.intervalMs??100;
 if(![timeout,attempt,interval].every(Number.isFinite)||timeout<=0||timeout>60000||attempt<=0||attempt>60000||interval<0||interval>1000)
  throw new Error('Invalid local HTTP probe budget');
 const start=performance.now(),request=options.request??globalThis.fetch;
 while(performance.now()-start<timeout){
  if(options.signal?.aborted)throw new LocalHttpProbeError('cancelled');
  if(options.hasExited?.())throw new LocalHttpProbeError('server-exited');
  const deadline=AbortSignal.timeout(Math.max(1,Math.ceil(Math.min(attempt,timeout-(performance.now()-start)))));
  try{
   const result=await request.call(globalThis,url,{signal:options.signal?AbortSignal.any([options.signal,deadline]):deadline});
   const ready=result.ok;await result.body?.cancel();
   if(options.signal?.aborted)throw new LocalHttpProbeError('cancelled');
   if(ready)return;
  }catch(error){
   if(options.signal?.aborted)throw new LocalHttpProbeError('cancelled');
   if(permissionDenied(error))throw new LocalHttpProbeError('network-permission-denied');
  }
  await new Promise(resolve=>setTimeout(resolve,Math.min(interval,Math.max(0,timeout-(performance.now()-start)))));
 }
 throw new LocalHttpProbeError('not-ready');
}
