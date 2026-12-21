import {checkpointTree,compatibleConfig} from './checkpointValidation';

export interface MorphologyNode {id:string;type:number;x:number;y:number;z:number;radius:number;parent:string;}
export interface MorphologyCableProfile {
  schema:'oi.morphology-cable.v1';
  source:{dataset:string;specimenId:string;morphologySha256:string};
  coordinateUnit:'um';unitEvidence:{source:string;independentlyVerified:boolean};
  parameters:{specificCapacitanceUfPerCm2:number;specificLeakMsPerCm2:number;axialResistivityOhmCm:number;restingPotentialMv:number};
  parameterEvidence:{kind:'fitted'|'model-assumption';source:string;conditions:string};
  nodes:MorphologyNode[];
}
const id=(s:unknown):s is string=>typeof s==='string'&&/^\d{1,30}$/.test(s)&&!/^0+$/.test(s);
const positive=(v:number)=>Number.isFinite(v)&&v>0;
const text=(s:unknown):s is string=>typeof s==='string'&&s.trim().length>0&&s.length<=1024;

/** SWC IDs stay strings. A forest is not repaired by inventing anatomical edges. */
export function parseMorphologySwc(swc:string):MorphologyNode[]{
  if(typeof swc!=='string'||swc.length>20000000)throw new Error('Bounded SWC text required');
  const rows:MorphologyNode[]=[];
  for(const line of swc.split(/\r?\n/)){
    const body=line.split('#',1)[0].trim();if(!body)continue;
    const a=body.split(/\s+/);
    if(a.length!==7||!id(a[0])||!(a[6]==='-1'||id(a[6])))throw new Error('Invalid SWC identity/columns');
    const [type,x,y,z,radius]=a.slice(1,6).map(Number);
    rows.push({id:a[0],type,x,y,z,radius,parent:a[6]});
    if(rows.length>50000)throw new Error('Morphology resource budget exceeded');
  }
  validateNodes(rows);return rows;
}
function validateNodes(nodes:MorphologyNode[]){
  if(!Array.isArray(nodes)||!nodes.length||nodes.length>50000)throw new Error('Bounded morphology required');
  const ids=new Map<string,number>(),children:number[][]=Array.from(nodes,()=>[]),roots:number[]=[];
  for(let i=0;i<nodes.length;i++){
    const n=nodes[i];
    if(!n||!id(n.id)||ids.has(n.id)||!Number.isInteger(n.type)||n.type<1||n.type>4||
      ![n.x,n.y,n.z].every(Number.isFinite)||!positive(n.radius)||!(n.parent==='-1'||id(n.parent)))throw new Error('Invalid/unsupported SWC node');
    checkpointTree(n,{id:n.id,type:0,x:0,y:0,z:0,radius:0,parent:n.parent});ids.set(n.id,i);
  }
  const parent=new Int32Array(nodes.length).fill(-1);
  for(let i=0;i<nodes.length;i++){
    const n=nodes[i];if(n.parent==='-1'){roots.push(i);continue;}
    const p=ids.get(n.parent);if(p===undefined||p===i)throw new Error('Unresolved/self morphology parent');
    const pn=nodes[p];if(!positive(Math.hypot(n.x-pn.x,n.y-pn.y,n.z-pn.z)))throw new Error('Zero/nonfinite cable length');
    children[p].push(i);parent[i]=p;
  }
  const order=[...roots];for(let k=0;k<order.length;k++)order.push(...children[order[k]]);
  if(order.length!==nodes.length)throw new Error('Cyclic morphology');
  return {ids,roots,parent,order};
}

/** Passive, point-lumped frustum cable; implicit tree elimination, O(nodes) per step.
 * No active gates, synaptic wiring, missing-fragment repair or human calibration implied.
 */
export class MorphologyCable {
  private readonly profile:MorphologyCableProfile;
  private readonly layout:ReturnType<typeof validateNodes>;
  private readonly area:Float64Array;
  private readonly capacitance:Float64Array;
  private readonly leak:Float64Array;
  private readonly axial:Float64Array;
  private voltage:Float64Array;
  private timeMs=0;
  constructor(input:MorphologyCableProfile){
    const p=input?.parameters;
    if(input?.schema!=='oi.morphology-cable.v1'||input.coordinateUnit!=='um'||
      !text(input.source?.dataset)||!id(input.source?.specimenId)||!/^([a-f0-9]{64})$/.test(input.source?.morphologySha256)||
      !text(input.unitEvidence?.source)||typeof input.unitEvidence.independentlyVerified!=='boolean'||
      !['fitted','model-assumption'].includes(input.parameterEvidence?.kind)||!text(input.parameterEvidence?.source)||!text(input.parameterEvidence?.conditions)||
      !p||![p.specificCapacitanceUfPerCm2,p.specificLeakMsPerCm2,p.axialResistivityOhmCm].every(positive)||!Number.isFinite(p.restingPotentialMv))
      throw new Error('Explicit morphology units, provenance and passive parameters required');
    this.layout=validateNodes(input.nodes);
    // Exact keys before ownership; never hydrate arbitrary checkpoint properties.
    this.profile=checkpointTree(input,{schema:'oi.morphology-cable.v1',source:{dataset:input.source.dataset,specimenId:input.source.specimenId,morphologySha256:input.source.morphologySha256},
      coordinateUnit:'um',unitEvidence:{source:input.unitEvidence.source,independentlyVerified:false},
      parameters:{specificCapacitanceUfPerCm2:0,specificLeakMsPerCm2:0,axialResistivityOhmCm:0,restingPotentialMv:0},
      parameterEvidence:{kind:input.parameterEvidence.kind,source:input.parameterEvidence.source,conditions:input.parameterEvidence.conditions},nodes:input.nodes});
    const n=input.nodes.length;this.area=new Float64Array(n);this.axial=new Float64Array(n);
    for(const i of this.layout.roots)this.area[i]=4*Math.PI*input.nodes[i].radius**2; // Explicit sealed root-sphere approximation.
    for(const i of this.layout.order){
      const pi=this.layout.parent[i];if(pi<0)continue;
      const a=input.nodes[pi],b=input.nodes[i],length=Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
      const surface=Math.PI*(a.radius+b.radius)*Math.hypot(length,a.radius-b.radius);
      this.area[pi]+=surface/2;this.area[i]+=surface/2;
      // Integral of rho/(pi*r(x)^2) dx for a linearly tapered frustum.
      // um -> cm and ohm -> uS give the factor 100.
      this.axial[i]=100*Math.PI*a.radius*b.radius/(p.axialResistivityOhmCm*length);
    }
    this.capacitance=Float64Array.from(this.area,a=>a*p.specificCapacitanceUfPerCm2*1e-5); // um2*uF/cm2 -> nF
    this.leak=Float64Array.from(this.area,a=>a*p.specificLeakMsPerCm2*1e-5); // um2*mS/cm2 -> uS
    if([...this.area,...this.capacitance,...this.leak].some(v=>!positive(v))||[...this.axial].some(v=>!Number.isFinite(v)||v<0))throw new Error('Unrepresentable cable geometry');
    this.voltage=new Float64Array(n).fill(p.restingPotentialMv);
  }
  public step(dtMs:number,injectedNa:ReadonlyMap<string,number>=new Map()):void{
    if(!Number.isFinite(dtMs)||dtMs<0||!Number.isFinite(this.timeMs+dtMs)||!(injectedNa instanceof Map))throw new Error('Invalid cable frame');
    for(const [id,current] of injectedNa)if(!this.layout.ids.has(id)||!Number.isFinite(current))throw new Error('Unknown cable port/nonfinite current');
    if(dtMs===0)return;
    const n=this.voltage.length,d=new Float64Array(n),rhs=new Float64Array(n),next=new Float64Array(n),rest=this.profile.parameters.restingPotentialMv;
    for(let i=0;i<n;i++){const c=this.capacitance[i]/dtMs;d[i]=c+this.leak[i];rhs[i]=c*this.voltage[i]+this.leak[i]*rest;}
    for(const [id,current] of injectedNa)rhs[this.layout.ids.get(id)!]+=current;
    for(const i of this.layout.order){const p=this.layout.parent[i];if(p>=0){d[i]+=this.axial[i];d[p]+=this.axial[i];}}
    for(let k=n-1;k>=0;k--){const i=this.layout.order[k],p=this.layout.parent[i];
      if(!positive(d[i]))throw new Error('Nonfinite cable solve');
      if(p>=0){const g=this.axial[i],ratio=g/d[i];d[p]-=g*ratio;rhs[p]+=ratio*rhs[i];}}
    for(const i of this.layout.order){const p=this.layout.parent[i];next[i]=(rhs[i]+(p>=0?this.axial[i]*next[p]:0))/d[i];}
    if([...next].some(v=>!Number.isFinite(v)))throw new Error('Nonfinite cable output');
    this.voltage=next;this.timeMs+=dtMs;
  }
  public getVoltage(nodeId:string):number{const i=this.layout.ids.get(nodeId);if(i===undefined)throw new Error('Unknown cable port');return this.voltage[i];}
  public getGeometry(){return this.profile.nodes.map((node,i)=>({...node,areaUm2:this.area[i],capacitanceNf:this.capacitance[i],leakUs:this.leak[i],parentAxialUs:this.axial[i]}));}
  public getState(){return {timeMs:this.timeMs,nodes:this.voltage.length,edges:this.voltage.length-this.layout.roots.length,roots:this.layout.roots.map(i=>this.profile.nodes[i].id),
    totalAreaUm2:this.area.reduce((a,b)=>a+b,0),totalCapacitanceNf:this.capacitance.reduce((a,b)=>a+b,0),totalLeakUs:this.leak.reduce((a,b)=>a+b,0),
    scope:'source-morphology-passive-forest-not-interneuron-wiring' as const,humanCalibrated:false,missingFragmentsConnected:false};}
  public exportCheckpoint(){return {schema:'oi.morphology-cable-state.v1' as const,profile:structuredClone(this.profile),timeMs:this.timeMs,voltageMv:[...this.voltage]};}
  public validateCheckpoint(input:unknown):ReturnType<MorphologyCable['exportCheckpoint']>{
    const cp=checkpointTree(input,this.exportCheckpoint());compatibleConfig(cp.profile,this.profile);
    if(cp.timeMs<0)throw new Error('Negative cable clock');return cp;
  }
  public importCheckpoint(input:unknown):void{
    const cp=this.validateCheckpoint(input);this.voltage=Float64Array.from(cp.voltageMv);this.timeMs=cp.timeMs;
  }
  public reset(){this.voltage.fill(this.profile.parameters.restingPotentialMv);this.timeMs=0;}
}
