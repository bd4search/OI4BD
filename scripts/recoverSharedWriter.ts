import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
const args=process.argv.slice(2),flags=new Map<string,string>();let isolation:string|undefined;
try{
  for(let i=0;i<args.length;i++){
    const key=args[i];if(flags.has(key))throw new Error('Duplicate option');
    if(['--check','--recover','--offline-runtime-confirmed','--legacy-same-host-confirmed'].includes(key)){flags.set(key,'yes');continue;}
    if(!['--file','--expected-sha256'].includes(key)||!args[i+1]||args[i+1].startsWith('--'))throw new Error('Invalid option');flags.set(key,args[++i]);
  }
  const target=flags.get('--file');
  if(!target||!path.isAbsolute(target)||flags.has('--check')===flags.has('--recover'))throw new Error('Use --check --file <absolute-file> OR --recover --file <absolute-file> --expected-sha256 <digest> --offline-runtime-confirmed');
  if(!fs.lstatSync(target).isFile()||fs.lstatSync(target).isSymbolicLink()||fs.statSync(target).size>64*1024*1024)throw new Error('Expected a bounded ordinary snapshot file');
  // Isolate dependency data paths before model imports. No live account lookup.
  isolation=fs.mkdtempSync(path.join(os.tmpdir(),'oi-lock-validator-'));process.env.NW_DATA_DIR=isolation;
  const {OrganicBrain}=await import('../src/biophysics/OrganicBrain');
  const {SharedBrainConversationEngine}=await import('../src/biophysics/SharedBrainConversationEngine');
  const {SharedBrainPersistence}=await import('../src/biophysics/SharedBrainPersistence');
  const {recoverSharedWriterLock}=await import('../src/biophysics/recoverSharedWriterLock');
  const verify=async(file:string)=>{
    let parsed:any;try{parsed=JSON.parse(fs.readFileSync(file,'utf8'));}catch{throw new Error('Invalid snapshot JSON');}
    const cp=parsed?.payload?.conversation,primary=parsed?.payload?.primaryAccountId;
    const runtime=new SharedBrainConversationEngine(cp?.brainId,cp?.allowedAccounts,new OrganicBrain());
    return SharedBrainPersistence.validateRecoveryFile(runtime,{primaryAccountId:primary,file});
  };
  if(flags.has('--check')){
    const checked=await verify(target);console.log(JSON.stringify({status:'VALIDATED_OFFLINE_SNAPSHOT',sha256:checked.sha256,lockPresent:fs.existsSync(target+'.lock'),serverStarted:false,fullBrainRecovery:false}));
  }else{
    const result=await recoverSharedWriterLock({file:target,expectedSha256:flags.get('--expected-sha256')??'',offlineRuntimeConfirmed:flags.has('--offline-runtime-confirmed'),
      legacySameHostConfirmed:flags.has('--legacy-same-host-confirmed'),verifySnapshot:verify});
    console.log('LOCK QUARANTINED; original snapshot unchanged. No server was started.');console.log('Verified recovery backup: '+result.backupDirectory);
  }
}catch(error){console.error(error instanceof Error?error.message:'Shared writer recovery was not confirmed');process.exitCode=1;}
finally{
  if(isolation&&path.dirname(isolation)===os.tmpdir()&&path.basename(isolation).startsWith('oi-lock-validator-'))fs.rmSync(isolation,{recursive:true,force:true});
}
