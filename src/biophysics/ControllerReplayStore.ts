/** Explicit opt-in storage of isolated numeric replay inputs. No account database access. */
import {openSync,closeSync,writeFileSync,fsyncSync,readFileSync,fstatSync,unlinkSync} from 'node:fs';
import {ReplayableBrainSession} from './ReplayableBrainSession';
const MAX_BYTES=64*1024*1024;
export function saveControllerReplay(path:string,session:ReplayableBrainSession):void{
 const data=JSON.stringify(session.exportJournal());
 if(Buffer.byteLength(data)>MAX_BYTES)throw new Error('Replay file too large');
 // Exclusive creation: never overwrite an earlier recovery journal.
 const fd=openSync(path,'wx',0o600);let complete=false;
 try{writeFileSync(fd,data,'utf8');fsyncSync(fd);complete=true;}
 finally{closeSync(fd);if(!complete)unlinkSync(path);}
}
export async function loadControllerReplay(path:string,options:Parameters<typeof ReplayableBrainSession.restore>[1]={}){
 const fd=openSync(path,'r');let data:string;
 try{const size=fstatSync(fd).size;if(size<=0||size>MAX_BYTES)throw new Error('Invalid replay file size');data=readFileSync(fd,'utf8');}
 finally{closeSync(fd);}
 return ReplayableBrainSession.restore(JSON.parse(data),options);
}
