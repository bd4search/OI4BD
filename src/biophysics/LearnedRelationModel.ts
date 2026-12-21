/**
 * Small locally supervised token-role / speech-act model. SGD-trained softmax
 * weights, not a biological brain or a general-language model.
 * Seed examples teach three relation families; no real country/answer facts.
 */
type Role = 'S' | 'R' | 'V' | 'O';
type Act = 'assertion' | 'question' | 'reject';
export type RelationKind = 'national-fruit' | 'capital' | 'favorite-color';
export type SemanticRelation = RelationKind | `open:${string}`;
interface Example { words: string[]; roles: Role[]; act: Act; relation?: RelationKind; }
const roles: Role[] = ['S','R','V','O'];
const acts: Act[] = ['assertion','question','reject'];
const relations: RelationKind[] = ['national-fruit','capital','favorite-color'];
export const relationModelRevision = 'local-role-sgd-v1';
export const relationTokens = (text: string): string[] =>
  text.normalize('NFKC').toLowerCase().replace(/['’]s\b/gu, ' possessive ')
    .match(/[\p{L}\p{M}\p{N}_-]+|[?]/gu) ?? [];
export const entityKey = (text: string) => text.normalize('NFKC').toLowerCase().trim().replace(/ের$/u, '').replace(/\s+/gu, ' ');

export class Softmax {
  private weights = new Map<string, number[]>();
  constructor(private classes: string[]) {}
  exportWeights(): Array<[string, number[]]> {
    return [...this.weights].map(([key,row]) => [key,[...row]]);
  }
  importWeights(input: unknown): void {
    if (!Array.isArray(input) || input.length > 256) throw new Error('Invalid role weights');
    const staged = new Map<string,number[]>();
    for (const entry of input) {
      if (!Array.isArray(entry) || entry.length !== 2) throw new Error('Invalid role weight entry');
      const [key,row] = entry;
      if (typeof key !== 'string' || !key || key.length > 240 || staged.has(key) ||
          !Array.isArray(row) || row.length !== this.classes.length ||
          row.some(x => typeof x !== 'number' || !Number.isFinite(x) || Math.abs(x) > 64)) throw new Error('Invalid role weight row');
      staged.set(key,[...row]);
    }
    this.weights = staged;
  }
  scores(features: string[]) {
    const logits = this.classes.map(() => 0);
    for (const feature of features) {
      const row = this.weights.get(feature);
      if (row) row.forEach((w, i) => { logits[i] += w; });
    }
    const max = Math.max(...logits), exp = logits.map(x => Math.exp(x - max)), total = exp.reduce((a,b) => a+b,0);
    return exp.map(x => x / total);
  }
  fit(features: string[], label: string, rate: number) {
    const scores = this.scores(features), target = this.classes.indexOf(label);
    for (const feature of features) {
      const row = this.weights.get(feature) ?? this.classes.map(() => 0);
      for (let i=0;i<row.length;i++) row[i] += rate * ((i === target ? 1 : 0) - scores[i]);
      this.weights.set(feature,row);
    }
  }
  predict(features: string[]) {
    const probabilities = this.scores(features), index = probabilities.indexOf(Math.max(...probabilities));
    return { label: this.classes[index], score: probabilities[index] };
  }
}

function trainingExamples(): Example[] {
  const result: Example[] = [];
  const add = (groups: Array<[string, Role]>, act: Act, relation?: RelationKind) => {
    const words: string[] = [], labels: Role[] = [];
    for (const [text, label] of groups) {
      const tokens=relationTokens(text); words.push(...tokens); labels.push(...tokens.map(()=>label));
    }
    result.push({words, roles:labels, act, relation});
  };
  const families: Array<[RelationKind, string[], string[], string[]]> = [
    ['national-fruit', ['national fruit'], ['jatio fol','jatio foler nam','jatiyo fol'], ['জাতীয় ফল','জাতীয় ফলের নাম']],
    ['capital', ['capital','capital city'], ['rajdhani','rajdhani shohor'], ['রাজধানী','রাজধানী শহর']],
    ['favorite-color', ['favorite color','favourite colour'], ['priyo rong','pochonder rong'], ['প্রিয় রং','পছন্দের রং']],
  ];
  // Synthetic names are deliberately unrelated to deployment/user facts.
  for (const subject of ['luma','nori','vela','luma vera']) for (const value of ['pavo','timo','sena','pavo sena']) {
    for (const [kind, english, banglish, bengali] of families) {
      for (const relation of english) {
        add([[subject,'S'],['possessive','O'],[relation,'R'],['is','O'],[value,'V']], 'assertion',kind);
        add([['the','O'],[relation,'R'],['of','O'],[subject,'S'],['is','O'],[value,'V']], 'assertion',kind);
        add([['what is the','O'],[relation,'R'],['of','O'],[subject,'S'],['?','O']], 'question',kind);
        add([[subject,'S'],['possessive','O'],[relation,'R'],['is what ?','O']], 'question',kind);
        add([[subject,'O'],[relation,'O'],['is not','O'],[value,'O']], 'reject');
        add([['if','O'],[subject,'O'],[relation,'O'],['is','O'],[value,'O']], 'reject');
      }
      for (const relation of banglish) {
        for (const connector of ['ar','er']) {
          add([[subject,'S'],[connector,'O'],[relation,'R'],[value,'V']], 'assertion',kind);
          add([[subject,'S'],[connector,'O'],[relation,'R'],['ki ?','O']], 'question',kind);
          add([[subject,'O'],[connector,'O'],[relation,'O'],[value,'O'],['na','O']], 'reject');
        }
      }
      for (const relation of bengali) {
        add([[subject+'ের','S'],[relation,'R'],[value,'V']], 'assertion',kind);
        add([[subject+'ের','S'],[relation,'R'],['কী ?','O']], 'question',kind);
        add([[subject+'ের','O'],[relation,'O'],[value,'O'],['নয়','O']], 'reject');
      }
    }
  }
  for (const text of ['hello','how are you','আমি ভালো আছি','turn on camera','jobab den','unknown novel words','i am teaching you']) {
    add([[text,'O']], 'reject');
  }
  return result;
}
export interface RelationPrediction {
  act: 'assertion' | 'question'; subject: string; relation: SemanticRelation; value: string | null;
  modelScore: number; modelRevision: string;
  speakerScoped?: boolean;
}
export class LearnedRelationModel {
  private role = new Softmax(roles);
  private act = new Softmax(acts);
  private relation = new Softmax(relations);
  private relationVocabulary = new Set<string>();
  private grammarVocabulary = new Set<string>();
  private actVocabulary = new Set<string>();
  private readonly examples = trainingExamples();
  public readonly trainingScope = 'three-seeded-relation-families-not-general-language';
  constructor() {
    const content = new Set<string>();
    for(const ex of this.examples) {
      if(ex.act!=='reject') ex.words.forEach((w,i)=>{
        if(ex.roles[i]==='S'||ex.roles[i]==='V')content.add(w);else this.grammarVocabulary.add(w);
      });
    }
    for(const ex of this.examples)for(const word of ex.words)if(!content.has(word))this.actVocabulary.add(word);
    for(const ex of this.examples) ex.words.forEach((w,i)=>{if(ex.roles[i]==='R')this.relationVocabulary.add(w);});
    for(let epoch=0;epoch<28;epoch++) {
      const rate=.055/(1+epoch*.06);
      // Rotate each epoch to reduce deterministic class-order bias.
      for(let j=0;j<this.examples.length;j++) {
        const ex=this.examples[(j+epoch*37)%this.examples.length];
        this.act.fit(this.actFeatures(ex.words),ex.act,rate);
        if(ex.act!=='reject')ex.words.forEach((_,i)=>this.role.fit(this.roleFeatures(ex.words,i),ex.roles[i],rate));
        if(ex.relation) this.relation.fit(ex.words.filter((_,i)=>ex.roles[i]==='R').map(w=>'w:'+w),ex.relation,rate);
      }
    }
  }
  private actFeatures(words: string[]) {
    const lex=(word:string)=>this.actVocabulary.has(word)?word:'CONTENT';
    return ['bias',...words.map(w=>'w:'+lex(w)),...words.slice(0,2).map((w,i)=>'start'+i+':'+lex(w))];
  }
  private roleFeatures(words: string[], i: number) {
    const lex=(word:string|undefined)=>word===undefined?'BOUNDARY':this.grammarVocabulary.has(word)?word:'CONTENT';
    return ['bias','w:'+lex(words[i]), 'start:'+(i===0),'end:'+(i===words.length-1),
      ...[-2,-1,1,2].map(offset=>'ctx'+offset+':'+lex(words[i+offset])),
      ...words.filter(w=>w==='?' || w==='ki' || w==='কী' || w==='what').map(w=>'utterance:'+w)];
  }
  public predict(text: string): RelationPrediction | null {
    if(text.length>1200 || /["“”«»\n\r]/u.test(text))return null;
    const words=relationTokens(text);
    if(words.length<3 || words.length>32)return null;
    const act=this.act.predict(this.actFeatures(words));
    if(act.label==='reject' || act.score<.78)return null;
    const tagged=words.map((_,i)=>this.role.predict(this.roleFeatures(words,i)));
    const select=(role:Role)=>words.filter((_,i)=>tagged[i].label===role);
    const subject=select('S'), relation=select('R'), value=select('V');
    if(subject.join(' ').length>160 || value.join(' ').length>240)return null;
    if(!subject.length || !relation.length || relation.some(w=>!this.relationVocabulary.has(w)))return null;
    if(subject.length>4 || value.length>6 || (act.label==='assertion' && !value.length) || (act.label==='question' && value.length))return null;
    const evidence=tagged.filter(x=>x.label!=='O');
    if(evidence.some(x=>x.score<.65))return null;
    const property=this.relation.predict(relation.map(w=>'w:'+w));
    if(property.score<.85)return null;
    return { act:act.label as 'assertion'|'question',subject:subject.join(' '),relation:property.label as RelationKind,
      value:value.length?value.join(' '):null,modelScore:Math.min(act.score,property.score,...evidence.map(x=>x.score)),modelRevision:relationModelRevision };
  }
  public getTrainingSummary() { return { revision:relationModelRevision, examples:this.examples.length,epochs:28,scope:this.trainingScope }; }
  public inspect(text: string) {
    const words=relationTokens(text);
    return {act:this.act.predict(this.actFeatures(words)),tokens:words.map((word,i)=>({word,...this.role.predict(this.roleFeatures(words,i))}))};
  }
}
let shared: LearnedRelationModel | undefined;
export function localRelationModel() { return shared ??= new LearnedRelationModel(); }
