import {dragonSummary,isRedDragon,attackCaption} from './dragon-ui.js';
import {DIRECTIONS} from './hex.js'
const panel=document.createElement('section')
panel.id='six-lock'
document.querySelector('.view').append(panel)
function add(tag,text,parent=panel){
 const node=document.createElement(tag);node.textContent=text;parent.append(node);return node
}
const names={blade:'Sword',fairy:'Fairy',fall:'Drop',reset:'Reset',jail:'Jail'}
const ringLauncher=document.createElement('button')
ringLauncher.id='six-lock-launcher'
ringLauncher.type='button'
ringLauncher.hidden=true
ringLauncher.setAttribute('aria-controls','six-lock')
ringLauncher.setAttribute('aria-expanded','false')
document.querySelector('.view').append(ringLauncher)
let ringOpen=false,ringContext=''
export function showRing(p,actions,act,blocked){
 panel.hidden=true
 ringLauncher.hidden=true
 if(!p?.hex||p.jailTurns){ringOpen=false;ringContext='';return}
 const h=p.hex,find=(kind,i)=>actions.find(a=>a.kind===kind&&(i===undefined||a.to===i))
 const dark=p.level===1&&!p.blade&&p.pos===12&&!h.returned
 if(!dark&&(p.level!==0||p.pos!==12)){ringOpen=false;ringContext='';return}
 const context=p.id+':'+p.level+':'+p.pos
 if(context!==ringContext){ringContext=context;ringOpen=false}
 const rotating=h.turns.some(Boolean)
 ringLauncher.hidden=ringOpen
 ringLauncher.textContent=dark?'Hidden Passage puzzle':h.wish?'Fairy fountain':rotating?'Sixfold Lock puzzle - '+h.turns.filter(x=>!x).length+'/6':'Sixfold Lock - choose a door'
 ringLauncher.setAttribute('aria-expanded',String(ringOpen))
 ringLauncher.disabled=blocked
 ringLauncher.onclick=()=>{ringOpen=true;showRing(p,actions,act,blocked)}
 if(!ringOpen)return
 panel.hidden=false
 if(blocked){panel.inert=true;return}
 panel.inert=false;panel.replaceChildren()
 const close=add('button','Back to 3D view',panel);close.type='button';close.id='six-lock-close'
 close.onclick=()=>{ringOpen=false;showRing(p,actions,act,blocked);ringLauncher.focus()}
 add('small',dark?'DUNGEON II   /   HIDDEN PASSAGE':'DUNGEON I   /   THE SIXFOLD LOCK')
 add('h2',dark?'Silence the stones':h.wish?'The fairy fountain':rotating?'Connect the ring':'Choose a door')
 add('p',dark?'Each touch flips a stone and both neighbors. Turn all six off.':h.wish?'Choose one gift or whisper your own wish.':rotating?'Tap to rotate each tile 60°. Join both neighbors and the center on every tile.':'The six rooms are shuffled. Two hold the longsword and shield.')
 const button=(label,action,parent=panel)=>{
  const b=add('button',label,parent);b.disabled=!action;b.onclick=()=>act(action);return b
 }
 if(h.wish){
  const wish=target=>actions.find(a=>a.kind==='fairy-wish'&&a.target===target)
  for(const [id,label] of [['gold','12 gold'],['health','+4 max health'],['key','Jail key']])button(label,wish(id))
  const form=add('form',''),input=add('input','',form);input.placeholder='Whisper a wish…';input.maxLength=80
  add('button','Whisper',form)
  form.onsubmit=e=>{e.preventDefault();if(!/\b(blade|weapon|sword|longsword)\b/i.test(input.value))return add('p','The fairy cannot grant that wish.',form)
   if(wish('secret')&&confirm('Trade ALL possessions, including bags, armor and gold, for the longsword and shield?'))act(wish('secret'))}
 }else{
  const board=add('div','');board.className='ring-board'
  const center=add('strong',dark?'OFF':rotating?h.turns.filter(x=>!x).length+' / 6':'OPEN',board)
  for(let i=0;i<6;i++){
   const angle=i*Math.PI/3,on=!!(h.lights&(1<<i))
   const b=button('',find(dark?'search-wall':rotating?'turn-lock':'open-hex',i),board)
   b.style.left=50+31*Math.cos(angle)+'%';b.style.top=50+31*Math.sin(angle)+'%'
   b.setAttribute('aria-label',DIRECTIONS[i].name+' '+(dark?on?'lit':'off':rotating?h.turns[i]?'rotate':'connected':names[h.results[i]]||'door'))
   if(!dark&&rotating){
    const pipe=add('span','',b);pipe.style.transform='rotate('+((i+h.turns[i])*60)+'deg)'
    for(const a of [120,180,240])add('i','',pipe).style.transform='rotate('+a+'deg)'
   }else b.textContent=dark?on?'ON':'off':names[h.results[i]]||DIRECTIONS[i].short
   b.classList.toggle('lit',dark?on:rotating?!h.turns[i]:false)
  }
 }
 if(h.message)add('p',h.message).className='ring-note'
 if(find('buy-information'))button('Ask guard · 1 relic',find('buy-information'))
 if(find('stairs'))button('Descend with blade',find('stairs'))
}
const stone=document.createElement('details')
stone.id='seer-stone'
document.querySelector('.view').append(stone)
export function showStone(game,p,legal,act,blocked){
 stone.hidden=!(game?.phase==='playing'&&(game.seerCell||p?.seerStone||p?.maxMana||p?.scryRelics||p?.ankh||game.magicGlimpse))
 if(stone.hidden)return
 stone.replaceChildren()
 add('summary',p.seerStone?'Seer Stone and magic':game.seerCell?'Imprisoned seer':'Magic and Ankh',stone)
 stone.inert=blocked
 if(game.seerCell){
  const free=legal.find(a=>a.kind==='free-seer')
  add('p','Free the prisoner to earn his Seer Stone.',stone)
  const b=add('button',free?'Unlock cell · 1 key':p.keys?'Finish encounter first':'Requires a jail key',stone)
  b.disabled=!free;b.onclick=()=>act(free)
  return
 }
 if(p.seerStone){
 add('p','Look through walls · one turn per vision',stone)
 const grid=add('div','',stone)
 for(let i=0;i<25;i++){
  const a=legal.find(x=>x.kind==='scry'&&x.to===i)
  const b=add('button',i===p.pos?'You':i+1,grid)
  b.disabled=!a;b.onclick=()=>act(a)
  if(Math.floor(i/5)%2)b.style.transform='translateX(45%)'
 }
 if(p.vision?.level===p.level)add('p',p.vision.text,stone)
 }
 if(p.maxMana||p.scryRelics){add('p','Adjacent vision only: 3 mana or one consumed scry relic. No shared exploration.',stone);for(const a of legal.filter(x=>['scry-mana','scry-relic'].includes(x.kind))){const b=add('button',(a.kind==='scry-mana'?'Mana glimpse':'Relic glimpse')+' / adjacent '+(a.to+1),stone);b.disabled=blocked;b.onclick=()=>act(a);}}
 if(game.magicGlimpse)add('p','Private glimpse: adjacent '+(game.magicGlimpse.to+1)+' / '+game.magicGlimpse.features.join(', '),stone);
 if(p.ankh){for(const warning of game.ankhWarnings||[])add('p','Ankh warns of danger ahead: adjacent '+(warning.to+1),stone);if(!game.ankhWarnings?.length)add('p','The Ankh is quiet.',stone);}
}

const kit=document.createElement('aside')
kit.id='quest-kit'
document.querySelector('.view').append(kit)
export function showKit(p,legal,act,blocked,game){
 kit.replaceChildren()
 kit.hidden=!p||p.level===0
 if(kit.hidden)return
 const equipment=[game.nextPassage&&(game.nextPassage.token+': '+(game.nextPassage.redeemed?'used':game.nextPassage.earned?'earned':'locked')),game.ballHint,p.armor&&['','Leather','Chain mail','Scale mail','Plate'][p.armor],p.level===2&&dragonSummary(p,game.dragonStatus),p.mask&&['','Velvet mask','Silver mask','Imperial mask'][p.mask],p.jewel&&'Jewel',game.gearsStopped&&'Gears stopped',p.blade&&(['mage','healer'].includes(p.role)||['Dwarf','Halfling'].includes(p.race)?'Quest blade focus':'Longsword +2'),p.shield&&'Shield',p.lance&&'Dragon Lance',p.fireMail&&'Fire armor'].filter(Boolean)
 kit.textContent=equipment.join(' · ')
 const strike=legal.find(a=>a.kind==='attack'&&isRedDragon(game.monsters.find(n=>n.id===a.target)))
 if(strike){const b=add('button',attackCaption(game.monsters.find(n=>n.id===strike.target),p),kit);b.id='dragon-lance-strike';b.disabled=blocked;b.onclick=()=>act(strike)}
 const repair=legal.find(a=>a.kind==='reforge-shield')
 if(repair){const b=add('button','Reforge shield',kit);b.disabled=blocked;b.onclick=()=>act(repair)}
 const mail=legal.find(a=>a.kind==='take-fire-mail')
 if(mail){const b=add('button','Equip fire-resistant armor',kit);b.disabled=blocked;b.onclick=()=>act(mail)}
}
export function gateChoices(game,p,legal,act,blocked){
 document.getElementById('gate-choices')?.remove()
 if(!p||blocked||p.level>1||game.phase!=='playing')return
 const options=legal.filter(a=>a.kind.startsWith('gate-')||p.level===0&&a.kind.startsWith('alliance-'))
 const runes=legal.filter(a=>a.kind==='rotate-rune')
 if(!options.length&&!runes.length)return
 const host=p.level===0?panel:document.querySelector('.view')
 const box=add('div','',host);box.id='gate-choices'
 if(runes.length){
  const d=game.dragonPuzzle
  add('strong','Warden gate · Match each rune to its clue',box)
  for(const a of runes){
   const row=add('div',d.clues[a.to]+' ',box)
   add('button',['Sun','Moon','Flame','Water'][d.dials[a.to]],row).onclick=()=>act(a)
  }
 }
 const name=a=>game.players.find(q=>q.id===a.target)?.name
 const move=a=>a.give==='rotate-rune'?'turn rune '+(a.to+1):(a.give==='turn-lock'?'rotate ':'open ')+DIRECTIONS[a.to].name
 const proposals=options.filter(a=>a.kind==='gate-propose')
 for(const a of options.filter(a=>a.kind!=='gate-propose')){
  const label=a.kind.startsWith('gate-')?(a.kind==='gate-accept'?'Agree with ':'Decline ')+name(a)+' · '+move(a):a.kind.split('-')[1]+' alliance · '+name(a)
  add('button',label,box).onclick=()=>act(a)
 }
 if(proposals.length){
  const select=add('select','',box);select.setAttribute('aria-label','Choose with ally')
  for(const a of proposals)add('option',name(a)+' · '+move(a),select)
  add('button','Propose together',box).onclick=()=>act(proposals[select.selectedIndex])
 }
}
const court=document.createElement('section')
court.id='court-actions'
document.querySelector('.view').append(court)
let animation
function promptAction(a,label,act){
 const button=add('button',label,court)
 button.onclick=()=>act(a)
 return button
}
export function courtActions(game,p,legal,act,blocked){
 cancelAnimationFrame(animation);court.hidden=true;court.replaceChildren()
 if(!p||blocked||game.phase!=='playing')return
 const find=k=>legal.find(a=>a.kind===k)
 const names=['Violet','Orion','Celeste','Florian','Iris','Leander','Aurora','Edmund']
 if(find('earn-mask-fee')||find('buy-mask')){
  add('strong','Mask seller / '+p.gold+' relics',court)
  add('p','Finer masks appeal to more guests. Each guest decides.',court)
  for(const [i,label] of ['Velvet / 2','Silver / 5','Imperial / 9'].entries()){
   const a=legal.find(x=>x.kind==='buy-mask'&&x.to===i)
   promptAction(a,label,act).disabled=!a
  }
  if(find('earn-mask-fee'))promptAction(find('earn-mask-fee'),'Help seller / +1 relic',act)
 }else if(p.courtQuestion&&(find('court-pay')||find('court-refuse'))){
  add('strong',p.courtQuestion.kind==='clue'?'Information offer':'Suspicious guest',court);add('p',p.ballMessage,court);
  if(find('court-pay'))promptAction(find('court-pay'),(p.courtQuestion.kind==='clue'?'Buy clue / ':p.courtQuestion.demand?'Pay ':'Offer bribe / ')+p.courtQuestion.price+' relics',act);
  promptAction(find('court-refuse'),p.courtQuestion.kind==='clue'?'Decline clue':'Refuse payment',act);
 }else if(find('ask-dance')||find('question-dancer')){
  add('strong','Masquerade / Invite a guest',court)
  add('p',p.ballMessage||'Two guests each hold a royal jewel. Anyone may dance. Questions can arouse suspicion.',court)
  for(const a of legal.filter(x=>x.kind==='ask-dance'||x.kind==='question-dancer')){const g=game.court?.guests.find(x=>x.to===a.to);promptAction(a,(a.kind==='question-dancer'?'Question ':'Dance with ')+(g?g.name+' · '+g.ornament+' · '+g.manner:names[a.to]),act)}
 }else if(p.dance&&find('finish-dance')){
  add('strong','Dancing with '+names[p.dance.partner],court)
  const b=promptAction(find('finish-dance'),'Dancing...',act)
  b.disabled=true
  const tick=()=>{
   const remain=6100-(Date.now()+game.clockOffset-p.dance.start)
   if(remain<=0){b.textContent='Finish dance';b.disabled=false;return}
   b.textContent='Circling / '+Math.ceil(remain/1000)+'s';animation=requestAnimationFrame(tick)
  }
  tick()
 }else if(find('dash-gears')){
  add('strong','Royal gauntlet / Exposed gears',court)
  add('p','Strike when the gold pointer enters the green gap. A miss deals 6 damage. A dash risks 3 to 9.',court)
  const dial=add('div','',court);dial.className='gear-dial'
  const needle=add('span','',dial)
  const status=add('strong','',court)
  const tick=()=>{
   const angle=((Date.now()+game.clockOffset)%3200)/3200*360
   needle.style.transform='rotate('+angle+'deg)'
   status.textContent=Math.abs(angle-180)<=36?'OPEN':'WAIT'
   animation=requestAnimationFrame(tick)
  }
  tick()
  if(find('jam-gears'))promptAction(find('jam-gears'),'Insert jewel',act)
  promptAction(find('dash-gears'),'Risk a dash',act)
 }else if(p.level===4&&p.pos===24&&p.danced){
  add('p',p.ballMessage,court)
  if(!find('stairs'))add('p','Deal with the Keep Marshal, then return.',court)
 }else return
 court.hidden=false
}
const payroll=document.createElement('details')
payroll.id='company'
document.querySelector('.view').append(payroll)
export function companyMenu(game,p,legal,act,blocked){
 payroll.hidden=!p||game.phase!=='playing'||(!game.company?.length&&p.level!==5)
 if(payroll.hidden)return
 payroll.replaceChildren()
 const support=game.royalSupport,crew=game.company
 add('summary','Entourage '+crew.length+' / '+p.gold+' relics',payroll)
 if(crew.length){
  add('p',crew.join(', '),payroll)
  const paid=(game.companyDetails||[]).filter(n=>n.kind==='paid').length;
  if(paid)add('p',paid+' relics due in '+(6-p.payTurns)+' turns. Unpaid hired swords may depart.',payroll);
  for(const member of game.companyDetails||[])add('p',member.name+' / '+member.kind+' / '+member.stance+(member.kind==='barter'?' / '+member.remaining+' turns left':''),payroll);
 }
 for(const a of legal.filter(x=>['entourage-dismiss-hireling','entourage-refuse-hireling','entourage-refuse-wages'].includes(x.kind))){const n=a.target?[...game.guards,...game.monsters,...game.prisoners].find(n=>n.id===a.target):p.swords?.[a.to];const b=add('button',(a.kind==='entourage-dismiss-hireling'?'Dismiss ':'Refuse next wage for ')+(n?.name||'companion'),payroll);b.disabled=blocked;b.onclick=()=>act(a);}
 if(p.level!==5)return
 add('p','Recruit guards, pay your followers and approach the King. He weighs the odds himself.',payroll)
 add('strong',support.secured+' secured / '+support.hostile+' hostile / '+support.rival+' rival',payroll)
 const options=legal.filter(a=>['hire-sword','earn-relics','rally-company'].includes(a.kind))
 if(!payroll.dataset.started&&options.length){payroll.open=true;payroll.dataset.started='yes'}
 const labels={'hire-sword':'Hire sword / 3 relics','earn-relics':'Palace errand / earn 3','rally-company':'Ask guards to recognize your deeds'}
 for(const a of options){
  const n=[...game.guards,...game.monsters].find(n=>n.id===a.target)
  const b=add('button',labels[a.kind]+(a.target?' / '+(n?.name||'Guard')+' '+(a.target.split('-').at(-1)) :''),payroll)
  b.disabled=blocked;b.onclick=()=>act(a)
 }
}
const rubric=document.createElement('details')
rubric.id='combat-rubric'
document.querySelector('.view').append(rubric)
export function showDice(game,p,legal,act,blocked){
 rubric.hidden=!p||p.level===0||game.phase!=='playing'||!(p.lastRoll||p.lastIncoming||p.lastSneak)
 if(rubric.hidden)return
 rubric.replaceChildren()
 const color=p.color||'#f5ca76';rubric.style.setProperty('--dice-color',color);const v=parseInt(color.slice(1),16),light=((v>>16)*.299+((v>>8)&255)*.587+(v&255)*.114);rubric.style.setProperty('--dice-ink',light>140?'#101621':'#ffffff');
 const r=p.lastRoll,sneak=p.lastSneak
 const signed=x=>x>=0?'+'+x:String(x)
 const summary=add('summary',r?'d20 ':sneak?'Stealth d20 ':'Incoming dice',rubric);if(sneak&&!r){const die=add('span',String(sneak.roll),summary);die.className='player-die';summary.append(' '+signed(sneak.bonus)+' / '+(sneak.success?'Succeeded':'Noticed'));}if(r){const die=add('span',String(r.roll),summary);die.className='player-die';summary.append(' '+signed(r.bonus)+' vs '+r.defense+' / '+(r.hit?r.name+' '+r.damage:'Miss'));}
 if(r){
  add('p',r.name+' / '+(r.critical?'Critical hit':r.hit?'Hit':'Miss')+' / d20 '+r.roll+' + training '+r.training+' '+signed(r.str)+' strength',rubric)
  if(r.hit){const rolls=add('p','d'+r.sides+' ',rubric);for(const n of r.dice){const chip=add('span',String(n),rolls);chip.className='player-die';}rolls.append(' '+signed(r.damageSTR)+' STR + '+r.gear+' gear + '+r.aid+' followers + '+r.power+' power - '+r.stamina+' fatigue = '+r.damage+' before defenses.');}
 }
 if(p.lastIncoming){
  const n=p.lastIncoming
  add('p',n.name+' / d20 '+n.roll+' + '+n.bonus+' vs '+n.defense+(n.hit?' / d'+n.sides+' ['+n.dice.join(', ')+'] for '+n.damage+' before protection.':' / Miss.'),rubric)
 }
 if(p.mitigation){
  const m=p.mitigation
  add('p','Incoming '+m.damage+' / armor blocked '+m.armor+' / shield blocked '+m.shield+' / ward '+(m.ward||0)+' / HP lost '+m.lost+(m.deflected?' · Fully deflected':''),rubric)
 }
 add('p','Strength increases outgoing attack force, never blocks incoming damage. Armor, wards and usable shields absorb hits; a fully deflected blow costs no HP. Fatigue weakens active shield use.',rubric)
 add('p','One action per turn. Hit, damage and critical dice roll together automatically. A miss spends the turn.',rubric)
 add('p','Hit on d20 + training + STR at least equal to defense. Natural 1 misses. Natural 20 doubles damage dice only.',rubric)
 add('p','Training starts at +2 and rises every two ranks to +6. STR is half the difference from 10, rounded down, limited to -2 through +4.',rubric)
 add('p','Defense = 10 + armor and active shield, plus innate defender protection, minus fatigue. Strength contributes to outgoing attack; stamina affects both fighting effectiveness and active shield use.',rubric)
 add('p','Unarmed or dagger d4, weapon d6, sword d8, innate magic d8–10, relic spell d10, Lance d12. Low stamina reduces accuracy/damage. Magic users cast using mana and fall back to daggers; nonmagic adventurers need a relic or power enchantment to cast. Power enchantments give magical users twice the bonus.',rubric)
 add('p','Red Dragon uses HP, strength, armor and stamina. The Lance (a magic focus for casters), fire armor and a usable shield are required. Actual damage determines victory; the breath weakens on powerful hits.',rubric)
}
const shop=document.createElement('details')
shop.id='armorer'
document.querySelector('.view').append(shop)
export function showArmorer(p,actions,act,blocked){
 const trades=actions.filter(a=>['buy-armor','trade-armor','sell-armor'].includes(a.kind))
 shop.hidden=!p||!trades.length
 if(shop.hidden)return
 shop.replaceChildren()
 add('summary','Armor exchange / '+p.gold+' relics',shop)
 add('p','Leather 3 / Chain mail 7 / Scale mail 13 / Plate 22. Solve the rune gate for scale mail. Defeat the Gate Captain to unlock plate.',shop)
 add('p','Trade in worn armor for credit or sell a spare. Each transaction takes one turn.',shop)
 for(const a of trades){
  const verb=a.kind==='sell-armor'?(a.give==='armor'?'Sell spare':'Sell worn'):a.kind==='buy-armor'?'Buy':'Trade up to'
  const b=add('button',verb+' '+a.label+' / '+a.price+' relics',shop)
  b.disabled=blocked;b.onclick=()=>act(a)
 }
}


