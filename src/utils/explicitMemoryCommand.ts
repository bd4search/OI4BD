const normalize=(s:string)=>s.normalize('NFC').trim().toLocaleLowerCase();
/** Shared client/server command syntax, not a general-language classifier. */
export function parseMemoryCommand(message:string):{kind:'learn';key:string;value:string}|{kind:'recall';key:string}|null{
  const learn=/^(?:remember|মনে রাখো):\s*([^=\n]{1,160})\s*=\s*([^\n]{1,1000})$/iu.exec(message.trim());
  if(learn&&normalize(learn[1])&&learn[2].trim())return {kind:'learn',key:normalize(learn[1]),value:learn[2].trim()};
  const recall=/^(?:recall|মনে করো):\s*(.{1,160})$/iu.exec(message.trim());
  return recall&&normalize(recall[1])?{kind:'recall',key:normalize(recall[1])}:null;
}
