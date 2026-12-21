/** Ohmic, non-rectifying somatic gap-junction approximation. No human calibration implied. */
export interface ElectricalEdge {cellA:string;cellB:string;conductanceUs:number}
export function electricalCurrents(voltages:ReadonlyMap<string,number>,edges:readonly ElectricalEdge[]){
 const currents=new Map<string,number>();
 for(const edge of edges){
  const a=voltages.get(edge.cellA),b=voltages.get(edge.cellB);
  if(a===undefined||b===undefined||!Number.isFinite(a)||!Number.isFinite(b)||edge.cellA===edge.cellB||
   !Number.isFinite(edge.conductanceUs)||edge.conductanceUs<0||edge.conductanceUs>10)throw new Error('Invalid electrical coupling');
  // uS * mV = nA. Equal-and-opposite current: never credit both cells.
  const outgoing=edge.conductanceUs*(a-b);
  if(!Number.isFinite(outgoing))throw new Error('Electrical current overflow');
  currents.set(edge.cellA,(currents.get(edge.cellA)??0)-outgoing);
  currents.set(edge.cellB,(currents.get(edge.cellB)??0)+outgoing);
 }
 if([...currents.values()].some(x=>!Number.isFinite(x)))throw new Error('Electrical network current overflow');
 return currents;
}
