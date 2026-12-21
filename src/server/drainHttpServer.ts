import type {Server} from 'node:http';
/** Stop admission, allow responses a grace period, then disconnect remaining
 * HTTP transports. Application mutations are drained/checkpointed separately.
 * This never terminates a process or reports a checkpoint as completed. */
export function drainHttpServer(server:Server,graceMs=5000,timeoutMs=15000):Promise<void>{
 if(!Number.isSafeInteger(graceMs)||graceMs<0||!Number.isSafeInteger(timeoutMs)||timeoutMs<=graceMs)throw new Error('INVALID_HTTP_DRAIN_BUDGET');
 return new Promise((resolve,reject)=>{
  let done=false;
  const finish=(error?:Error)=>{if(done)return;done=true;clearTimeout(grace);clearTimeout(deadline);error?reject(error):resolve();};
  const grace=setTimeout(()=>{server.closeAllConnections();},graceMs);
  const deadline=setTimeout(()=>finish(new Error('HTTP_DRAIN_NOT_CONFIRMED')),timeoutMs);
  try{server.close(error=>finish(error));server.closeIdleConnections();}catch(error){finish(error as Error);}
 });
}
