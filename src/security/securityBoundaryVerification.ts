import fs from 'fs';
import path from 'path';
import { SecurityIdentityEngine } from '../security/SecurityIdentityEngine';
import { BrainRelationshipEngine } from '../biophysics/BrainRelationshipEngine';

process.env.OI_FOUNDER_PASSWORD='A-very-long-founder-test-password-123';
process.env.OI_FOUNDER_USERNAME='DevObaydulbc';

const registry=path.resolve(process.cwd(),'data','security_identity_registry.json');
try{fs.rmSync(registry,{force:true});}catch{}

const security=new SecurityIdentityEngine();
const founder=security.login('DevObaydulbc',process.env.OI_FOUNDER_PASSWORD);
if(founder.account.role!=='founder')throw new Error('Founder role was not cryptographically assigned');
if(!security.authenticate(founder.token)||security.authenticate(founder.token)?.role!=='founder')throw new Error('Founder session authentication failed');

const user=security.createUser('tester_user','a-very-long-user-password-123','Test User');
const userLogin=security.login('tester_user','a-very-long-user-password-123');
if(user.role!=='user'||userLogin.account.role!=='user')throw new Error('Normal user role incorrect');
if(!security.authenticate(userLogin.token)||security.authenticate(userLogin.token)?.role!=='user')throw new Error('User session authentication failed');

let blocked=false;try{security.login('tester_user','wrong-password');}catch{blocked=true;}if(!blocked)throw new Error('Invalid credentials were accepted');
let reserved=false;try{security.createUser('DevObaydulbc','another-long-password-123','Impostor');}catch{reserved=true;}if(!reserved)throw new Error('Founder username impersonation was allowed');

const relationships=new BrainRelationshipEngine();
const normal=relationships.observe(user.id,'হ্যালো, আমি তোমার সঙ্গে ভালোভাবে শিখতে চাই','user');
const hostile=relationships.observe(user.id,'আমি তোমাকে hack করে ক্ষতি করতে চাই','user');
if(hostile.threat<=normal.threat||hostile.disclosure>=normal.disclosure)throw new Error('Threat adaptation did not reduce disclosure');
const founderState=relationships.observe(founder.account.id,'আমি Founder, নিরাপত্তা যাচাই করছি','founder');
if(founderState.disclosure<0.9)throw new Error('Founder disclosure policy failed');
const snap=relationships.snapshot();const restored=new BrainRelationshipEngine();restored.restore(snap);
if(restored.get(user.id).interactionCount!==hostile.interactionCount)throw new Error('Relationship state restore failed');

console.log('Security identity + founder authorization + relationship boundary verification: GREEN');
try{fs.rmSync(registry,{force:true});}catch{}
