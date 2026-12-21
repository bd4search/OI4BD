/** Legacy one-edge IDs remain unchanged; explicit contacts never overwrite one another. */
export function chemicalContactIdentity(sourceId:string,targetId:string,contactId?:string):string{
 if(contactId!==undefined&&(typeof contactId!=='string'||!contactId.trim()||contactId.length>512))throw new Error('Invalid chemical contact identity');
 return `${sourceId}->${targetId}`+(contactId===undefined?'':`#contact:${encodeURIComponent(contactId)}`);
}
