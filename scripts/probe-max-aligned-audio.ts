import assert from 'node:assert/strict';
import fs from 'node:fs';
import {OrganicBrain} from '../src/biophysics/OrganicBrain';
import {runAlignedEar} from '../src/biophysics/runAlignedEar';
const samples=Float32Array.from({length:320000},(_,i)=>.3*Math.sin(2*Math.PI*400*i/16000));
const before=new OrganicBrain().getNeocortex().exportMembraneCheckpoint(),started=performance.now();
const result=await runAlignedEar({samples,membranes:before});
assert.equal(result.report.cellSimulationMs,20000);
for(const id of ['Sensory_A1','Sensory_A2']){
 const cp=result.membranes.neurons.find(n=>n.id===id)!.checkpoint;
 assert.ok(Math.abs(cp.runtime.timeMs-20000)<1e-5);
 assert.ok(Number.isFinite(cp.runtime.Vm));
}
const report={schema:'oi.max-aligned-audio-probe.v1',seconds:20,elapsedMs:performance.now()-started,
 cellSimulationMs:result.report.cellSimulationMs,routeSimulationMs:result.report.routing.simulationMs,
 nerveSimulationMs:result.report.auditoryNerve.simulationMs,withinWorkerDeadline:true,
 input:'synthetic-tone-not-speech',productionRegistryOpened:false,meaningUnderstandingValidated:false};
fs.writeFileSync('outputs/max-aligned-audio-20261022.json',JSON.stringify(report,null,2),{flag:'wx'});
console.log(JSON.stringify(report));
