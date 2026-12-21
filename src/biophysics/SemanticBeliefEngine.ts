import { entityKey, localRelationModel, relationModelRevision, type RelationKind, type SemanticRelation, type RelationPrediction } from './LearnedRelationModel';
import {localOpenRelationModel,validSemanticRelation,openRelationRevision,openRelationTokens} from './OpenRelationModel';
import {ExperienceRoleLearner,type RoleLearningState} from './ExperienceRoleLearner';
import {parseRelationPath,composeRelations,explainComposition,reasoningSummary,type CompositionResult,type ReasoningSummary} from './RelationComposition';
import {splitDiscourseTurn,nonAssertedTurn,referenceQuestion,type DiscourseContext,type ClauseSpan} from './DiscourseTurn';
import {validateLearningSource,validateLearningSources,withLearningSource,type LearningSourceIdentity} from './LearningSourceIdentity';
type Outcome = 'semantic-assertion' | 'semantic-recall' | 'semantic-conflict' | 'semantic-unknown' | 'semantic-source' | 'semantic-batch' | 'semantic-context' | 'semantic-reasoning';
interface SemanticResponse {reply:string;outcome:Outcome;reasoning?:ReasoningSummary;}
interface Claim { id:string; value:string; source:string; sources?:LearningSourceIdentity[]; sourceSpan?:{start:number;end:number}; encoderRevision?:string; sourceKind?:'self-report'|'user-assertion'; createdAt:number; modelScore:number; repeats:number; }
interface Belief { id:string; subject:string; key:string; relation:SemanticRelation; claims:Claim[]; speakerId?:string; }
export interface Inquiry { id:string; beliefId:string|null; subject:string; relation:SemanticRelation; speakerId?:string; kind:'verify-source'|'missing'|'conflict'; status:'pending'|'ready'|'resolved'|'answered'; question:string;
  answers?:Array<{text:string;at:number;verification:'user-asserted';sources?:LearningSourceIdentity[]}>; }
export interface SemanticBeliefState { version:1; modelRevision:string; nextId:number; beliefs:Belief[]; inquiries:Inquiry[]; discourse?:DiscourseContext; roleLearning?:RoleLearningState; }
const names:Record<RelationKind,string>={'national-fruit':'জাতীয় ফল','capital':'রাজধানী','favorite-color':'পছন্দের রং'};
const relationName=(kind:SemanticRelation)=>Object.hasOwn(names,kind)?names[kind as RelationKind]:kind.slice(5);
const text=(x:unknown,max:number):x is string=>typeof x==='string'&&!!x.trim()&&x.length<=max;
const valueKey=(x:string)=>x.normalize('NFKC').toLowerCase().trim();
export class SemanticBeliefEngine {
  private roleLearner?:ExperienceRoleLearner;
  constructor(private readonly predictor?:{predict(text:string):RelationPrediction|null},private readonly speakerIsolation=false){}
  private state:SemanticBeliefState={version:1,modelRevision:relationModelRevision,nextId:1,beliefs:[],inquiries:[]};
  public exportState():SemanticBeliefState{return structuredClone(this.state);}
  /** Preflight only: recognized assertions must keep their existing fast path.
   * Do not learn or advance discourse merely to decide whether a teacher is needed. */
  public recognizesSingleAct(raw:string){
    if(nonAssertedTurn(raw)||splitDiscourseTurn(raw).clauses.length!==1)return false;
    const p=this.predictor?this.predictor.predict(raw):((this.roleLearner??localOpenRelationModel()).predict(raw)??localRelationModel().predict(raw));
    return !!p&&!(p.act==='assertion'&&/[?؟]/u.test(raw));
  }
  /** Pure lookup used to disambiguate learned word forms; never creates a
   * belief, changes discourse, or queues an inquiry while trying variants. */
  public peekKnownQuestion(raw:string,source?:LearningSourceIdentity){
    if(nonAssertedTurn(raw)||splitDiscourseTurn(raw).clauses.length!==1)return null;
    const p=this.predictor?this.predictor.predict(raw):((this.roleLearner??localOpenRelationModel()).predict(raw)??localRelationModel().predict(raw));
    if(!p||p.act!=='question')return null;
    const speakerId=p.speakerScoped&&this.speakerIsolation?source?.speakerId:undefined;
    const b=this.state.beliefs.find(b=>b.key===entityKey(p.subject)&&b.relation===p.relation&&b.speakerId===speakerId);
    return b?.claims.length===1?JSON.stringify([b.key,b.relation,b.claims[0].value]):null;
  }
  public learnConfirmedRoles(input:unknown){
    if(this.predictor)throw new Error('Cannot train an injected predictor');
    const learner=this.roleLearner??new ExperienceRoleLearner();
    const result=learner.learn(input);
    if(result.accepted){this.roleLearner=learner;this.state.roleLearning=learner.exportState();}
    return result;
  }
  public roleLearningSummary(){return this.roleLearner?.summary()??{updates:0,examples:0,capacity:32,scope:'human-confirmed-role-sgd-not-general-language-or-biological-learning'};}
  /** Private review material, deliberately excluded from diagnostic reports. */
  public roleFeedbackProposals(speakerId?:string){
    const model=localOpenRelationModel(),labels=['S','R','V','O'];
    const proposals:Array<{text:string;words:string[];roles:string[]}>=[];
    const taught=new Set(this.state.roleLearning?.examples.map(e=>JSON.stringify(openRelationTokens(e.text)))??[]);
    for(const b of [...this.state.beliefs].filter(b=>b.speakerId===undefined||b.speakerId===speakerId).reverse())for(const c of [...b.claims].reverse()){
      if(proposals.length>=3)return proposals;
      const source=c.sourceSpan?c.source.slice(c.sourceSpan.start,c.sourceSpan.end):c.source;
      const p=model.predict(source),words=openRelationTokens(source);
      if(!p||p.act!=='assertion'||p.subject!==b.subject||p.relation!==b.relation||valueKey(p.value??'')!==valueKey(c.value)||taught.has(JSON.stringify(words)))continue;
      proposals.push({text:source,words,roles:model.roleScores(words).map(scores=>labels[scores.indexOf(Math.max(...scores))])});
      taught.add(JSON.stringify(words));
    }
    return proposals;
  }
  public importState(input:unknown):void{
    const s=input as SemanticBeliefState;
    if(!s||s.version!==1||s.modelRevision!==relationModelRevision||!Number.isSafeInteger(s.nextId)||s.nextId<1||
        s.nextId>=Number.MAX_SAFE_INTEGER||!Array.isArray(s.beliefs)||s.beliefs.length>512||!Array.isArray(s.inquiries)||s.inquiries.length>64||
        s.nextId!==s.beliefs.length+s.inquiries.length+1)throw new Error('Invalid semantic belief checkpoint');
    const ids=new Set<string>(),keys=new Set<string>();
    for(const b of s.beliefs){
      if(!b||!text(b.id,80)||!/^belief-[1-9]\d*$/u.test(b.id)||Number(b.id.slice(7))>=s.nextId||
        !text(b.subject,160)||b.key!==entityKey(b.subject)||!validSemanticRelation(b.relation)||
        !Array.isArray(b.claims)||!b.claims.length||b.claims.length>8||ids.has(b.id)||keys.has(b.key+'|'+b.relation+'|'+(b.speakerId??'')))throw new Error('Invalid semantic belief record');
      if(b.speakerId!==undefined&&!/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,199}$/.test(b.speakerId))throw new Error('Invalid belief speaker scope');
      ids.add(b.id);keys.add(b.key+'|'+b.relation+'|'+(b.speakerId??''));
      const claimIds=new Set<string>(),values=new Set<string>();
      for(const c of b.claims){
        if(!c||!text(c.id,100)||!text(c.value,240)||!text(c.source,1200)||!Number.isFinite(c.createdAt)||c.createdAt<0||
          !Number.isFinite(c.modelScore)||c.modelScore<0||c.modelScore>1||!Number.isSafeInteger(c.repeats)||c.repeats<1||
          claimIds.has(c.id)||values.has(valueKey(c.value)))throw new Error('Invalid semantic claim');
        claimIds.add(c.id);values.add(valueKey(c.value));
        validateLearningSources(c.sources);
        if(b.speakerId!==undefined&&c.sources?.some(s=>s.speakerId!==b.speakerId))throw new Error('Mismatched self-report speaker');
        if(c.encoderRevision!==undefined&&![relationModelRevision,openRelationRevision].includes(c.encoderRevision))throw new Error('Invalid claim encoder revision');
        if(c.sourceKind!==undefined&&!['self-report','user-assertion'].includes(c.sourceKind))throw new Error('Invalid claim source kind');
        if(c.sourceSpan!==undefined&&(!c.sourceSpan||!Number.isSafeInteger(c.sourceSpan.start)||!Number.isSafeInteger(c.sourceSpan.end)||c.sourceSpan.start<0||c.sourceSpan.end<=c.sourceSpan.start||c.sourceSpan.end>c.source.length))throw new Error('Invalid semantic source span');
      }
    }
    const inquiryIds=new Set<string>();
    for(const q of s.inquiries){
      if(!q||!text(q.id,100)||inquiryIds.has(q.id)||!text(q.subject,160)||!validSemanticRelation(q.relation)||
        !['verify-source','missing','conflict'].includes(q.kind)||!['pending','ready','resolved','answered'].includes(q.status)||
        !text(q.question,800)||(q.beliefId!==null&&!ids.has(q.beliefId)))throw new Error('Invalid semantic inquiry');
      if(q.answers!==undefined&&(!Array.isArray(q.answers)||q.answers.length>8||q.answers.some(a=>!a||!text(a.text,1200)||!Number.isFinite(a.at)||a.at<0||a.verification!=='user-asserted')))throw new Error('Invalid inquiry answers');
      if(q.status==='answered'&&!q.answers?.length)throw new Error('Answered inquiry lacks source assertion');
      if(q.speakerId!==undefined&&!/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,199}$/.test(q.speakerId))throw new Error('Invalid inquiry speaker scope');
      if(q.beliefId!==null&&s.beliefs.find(b=>b.id===q.beliefId)?.speakerId!==q.speakerId)throw new Error('Inquiry speaker does not match belief owner');
      for(const a of q.answers??[])validateLearningSources(a.sources);
      inquiryIds.add(q.id);
    }
    const d=s.discourse;
    if(d!==undefined&&(!d||d.version!==1||!Number.isSafeInteger(d.turn)||d.turn<1||d.turn>=Number.MAX_SAFE_INTEGER||!Number.isFinite(d.updatedAt)||d.updatedAt<0||!Array.isArray(d.focus)||d.focus.length>8||d.focus.some(x=>!text(x,160))||new Set(d.focus.map(entityKey)).size!==d.focus.length))throw new Error('Invalid discourse checkpoint');
    let learner:ExperienceRoleLearner|undefined;
    if(s.roleLearning!==undefined){learner=new ExperienceRoleLearner();learner.importState(s.roleLearning);}
    this.state=structuredClone(s);this.roleLearner=learner;
  }
  public respond(raw:string,inquiryId?:string,source?:LearningSourceIdentity):SemanticResponse|null{
    if(source)source=validateLearningSource(source);
    if(!raw.trim()||raw.length>1200)return null;
    if(inquiryId!==undefined)return this.answerInquiry(raw,inquiryId,source);
    const before=this.exportState();
    try{
      const now=Date.now(),previous=this.state.discourse;
      const active=previous&&now>=previous.updatedAt&&now-previous.updatedAt<=120000?previous.focus:[];
      const turn=(previous?.turn??0)+1;
      if(turn>=Number.MAX_SAFE_INTEGER)return {outcome:'semantic-unknown',reply:'কথোপকথনের counter সীমা পূর্ণ। নতুন পরিবর্তন করিনি।'};
      const parsed=splitDiscourseTurn(raw);
      const finish=(focus:string[])=>{this.state.discourse={version:1,turn,focus,updatedAt:now};};
      if(parsed.refusal||nonAssertedTurn(raw)){
        finish([]);
        return {outcome:'semantic-unknown',reply:parsed.refusal==='too-many-clauses'?'একবারে সর্বোচ্চ আটটি বাক্য/অংশ দিন। কোনো তথ্য আংশিকভাবে শেখাইনি।':
          'উদ্ধৃতি, শর্ত বা অন্যের বক্তব্যের অর্থ নির্ভরযোগ্যভাবে আলাদা করতে পারিনি। এটিকে আপনার সরাসরি তথ্য হিসেবে শেখাইনি।'};
      }
      const results:Array<{reply:string;outcome:Outcome}>=[],focus:string[]=[];
      const inferences:CompositionResult[]=[];
      let referenceFocus=[...active];
      let resolved=0,unhandled=0;
      for(const clause of parsed.clauses){
        const reference=referenceQuestion(clause.text);
        let candidate=clause.text;
        const path=this.predictor?null:parseRelationPath(clause.text);
        if(path){
          const inference=composeRelations(this.state.beliefs.filter(b=>b.speakerId===undefined||b.speakerId===source?.speakerId),path);inferences.push(inference);
          results.push({outcome:'semantic-reasoning',reply:explainComposition(inference)});
          // Do not let an inferred value silently replace the conversational referent.
          referenceFocus=[];focus.length=0;continue;
        }
        if(reference){
          const candidates=referenceFocus;
          if(candidates.length!==1){results.push({outcome:'semantic-unknown',reply:'“তার/এটার” বলতে কোন বিষয়টি বোঝাচ্ছেন? বিষয়টির নাম বলুন; অনুমান করে তথ্য বেছে নিইনি।'});continue;}
          candidate=reference(candidates[0]);
        }
        const p=this.predictor?this.predictor.predict(candidate):((this.roleLearner??localOpenRelationModel()).predict(candidate)??localRelationModel().predict(candidate));
        if(!p||(reference&&p.act!=='question')||(p.act==='assertion'&&/[?؟]/u.test(clause.text))||/^(?:it|its|his|her|their|this|that|tar|etar|otar|তার|এটার|ওটার)$/iu.test(p.subject)){
          unhandled++;referenceFocus=[];focus.length=0;continue;
        }
        if(!focus.some(x=>entityKey(x)===entityKey(p.subject)))focus.push(p.subject);
        referenceFocus=[...focus];
        if(reference)resolved++;
        results.push(this.applyPrediction(p,raw,clause,source));
      }
      finish(focus);
      if(!results.length)return null;
      const suffix=unhandled?'\n\nঅন্য '+unhandled+'টি অংশের অর্থ নির্ভরযোগ্যভাবে শনাক্ত হয়নি; সেগুলোকে নতুন তথ্য হিসেবে শেখাইনি।':'';
      return {outcome:results.length>1?'semantic-batch':resolved?'semantic-context':results[0].outcome,
        reply:results.map(x=>x.reply).join('\n\n')+suffix,
        ...(inferences.length?{reasoning:reasoningSummary(inferences)}:{})};
    }catch(error){this.importState(before);throw error;}
  }
  public clearDiscourse():void{if(this.state.discourse)this.state.discourse.focus=[];}
  private applyPrediction(p:RelationPrediction,raw:string,span:ClauseSpan,source?:LearningSourceIdentity):{reply:string;outcome:Outcome}{
    const key=entityKey(p.subject);
    // Opt-in shared-runtime boundary. Existing account-owned registries retain
    // their old unscoped personal keys until explicit primary staging occurs.
    const speakerId=p.speakerScoped&&this.speakerIsolation?source?.speakerId:undefined;
    let belief=this.state.beliefs.find(b=>b.key===key&&b.relation===p.relation&&b.speakerId===speakerId);
    if(p.act==='question'){
      if(!belief){
        const queued=this.queue(null,p.subject,p.relation,'missing',speakerId);
        return {outcome:'semantic-unknown',reply:'এই সম্পর্কের তথ্য আমার ব্যক্তিগত স্মৃতিতে নেই। অনুমান করছি না; '+
          (queued?'জানার জন্য প্রশ্ন রেখেছি।':'প্রশ্নের queue পূর্ণ; নতুন প্রশ্ন রাখা হয়নি।')};
      }
      if(belief.claims.length!==1)return this.conflict(belief);
      const claim=belief.claims[0];
      return {outcome:'semantic-recall',reply:claim.value+'\n\nউৎস: '+claim.id+'। এটি ব্যবহারকারীর দেওয়া বক্তব্য; স্বাধীনভাবে যাচাই করা সত্য নয়।'};
    }
    if(!p.value)return {outcome:'semantic-unknown',reply:'সম্পর্কটির তথ্য নির্ভরযোগ্যভাবে শনাক্ত হয়নি; নতুন দাবি রাখিনি।'};
    const known=!!belief;
    if(!belief){
      if(this.state.beliefs.length>=512)return {outcome:'semantic-unknown',reply:'এই পরীক্ষামূলক সম্পর্ক-স্মৃতির সীমা পূর্ণ; নতুন তথ্য রাখা হয়নি, পুরোনো তথ্য মুছিনি।'};
      belief={id:'belief-'+this.state.nextId++,subject:p.subject,key,relation:p.relation,claims:[],...(speakerId?{speakerId}:{})};
      this.state.beliefs.push(belief);
    }
    const repeated=belief.claims.find(c=>valueKey(c.value)===valueKey(p.value!));
    if(repeated){
      const sources=withLearningSource(repeated.sources,source);
      if(sources)repeated.sources=sources;
      repeated.repeats=Math.min(Number.MAX_SAFE_INTEGER,repeated.repeats+1);
    }
    else {
      if(belief.claims.length>=8)return {outcome:'semantic-conflict',reply:'এই বিষয়ে একাধিক ভিন্ন দাবি আছে; নতুন দাবির সীমা পূর্ণ। কোনোটি নিশ্চিত সত্য হিসেবে বেছে নিইনি।'};
      belief.claims.push({id:belief.id+'-claim-'+(belief.claims.length+1),value:p.value,source:raw,...(source?{sources:[{...source}]}:{}),sourceSpan:{start:span.start,end:span.end},encoderRevision:p.modelRevision,sourceKind:p.speakerScoped?'self-report':'user-assertion',createdAt:Date.now(),modelScore:p.modelScore,repeats:1});
    }
    if(belief.claims.length>1)return this.conflict(belief);
    if(!p.speakerScoped)this.queue(belief.id,p.subject,p.relation,'verify-source');
    const c=belief.claims[0];
    return {outcome:'semantic-assertion',reply:(known?'এ বিষয়ে আপনার আগের বক্তব্য আমার স্মৃতিতে আছে।':'এই সম্পর্কের তথ্য আমার স্মৃতিতে আগে ছিল না।')+
      '\nআপনার বক্তব্য থেকে রেখেছি: '+p.subject+' — '+relationName(p.relation)+' — '+p.value+
      '\nউৎস: '+c.id+'। এটি ব্যবহারকারীর দাবি, স্বাধীনভাবে যাচাইকৃত সত্য নয়।'};
  }
  /** Explicit reply target only: a greeting or unrelated turn never becomes evidence. */
  private answerInquiry(raw:string,id:string,source?:LearningSourceIdentity):{reply:string;outcome:Outcome}{
    const q=this.state.inquiries.find(x=>x.id===id&&x.status==='ready'&&(x.speakerId===undefined||x.speakerId===source?.speakerId));
    if(!q)return {outcome:'semantic-unknown',reply:'প্রশ্নটি এখন উত্তর নেওয়ার অবস্থায় নেই অথবা এই অ্যাকাউন্টের নয়। কোনো তথ্য বদলাইনি; প্রশ্নটি আবার বেছে নিন।'};
    if(q.kind!=='verify-source')return {outcome:'semantic-unknown',reply:'এই প্রশ্নের ছোট উত্তরের অর্থ এখনো নির্ভরযোগ্যভাবে যুক্ত করতে পারি না। বিষয়সহ সম্পূর্ণ তথ্য লিখুন; কোনো দাবি সংশোধন করিনি।'};
    if(!/(?:book|boi|বই|গ্রন্থ|পৃষ্ঠা|page|উৎস|source|প্রকাশ|publisher|document|পাঠ্য|https?:\/\/)/iu.test(raw))return {outcome:'semantic-unknown',reply:'এটি উৎসের বর্ণনা কি না নিশ্চিত নই। বই/নথির নাম, পৃষ্ঠা বা উদ্ধৃতি দিন; দাবিটি যাচাই করা হয়নি।'};
    const answers=q.answers??[];
    const repeated=answers.find(a=>a.text===raw);
    if(repeated){const sources=withLearningSource(repeated.sources,source);if(sources)repeated.sources=sources;}
    else {
      if(answers.length>=8)return {outcome:'semantic-unknown',reply:'এই প্রশ্নের উত্তর-ইতিহাসের সীমা পূর্ণ; পুরোনো উত্তর মুছিনি, নতুনটি সংরক্ষণ হয়নি।'};
      q.answers=[...answers,{text:raw,at:Date.now(),verification:'user-asserted',...(source?{sources:[{...source}]}:{})}];
    }
    // Recording a purported source is never verification of the underlying fact.
    const specific=/(?:পৃষ্ঠা|page|isbn|https?:\/\/)/iu.test(raw)&&/[\p{N}]/u.test(raw);
    if(specific)q.status='answered';
    return {outcome:'semantic-source',reply:q.subject+' — '+relationName(q.relation)+' বিষয়ে আপনার উৎসের বক্তব্য প্রশ্ন '+q.id+'-এর সঙ্গে সংরক্ষিত হয়েছে। স্বাধীনভাবে যাচাই করিনি।'+
      (specific?' দেওয়া নথি/উদ্ধৃতি পরীক্ষা করা এখনও বাকি।':' শুধু “বইয়ে আছে” যথেষ্ট নির্দিষ্ট উৎস নয়। বইয়ের নাম, সংস্করণ ও পৃষ্ঠা বা উদ্ধৃতি দেবেন?')};
  }
  private conflict(belief:Belief){
    this.queue(belief.id,belief.subject,belief.relation,'conflict',belief.speakerId);
    return {outcome:'semantic-conflict' as const,reply:'একই বিষয়ে ভিন্ন দাবি পেয়েছি; নিজে একটি বেছে নিইনি:\n'+
      belief.claims.map(c=>c.value+' [উৎস: '+c.id+']').join('\n')+'\nকোন দাবিটি সংশোধন করতে হবে, তা স্পষ্ট করা প্রয়োজন।'};
  }
  private queue(beliefId:string|null,subject:string,relation:SemanticRelation,kind:Inquiry['kind'],speakerId?:string){
    if(this.state.inquiries.some(q=>entityKey(q.subject)===entityKey(subject)&&q.relation===relation&&q.kind===kind&&q.speakerId===speakerId))return true;
    if(this.state.inquiries.length>=64)return false;
    const id='inquiry-'+this.state.nextId++;
    const question=kind==='verify-source'?subject+' সম্পর্কে আপনার দেওয়া '+relationName(relation)+' তথ্যটির নির্ভরযোগ্য উৎস কী?':
      kind==='conflict'?subject+'-এর '+relationName(relation)+' বিষয়ে ভিন্ন দাবি আছে। কোনটি সংশোধন করতে চান?':
      subject+'-এর '+relationName(relation)+' কী? আমার কাছে তথ্যটি নেই।';
    this.state.inquiries.push({id,beliefId,subject,relation,kind,status:'pending',question,...(speakerId?{speakerId}:{})});
    return true;
  }
  /** One bounded idle operation, no network/FS and no external messages. */
  public advanceInquiry():boolean{
    const q=this.state.inquiries.find(x=>x.status==='pending');if(!q)return false;
    const evidence=this.state.beliefs.find(b=>b.key===entityKey(q.subject)&&b.relation===q.relation&&b.speakerId===q.speakerId);
    q.status=q.kind==='missing'&&evidence?.claims.length===1?'resolved':'ready';
    return true;
  }
  public getInquiries():Inquiry[]{return structuredClone(this.state.inquiries.filter(q=>q.status==='ready').slice(0,64));}
}
