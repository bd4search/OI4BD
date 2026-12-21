import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
const digest=(bytes:crypto.BinaryLike)=>crypto.createHash('sha256').update(bytes).digest('hex');
const args=process.argv.slice(2),flags=new Map<string,string>();
let stage:string|undefined;
try{
  for(let i=0;i<args.length;i++){
    const key=args[i];
    if(key==='--offline-copy-confirmed'){if(flags.has(key))throw new Error('Duplicate flag');flags.set(key,'yes');continue;}
    if(!['--input','--output','--primary','--allow'].includes(key)||flags.has(key)||!args[i+1]||args[i+1].startsWith('--'))throw new Error('Invalid or duplicate option');
    flags.set(key,args[++i]);
  }
  if(flags.size!==5)throw new Error('Required: --input <offline-registry-copy> --output <NEW-folder> --primary <account-id> --allow <comma-separated-account-ids> --offline-copy-confirmed');
  const input=path.resolve(flags.get('--input')!),output=path.resolve(flags.get('--output')!),primary=flags.get('--primary')!;
  const allowed=flags.get('--allow')!.split(',');
  if(fs.existsSync(output))throw new Error('Output must be a new folder; existing files are never overwritten');
  const raw=fs.readFileSync(input),sourceDigest=digest(raw),registry=JSON.parse(raw.toString('utf8'));
  if(registry.version!==7||!Array.isArray(registry.people)||!registry.people.some((p:any)=>p.id===primary))throw new Error('Expected a v7 registry containing the explicitly selected primary');
  stage=fs.mkdtempSync(path.join(os.tmpdir(),'oi-shared-prepare-'));
  fs.writeFileSync(path.join(stage,'person_brain_engrams.json'),raw,{flag:'wx',mode:0o600});
  // Dynamic imports AFTER isolation: no fallback to the live data directory.
  process.env.NW_DATA_DIR=stage;
  const {PersonBrainSessionEngine}=await import('../src/biophysics/PersonBrainSessionEngine');
  const {SharedBrainConversationEngine}=await import('../src/biophysics/SharedBrainConversationEngine');
  const {planBrainIdentityTransition}=await import('../src/biophysics/BrainIdentityTransition');
  const loaded=new PersonBrainSessionEngine(),main=loaded.get(primary),brainId='legacy-runtime:'+primary;
  const before=digest(JSON.stringify(main.brain.getNeocortex().exportMembraneCheckpoint()));
  const shared=await SharedBrainConversationEngine.fromPrimary({brainId,primaryAccountId:primary,allowedAccounts:allowed,brain:main.brain,
    phase1:main.cognitive.exportState(),phase2:main.cognitive.exportPhase2State(),
    legacyUserIdentity:main.cortex.getLearnedUserIdentity(),legacyBrainName:main.cortex.getBrainName()});
  const checkpoint=await shared.checkpoint(),after=digest(JSON.stringify(main.brain.getNeocortex().exportMembraneCheckpoint()));
  if(before!==after||digest(fs.readFileSync(input))!==sourceDigest||digest(fs.readFileSync(path.join(stage,'person_brain_engrams.json')))!==sourceDigest)throw new Error('Input or selected membrane owner changed during staging');
  const inventory=registry.people.map((p:any)=>({runtimeKey:p.id,sha256:digest(JSON.stringify(p))}));
  const plan=planBrainIdentityTransition({brainId,primaryRuntimeKey:primary,inventory});
  const primaryRecord=registry.people.find((p:any)=>p.id===primary);
  const artifact=JSON.stringify({schema:'oi.shared-primary-staging.v1',sourceRegistrySha256:sourceDigest,primaryRecord,
    sharedConversation:checkpoint,plan,primaryMembranesUnchanged:true,fullBrainRecovery:false,liveMigrationApplied:false},null,2);
  // READY.json is the completion marker. A failed write never promotes a live
  // registry; an incomplete new folder must not be treated as a valid stage.
  fs.mkdirSync(output);fs.writeFileSync(path.join(output,'staged-primary.json'),artifact,{flag:'wx',mode:0o600});
  fs.writeFileSync(path.join(output,'READY.json'),JSON.stringify({schema:'oi.shared-primary-staging-receipt.v1',artifactSha256:digest(artifact),
    sourceRegistrySha256:sourceDigest,sourceQuiescence:'caller-asserted-offline-copy-not-independently-verified',
    otherOwnersMerged:false,liveMigrationApplied:false,liveDeployment:false,fullBrainRecovery:false},null,2),{flag:'wx',mode:0o600});
  console.log('STAGED ONLY: primary preserved; sources retained; no live deployment or registry replacement.');
  console.log('Output: '+output);
}catch(error){console.error(error instanceof Error?error.message:'Offline staging failed');process.exitCode=1;}
finally{
  if(stage&&path.dirname(stage)===os.tmpdir()&&path.basename(stage).startsWith('oi-shared-prepare-'))fs.rmSync(stage,{recursive:true,force:true});
}
