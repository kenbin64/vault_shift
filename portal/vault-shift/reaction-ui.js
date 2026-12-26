import {SOCIAL_QUESTIONS,questionDefinition,CONSULT_EMOJI} from './social-questions.js';
import {reactionOptions,reactionDefinition,REACTION_COOLDOWN_MS} from './emoji-reactions.js';
const node=(tag,cls,content)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(content)n.textContent=content;return n;};
/** Chat reactions are independent of action/turn state. No free text is sent to the room. */
export class ReactionHud {
 constructor(send,view){
  this.send=send;this.view=view;this.players=[];this.current=new Map();this.lastSend=0;this.inbox=[];this.seenConsultations=new Set();
  this.root=node('section','reaction-hud');this.root.id='reaction-hud';this.root.hidden=true;
  this.button=node('button','reaction-toggle','😀 React');this.button.id='reaction-toggle';this.button.type='button';this.button.setAttribute('aria-controls','reaction-picker');this.button.setAttribute('aria-expanded','false');
  this.picker=node('div','reaction-picker');this.picker.id='reaction-picker';this.picker.hidden=true;this.picker.setAttribute('role','group');this.picker.setAttribute('aria-label','Choose a reaction');
  this.notice=node('span','reaction-notice');this.notice.id='reaction-notice';this.notice.setAttribute('role','status');this.notice.setAttribute('aria-live','polite');
  this.questionPanel=node('div','social-question-panel');this.questionPanel.hidden=true;this.questionPanel.id='social-question-panel';this.root.append(this.button,this.picker,this.notice,this.questionPanel);document.getElementById('roster').after(this.root);
  this.button.onclick=()=>{this.picker.hidden=!this.picker.hidden;this.button.setAttribute('aria-expanded',String(!this.picker.hidden));if(!this.picker.hidden)this.picker.querySelector('button')?.focus();};
  this.root.addEventListener('keydown',e=>{if(e.key==='Escape'){this.closePicker();this.button.focus();}});
 }
 closePicker(){this.picker.hidden=true;this.button.setAttribute('aria-expanded','false');}
 refresh(game,viewer,connected){
  this.game=game;this.players=game?.players||[];this.viewer=viewer;this.root.hidden=!game||!connected||game.phase!=='playing';const own=this.players.find(p=>p.id===viewer);
  if(this.root.hidden||!own){this.closePicker();this.current.clear();this.notice.textContent='';this.inbox=[];this.replyTo=null;this.waiting=false;this.questionPanel.hidden=true;return;}
  if(this.race!==own.race){this.race=own.race;this.picker.replaceChildren(...reactionOptions(own.race).map(r=>{const b=node('button','reaction-choice',r.glyph);b.type='button';b.dataset.reaction=r.id;b.title=r.label;b.setAttribute('aria-label',r.label);b.onclick=()=>this.choose(r.id);return b;}));}
  this.refreshBadges();this.showInbox();
 }
 choose(id){if(Date.now()-this.lastSend<REACTION_COOLDOWN_MS||this.root.hidden)return;this.lastSend=Date.now();this.closePicker();this.button.disabled=true;const reply=this.replyTo;this.replyTo=null;this.send(reply?{type:'social-answer',id:reply.id,reaction:id}:{type:'reaction',reaction:id});setTimeout(()=>this.button.disabled=false,REACTION_COOLDOWN_MS);}
 appendQuestions(root,person){
  const controls=node('section','social-question-controls');controls.setAttribute('aria-label','Ask '+person.name+' a question');controls.append(node('small','','Ask a question (uses this turn)'));
  const select=node('select');select.setAttribute('aria-label','Question');for(const q of SOCIAL_QUESTIONS){const option=node('option','',q.label);option.value=q.id;select.append(option);}
  const button=node('button','','Ask');button.type='button';button.id='social-ask';button.disabled=this.game?.players[this.game.turn]?.id!==this.viewer||this.game?.ap!==1||this.waiting;button.onclick=()=>{this.send({type:'social-question',target:person.id,question:select.value,revision:this.game.revision});button.disabled=true;};
  controls.append(select,button);root.append(controls);
 }
 receiveQuestion(m){
  const q=questionDefinition(m.question),from=this.players.find(p=>p.id===m.from),to=this.players.find(p=>p.id===m.to);if(!q||!from||!to||this.root.hidden)return;
  if(m.from===this.viewer){this.waiting=true;this.notice.textContent='Asked '+to.name+': '+q.label;return;}
  if(m.to!==this.viewer||this.inbox.some(x=>x.id===m.id))return;
  this.inbox.push(m);this.showInbox();
 }
 showInbox(){
  const now=Date.now();this.inbox=this.inbox.filter(q=>q.expires>now);const q=this.inbox[0];this.questionPanel.replaceChildren();this.questionPanel.hidden=!q;if(!q)return;
  const from=this.players.find(p=>p.id===q.from),def=questionDefinition(q.question);this.questionPanel.append(node('strong','',from.name+' asks: '+def.label));
  const button=node('button','','Reply with emoji');button.type='button';button.id='social-reply';button.onclick=()=>{this.replyTo=q;this.picker.hidden=false;this.button.setAttribute('aria-expanded','true');this.picker.querySelector('button')?.focus();};
  const dismiss=node('button','','Decline');dismiss.type='button';dismiss.onclick=()=>this.send({type:'social-decline',id:q.id});this.questionPanel.append(button,dismiss);
 }
 closeQuestion(m){this.waiting=false;this.inbox=this.inbox.filter(x=>x.id!==m.id);if(this.replyTo?.id===m.id)this.replyTo=null;this.showInbox();if(m.reason!=='answered')this.notice.textContent='Question '+m.reason+'. Turn completed.';}
 receiveAnswer(m){
  const q=questionDefinition(m.question),r=reactionDefinition(m.reaction),from=this.players.find(p=>p.id===m.from);if(!q||!r||!from||this.root.hidden)return;
  this.inbox=this.inbox.filter(x=>x.id!==m.id);this.showInbox();
  this.receive({player:m.from,reaction:m.reaction});this.notice.textContent=from.name+' answered '+q.label+' '+r.glyph+' '+r.label;
 }
 receiveConsultation(m,game){
  if(m.actor!==this.viewer||this.seenConsultations.has(m.key)||!CONSULT_EMOJI[m.response])return;
  this.seenConsultations.add(m.key);if(this.seenConsultations.size>64)this.seenConsultations.delete(this.seenConsultations.values().next().value);
  const n=[...(game?.monsters||[]),...(game?.guards||[]),...(game?.prisoners||[]),...(game?.companions||[])].find(n=>n.id===m.npc);
  const r=CONSULT_EMOJI[m.response];this.notice.textContent=(n?.name||'Companion')+': '+r.glyph+' '+r.label;this.showBoardReaction(m.npc,r.glyph);
 }
 showBoardReaction(id,glyph){
  const board=document.getElementById('scene').parentElement,bubble=node('div','board-reaction',glyph);bubble.setAttribute('aria-hidden','true');board.append(bubble);
  const project=()=>{const a=this.view.actorAnchor(id),rect=board.getBoundingClientRect();bubble.hidden=!a;if(a){bubble.style.left=Math.round(a.clientX-rect.left)+'px';bubble.style.top=Math.round(a.clientY-rect.top-35)+'px';}};project();
  const interval=setInterval(project,120);setTimeout(()=>{clearInterval(interval);bubble.remove();},3500);
 }
 receive(m){
  const r=reactionDefinition(m.reaction),player=this.players.find(p=>p.id===m.player);if(!r||!player||this.root.hidden)return;
  this.notice.textContent=player.name+': '+r.glyph+' '+r.label;this.current.set(player.id,{r,expiry:Date.now()+3500});this.refreshBadges();
  this.showBoardReaction(player.id,r.glyph);setTimeout(()=>{this.refreshBadges();if(this.notice.textContent.startsWith(player.name+':'))this.notice.textContent='';},3500);
 }
 refreshBadges(){
  for(const [id,x] of this.current)if(x.expiry<=Date.now())this.current.delete(id);
  for(const card of document.querySelectorAll('#roster .player[data-player-id]')){
   const entry=this.current.get(card.dataset.playerId),old=card.querySelector('.roster-reaction');
   if(!entry){old?.remove();continue;}
   if(old)old.textContent=entry.r.glyph;else card.append(node('span','roster-reaction',entry.r.glyph));
  }
 }
 error(m){this.notice.textContent=m.message||'Reaction unavailable.';this.button.disabled=false;}
}
