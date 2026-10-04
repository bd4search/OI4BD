import { SynapticJunction, type SynapseState } from './SynapticJunction';

export type ConnectomeNodeKind='excitatory'|'inhibitory';
export interface ConnectomeNodeState{id:string;kind:ConnectomeNodeKind;activity:number;inputDrive:number;outputDrive:number;}
export interface ConnectomeEdgeState{id:string;from:string;to:string;type:'Glutamate'|'GABA';delayMs:number;weight:number;effectiveGain:number;synapse:SynapseState;}
export interface DistributedConnectomeState{
  timeMs:number;nodeCount:number;edgeCount:number;activeNodeFraction:number;
  meanSynapticWeight:number;recurrentExcitation:number;recurrentInhibition:number;
  networkIntegration:number;causalClosure:number;plasticityTrace:number;
  nodes:Record<string,ConnectomeNodeState>;edges:Record<string,ConnectomeEdgeState>;
}
export interface DistributedConnectomeInput{
  dtMs:number;externalDrive:number;metabolicSupport:number;myelinSupport:number;
  populationActivity:number;networkTarget:number;
}
const c=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
interface Edge{ id:string;from:string;to:string;type:'Glutamate'|'GABA';delayMs:number;weight:number;synapse:SynapticJunction; }
export class DistributedConnectomeEngine{
  private readonly nodes=new Map<string,ConnectomeNodeState>();
  private readonly edges=new Map<string,Edge>();
  private timeMs=0;
  constructor(){
    for(let i=0;i<12;i++)this.nodes.set(`E${i}`,{id:`E${i}`,kind:'excitatory',activity:0,inputDrive:0,outputDrive:0});
    for(let i=0;i<4;i++)this.nodes.set(`I${i}`,{id:`I${i}`,kind:'inhibitory',activity:0,inputDrive:0,outputDrive:0});
    for(let i=0;i<12;i++){
      this.addEdge(`E${i}-E${(i+1)%12}`,`E${i}`,`E${(i+1)%12}`,'Glutamate',1.5,0.65);
      this.addEdge(`E${i}-E${(i+3)%12}`,`E${i}`,`E${(i+3)%12}`,'Glutamate',2.5,0.45);
      this.addEdge(`E${i}-I${i%4}`,`E${i}`,`I${i%4}`,'Glutamate',1,0.55);
      this.addEdge(`I${i%4}-E${i}`,`I${i%4}`,`E${i}`,'GABA',1,0.50);
    }
  }
  private addEdge(id:string,from:string,to:string,type:'Glutamate'|'GABA',delayMs:number,weight:number){
    this.edges.set(id,{id,from,to,type,delayMs,weight,synapse:new SynapticJunction(type)});
  }
  public step(input:DistributedConnectomeInput):DistributedConnectomeState{
    if(!Number.isFinite(input.dtMs)||input.dtMs<0)throw new Error('dtMs must be finite and non-negative');
    this.timeMs+=input.dtMs;
    const incoming=new Map<string,number>();
    for(const id of this.nodes.keys())incoming.set(id,0);
    let exc=0,inh=0,weightSum=0,plasticity=0;
    for(const edge of this.edges.values()){
      const pre=this.nodes.get(edge.from)!;
      const atp=c(input.metabolicSupport)*c(0.75+0.25*input.myelinSupport);
      const vm=-70+42*pre.activity;
      const postRate=this.nodes.get(edge.to)!.activity*40;
      const syn=edge.synapse.step(vm,input.dtMs,atp,postRate,c(input.myelinSupport));
      const plasticWeight=c(syn.synapticPlasticity.weight,0,2);
      edge.weight=c(0.92*edge.weight+0.08*plasticWeight,0.05,2);
      const signed= (edge.type==='Glutamate'?1:-1)*c(Math.abs(syn.synapticCurrentNa)/2,0,1)*edge.weight;
      incoming.set(edge.to,(incoming.get(edge.to)??0)+signed);
      weightSum+=edge.weight;plasticity+=c(syn.synapticStateMemory.memoryPersistence);
      if(edge.type==='Glutamate')exc+=Math.max(0,signed);else inh+=Math.max(0,-signed);
    }
    for(const node of this.nodes.values()){
      const external=node.kind==='excitatory'?input.externalDrive*0.65:input.externalDrive*0.28;
      const net=external+(incoming.get(node.id)??0);
      const target=c(0.5+net*0.18);
      const alpha=1-Math.exp(-input.dtMs/18);
      node.inputDrive=external;node.outputDrive=net;
      node.activity=c(node.activity+alpha*(target-node.activity));
    }
    const active=[...this.nodes.values()].filter(n=>n.activity>0.2).length/this.nodes.size;
    const integration=c(0.28*active+0.22*c(input.populationActivity)+0.18*c(input.networkTarget)+0.16*c(input.metabolicSupport)+0.16*c(1-Math.abs(exc-inh)/Math.max(1,exc+inh)));
    const closure=c(0.55*integration+0.25*c((exc+inh)/Math.max(1,this.edges.size*0.15))+0.20*c(input.myelinSupport));
    return {
      timeMs:this.timeMs,nodeCount:this.nodes.size,edgeCount:this.edges.size,activeNodeFraction:active,
      meanSynapticWeight:weightSum/Math.max(1,this.edges.size),recurrentExcitation:c(exc/(this.edges.size||1)*4),
      recurrentInhibition:c(inh/(this.edges.size||1)*4),networkIntegration:integration,
      causalClosure:closure,plasticityTrace:c(plasticity/Math.max(1,this.edges.size)),
      nodes:Object.fromEntries([...this.nodes].map(([id,n])=>[id,{...n}])),
      edges:Object.fromEntries([...this.edges].map(([id,e])=>[id,{id:e.id,from:e.from,to:e.to,type:e.type,delayMs:e.delayMs,weight:e.weight,effectiveGain:c(e.synapse.getState().synapticPlasticity.ampaGain),synapse:e.synapse.getState()}]))
    };
  }
  public reset():void{this.timeMs=0;for(const node of this.nodes.values()){node.activity=0;node.inputDrive=0;node.outputDrive=0;}for(const edge of this.edges.values()){edge.weight=edge.type==='Glutamate'?(edge.id.includes('-E')?0.65:0.45):0.50;edge.synapse.reset();}}
  public getNodeCount():number{return this.nodes.size;}
  public getEdgeCount():number{return this.edges.size;}
}
