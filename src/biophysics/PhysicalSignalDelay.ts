import {validateElapsedMs} from './elapsedTime';

export interface SignalSegment {startMs:number;endMs:number;startValue:number;endValue:number;}
export interface SignalDelayCheckpoint {
 schema:'oi.physical-signal-delay.v1';delayMs:number;maxValue:number;timeMs:number;segments:SignalSegment[];
}
/** Piecewise-linear emitted signal, sampled at arrivalTime-delay. No pre-echo.
 * Numeric delay/units only; neither anatomy nor measured human conduction.
 */
export class PhysicalSignalDelay {
 private timeMs=0;
 private segments:SignalSegment[]=[];
 constructor(readonly delayMs:number,readonly maxValue=1){
  if(!Number.isFinite(delayMs)||delayMs<0||delayMs>1000||!Number.isFinite(maxValue)||maxValue<=0)throw new Error('Invalid physical delay configuration');
 }
 assertCapacity(extra:number):void{
  if(!Number.isSafeInteger(extra)||extra<0||this.segments.length+extra>100000)throw new Error('Physical delay history budget exceeded');
 }
 append(dtMs:number,startValue:number,endValue=startValue):void{
  validateElapsedMs(dtMs,this.timeMs);
  if(![startValue,endValue].every(x=>Number.isFinite(x)&&x>=0&&x<=this.maxValue))throw new Error('Invalid delayed signal');
  if(dtMs===0)return;
  const endMs=this.timeMs+dtMs;if(endMs===this.timeMs)throw new Error('Unrepresentable signal interval');
  this.assertCapacity(1);
  const next={startMs:this.timeMs,endMs,startValue,endValue};
  const last=this.segments.at(-1);
  // Constant plateaus can be coalesced without losing onset/offset timing.
  if(last&&last.startValue===last.endValue&&startValue===endValue&&last.endValue===startValue)last.endMs=endMs;
  else this.segments.push(next);
  this.timeMs=endMs;
  const cutoff=this.timeMs-this.delayMs;
  let remove=0;while(remove<this.segments.length-1&&this.segments[remove].endMs<cutoff)remove++;
  if(remove)this.segments.splice(0,remove);
 }
 sampleAt(arrivalTimeMs=this.timeMs):number{
  if(!Number.isFinite(arrivalTimeMs)||arrivalTimeMs<0||arrivalTimeMs>this.timeMs)throw new Error('Invalid delay readout time');
  const emitted=arrivalTimeMs-this.delayMs;if(emitted<0)return 0;
  // Prefer the new interval at an exact discontinuity, never interpolate across it.
  let lo=0,hi=this.segments.length-1,index=-1;
  while(lo<=hi){const mid=(lo+hi)>>>1;if(this.segments[mid].startMs<=emitted){index=mid;lo=mid+1;}else hi=mid-1;}
  if(index<0){if(this.timeMs===0)return 0;throw new Error('Delay readout predates retained history');}
  const s=this.segments[index];if(emitted>s.endMs)throw new Error('Missing delayed signal interval');
  const fraction=(emitted-s.startMs)/(s.endMs-s.startMs);
  return s.startValue+(s.endValue-s.startValue)*fraction;
 }
 exportCheckpoint():SignalDelayCheckpoint{return {schema:'oi.physical-signal-delay.v1',delayMs:this.delayMs,maxValue:this.maxValue,timeMs:this.timeMs,segments:this.segments.map(s=>({...s}))};}
 validateCheckpoint(input:unknown):SignalDelayCheckpoint{
  const s=input as SignalDelayCheckpoint;
  if(!s||Object.keys(s).sort().join()!=='delayMs,maxValue,schema,segments,timeMs'||s.schema!=='oi.physical-signal-delay.v1'||s.delayMs!==this.delayMs||s.maxValue!==this.maxValue||!Number.isFinite(s.timeMs)||s.timeMs<0||!Array.isArray(s.segments)||s.segments.length>100000)throw new Error('Invalid physical delay checkpoint');
  let last:number|undefined;
  for(const e of s.segments){
   if(!e||Object.keys(e).sort().join()!=='endMs,endValue,startMs,startValue'||![e.startMs,e.endMs,e.startValue,e.endValue].every(Number.isFinite)||e.startMs<0||e.endMs<=e.startMs||e.endMs>s.timeMs||(last!==undefined&&e.startMs!==last)||e.startValue<0||e.endValue<0||e.startValue>this.maxValue||e.endValue>this.maxValue)throw new Error('Invalid physical delay segment');
   last=e.endMs;
  }
  if(s.timeMs===0?s.segments.length!==0:!s.segments.length||last!==s.timeMs||s.segments[0].startMs>Math.max(0,s.timeMs-this.delayMs))throw new Error('Incomplete physical delay history');
  return structuredClone(s);
 }
 importCheckpoint(input:unknown):void{const s=this.validateCheckpoint(input);this.timeMs=s.timeMs;this.segments=s.segments;}
 reset():void{this.timeMs=0;this.segments=[];}
}
