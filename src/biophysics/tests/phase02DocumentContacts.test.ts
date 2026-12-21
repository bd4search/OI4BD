import assert from 'node:assert/strict';
import {test} from 'node:test';
import {OrganicBrain} from '../OrganicBrain';
import {LinguisticCortex} from '../LinguisticCortex';
import {DocumentLearningEngine} from '../DocumentLearningEngine';

test('re-reading a document reuses existing assembly contacts instead of overwriting or rejecting them',async()=>{
 const brain=new OrganicBrain(),docs=new DocumentLearningEngine(brain,new LinguisticCortex(brain));
 const text='Mitochondria generate ATP for cellular ion transport.';
 await docs.learnDocument('Contact retention synthetic fixture',text);
 const circuit=brain.getNeocortex();
 const contacts=circuit.exportSynapticCheckpoint().connections.filter(c=>c.id.startsWith('ASSEMBLY_'));
 assert.ok(contacts.length>0);
 const owners=contacts.map(c=>({id:c.id,owner:circuit.getConnection(c.id)!}));
 await docs.learnDocument('Contact retention synthetic fixture',text);
 for(const {id,owner} of owners)assert.equal(circuit.getConnection(id),owner);
 assert.equal(circuit.exportSynapticCheckpoint().connections.filter(c=>c.id.startsWith('ASSEMBLY_')).length,contacts.length);
 assert.ok(docs.getConceptAssemblyState().every(a=>a.encodingCount>=2));
});
