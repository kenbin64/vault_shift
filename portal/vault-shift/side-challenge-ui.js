import {openModal} from './modal-stack.js';
import {questPartyControls,questPartyEntered} from './quest-party-ui.js';
import {activityViewport} from './activity-viewport.js';
import {renderTotem} from './totem-puzzle-ui.js';
import {renderMosaic} from './hex-mosaic-ui.js';
import {renderMemory} from './hex-memory-ui.js';
// Optional challenge interface. Every puzzle move invokes the same authoritative turn action.
const el=(tag,text,cls)=>{const node=document.createElement(tag);node.textContent=text??'';if(cls)node.className=cls;return node};
const entry=el('button','Optional challenge');entry.id='side-challenge-open';entry.type='button';entry.hidden=true;
document.querySelector('.view').append(entry);
const dialog=el('dialog');dialog.id='side-challenge';dialog.setAttribute('aria-labelledby','side-challenge-title');document.body.append(dialog);
let current=null,actions=[],takeAction=null,blocked=false,chosen=null,partySend;
export function openSideChallenge(){if(current&&!dialog.open){render();openModal(dialog);questPartyEntered(dialog,current.party,partySend)}}
entry.onclick=openSideChallenge;
const svgNS='http://www.w3.org/2000/svg';
function svgElement(name,attrs={}){const node=document.createElementNS(svgNS,name);for(const [k,v] of Object.entries(attrs))node.setAttribute(k,String(v));return node}
function eyeDrawing(){
 const g=svgElement('g',{stroke:'#f5cd73','stroke-width':8,'stroke-linecap':'round','stroke-linejoin':'round',fill:'none'});
 for(const d of [
  'M14 80 Q62 17 147 23 Q213 28 285 53',
  'M14 103 Q61 55 126 76 Q208 36 282 100 Q216 149 145 124 Q70 148 14 103 Z',
  'M282 100 Q270 132 287 173 Q254 150 234 140',
  'M88 130 Q77 157 52 186',
  'M170 125 Q177 150 159 172 Q150 186 177 190 Q193 187 188 174',
  'M20 90 Q42 81 56 77'
 ])g.append(svgElement('path',{d}));
 g.append(svgElement('circle',{cx:145,cy:98,r:26,fill:'#d1a454',stroke:'#f8dd9d','stroke-width':4}));
 g.append(svgElement('circle',{cx:145,cy:98,r:12,fill:'#132538',stroke:'#102030','stroke-width':3}));
 g.append(svgElement('circle',{cx:137,cy:90,r:4,fill:'#fff5cf',stroke:'none'}));
 return g
}
function makeEye(tile=null,angle=0){
 const svg=svgElement('svg',{viewBox:tile===null?'0 0 300 200':'0 0 100 100','aria-hidden':'true'});
 if(tile===null){svg.append(eyeDrawing());return svg}
 const group=svgElement('g',{transform:'rotate('+(angle*90)+' 50 50)'});
 const translated=svgElement('g',{transform:'translate('+(-tile%3*100)+' '+(-Math.floor(tile/3)*100)+')'});
 translated.append(eyeDrawing());group.append(translated);svg.append(group);return svg
}
function find(kind,to,give){return actions.find(a=>a.kind===kind&&(to===undefined||a.to===to)&&(give===undefined||a.give===give))}
function perform(a){if(!a||blocked)return;chosen=null;takeAction(a)}
function eye(){
 const reference=el('div','','side-reference');reference.append(el('span','Restore the engraved eye'),makeEye());dialog.append(reference);
 const grid=el('div','','eye-fragments');
 current.angles.forEach((angle,to)=>{
  const b=el('button','','eye-fragment');b.type='button';b.dataset.eyeFragment=String(to);b.setAttribute('aria-label','Rotate eye fragment '+(to+1)+' ninety degrees');b.append(makeEye(to,angle));
  const a=find('side-eye-turn',to);b.disabled=blocked||!a;b.onclick=()=>perform(a);grid.append(b)
 });dialog.append(grid,el('p','Tap a fragment to rotate it clockwise. Each rotation is one turn.','side-hint'))
}
function pyramid(){
 dialog.append(el('p','Each upper stone must equal the sum of the two directly beneath it. Select a numbered stone, then choose an empty position.','side-hint'));
 const grid=el('div','','pyramid-board');
 let index=0;
 for(let row=1;row<=4;row++){
  const line=el('div','','pyramid-row');
  for(let c=0;c<row;c++){
   const to=index++,editable=current.blanks.includes(to),value=current.cells[to];
   const b=el('button',value===null?'?':String(value),editable?'pyramid-stone editable':'pyramid-stone fixed');b.type='button';b.dataset.pyramidCell=String(to);
   const place=chosen===null?null:find('side-pyramid-place',to,chosen),clear=find('side-pyramid-clear',to);
   b.disabled=blocked||!editable||(!place&&!clear);b.setAttribute('aria-label',(value===null?'Empty':String(value))+' pyramid stone, row '+row+', column '+(c+1)+(editable?' editable':' fixed'));
   b.onclick=()=>perform(place||clear);line.append(b);
  }grid.append(line);
 }
 const bank=el('div','','pyramid-bank');bank.append(el('span','Numbered stones'));
 for(const value of new Set(current.bank)){
  const count=current.bank.filter(v=>v===value).length,b=el('button',String(value)+(count>1?' ×'+count:''),'bank-stone');b.type='button';b.dataset.pyramidValue=String(value);b.disabled=blocked||!actions.some(a=>a.kind==='side-pyramid-place'&&a.give===value);
  b.setAttribute('aria-pressed',String(chosen===value));b.onclick=()=>{chosen=chosen===value?null:value;render()};bank.append(b)
 }
 dialog.append(grid,bank,el('p','A placed stone can be picked back up when no number is selected. Every placement or removal consumes one turn.','side-hint'))
}
function reward(){
 dialog.append(el('div',current.claimed?'The reward has been collected.':'The ancient seal opens!', 'side-success'));
 if(current.claimed)return;
 const item=current.reward,description=item.kind==='relic'?item.qty+' relics':'Rank '+item.rank+' '+item.kind;
 dialog.append(el('p','Unique treasure: '+description));
 const a=find('side-claim'),b=el('button',a?'Claim treasure':'Make room, or let a participant claim','side-claim');b.type='button';b.disabled=blocked||!a;b.onclick=()=>perform(a);dialog.append(b);
}
function render(){
 if(!current)return;dialog.classList.remove('totem-active');dialog.replaceChildren();
 const header=el('header','','side-header'),title=el('h2',current.title);title.id='side-challenge-title';
 const close=el('button','Return to board');close.type='button';close.onclick=()=>dialog.close();header.append(title,close);dialog.append(header,el('small','OPTIONAL CHAMBER · ONE MOVE PER TURN','side-kicker'));
 if(current.kind!=='totem')dialog.append(activityViewport('puzzle',current));dialog.append(questPartyControls(dialog,current.party,partySend));if(current.solved)reward();else if(current.kind==='eye')eye();else if(current.kind==='mosaic')renderMosaic(dialog,current,actions,perform,blocked);else if(current.kind==='memory')renderMemory(dialog,current,actions,perform,blocked);else if(current.kind==='totem')renderTotem(dialog,current,actions,perform,blocked);else pyramid();
}
export function showSideChallenge(q,legal,act,isBlocked,sendParty){
 partySend=sendParty;if(!q){current=null;chosen=null;entry.hidden=true;if(dialog.open)dialog.close();return}
 if(current?.id!==q.id){chosen=null;if(dialog.open)dialog.close()}
 current=q;actions=legal;takeAction=act;blocked=isBlocked;entry.hidden=false;entry.textContent=(q.solved?'Treasure: ':'Enter: ')+q.title;
 if(dialog.open)render()
}
