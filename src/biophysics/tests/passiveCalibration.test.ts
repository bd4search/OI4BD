import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fitPassiveMeasurement,estimateGapConductanceUs,type PassiveMeasurement} from '../PassiveCalibration';
import {CellMembrane} from '../CellMembrane';
import {OrganicBrain} from '../OrganicBrain';
import type {CorticalSubstrate} from '../CorticalSubstrate';
const measurement=(r=100,tau=10):PassiveMeasurement=>({inputResistanceMohm:r,timeConstantMs:tau,restingPotentialMv:-65,
 units:{resistance:'MOhm',time:'ms',voltage:'mV'},evidence:{source:'synthetic numeric oracle',conditions:'apparent isopotential RC control',species:'model',kind:'model-assumption',originalProtocolVerified:false}});
const close=(a:number,b:number,tol=1e-10)=>assert.ok(Math.abs(a-b)<=tol*Math.max(1,Math.abs(b)),`${a} != ${b}`);
test('R/tau unit conversion creates the actual passive membrane, not only a report label',()=>{
 const fit=fitPassiveMeasurement(measurement());assert.equal(fit.derived.capacitanceNf,.1);assert.equal(fit.derived.leakConductanceUs,.01);
 const cell=new CellMembrane(fit.membrane);assert.equal(cell.getState().timeConstantTauMs,10);assert.equal(cell.getState().capacitance,.1);
 assert.equal(fit.activeHumanCellCalibrated,false);assert.equal(fit.sourceIndependentlyVerified,false);
});
test('independent analytic step-current solution matches actual cells over varied R, tau, current and duration',()=>{
 for(const r of [25,100,250])for(const tau of [.0001,.1,10])for(const current of [-.02,0,.02]){
  const cell=new CellMembrane(fitPassiveMeasurement(measurement(r,tau)).membrane);cell.injectCurrent(current);cell.step(.2);
  const expected=-65+current*r*(1-Math.exp(-.2/tau));close(cell.getState().membranePotential,expected);
 }
});
test('stiff passive RC no longer diverges under a valid coarse controller interval',()=>{
 const cell=new CellMembrane(fitPassiveMeasurement(measurement(100,.0001)).membrane);cell.injectCurrent(.01);cell.step(.02);
 close(cell.getState().membranePotential,-64);assert.ok(Number.isFinite(cell.getState().chargePicoCoulombs));
});
test('passive voltage is partition-independent and restored owners continue sample-exactly',()=>{
 const cfg=fitPassiveMeasurement(measurement(80,.003)).membrane,a=new CellMembrane(cfg),b=new CellMembrane(cfg);
 a.injectCurrent(.02);b.injectCurrent(.02);a.step(.2);for(let i=0;i<20;i++)b.step(.01);
 close(a.getState().membranePotential,b.getState().membranePotential);
 const restored=new CellMembrane(cfg);restored.importCheckpoint(JSON.parse(JSON.stringify(a.exportCheckpoint())));
 for(let i=0;i<10;i++)assert.deepEqual(restored.step(.01),a.step(.01));
});
test('source-bound circuit uses derived C/g and its owned voltage matches an independent RC solution',()=>{
 const fit=fitPassiveMeasurement(measurement()),p:CorticalSubstrate={schema:'oi.cortical-substrate.v1',id:'passive-derived-test',revision:'1',
  source:{dataset:'synthetic RC',species:'model',region:'test',tissueContext:'not tissue'},allowModelAssumptions:true,
  roles:{Sensory_A1:'derived-cell'},neurons:[{id:'derived-cell',sourceCellId:'9007199254740993',excitatory:true,subtype:'Pyramidal',membrane:fit.membrane,
   evidence:{kind:'model-assumption',source:'synthetic numeric oracle',conditions:'passive control'}}],connections:[]};
 const brain=new OrganicBrain({corticalSubstrate:p}),c=brain.getNeocortex();
 c.step(.01,new Map([['derived-cell',.01]]));close(c.getNeuron('derived-cell')!.getState().membranePotential,-65+1*(1-Math.exp(-.001)));
 assert.equal(c.getNeuron('derived-cell')!.getState().injectedCurrent,.01);
 const controller=new OrganicBrain({corticalSubstrate:p});let expected=-65;
 for(const dt of [.01,.02,.003]){
  const state=controller.step(dt,new Map([['derived-cell',.01]])),current=.01*state.thalamocorticalGating;
  expected=-65+(expected+65)*Math.exp(-dt/10)+current*100*(1-Math.exp(-dt/10));
  close(state.cortexState.neuronVoltages['derived-cell'],expected);
 }
});
test('gap-conductance estimator matches a separate integer-rational oracle, including unit conversion',()=>{
 const scale=10n**30n;
 for(const r of [25,100,250])for(const perThousand of [1,20,400]){
  const denominator=BigInt(r)*BigInt(1000-perThousand),oracle=Number(BigInt(perThousand)*scale/denominator)/1e30;
  close(estimateGapConductanceUs(r,perThousand/1000),oracle,1e-14);
 }
 assert.equal(estimateGapConductanceUs(100,0),0);close(estimateGapConductanceUs(100,.02)*1000,1000/4900);
});
test('nonlinear transform of means is not silently treated as the mean of fitted pairs',()=>{
 const pairs=[[50,.01],[150,.03]],pairMean=pairs.reduce((s,[r,c])=>s+estimateGapConductanceUs(r,c),0)/2;
 const fromMeans=estimateGapConductanceUs(100,.02);assert.ok(Math.abs(pairMean-fromMeans)>1e-8);
});
test('wrong units, incomplete provenance, invalid fits and percent/fraction mistakes are rejected',()=>{
 for(const change of [(m:PassiveMeasurement)=>{(m.units as any).time='s';},m=>{m.evidence.source='';},m=>{m.timeConstantMs=NaN;},m=>{m.inputResistanceMohm=0;}]){
  const m=measurement();change(m);assert.throws(()=>fitPassiveMeasurement(m));
 }
 for(const [r,c] of [[0,.1],[100,1],[100,1.53],[NaN,.1],[100,-.1]])assert.throws(()=>estimateGapConductanceUs(r,c));
 const m=measurement(),fit=fitPassiveMeasurement(m);m.evidence.source='changed';assert.notEqual(fit.provenance.source,'changed');
});
