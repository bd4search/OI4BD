import {createHash} from 'node:crypto';
export const LOCAL_TEACHER_MODELS=['qwen3:4b','granite3.3:2b'] as const;
export function teacherSampling(shape:TeacherReplyShape,prompt:string){return {num_ctx:4096,num_predict:shape==='cue-choice'?32:600,temperature:shape==='lesson'?0.65:0,seed:shape==='lesson'?createHash('sha256').update(prompt).digest().readUInt32LE(0)&0x7fffffff:42,num_gpu:0};}
export type TeacherReplyShape='lesson'|'review'|'curriculum-review'|'novelty'|'memory-choice'|'cue-choice';
export interface TeacherProvider {models():Promise<Array<{name:string;digest:string}>>;chat(model:string,system:string,prompt:string,signal:AbortSignal,shape?:TeacherReplyShape):Promise<string>;}
const replySchemas={
 'cue-choice':{type:'object',required:['index'],additionalProperties:false,properties:{index:{type:'integer',minimum:-1,maximum:2}}},
 'memory-choice':{type:'object',required:['index'],additionalProperties:false,properties:{index:{type:'integer',minimum:-1,maximum:2}}},
 lesson:{type:'object',required:['key','value'],additionalProperties:false,properties:{
  key:{type:'string',description:'A meaningful factual question or specific concept'},
  value:{type:'string',description:'The actual direct factual answer, not a syllabus or learning objective'},
  exercise:{type:'object',required:['a','b','op'],additionalProperties:false,properties:{a:{type:'integer'},b:{type:'integer'},op:{type:'string',enum:['+','-','*']}}}}},
 novelty:{type:'object',required:['relation','reason'],additionalProperties:false,properties:{relation:{type:'string',enum:['same-information','different-information','uncertain']},reason:{type:'string'}}},
 'curriculum-review':{type:'object',required:['decision','reason','topicRelevant','novel'],additionalProperties:false,properties:{decision:{type:'string',enum:['approve','reject']},reason:{type:'string'},topicRelevant:{type:'boolean'},novel:{type:'boolean'}}},
 review:{type:'object',required:['decision','reason'],additionalProperties:false,properties:{decision:{type:'string',enum:['approve','reject']},reason:{type:'string'}}}
} as const;
/** Fixed loopback transport. Never accepts a browser-supplied host, API key,
 * cloud model, tool call, filesystem action or redirect. */
export class LocalTeacherProvider implements TeacherProvider {
 private readonly base='http://127.0.0.1:11435';
 protected async json(route:string,init:RequestInit={},maxBytes=1024*1024){
  const response=await fetch(this.base+route,{...init,redirect:'error'});
  if(!response.ok||!response.body)throw new Error('LOCAL_TEACHER_UNAVAILABLE');
  const reader=response.body.getReader();let size=0;const chunks:Uint8Array[]=[];
  try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;
   if(size>maxBytes)throw new Error('TEACHER_RESPONSE_LIMIT');chunks.push(value);}}
  finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
 }
 async models(){
  const data=await this.json('/api/tags',{signal:AbortSignal.timeout(5000)});
  if(!Array.isArray(data.models))throw new Error('INVALID_LOCAL_MODELS');
  return data.models.filter((m:any)=>LOCAL_TEACHER_MODELS.includes(m.name)&&typeof m.digest==='string')
   .map((m:any)=>({name:m.name as string,digest:m.digest as string}));
 }
 async chat(model:string,system:string,prompt:string,signal:AbortSignal,shape:TeacherReplyShape='lesson'){
  if(!(LOCAL_TEACHER_MODELS as readonly string[]).includes(model))throw new Error('LOCAL_MODEL_NOT_ALLOWED');
  if(!Object.hasOwn(replySchemas,shape))throw new Error('INVALID_TEACHER_SHAPE');
  const data=await this.json('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},
   signal:AbortSignal.any([signal,AbortSignal.timeout(180000)]),body:JSON.stringify({model,stream:false,think:false,keep_alive:0,format:replySchemas[shape],
    options:teacherSampling(shape,prompt),messages:[{role:'system',content:system},{role:'user',content:prompt}]})});
  if(data.done!==true||data.message?.role!=='assistant'||typeof data.message.content!=='string'||data.message.content.length>6000)
   throw new Error('INVALID_TEACHER_REPLY');
  return data.message.content;
 }
}
