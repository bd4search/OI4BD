import {test} from 'node:test';
import assert from 'node:assert/strict';
import {MorphologyCable,parseMorphologySwc,type MorphologyCableProfile} from '../MorphologyCable';
const swc='1 1 0 0 0 2 -1\n2 3 10 0 0 1 1\n3 3 20 5 0 .5 2\n4 3 20 -5 0 .5 2\n9 3 100 0 0 1 -1';
const profile=(s=swc):MorphologyCableProfile=>({schema:'oi.morphology-cable.v1',source:{dataset:'synthetic numeric oracle',specimenId:'9007199254740993',morphologySha256:'a'.repeat(64)},coordinateUnit:'um',
  unitEvidence:{source:'synthetic um coordinates',independentlyVerified:false},parameters:{specificCapacitanceUfPerCm2:1,specificLeakMsPerCm2:.1,axialResistivityOhmCm:150,restingPotentialMv:-65},
  parameterEvidence:{kind:'model-assumption',source:'test fixture',conditions:'passive forest'},nodes:parseMorphologySwc(s)});
const close=(a:number,b:number,tol=1e-9)=>assert.ok(Math.abs(a-b)<tol,`${a} != ${b}`);
// Independent dense Gaussian elimination, not the production tree traversal.
function dense(a:number[][],b:number[]){a=a.map((r,i)=>[...r,b[i]]);const n=b.length;
  for(let k=0;k<n;k++){const div=a[k][k];for(let j=k;j<=n;j++)a[k][j]/=div;
    for(let i=0;i<n;i++)if(i!==k){const f=a[i][k];for(let j=k;j<=n;j++)a[i][j]-=f*a[k][j];}}
  return a.map(r=>r[n]);}

test('native SWC topology, ID precision and detached geometry survive unsorted input without connecting fragments',()=>{
  const p=profile(),m=new MorphologyCable({...p,nodes:[...p.nodes].reverse()});
  assert.deepEqual(m.getState().roots,['9','1']);assert.equal(m.getState().edges,3);
  const g=m.getGeometry();g[0].radius=100;p.nodes[0].x=100;
  assert.notEqual(m.getGeometry()[0].radius,100);assert.equal(m.getState().missingFragmentsConnected,false);
});
test('frustum geometry and all electrical unit conversions match analytic formulae',()=>{
  const m=new MorphologyCable(profile('1 1 0 0 0 2 -1\n2 3 10 0 0 1 1')),g=m.getGeometry();
  const a=Math.PI*3*Math.sqrt(101);close(g[1].areaUm2,a/2);close(g[0].areaUm2,16*Math.PI+a/2);
  close(g[1].parentAxialUs,100*Math.PI*2/1500);close(g[1].capacitanceNf,g[1].areaUm2*1e-5);
  close(g[1].leakUs,g[1].areaUm2*1e-6);
});
test('tree solver agrees with an independent dense solve across branching topology and repeated frames',()=>{
  const m=new MorphologyCable(profile()),g=m.getGeometry(),ids=new Map(g.map((n,i)=>[n.id,i]));let v=g.map(()=>-65);
  for(const dt of [.1,.003,.05,.2]){
    const a=g.map((n,i)=>g.map((_,j)=>i===j?n.capacitanceNf/dt+n.leakUs:0));
    const b=g.map((n,i)=>n.capacitanceNf/dt*v[i]-65*n.leakUs+(n.id==='3'?.01:0));
    for(let i=0;i<g.length;i++){const p=ids.get(g[i].parent);if(p===undefined)continue;const k=g[i].parentAxialUs;
      a[i][i]+=k;a[p][p]+=k;a[i][p]-=k;a[p][i]-=k;}
    v=dense(a,b);m.step(dt,new Map([['3',.01]]));g.forEach((n,i)=>close(m.getVoltage(n.id),v[i],1e-8));
  }
});
test('branch current reaches the soma; disconnected forest has no causal response',()=>{
  const m=new MorphologyCable(profile());for(let k=0;k<100;k++)m.step(.01,new Map([['3',.001]]));
  assert.ok(m.getVoltage('1')>-65);close(m.getVoltage('9'),-65);
  const cut=new MorphologyCable(profile(swc.replace('3 3 20 5 0 .5 2','3 3 20 5 0 .5 -1')));
  for(let k=0;k<100;k++)cut.step(.01,new Map([['3',.001]]));close(cut.getVoltage('1'),-65,1e-8);
});
test('implicit discretization conserves charge after leak and electrode currents; axial flow cancels',()=>{
  const m=new MorphologyCable(profile()),g=m.getGeometry(),old=g.map(n=>m.getVoltage(n.id));m.step(.1,new Map([['3',.01]]));
  const dq=g.reduce((s,n,i)=>s+n.capacitanceNf*(m.getVoltage(n.id)-old[i]),0);
  const leak=g.reduce((s,n)=>s+n.leakUs*(m.getVoltage(n.id)+65),0);close(dq,.1*(.01-leak),1e-10);
});
test('single compartment shows first-order temporal convergence, not exact partition independence',()=>{
  const p=profile('1 1 0 0 0 2 -1'),g=new MorphologyCable(p).getGeometry()[0];
  const expected=-65+.001/g.leakUs*(1-Math.exp(-1*g.leakUs/g.capacitanceNf)),errors:number[]=[];
  for(const steps of [10,20,40]){const m=new MorphologyCable(p);for(let k=0;k<steps;k++)m.step(1/steps,new Map([['1',.001]]));errors.push(Math.abs(m.getVoltage('1')-expected));}
  assert.ok(errors[0]>errors[1]&&errors[1]>errors[2]);assert.ok(errors[0]/errors[1]>1.8);
});
test('zero time and rejected inputs do not mutate cable state',()=>{
  const m=new MorphologyCable(profile()),before=m.exportCheckpoint();m.step(0,new Map([['1',1]]));assert.deepEqual(m.exportCheckpoint(),before);
  for(const dt of [-1,NaN,Infinity])assert.throws(()=>m.step(dt));
  assert.throws(()=>m.step(.1,new Map([['foreign',1]])));assert.throws(()=>m.step(.1,new Map([['1',NaN]])));assert.deepEqual(m.exportCheckpoint(),before);
});
test('cyclic, missing, repeated, unsupported, sparse and physically invalid geometry is rejected',()=>{
  for(const s of ['1 1 0 0 0 1 2\n2 3 1 0 0 1 1','1 1 0 0 0 1 2','1 1 0 0 0 1 -1\n1 3 1 0 0 1 -1',
    '1 -1 0 0 0 1 -1','1 1 0 0 0 0 -1','1 1 0 0 0 1 -1\n2 3 0 0 0 1 1'])assert.throws(()=>parseMorphologySwc(s));
  assert.throws(()=>new MorphologyCable({...profile(),nodes:new Array(1)}));
  const p=profile();p.parameters.axialResistivityOhmCm=0;assert.throws(()=>new MorphologyCable(p));
});
test('checkpoint preserves exact next response and late mismatch rejects atomically',()=>{
  const a=new MorphologyCable(profile()),b=new MorphologyCable(profile());a.step(.1,new Map([['2',.002]]));
  b.importCheckpoint(JSON.parse(JSON.stringify(a.exportCheckpoint())));a.step(.02);b.step(.02);assert.deepEqual(a.exportCheckpoint(),b.exportCheckpoint());
  const before=b.exportCheckpoint(),bad=structuredClone(before);bad.profile.nodes.at(-1)!.radius*=2;
  assert.throws(()=>b.importCheckpoint(bad));assert.deepEqual(b.exportCheckpoint(),before);
  const invalid=structuredClone(before);invalid.voltageMv[0]=NaN;assert.throws(()=>b.importCheckpoint(invalid));assert.deepEqual(b.exportCheckpoint(),before);
});
