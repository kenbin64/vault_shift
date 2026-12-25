const ids=['imp','gnome','fairy'],names={imp:'Imp darts',gnome:'Gnome mushroom glyphs',fairy:'Fairy harp'};
const labels=['Sun','Leaf','Moon'],glyphs=['☀','◆','☾'];
const panel=document.createElement('section');panel.id='forest-trial-panel';panel.hidden=true;document.querySelector('.view').append(panel);
let opened='',audio;
const add=(parent,tag,text,cls)=>{const x=document.createElement(tag);x.textContent=text||'';if(cls)x.className=cls;parent.append(x);return x;};
function tones(notes){
 const list=[293.66,349.23,392,440,523.25];try{
 audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume().catch(()=>{});const base=audio.currentTime+.03;
 notes.forEach((n,i)=>{const o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.value=list[n];g.gain.setValueAtTime(0,base+i*.38);g.gain.linearRampToValueAtTime(.12,base+i*.38+.015);g.gain.exponentialRampToValueAtTime(.001,base+i*.38+.34);o.connect(g).connect(audio.destination);o.start(base+i*.38);o.stop(base+i*.38+.35);});
 }catch(_){}
}
export function showForestTrial(forest,legal,act,blocked,current){
 panel.replaceChildren();panel.hidden=!forest||!current;if(panel.hidden){opened='';return;}
 const completed=forest.completed||[],trial=forest.trial,queen=legal.find(a=>a.kind==='talk-queen');
 const status=add(panel,'div',ids.map(id=>(completed.includes(id)?'✓ ':'○ ')+id).join(' · '),'forest-trial-status');
 if(forest.ankh)add(status,'span',' · Ankh earned');
 const button=(text,action,parent=panel)=>{const b=add(parent,'button',text);b.type='button';b.disabled=blocked||!action;if(action)b.onclick=()=>act(action);return b;};
 const gate=forest.sigilGate;if(gate&&!gate.open){add(panel,'p','Optional enchanted chamber · '+gate.symbol+' sigil. '+(gate.aligned?(gate.hasToken?'Insert the matching token.':'Earn the matching sigil from a domain trial or a deed.'): 'Align both trails to reach the seal.'));const a=legal.find(x=>x.kind==='unlock-sigil'&&x.to===gate.pos);if(a)button('Unlock '+gate.symbol+' seal',a).id='sigil-unlock';}
 if(queen)button(completed.length===3?'Receive the Ankh from the Fairy Queen':'Speak to the Fairy Queen',queen).id='forest-queen-quest';
 if(!trial||trial.state.done){opened='';return;}
 if(opened!==trial.id){const b=add(panel,'button','Open '+names[trial.id]);b.id='forest-trial-open';b.onclick=()=>{opened=trial.id;showForestTrial(forest,legal,act,blocked,current)};return;}
 const title=add(panel,'h3',names[trial.id]);
 add(panel,'p','Complete this domain trial to unlock onward traversal. You may return the way you came.');
 if(!legal.some(a=>['trial-dart','trial-gnome-turn','trial-harp'].includes(a.kind)))add(panel,'p','The trial is paused until you resolve the encounter or your turn returns.');
 const close=add(panel,'button','Back to 3D view');close.id='forest-trial-close';close.onclick=()=>{opened='';showForestTrial(forest,legal,act,blocked,current)};
 const board=add(panel,'div','','forest-trial-board');
 if(trial.id==='imp'){
  add(panel,'p','Score exactly '+trial.target+' with two darts. Current '+trial.state.shots.reduce((a,b)=>a+b,0)+'; '+(2-trial.state.shots.length)+' left.');
  board.classList.add('dart-board');for(const value of trial.darts)button(String(value),legal.find(a=>a.kind==='trial-dart'&&a.to===value),board).dataset.dart=value;
 }else if(trial.id==='gnome'){
  add(panel,'p','Rotate the three mushroom caps to match the garden sigils: '+trial.target.map(n=>glyphs[n]).join(' '));
  board.classList.add('gnome-board');trial.state.caps.forEach((v,i)=>{const b=button(glyphs[v]+' '+labels[v],legal.find(a=>a.kind==='trial-gnome-turn'&&a.to===i),board);b.dataset.cap=i;});
 }else{
  add(panel,'p','Listen to the four-note pattern, then play it back. '+trial.state.notes.length+'/'+trial.target.length);
  const listen=add(panel,'button','Listen to melody');listen.id='harp-listen';listen.onclick=()=>tones(trial.target);
  const details=add(panel,'details','');add(details,'summary','Accessible note pattern');add(details,'p',trial.target.map(n=>trial.notes[n]).join(' · '));
  board.classList.add('harp-board');trial.notes.forEach((n,i)=>{const a=legal.find(a=>a.kind==='trial-harp'&&a.to===i),b=button(n,a,board);b.dataset.harp=i;if(a)b.onclick=()=>{tones([i]);act(a)};});
 }
}
