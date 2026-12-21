import {test} from 'node:test';import assert from 'node:assert/strict';import http from 'node:http';
import {drainHttpServer} from '../../server/drainHttpServer';
test('an unfinished HTTP response cannot indefinitely block shutdown before checkpoint',async()=>{
 const server=http.createServer((_req,res)=>{res.writeHead(200);res.write('unfinished response');});
 await new Promise<void>(resolve=>server.listen(0,'127.0.0.1',resolve));
 const port=(server.address() as any).port;
 const req=http.get('http://127.0.0.1:'+port);req.on('error',()=>{});
 await new Promise<void>(resolve=>req.once('response',res=>{res.on('error',()=>{});res.resume();resolve();}));
 let checkpoint=false;try{await drainHttpServer(server,20,1000);checkpoint=true;assert.equal(server.listening,false);assert.equal(checkpoint,true);}finally{req.destroy();server.closeAllConnections();}
});
test('completed responses drain normally and invalid budgets cannot stop a listener',async()=>{
 const server=http.createServer((_req,res)=>res.end('ok'));
 await new Promise<void>(resolve=>server.listen(0,'127.0.0.1',resolve));
 assert.throws(()=>drainHttpServer(server,10,10),/INVALID/);assert.equal(server.listening,true);
 await drainHttpServer(server,20,1000);assert.equal(server.listening,false);
});
