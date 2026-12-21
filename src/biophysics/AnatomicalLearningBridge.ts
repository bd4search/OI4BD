import {MorphologyCable,type MorphologyCableProfile} from './MorphologyCable';
import {AdaptiveAssemblyMemory} from './AdaptiveAssemblyMemory';
import {checkpointTree,compatibleConfig} from './checkpointValidation';
export interface AnatomicalLearningConfig {
  profile:MorphologyCableProfile;readoutNodes:string[];activationScaleMv:number;minimumActivation:number;
}
/** Explicit passive anatomical afferent -> unlabelled assemblies -> existing
 * hippocampal feedback. This is an engineering projection, not a measured
 * human tract or an energy-complete replacement of the source cell.
 */
export class AnatomicalLearningBridge {
  private readonly cable:MorphologyCable;
  private readonly config:Omit<AnatomicalLearningConfig,'profile'>;
  private pending=new Map<string,number>();
  private learningEnabled=false;
  private readonly baselineMv:number;
  private readonly specimenId:string;
  private readonly sourceId:string;
  constructor(input:AnatomicalLearningConfig){
    this.cable=new MorphologyCable(input?.profile);
    if(!Array.isArray(input.readoutNodes)||!input.readoutNodes.length||input.readoutNodes.length>input.profile.nodes.length||
      new Set(input.readoutNodes).size!==input.readoutNodes.length||!Number.isFinite(input.activationScaleMv)||input.activationScaleMv<=0||
      !Number.isFinite(input.minimumActivation)||input.minimumActivation<=0||input.minimumActivation>=1)throw new Error('Invalid anatomical feature projection');
    for(const id of input.readoutNodes)this.cable.getVoltage(id);
    const full=checkpointTree(input,{profile:this.cable.exportCheckpoint().profile,readoutNodes:[...input.readoutNodes],activationScaleMv:0,minimumActivation:0});
    const {profile,...config}=full;this.config=config;
    this.baselineMv=profile.parameters.restingPotentialMv;this.specimenId=profile.source.specimenId;this.sourceId='morphology:'+profile.source.morphologySha256;
  }
  public queue(input:ReadonlyMap<string,number>,learn:boolean){
    if(!(input instanceof Map)||typeof learn!=='boolean')throw new Error('Explicit anatomical input and learning mode required');
    for(const [id,current] of input){this.cable.getVoltage(id);if(!Number.isFinite(current))throw new Error('Invalid anatomical current');}
    this.pending=new Map(input);this.learningEnabled=learn;
  }
  private features(cable:MorphologyCable){
    return this.config.readoutNodes.flatMap(id=>{
      const delta=cable.getVoltage(id)-this.baselineMv;
      const activation=Math.min(1,Math.abs(delta)/this.config.activationScaleMv);
      return activation>=this.config.minimumActivation?[{id:`anatomy:${this.specimenId}:${id}:${delta>=0?'positive':'negative'}`,activation}]:[];
    });
  }
  public prepare(dt:number,assemblies:AdaptiveAssemblyMemory){
    const state=this.cable.exportCheckpoint(),cable=new MorphologyCable(state.profile);cable.importCheckpoint(state);
    cable.step(dt,this.pending);
    const cp=assemblies.exportCheckpoint(),memory=new AdaptiveAssemblyMemory(cp.learner.config,cp.threshold);memory.importCheckpoint(cp);
    const features=this.features(cable);
    if(features.length){
      memory.recall(features); // Before learning: novel responses do not masquerade as already known.
      if(this.learningEnabled)memory.observe({id:'anatomy-frame:'+String(cable.getState().timeMs),
        sourceId:this.sourceId,features});
    }else memory.clearRecall();
    return {cable:cable.exportCheckpoint(),assemblies:memory.exportCheckpoint()};
  }
  public commit(frame:ReturnType<AnatomicalLearningBridge['prepare']>){
    this.cable.importCheckpoint(frame.cable);this.pending.clear();this.learningEnabled=false;
  }
  public getState(){return {...this.cable.getState(),featureCount:this.features(this.cable).length,queuedPorts:this.pending.size,
    learningEnabled:this.learningEnabled,projectionHumanCalibrated:false,energyLoopIntegrated:false};}
  public exportCheckpoint(){return {schema:'oi.anatomical-learning-bridge.v1' as const,config:structuredClone(this.config),
    cable:this.cable.exportCheckpoint(),pending:[...this.pending].map(([nodeId,currentNa])=>({nodeId,currentNa})),learningEnabled:this.learningEnabled};}
  public validateCheckpoint(input:unknown):ReturnType<AnatomicalLearningBridge['exportCheckpoint']>{
    const raw=input as ReturnType<AnatomicalLearningBridge['exportCheckpoint']>;
    if(!raw||!Array.isArray(raw.pending)||raw.pending.length>this.cable.getState().nodes)throw new Error('Invalid anatomical pending ports');
    const seen=new Set<string>(),pending=Array.from(raw.pending,r=>{
      if(!r||seen.has(r.nodeId))throw new Error('Duplicate anatomical port');seen.add(r.nodeId);this.cable.getVoltage(r.nodeId);
      return checkpointTree(r,{nodeId:r.nodeId,currentNa:0});
    });
    const cp=checkpointTree(raw,{...this.exportCheckpoint(),cable:this.cable.validateCheckpoint(raw.cable),pending});compatibleConfig(cp.config,this.config);return cp;
  }
  public importCheckpoint(input:unknown){const cp=this.validateCheckpoint(input);this.cable.importCheckpoint(cp.cable);this.pending=new Map(cp.pending.map(p=>[p.nodeId,p.currentNa]));this.learningEnabled=cp.learningEnabled;}
  public reset(){this.cable.reset();this.pending.clear();this.learningEnabled=false;}
}
