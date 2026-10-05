import React,{useEffect,useState} from 'react';
import {Brain,LogIn,UserPlus,ShieldCheck,Loader2,Eye,EyeOff} from 'lucide-react';
import {BrainDialogue} from './BrainDialogue';

export interface AuthAccount{ id:string; username:string; displayName:string; role:'founder'|'user'; }

async function api(path:string,body?:unknown){
 const controller=new AbortController();
 const timer=window.setTimeout(()=>controller.abort(),15000);
 try{
  const r=await fetch(path,{
   method:body?'POST':'GET',
   headers:body?{'Content-Type':'application/json'}:undefined,
   body:body?JSON.stringify(body):undefined,
   credentials:'same-origin',
   cache:'no-store',
   signal:controller.signal,
  });
  const text=await r.text();
  let d:any={};
  try{d=text?JSON.parse(text):{};}catch{d={error:text||'সার্ভার JSON উত্তর দেয়নি'};}
  if(!r.ok)throw new Error(d.error||`অনুরোধ ব্যর্থ হয়েছে (HTTP ${r.status})`);
  return d;
 }catch(err){
  if(err instanceof DOMException&&err.name==='AbortError')throw new Error('সার্ভার থেকে ১৫ সেকেন্ডের মধ্যে উত্তর পাওয়া যায়নি। আবার চেষ্টা করুন।');
  if(err instanceof TypeError)throw new Error('সার্ভারের সঙ্গে সংযোগ করা যায়নি। ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।');
  throw err;
 }finally{window.clearTimeout(timer);}
}

export const AuthGate:React.FC<{children:React.ReactNode}>=({children})=>{
 const [account,setAccount]=useState<AuthAccount|null>(null);
 const [mode,setMode]=useState<'login'|'create'>('login');
 const [username,setUsername]=useState('');
 const [password,setPassword]=useState('');
 const [displayName,setDisplayName]=useState('');
 const [error,setError]=useState('');
 const [loading,setLoading]=useState(true);
 const [showPassword,setShowPassword]=useState(false);

 useEffect(()=>{api('/api/auth/me').then(d=>setAccount(d.account||null)).catch(()=>{}).finally(()=>setLoading(false));},[]);

 const changeMode=(next:'login'|'create')=>{
  setMode(next);
  setError('');
  setShowPassword(false);
 };

 const submit=async(e:React.FormEvent)=>{
  e.preventDefault();
  setError('');
  const cleanUsername=username.trim();
  if(!cleanUsername){setError('Username দিন।');return;}
  if(mode==='create'&&!/^[a-z0-9_.-]{3,32}$/i.test(cleanUsername)){setError('Username ৩–৩২ অক্ষরের হতে হবে: ইংরেজি অক্ষর, সংখ্যা, _, ., - ব্যবহার করুন।');return;}
  if(!password){setError('Password দিন।');return;}
  if(password.length<12){setError('Password কমপক্ষে ১২ অক্ষরের হতে হবে।');return;}
  setLoading(true);
  try{
   const d=await api(mode==='login'?'/api/auth/login':'/api/auth/create',{username:cleanUsername,password,displayName});
   if(!d?.account)throw new Error('সার্ভার সফল উত্তর দিয়েছে, কিন্তু account তথ্য পাওয়া যায়নি।');
   setAccount(d.account);
   setPassword('');
   setError('');
  }catch(err){setError((err as Error).message||'অনুরোধ ব্যর্থ হয়েছে।');}
  finally{setLoading(false);}
 };

 const logout=async()=>{await api('/api/auth/logout',{}).catch(()=>{});setAccount(null);};

 if(loading&&!account)return <div className="min-h-screen bg-slate-950 text-slate-200 flex items-center justify-center"><Loader2 className="animate-spin"/></div>;

 if(!account)return <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
  <form onSubmit={submit} noValidate className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
   <div className="flex items-center gap-3">
    <div className="w-11 h-11 rounded-xl bg-indigo-700 flex items-center justify-center"><Brain/></div>
    <div><h1 className="font-bold text-lg">Organic Brain</h1><p className="text-xs text-slate-400">প্রথমে পরিচয় যাচাই করুন</p></div>
   </div>

   <div className="grid grid-cols-2 gap-2 p-1 bg-slate-950 border border-slate-800 rounded-xl">
    <button type="button" onClick={()=>changeMode('login')} className={`rounded-lg py-2 text-sm font-semibold transition ${mode==='login'?'bg-cyan-600 text-white':'text-slate-400 hover:text-white'}`}><LogIn className="inline w-4 h-4 mr-1"/>Login</button>
    <button type="button" onClick={()=>changeMode('create')} className={`rounded-lg py-2 text-sm font-semibold transition ${mode==='create'?'bg-indigo-600 text-white':'text-slate-400 hover:text-white'}`}><UserPlus className="inline w-4 h-4 mr-1"/>Create Account</button>
   </div>

   {mode==='create'&&<input value={displayName} onChange={e=>setDisplayName(e.target.value)} placeholder="প্রদর্শিত নাম" autoComplete="name" className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"/>}
   <input value={username} onChange={e=>setUsername(e.target.value)} autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="username" placeholder="Username" className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"/>
   <div className="relative">
    <input type={showPassword?'text':'password'} value={password} onChange={e=>setPassword(e.target.value)} autoComplete={mode==='login'?'current-password':'new-password'} placeholder="Password (কমপক্ষে ১২ অক্ষর)" className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 pr-11 text-sm"/>
    <button type="button" onClick={()=>setShowPassword(v=>!v)} aria-label={showPassword?'Password লুকান':'Password দেখান'} className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-white">{showPassword?<EyeOff className="w-4 h-4"/>:<Eye className="w-4 h-4"/>}</button>
   </div>

   {error&&<div role="alert" className="text-xs text-rose-300 bg-rose-950/60 border border-rose-800 rounded-lg p-3">{error}</div>}

   <button type="submit" disabled={loading} className="w-full bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 rounded-lg py-2.5 font-semibold flex items-center justify-center gap-2">
    {loading?<Loader2 className="w-4 h-4 animate-spin"/>:(mode==='login'?<LogIn className="w-4 h-4"/>:<UserPlus className="w-4 h-4"/>)}
    {loading?'যাচাই হচ্ছে...':mode==='login'?'Login':'Create Account'}
   </button>

   <div className="text-[10px] text-slate-500 flex items-center gap-2"><ShieldCheck className="w-3 h-3"/>পরিচয় ও Brain-এর ব্যক্তিগত স্মৃতি আলাদা নিরাপত্তা সীমার মধ্যে রাখা হয়।</div>
  </form>
 </div>;

 if(account.role==='user')return <div className="min-h-screen bg-slate-950 p-3 sm:p-6 text-slate-100"><div className="max-w-5xl mx-auto"><div className="flex items-center justify-between mb-3"><div className="text-xs text-slate-400">স্বাগতম, <span className="text-white font-semibold">{account.displayName}</span></div><button onClick={logout} className="text-xs text-slate-400 hover:text-white">Logout</button></div><BrainDialogue canTrain={false}/></div></div>;

 return <div className="min-h-screen bg-slate-950"><div className="h-9 px-3 flex items-center justify-end border-b border-slate-800 bg-slate-950 text-xs text-slate-400 gap-3"><span className="text-emerald-400">Founder verified: {account.displayName}</span><button onClick={logout} className="hover:text-white">Logout</button></div>{children}</div>;
};
