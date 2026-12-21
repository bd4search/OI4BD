/** Bounded literal conversational instruction learning, NOT general language understanding. */
import {validateLearningSource,validateLearningSources,withLearningSource,type LearningSourceIdentity} from './LearningSourceIdentity';
export const normalizeConversation = (text: string) => text.normalize('NFKC').toLowerCase()
  .replace(/[“”‘’"'!?.,;:।॥]/gu, ' ').replace(/\s+/gu, ' ').trim();
interface Rule { id: string; trigger: string; reply: string; source: string; sources?:LearningSourceIdentity[]; revision: number; previous: Array<{reply: string; source: string;sources?:LearningSourceIdentity[]}>; }
export interface ConversationRuleState { version: 1; nextId: number; rules: Rule[]; }
export interface ConversationDecision { reply: string; path: 'learned-conversation-rule' | 'conversation-clarification'; }
const bounded = (text: unknown, max: number): text is string => typeof text === 'string' && !!text.trim() && text.length <= max && !/[\r\n]/u.test(text);
export class ConversationRules {
  private state: ConversationRuleState = { version: 1, nextId: 1, rules: [] };
  public exportState(): ConversationRuleState { return structuredClone(this.state); }
  public importState(input: unknown): void {
    const x = input as ConversationRuleState;
    if (!x || x.version !== 1 || !Number.isSafeInteger(x.nextId) || x.nextId < 1 || x.nextId >= Number.MAX_SAFE_INTEGER || !Array.isArray(x.rules) || x.rules.length > 128) throw new Error('Invalid conversation rules');
    const triggers = new Set<string>(), ids = new Set<string>();
    for (const rule of x.rules) {
      if (!rule || !bounded(rule.id, 80) || !/^conversation-rule-[1-9]\d*$/u.test(rule.id) ||
          !bounded(rule.trigger, 160) || normalizeConversation(rule.trigger) !== rule.trigger ||
          !bounded(rule.reply, 500) || !bounded(rule.source, 1200) || !Number.isSafeInteger(rule.revision) || rule.revision < 0 ||
          !Array.isArray(rule.previous) || rule.previous.length > 8 ||
          rule.previous.some(old => !old || !bounded(old.reply, 500) || !bounded(old.source, 1200)) ||
          triggers.has(rule.trigger) || ids.has(rule.id) || Number(rule.id.slice(18)) >= x.nextId) throw new Error('Invalid conversation rule record');
      triggers.add(rule.trigger); ids.add(rule.id);
      validateLearningSources(rule.sources);for(const old of rule.previous)validateLearningSources(old.sources);
    }
    this.state = { version: 1, nextId: x.nextId, rules: x.rules.map(rule => ({
      id: rule.id, trigger: rule.trigger, reply: rule.reply, source: rule.source, revision: rule.revision,
      ...(rule.sources?{sources:structuredClone(rule.sources)}:{}),
      previous: rule.previous.map(old => ({ reply: old.reply, source: old.source,...(old.sources?{sources:structuredClone(old.sources)}:{}) })),
    })) };
  }
  public respond(raw: string,source?:LearningSourceIdentity): ConversationDecision | null {
    if(source)source=validateLearningSource(source);
    if (!bounded(raw, 1200)) return null;
    const text = normalizeConversation(raw);
    // Full-utterance instructional syntax only; quoted reports and embedded substrings do not teach.
    const teach = /^(?:keo|keu|কেউ)\s+(?:jodi|যদি)\s+(.+?)\s+(?:bole|বলে)\s+(?:tahole|তাহলে)\s+(?:jobabe|uttore|জবাবে|উত্তরে)\s+(?:bolte hoy|bolben|bolbe|বলতে হয়|বলতে হয়|বলবেন|বলবে)\s+(.+)$/iu.exec(raw.trim()) ??
      /^(?:if someone says|when i say)\s+(.+?)\s+(?:then reply|reply|respond with)\s+(.+)$/iu.exec(raw.trim()) ??
      /^যদি কেউ\s+(.+?)\s+বলে\s+তাহলে\s+(?:উত্তরে|জবাবে)\s+(?:বলবেন|বলবে|বলতে হয়|বলতে হয়)\s+(.+)$/u.exec(raw.trim());
    if (teach) {
      const trigger = normalizeConversation(teach[1]), reply = teach[2].replace(/^[“”"']+|[“”"']+$/gu, '').trim();
      if (!bounded(trigger, 160) || !bounded(reply, 500)) return { path: 'conversation-clarification', reply: 'নিয়মটি ছোট করে লিখুন: when I say [বার্তা] reply [উত্তর]।' };
      const existing = this.state.rules.find(rule => rule.trigger === trigger);
      if (existing) {
        if (existing.reply !== reply) {
          if(existing.previous.length>=8)return {path:'conversation-clarification',reply:'নিয়ম সংশোধনের ইতিহাস পূর্ণ; পুরোনো উৎস মুছিনি, পরিবর্তন করিনি।'};
          existing.previous = [...existing.previous, { reply: existing.reply, source: existing.source,...(existing.sources?{sources:structuredClone(existing.sources)}:{}) }];
          delete existing.sources;if(source)existing.sources=[{...source}];
          existing.reply = reply; existing.source = raw; existing.revision++;
        }else{const sources=withLearningSource(existing.sources,source);if(sources)existing.sources=sources;}
        return { path: 'learned-conversation-rule', reply: 'কথোপকথনের নিয়মটি রাখা হয়েছে। এই একই বার্তায় উত্তর দেব: ' + reply + '\nউৎস: ' + existing.id + ' (revision ' + existing.revision + ')। এটি আপনার শেখানো নিয়ম।' };
      }
      if (this.state.rules.length >= 128) return { path: 'conversation-clarification', reply: 'এই পরীক্ষামূলক নিয়ম-স্মৃতির সীমা পূর্ণ; নতুন নিয়ম সংরক্ষণ হয়নি। পুরোনো নিয়ম মুছিনি।' };
      const rule: Rule = { id: 'conversation-rule-' + this.state.nextId++, trigger, reply, source: raw,...(source?{sources:[{...source}]}:{}), revision: 0, previous: [] };
      this.state.rules.push(rule);
      return { path: 'learned-conversation-rule', reply: 'কথোপকথনের নিয়মটি রাখা হয়েছে। এই একই বার্তায় উত্তর দেব: ' + reply + '\nউৎস: ' + rule.id + ' (revision 0)। এটি আপনার শেখানো নিয়ম।' };
    }
    const learned = this.state.rules.find(rule => rule.trigger === text);
    if (learned) return { path: 'learned-conversation-rule', reply: learned.reply + '\n\nশেখানো নিয়মের উৎস: ' + learned.id + ' (revision ' + learned.revision + ')।' };
    if (/^(?:oalaikumussalam|walaikumussalam|wa alaikum assalam|ওয়ালাইকুমুস সালাম|ওয়ালাইকুমুস সালাম)$/u.test(text)) return {path:'conversation-clarification',reply:'সালামের জবাবের জন্য ধন্যবাদ। কী বিষয়ে কথা বলতে চান?'};
    if (/^(?:assalamu? alaikum|as salamu alaikum|আসসালামু আলাইকুম|السلام عليكم)$/u.test(text)) return { path: 'conversation-clarification', reply: 'ওয়ালাইকুমুস সালাম। কী বিষয়ে কথা বলতে চান?' };
    if (/^(?:apni ki amar kotha bujhte? partesen|apni ki amar kotha bujte partesen|আপনি কি আমার কথা বুঝতে পারছেন|do you understand me)$/u.test(text)) return { path: 'conversation-clarification', reply: 'আমি কিছু নির্দিষ্ট নির্দেশ ও শেখানো নিয়ম শনাক্ত করতে পারি; আপনার সব কথার অর্থ বুঝি না। কোন অংশটি শেখাতে চান, উদাহরণ দিয়ে বলবেন?' };
    if (/^(?:jobab den|uttor den|জবাব দেন|উত্তর দিন|reply please|answer me)$/u.test(text)) return { path: 'conversation-clarification', reply: 'আগের প্রশ্নের উপযুক্ত উত্তর দিতে পারিনি। প্রশ্নটি আরেকভাবে লিখবেন? না বুঝলে তা স্পষ্ট করে বলব।' };
    if (/^(?:amito apnakei shikhaitesi|ami apnake shikhacchi|আমি আপনাকে শেখাচ্ছি|আমি তো আপনাকেই শেখাচ্ছি)$/u.test(text)) return { path: 'conversation-clarification', reply: 'বুঝলাম, আপনি আমাকে শেখানোর চেষ্টা করছেন। আপাতত নির্দিষ্ট নিয়ম শেখাতে লিখুন: when I say [বার্তা] reply [উত্তর]। সাধারণ সব কথোপকথন থেকে নিজে নিয়ম আবিষ্কার করা এখনও পারি না।' };
    return null;
  }
}
