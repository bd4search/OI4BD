import {ArchiveKnowledgeReplayEngine as ProductionArchive} from '../../ArchiveKnowledgeReplayEngine';
import {TeacherLab as ProductionTeacherLab} from '../../../server/TeacherLab';
import {storeTeacherLesson as productionStore} from '../../../server/storeTeacherLesson';
import type {TeacherEvidencePolicy} from '../../../server/TeacherEvidence';
// Explicit dependency injection ONLY for scheduling/storage fixture tests.
// Production safety tests instantiate the production classes without this policy.
export const fixtureEvidence:TeacherEvidencePolicy={verify:()=>({verified:true,kind:'curated-source',reason:'Fixture authority, not a real source or factual proof.'}),next:()=>undefined};
export class TeacherLab extends ProductionTeacherLab {constructor(...args:ConstructorParameters<typeof ProductionTeacherLab>){super(args[0],args[1],args[2],args[3]??fixtureEvidence);}}
export function storeTeacherLesson(...args:Parameters<typeof productionStore>){return productionStore(args[0],args[1],args[2],args[3],args[4],fixtureEvidence);}

export class ArchiveKnowledgeReplayEngine extends ProductionArchive {constructor(...args:ConstructorParameters<typeof ProductionArchive>){super(args[0],args[1],fixtureEvidence);}}
