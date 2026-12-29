import {openModal} from './modal-stack.js';
// Never generate a client result. Present the exact server requirement,
// submit once on click, then display the authoritative state.
export const annotatedAction=(legal,action)=>legal.find(a=>['kind','to','dir','target','give','want'].every(k=>a[k]===action[k]));
const typeOf=req=>req.startsWith('d20')?'d20':req==='d6'?'d6':req==='coin toss'?'coin':'chance';
const node=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
const svg=(tag,attrs={})=>{const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n;};
export function graphic(type,value){
 const image=svg('svg',{viewBox:'0 0 120 110','aria-hidden':'true',class:'dice-graphic'});
 const fill='var(--dice-color)',ink='var(--dice-ink)';
 const shape=points=>image.append(svg('polygon',{points,fill,stroke:ink,'stroke-width':'1.6','stroke-linejoin':'round'}));
 const label=(x,y,text,size=24)=>{const t=svg('text',{x,y,'text-anchor':'middle','dominant-baseline':'central',fill:ink,'font-size':size,'font-weight':'bold'});t.textContent=text;image.append(t);};
 if(type==='coin'){
  image.append(svg('circle',{cx:60,cy:55,r:43,fill,stroke:ink,'stroke-width':3}),svg('circle',{cx:60,cy:55,r:34,fill:'none',stroke:ink,'stroke-width':1.8}));
  label(60,55,value?String(value).toUpperCase():'?',value?15:28);
 }else if(type==='d6'){
  ['20,30 60,10 100,30 60,53','60,53 100,30 100,79 60,101','20,30 60,53 60,101 20,79'].forEach(shape);
  const pips={1:[[80,66]],2:[[73,58],[87,74]],3:[[73,54],[80,66],[87,78]],4:[[72,57],[88,49],[72,80],[88,72]],5:[[72,57],[88,49],[80,66],[72,80],[88,72]],6:[[72,57],[88,49],[72,68],[88,60],[72,80],[88,72]]};
  if(pips[value])for(const [cx,cy] of pips[value])image.append(svg('circle',{cx,cy,r:3.1,fill:ink}));
  else label(79,66,'?');
 }else if(type==='d20'||type==='d4'||type==='d8'||type==='d10'||type==='d12'){
  const geometry={
   d4:[['60,9 107,90 13,90','60,9 60,73 13,90','60,9 107,90 60,73'],60,55],
   d8:[['60,7 108,55 60,103 12,55','60,7 60,55 12,55','60,7 108,55 60,55','12,55 60,55 60,103'],80,37],
   d10:[['60,5 105,45 90,91 60,105 30,91 15,45','60,5 60,39 15,45','60,5 105,45 60,39','15,45 30,91 60,39','60,39 105,45 90,91','30,91 60,105 90,91 60,39'],60,65],
   d12:[['60,5 99,25 110,65 84,101 36,101 10,65 21,25','60,5 99,25 82,38 38,38 21,25','38,38 82,38 95,68 60,91 25,68','25,68 60,91 36,101 10,65'],60,60],
   d20:[['60,5 101,29 111,77 60,105 9,77 19,29','60,5 19,29 33,51','60,5 33,51 87,51','60,5 87,51 101,29','19,29 9,77 33,51','101,29 87,51 111,77','33,51 60,105 9,77','87,51 111,77 60,105','33,51 87,51 60,88','33,51 60,88 60,105','87,51 60,105 60,88'],60,64]
  }[type];geometry[0].forEach(shape);label(geometry[1],geometry[2],value??'?');
 }else{
  // A generic chance check is not a die roll with stated sides.
  image.append(svg('circle',{cx:60,cy:55,r:42,fill,stroke:ink,'stroke-width':2}));label(60,55,'?',44);
 }
 return image;
}
export function diceResult(game,id){
 const p=game?.players.find(x=>x.id===id);
 return p?{roll:p.lastRoll,sneak:p.lastSneak,activity:game.activity,fishing:game.riverFishing,lastMove:game.lastMove,battleReport:game.battleReport}:{};
}
export function resultFor(requirement,result,kind=''){
 const type=typeOf(requirement);
 if(type==='d20'&&result.roll){
  const r=result.roll,faces=[{type:'d20',value:r.roll},...(r.dice||[]).map(value=>({type:'d'+r.sides,value}))];
  return {faces,text:r.hit?(r.critical?'Critical hit. ':'Hit. ')+String(r.applied??r.damage)+' damage.':'Miss.'};
 }
 if(type==='d20'&&result.sneak)return {faces:[{type,value:result.sneak.roll}],text:result.sneak.success?'Succeeded.':'Noticed.'};
 if(type==='d6'&&Number.isInteger(result.activity?.roll))return {faces:[{type,value:result.activity.roll}],text:result.activity.message||'Roll resolved.'};
 if(type==='coin'&&result.activity?.coinFace)return {faces:[{type,value:result.activity.coinFace}],text:result.activity.message||'Coin toss resolved.'};
 return {faces:[],text:(kind.startsWith('fish-')?result.fishing?.message:kind.startsWith('activity-')?result.activity?.message:null)||result.lastMove||'Action resolved by the game server.'};
}
export class DicePrompt{
 constructor(onCancel,renderBattle=null,stopBattle=()=>{}){
  this.onCancel=onCancel;this.renderBattle=renderBattle;this.stopBattle=stopBattle;this.dialog=node('dialog');this.dialog.id='contextual-dice';this.dialog.setAttribute('aria-labelledby','contextual-dice-title');document.body.append(this.dialog);
  this.dialog.addEventListener('cancel',event=>{event.preventDefault();if(this.phase!=='waiting')this.dismiss();});
 }
 get open(){return this.dialog.open;}
 request(context,requirement,description,kind,submit,previewBattle=null){
  if(this.open)return;
  this.context=context;this.requirement=requirement;this.kind=kind;this.phase='choice';this.dialog.replaceChildren();
  const color=/^#[0-9a-f]{6}$/i.test(context.color||'')?context.color:'#f5ca76';
  const v=parseInt(color.slice(1),16),light=((v>>16)*.299+((v>>8)&255)*.587+(v&255)*.114);
  this.dialog.style.setProperty('--dice-color',color);this.dialog.style.setProperty('--dice-ink',light>140?'#101621':'#ffffff');
  const type=typeOf(requirement),title=node('h2',type==='chance'?'Chance check':type==='coin'?'Coin toss':'Roll '+type.toUpperCase());title.id='contextual-dice-title';
  const tip=node('p',description),roll=node('button');roll.type='button';roll.className='dice-roll-button';
  roll.append(graphic(type),node('strong',type==='chance'?'Click to resolve chance':type==='coin'?'Click coin to toss':'Click dice to roll'));
  if(requirement.includes('damage'))tip.append(' Damage dice are rolled by the server on a hit.');
  const cancel=node('button','Cancel');cancel.type='button';cancel.onclick=()=>this.dismiss();
  roll.onclick=()=>{
   if(this.phase!=='choice')return;
   this.phase='waiting';roll.disabled=true;cancel.disabled=true;roll.lastChild.textContent='Resolving...';
   if(!submit()){this.error('The turn changed or connection is unavailable. No action was submitted.');this.onCancel();}
   else if(this.phase==='waiting')this.timer=setTimeout(()=>this.error('No result received yet. Close this prompt; reconnect if the game controls remain disabled.'),15000);
  };
  const preview=previewBattle?.();
  this.dialog.append(title,tip);if(preview)this.dialog.append(preview);this.dialog.append(roll,cancel);openModal(this.dialog);roll.focus();
 }
 samePlayer(context){return context.room===this.context?.room&&context.player===this.context?.player;}
 state(context,result){
  if(!this.open)return;
  if(!this.samePlayer(context)){this.reset();return;}
  if(this.phase==='result')return;
  if(this.phase==='choice'&&context.revision!==this.context.revision){this.reset();return;}
  if(this.phase==='waiting'&&context.actionsTaken>this.context.actionsTaken){
   clearTimeout(this.timer);const {faces,text}=resultFor(this.requirement,result,this.kind);
   this.phase='result';
   const title=node('h2','Result');title.id='contextual-dice-title';
   const tray=node('div');tray.className='dice-result-faces';for(const face of faces){const item=node('div');item.append(graphic(face.type,face.value),node('strong',face.type.toUpperCase()+': '+face.value));tray.append(item);}
   const done=node('button','Done');done.type='button';done.onclick=()=>this.dismiss();
   const battle=result.battleReport?.strikes?.some(e=>e.source.id===context.player||e.target.id===context.player)&&this.renderBattle?.(result.battleReport,()=>this.dismiss());
   if(battle){title.textContent='Battle result';this.dialog.replaceChildren(title,battle,done);}
   else this.dialog.replaceChildren(title,tray,node('p',text),done);done.focus();
  }
 }
 error(message){
  if(!this.open||this.phase==='result')return;
  clearTimeout(this.timer);this.phase='result';
  const title=node('h2','Action not resolved');title.id='contextual-dice-title';
  const done=node('button','Close');done.type='button';done.onclick=()=>this.dismiss();
  this.stopBattle();this.dialog.replaceChildren(title,node('p',message),done);done.focus();
 }
 dismiss(){if(this.phase==='waiting')return;this.reset();this.onCancel();}
 reset(){this.stopBattle();clearTimeout(this.timer);if(this.open)this.dialog.close();this.phase=null;this.context=null;}
}
