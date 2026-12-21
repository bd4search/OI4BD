import assert from 'node:assert/strict';
import {test} from 'node:test';
import {CellularSubstrate,type IonName} from '../CellularSubstrate';
import {CellMembrane,type MembraneConfig} from '../CellMembrane';
import {IonGates} from '../IonGates';

class GenericTransport extends CellularSubstrate {
 override transportIons(deltas:Partial<Record<IonName,number>>,atp=0){super.transportIons(deltas,atp);}
}
class RepeatedReversalCell extends CellMembrane {
 override calculateDerivative(v:number,inj?:number){return super.calculateDerivative(v,inj);}
}

test('single-ion fast path is exact with generic atomic transport for all ions and signed/zero currents',()=>{
 for(const volumes of [{intracellularVolumeFemtoliters:1000,extracellularVolumeFemtoliters:100000},
  {intracellularVolumeFemtoliters:500,extracellularVolumeFemtoliters:750}]){
  const fast=new CellularSubstrate(volumes),reference=new GenericTransport(volumes);
  for(let i=0;i<100;i++)for(const ion of ['Na','K','Ca','Cl'] as const){
   const current=[0,.001,-.001,.03][i%4],dt=[0,.01,.02][i%3],valence=ion==='Ca'?2:ion==='Cl'?-1:1;
   assert.equal(fast.applyCurrentFlux(ion,current,dt,valence),reference.applyCurrentFlux(ion,current,dt,valence));
   assert.deepEqual(fast.exportCheckpoint(),reference.exportCheckpoint());
  }
 }
});

test('single-ion unavailable transport and nonfinite input preserve every owner',()=>{
 for(const c of [new CellularSubstrate(),new GenericTransport()]){
  const before=c.exportCheckpoint();
  for(const args of [['Na',1e20,.1,1],['Ca',1,.1,1],['Cl',NaN,.1,-1],['K',1,-1,1]] as const){
   const [ion,current,dt,valence]=args;
   assert.throws(()=>c.applyCurrentFlux(ion,current,dt,valence));assert.deepEqual(c.exportCheckpoint(),before);
  }
 }
});

for(const [label,config] of [
 ['active',{}],['passive',{activeChannelsEnabled:false,passiveParameters:{capacitanceNf:.05,leakConductanceUs:.01,restingPotentialMv:-65}}],
 ['area-density',{electricalParameterization:'area-density'}],
] as [string,Partial<MembraneConfig>][])test(`${label}: hoisted RK reversal sync preserves the complete numerical checkpoint`,()=>{
 const fast=new CellMembrane(config),reference=new RepeatedReversalCell(config);
 const substrate=reference.getCellularSubstrate();
 substrate.transportIons=function(deltas,atp=0){return CellularSubstrate.prototype.transportIons.call(this,deltas,atp);};
 for(let i=0;i<120;i++){
  const current=(label==='area-density'?.002:label==='passive'?.1:7)*(i%40<20?1:-.1);
  fast.injectCurrent(current);reference.injectCurrent(current);
  const dt=[.02,.04,0,.01][i%4];
  assert.deepEqual(fast.step(dt),reference.step(dt));
  assert.deepEqual(fast.exportCheckpoint(),reference.exportCheckpoint());
 }
});

test('public derivative override remains observable rather than being bypassed by the native shortcut',()=>{
 const cell=new CellMembrane();let calls=0;
 cell.calculateDerivative=function(v,inj){calls++;return CellMembrane.prototype.calculateDerivative.call(this,v,inj);};
 cell.step(.04);assert.equal(calls,8);
});

test('hoisted channel relaxation uses the identical formula at zero and nonzero kinetic speeds',()=>{
 for(const speed of [0,.25,1,2]){
  const gates=new IonGates();let cp=gates.exportCheckpoint();
  for(let i=0;i<100;i++){
   const v=i%2?-40:-65,dt=[0,.01,.02][i%3],s=gates.calculateSteadyStates(v);
   if(dt!==0&&speed!==0){
    cp.m=s.mInf+(cp.m-s.mInf)*Math.exp(-(dt/s.tauM)*speed);
    cp.h=s.hInf+(cp.h-s.hInf)*Math.exp(-(dt/s.tauH)*speed);
    cp.n=s.nInf+(cp.n-s.nInf)*Math.exp(-(dt/s.tauN)*speed);
   }
   gates.step(v,dt,speed);assert.deepEqual(gates.exportCheckpoint(),cp);
  }
 }
});
