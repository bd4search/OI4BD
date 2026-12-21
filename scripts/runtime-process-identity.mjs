import path from 'node:path';
import {execFileSync} from 'node:child_process';
/** PID reuse after reboot must never authorize stopping an unrelated process. */
export function matchesRuntimeProcess(record,entrypoint,nodePath=process.execPath){
 if(!record)return false;
 if(typeof record.Name!=='string')throw Error('Runtime process identity unavailable');
 if(record.Name.toLowerCase()!==path.basename(nodePath).toLowerCase())return false;
 if(typeof record.ExecutablePath!=='string'||typeof record.CommandLine!=='string')throw Error('Runtime process identity unavailable');
 if(record.ExecutablePath.toLowerCase()!==nodePath.toLowerCase())return false;
 // Match a whole quoted/unquoted argument, not another project's path prefix.
 const expected=entrypoint.toLowerCase().replaceAll('\\','/');
 const args=record.CommandLine.toLowerCase().replaceAll('\\','/').match(/"[^"]*"|[^\s]+/g)??[];
 return args.some(a=>a.replace(/^"|"$/g,'')===expected);
}
export function runtimeProcessAlive(pid,entrypoint){
 if(!Number.isSafeInteger(pid)||pid<=0)return false;
 if(process.platform!=='win32'){
  try{process.kill(pid,0);return true;}catch(e){if(e.code==='ESRCH')return false;throw Error('Cannot verify runtime process ownership/visibility');}
 }
 const shell=path.join(process.env.SystemRoot??'C:/Windows','System32/WindowsPowerShell/v1.0/powershell.exe');
 const command=`$ErrorActionPreference='Stop'; $p=Get-CimInstance Win32_Process -Filter 'ProcessId=${pid}'; if($null -eq $p){'null'}else{$p | Select-Object Name,ExecutablePath,CommandLine | ConvertTo-Json -Compress}`;
 try{return matchesRuntimeProcess(JSON.parse(execFileSync(shell,['-NoProfile','-NonInteractive','-Command',command],{encoding:'utf8',timeout:15000,windowsHide:true})),entrypoint);}
 catch{throw Error('Cannot verify runtime process ownership/visibility');}
}
