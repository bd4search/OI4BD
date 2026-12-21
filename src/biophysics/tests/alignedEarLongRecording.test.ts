import assert from 'node:assert/strict';
import {test} from 'node:test';
import {OrganicBrain} from '../OrganicBrain';
import {runAlignedEar} from '../runAlignedEar';
test('maximum accepted 20-second upload crosses worker boundary without changing unrelated owners',async()=>{
 const brain=new OrganicBrain(),membranes=brain.getNeocortex().exportMembraneCheckpoint();
 const source={samples:Float32Array.from({length:320000},(_,i)=>.15*Math.sin(2*Math.PI*(i<160000?220:660)*i/16000)),membranes};
 const before=structuredClone(membranes),started=performance.now();
 const out=await runAlignedEar(source,undefined,180000);
 assert.equal(out.ear.sampleCount,320000);assert.equal(out.report.cellSimulationMs,20000);
 assert.equal(out.report.frames,625);assert.equal(out.report.semanticFrames!.length,625);
 assert.ok(out.report.cells.every(c=>Math.abs(c.afterTimeMs-c.beforeTimeMs-20000)<1e-5));
 assert.ok(out.membranes.neurons.every((n,i)=>i<2||JSON.stringify(n)===JSON.stringify(before.neurons[i])));
 assert.deepEqual(brain.getNeocortex().exportMembraneCheckpoint(),before);
 assert.equal(brain.getOwnedClockReport().clocksMs.controller,0);
 assert.equal(out.report.semanticDecisionDrivenByEar,false);assert.equal(out.report.meaningUnderstood,false);
 process.stdout.write(`20-second selected-owner worker wall ms: ${performance.now()-started}\n`);
});
