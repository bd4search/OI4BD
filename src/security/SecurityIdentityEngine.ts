/** @license SPDX-License-Identifier: Apache-2.0
 * OI4BD Security Identity Engine.
 * Credentials/authorization remain cryptographically verifiable and separate from neural memory.
 */
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

export type SecurityRole = 'founder' | 'user';
export interface AccountRecord { id:string; username:string; displayName:string; role:SecurityRole; salt:string; passwordHash:string; createdAt:string; disabled:boolean; }
interface Registry { version:1; accounts:AccountRecord[]; }

const normalize=(s:string)=>s.trim().toLowerCase();
const hash=(password:string,salt:string)=>crypto.scryptSync(password,salt,32).toString('hex');

export class SecurityIdentityEngine {
 private static readonly file=path.resolve(process.cwd(),'data','security_identity_registry.json');
 private accounts=new Map<string,AccountRecord>();
 private sessions=new Map<string,{accountId:string;expiresAt:number}>();
 private failures=new Map<string,{count:number;until:number}>();
 constructor(){this.load();this.bootstrapFounder();}
 private load(){try{const x=JSON.parse(fs.readFileSync(SecurityIdentityEngine.file,'utf8')) as Registry;for(const a of x.accounts||[])this.accounts.set(a.id,a);}catch{}}
 private persist(){fs.mkdirSync(path.dirname(SecurityIdentityEngine.file),{recursive:true});fs.writeFileSync(SecurityIdentityEngine.file,JSON.stringify({version:1,accounts:[...this.accounts.values()]},null,2),'utf8');}
 private bootstrapFounder(){
  const username=normalize(process.env.OI_FOUNDER_USERNAME||'DevObaydulbc');
  const password=process.env.OI_FOUNDER_PASSWORD;
  if(!password)return;
  const id='founder:devobaydulbc';
  if(!this.accounts.has(id)){const salt=crypto.randomBytes(16).toString('hex');this.accounts.set(id,{id,username,displayName:'DevObaydulbc',role:'founder',salt,passwordHash:hash(password,salt),createdAt:new Date().toISOString(),disabled:false});this.persist();}
 }
 public createUser(username:string,password:string,displayName?:string){
  const u=normalize(username);if(!/^[a-z0-9_.-]{3,32}$/.test(u))throw new Error('Username format invalid');
  if(password.length<12)throw new Error('Password must be at least 12 characters');
  if(u===normalize(process.env.OI_FOUNDER_USERNAME||'DevObaydulbc'))throw new Error('Founder identity is reserved');
  if([...this.accounts.values()].some(a=>a.username===u))throw new Error('Username already exists');
  const salt=crypto.randomBytes(16).toString('hex'),id='user:'+crypto.randomUUID();
  const a={id,username:u,displayName:(displayName||u).trim().slice(0,80),role:'user' as const,salt,passwordHash:hash(password,salt),createdAt:new Date().toISOString(),disabled:false};
  this.accounts.set(id,a);this.persist();return this.publicAccount(a);
 }
 public login(username:string,password:string){
  const key=normalize(username),now=Date.now(),f=this.failures.get(key);
  if(f&&f.until>now)throw new Error('Too many failed attempts; try again later');
  const a=[...this.accounts.values()].find(x=>x.username===key&&!x.disabled);
  if(!a||hash(password,a.salt)!==a.passwordHash){const n=(f?.count||0)+1;this.failures.set(key,{count:n,until:n>=5?now+15*60_000:now+5_000});throw new Error('Invalid credentials');}
  this.failures.delete(key);const token=crypto.randomBytes(32).toString('base64url');this.sessions.set(token,{accountId:a.id,expiresAt:now+8*60*60_000});return {token,account:this.publicAccount(a)};
 }
 public authenticate(token?:string){if(!token)return null;const s=this.sessions.get(token);if(!s||s.expiresAt<Date.now()){if(s)this.sessions.delete(token);return null;}const a=this.accounts.get(s.accountId);return a&&!a.disabled?this.publicAccount(a):null;}
 public logout(token?:string){if(token)this.sessions.delete(token);}
 public listAccounts(){return [...this.accounts.values()].map(a=>this.publicAccount(a));}
 public setDisabled(id:string,disabled:boolean){const a=this.accounts.get(id);if(!a||a.role==='founder')throw new Error('Account not found or immutable founder');a.disabled=disabled;this.persist();return this.publicAccount(a);}
 private publicAccount(a:AccountRecord){return {id:a.id,username:a.username,displayName:a.displayName,role:a.role,createdAt:a.createdAt,disabled:a.disabled};}
}
