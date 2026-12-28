import {openModal} from './modal-stack.js';
// First-person fishing modal. Every button uses the exact server legal action; motion is purely visual.
import {questPartyControls,questPartyEntered} from './quest-party-ui.js';
import {activityViewport} from './activity-viewport.js';
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
const NS='http://www.w3.org/2000/svg';
const node=(tag,attrs={})=>{const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));return n;};
const spots=['Reeds by the bank','Midstream','Deep eddy'];
const entry=el('button','River fishing');entry.id='river-fishing-open';entry.type='button';entry.hidden=true;document.querySelector('.view').append(entry);
const dialog=el('dialog');dialog.id='river-fishing';dialog.setAttribute('aria-labelledby','river-fishing-title');document.body.append(dialog);
let current=null,actions=[],takeAction=null,blocked=false,partySend;
entry.onclick=()=>{if(current&&!dialog.open){render();openModal(dialog);questPartyEntered(dialog,current.party,partySend);}};
dialog.addEventListener('cancel',()=>entry.focus());
export function openRiverFishing(){entry.click();}
function staticScene(){
 const svg=node('svg',{viewBox:'0 0 960 500',role:'img','aria-label':'First-person view of a wooden fishing rod over a forest river bank'});
 svg.innerHTML=`<defs>
 <linearGradient id="rf-sky" x2="0" y2="1"><stop stop-color="#d7c799"/><stop offset=".55" stop-color="#9fc9c6"/><stop offset="1" stop-color="#426c70"/></linearGradient>
 <linearGradient id="rf-water" x2=".12" y2="1"><stop stop-color="#76adc1"/><stop offset=".35" stop-color="#386e85"/><stop offset="1" stop-color="#143e56"/></linearGradient>
 <linearGradient id="rf-earth" x2=".3" y2="1"><stop stop-color="#536d4e"/><stop offset="1" stop-color="#9b8053"/></linearGradient>
 <linearGradient id="rf-wood" x2=".5" y2="1"><stop stop-color="#e2ba83"/><stop offset=".45" stop-color="#9b5f34"/><stop offset="1" stop-color="#513625"/></linearGradient>
 <radialGradient id="rf-glow"><stop stop-color="#fff6c5" stop-opacity=".7"/><stop offset="1" stop-color="#f1e8bb" stop-opacity="0"/></radialGradient>
 <filter id="rf-shadow"><feDropShadow dx="0" dy="3" stdDeviation="5" flood-color="#051220" flood-opacity=".65"/></filter>
 </defs>
 <rect width="960" height="500" fill="url(#rf-sky)"/>
 <circle cx="760" cy="73" r="105" fill="url(#rf-glow)"/><circle cx="760" cy="73" r="28" fill="#ffe5a3" opacity=".74"/>
 <path d="M0 190 38 132 86 163 168 98 238 148 319 96 363 144 430 108 511 160 585 104 672 163 716 119 794 146 870 98 960 164V267H0Z" fill="#547671"/>
 <path d="M0 216 85 172 182 207 244 157 328 208 419 156 509 201 589 169 703 211 793 165 880 208 960 177V240H0Z" fill="#385956"/>
 <path d="M0 248 Q150 186 298 216 T600 206 Q810 177 960 237V500H0Z" fill="url(#rf-water)"/>
 <path d="M0 242 Q140 205 258 226 Q198 245 120 264 L0 278Z" fill="#809075"/>
 <path d="M960 225 Q825 207 723 247 L960 271Z" fill="#77936b"/>
 <path d="M0 317Q133 279 226 316 Q320 357 360 500H0Z" fill="url(#rf-earth)"/>
 <path d="M960 344Q835 304 758 348 L722 500H960Z" fill="#45614d"/>
 <g fill="#38594d">
 <path d="M18 150 60 45 102 150 86 146 116 197 9 197 33 147Z"/><path d="M97 172 137 97 180 172 163 168 191 213 81 213 108 167Z"/>
 <path d="M864 181 906 83 950 181 933 175 960 220 846 220 878 175Z"/>
 </g>
 <g fill="#6a7764"><ellipse cx="69" cy="343" rx="63" ry="20"/><ellipse cx="199" cy="352" rx="40" ry="16"/><ellipse cx="855" cy="377" rx="39" ry="17"/></g>
 <g class="river-current" stroke="#c8e0dc" stroke-width="2" stroke-linecap="round" fill="none" opacity=".46">
 <path d="M249 265q60 8 113-2M459 237q52-9 96 0M567 284q68 11 129-3M327 337q94 20 187-5M520 389q72-18 154-3M358 454q107 13 200-9M749 309q61 3 100-4M183 282l54 3M651 445l69-7"/>
 </g>
 <g stroke="#b7ad73" stroke-width="4" stroke-linecap="round" opacity=".9"><path d="M148 338q-10-57-30-79M155 337q-3-68 10-83M171 338q12-47 32-62M795 371q-11-56-34-78M807 370q6-83 20-84M819 371q11-57 31-68"/></g>
 <g id="rf-visible"></g>
 <g id="rf-bobber"></g>
 <g id="rf-catch"></g>
 <g id="rf-tackle" filter="url(#rf-shadow)">
 <path id="rf-rod" d="M938 523Q758 383 587 202Q560 172 483 113" stroke="#543824" stroke-width="16" fill="none" stroke-linecap="round"/>
 <path d="M938 523Q758 383 587 202Q560 172 483 113" stroke="url(#rf-wood)" stroke-width="11" fill="none" stroke-linecap="round"/>
 <path d="M938 523 839 442" stroke="#3a3428" stroke-width="29" stroke-linecap="round"/>
 <ellipse cx="833" cy="453" rx="29" ry="25" fill="#635447" stroke="#d7b98b" stroke-width="5" transform="rotate(-45 833 453)"/>
 <circle cx="834" cy="451" r="11" fill="#a28e66"/>
 <path d="M837 474q-15 8-29-5q-6-8-10-20q-6-17 7-23q12-6 21 9l14 11Z" fill="#bd895b" stroke="#73523d" stroke-width="3"/>
 <path d="M913 500q-23-8-35-25q-10-12-3-25q10-13 24 0l23 21L950 500" fill="#bd895b" stroke="#73523d" stroke-width="3"/>
 </g>`;
 return svg;
}
function fishShape(parent,x,y,col,scale=1,op=.64){
 const g=node('g',{transform:'translate('+x+' '+y+') scale('+scale+')',opacity:op});
 g.append(node('path',{d:'M-42 0Q-22-18 6-11Q30-12 47 0Q28 14 6 12Q-23 18-42 0Z',fill:col,stroke:'#20394a','stroke-width':2}),node('path',{d:'M-36 0L-56-14-53 0-56 14Z',fill:col}),node('path',{d:'M-5-10L9-24 22-12Z',fill:'#9eaeb0'}),node('path',{d:'M4 12L20 21 23 10Z',fill:col}),node('circle',{cx:30,cy:-3,r:3,fill:'#061726'}));parent.append(g);return g;
}
function draw(q){
 const wrap=el('div',null,'river-scene'),svg=staticScene(),shoal=svg.querySelector('#rf-visible'),bobber=svg.querySelector('#rf-bobber'),caught=svg.querySelector('#rf-catch');
 if(!q.rod)svg.querySelector('#rf-tackle').setAttribute('display','none');const centers=[290,475,660];q.visibleFish.forEach((f,i)=>fishShape(shoal,centers[f.zone]+((i%3)-1)*55,285+(i%4)*42,f.color,.42+(i%3)*.07,.32));
 const x=centers[q.zone??1],y=[328,300,277][q.zone??1];
 if(q.rod){bobber.append(node('path',{d:'M483 113 Q'+(x-42)+' 185 '+x+' '+y,stroke:'#f4e7cc','stroke-width':1.6,fill:'none'}));
  if(q.phase!=='caught'){const ring=node('g',{class:'river-ripple'});for(let i=0;i<3;i++)ring.append(node('ellipse',{cx:x,cy:y+7,rx:12+i*14,ry:4+i*4,fill:'none',stroke:'#d9f4eb','stroke-width':2,opacity:.55-i*.12}));bobber.append(ring,node('ellipse',{cx:x,cy:y,rx:7,ry:12,fill:'#f0e5c8',stroke:'#4b5150','stroke-width':1.5}),node('path',{d:'M'+(x-7)+' '+y+'Q'+x+' '+(y-22)+' '+(x+7)+' '+y+'Z',fill:'#b93f43'}));if(q.phase==='bite')bobber.setAttribute('class','river-bite');}
 }
 if(q.phase==='caught'&&q.caught){caught.append(node('path',{d:'M483 113Q455 168 485 245',stroke:'#f2e2c9','stroke-width':2,fill:'none'}));fishShape(caught,485,250,q.caught.color,1.4,1);}
 wrap.append(svg);const chip=el('div',q.phase==='bite'?'BITE!':q.phase==='caught'?'CATCH LANDED':'RIVER BANK','river-scene-label');wrap.append(chip);return wrap;
}
function button(title,kind,to){const a=actions.find(x=>x.kind===kind&&(to===undefined||x.to===to));const b=el('button',title+(a?.rollRequirement?' · 🎲 '+a.rollRequirement:''),'river-action');b.type='button';b.disabled=blocked||!a||!!current.party&&!current.party.joined;b.onclick=()=>{if(!a||blocked)return;blocked=true;render();takeAction(a);};return b;}
function render(){
 if(!current)return;dialog.replaceChildren();const header=el('header',null,'river-fishing-header');const title=el('h2',current.atRiver?'River fishing':'Traveling merchant');title.id='river-fishing-title';const close=el('button','Return to board');close.type='button';close.onclick=()=>dialog.close();header.append(title,close);dialog.append(header,el('p','SIDE QUEST | EVERY CAST, REEL AND DECISION USES ONE TURN','river-kicker'));
 if(current.atRiver){const viewport=activityViewport('fish',current);dialog.append(viewport.dataset.fallback?draw(current):viewport,el('p',current.message,'river-message'));dialog.append(el('p','Rod: '+current.rod+'   •   Bait: '+current.bait+'   •   Fish in the area: '+current.fishRemaining,'river-tackle'));
  const buttons=el('div',null,'river-buttons');
  if(current.phase==='bite'){buttons.append(button('Gentle reel','fish-reel',0),button('Firm reel','fish-reel',1),button('Lift line and withdraw','fish-withdraw'));}
  else if(current.phase==='caught'){buttons.append(button('Keep '+current.caught.name+' for food','fish-keep'),button('Eat now','fish-eat'),button('Release the fish','fish-release'));}
  else{spots.forEach((spot,to)=>buttons.append(button('Cast: '+spot,'fish-cast',to)));if(!current.rod||!current.bait)dialog.append(el('p','Find a fishing rod and bait in a shore chest or buy them from a traveling merchant.','river-hint'));}
  dialog.append(el('p','Fish landed: '+(current.score??0)+(current.scoreboard?.length?' | '+current.scoreboard.map(x=>x.name+': '+x.score).join(' • '):''),'river-tackle'),buttons,questPartyControls(dialog,current.party,partySend));
 }
 if(current.merchant){const shop=el('section',null,'river-shop');shop.append(el('h3',current.merchant.name+' — fishing tackle'),el('p','Currency: common mushrooms. Merchant stock is limited.','river-hint'));const buttons=el('div',null,'river-buttons');buttons.append(button('Buy rod · '+current.merchant.prices.rod+' mushrooms','fish-buy-rod'),button('Buy bait · '+current.merchant.prices.bait+' mushroom','fish-buy-bait'));shop.append(buttons);dialog.append(shop);}
 if(blocked)dialog.append(el('p','Wait for your next turn to continue.','river-hint'));
}
export function showRiverFishing(q,legal,act,isBlocked,sendParty){partySend=sendParty;if(!q){current=null;entry.hidden=true;if(dialog.open)dialog.close();return;}if(current?.site!==q.site&&dialog.open)dialog.close();current=q;actions=legal;takeAction=act;blocked=isBlocked;entry.hidden=false;entry.textContent=q.atRiver?'🎣 River fishing':'Fishing tackle';if(dialog.open)render();}
