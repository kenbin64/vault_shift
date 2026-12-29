import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,viewFor,applyCore,legalActions,damagePlayer,strikeDamage,applyMonster,discover,portalPosition} from '../rules.js'
import {solve} from '../ring.js'
function newGame(seed=88,count=1){
 return createGame({startInForest:false,seed,roster:['Ken','Jo'].slice(0,count).map(id=>({id,name:id,role:'warrior'}))})
}
function play(s,kind,to,target){
 s.ap=1
 const id=s.players[s.turn].id
 const a=legalActions(s,id).find(a=>a.kind===kind&&(to===undefined||a.to===to)&&(!target||a.target===target))
 assert.ok(a,kind+' unavailable')
 applyCore(s,id,a)
}
function unlock(s){
 const h=s.players[0].hex
 for(let i=0;i<6;i++)while(h.turns[i])play(s,'turn-lock',i)
}
function door(s,key){play(s,'open-hex',s.lock.rooms.indexOf(key))}
function place(s,l,pos=12){
 const p=s.players[0];p.level=l;p.pos=pos;s.guards=[];discover(s,p);return p
}
test('six floors, three gauntlet rooms, randomized hidden choices and solvable scrambles',()=>{
 const layouts=new Set()
 for(let seed=1;seed<=80;seed++){
  const s=newGame(seed);assert.equal(s.boards.length,6)
  assert.equal(s.boards[5].filter(t=>t.gauntletTrial).length,3)
  assert.equal(s.lock.rooms.filter(x=>x==='blade').length,2)
  assert.ok(solve(s.lock.lights).length)
  assert.equal(viewFor(s,'Ken').lock,undefined)
  assert.equal(s.boards[2].filter(t=>t.fireMail).length,1)
  assert.equal(s.prisoners.filter(n=>n.seer).length,1)
  layouts.add(s.lock.rooms.join())
 }
 assert.ok(layouts.size>20)
})
test('locked doors and private guard tip',()=>{
 const s=newGame();assert.throws(()=>applyCore(s,'Ken',{kind:'open-hex',to:0}))
 play(s,'buy-information');assert.equal(s.players[0].gold,0);assert.ok(s.players[0].hints.length)
})
test('false floor requires lights puzzle',()=>{
 const s=newGame();unlock(s);door(s,'fall')
 const p=s.players[0];assert.equal(p.level,1);assert.ok(!p.blade)
 for(const i of solve(p.hex.lights))play(s,'search-wall',i)
 assert.equal(p.level,0);door(s,'blade');play(s,'stairs');assert.equal(p.level,1)
})
test('jail and reset outcomes',()=>{
 const s=newGame();unlock(s);door(s,'reset');assert.ok(s.players[0].hex.turns.every(Boolean));unlock(s);assert.equal(s.players[0].xp,3)
 door(s,'jail');assert.equal(s.players[0].jailTurns,3)
})
test('secret wish removes property and grants sword and shield',()=>{
 const s=newGame();unlock(s);door(s,'fairy');const p=s.players[0];p.keys=2;p.armor=2
 play(s,'fairy-wish',undefined,'secret')
 assert.ok(p.blade&&p.questShieldPending===2);assert.equal(p.shield,0);assert.equal(p.questWeapon,null);assert.equal(p.gold+p.keys+p.armor+p.bags.length,0);play(s,'equip-quest-shield');assert.ok(p.shield)
})
test('sword boosts attacks and shield absorbs damage',()=>{
 const s=newGame(),p=s.players[0],m=s.monsters[0],base=strikeDamage(p,m)
 unlock(s);door(s,'blade');assert.equal(strikeDamage(p,m),base);play(s,'equip-quest-blade');play(s,'equip-quest-shield');assert.ok(strikeDamage(p,m)>base)
 damagePlayer(s,p,4);assert.equal(p.hp,p.maxHp-1)
})
test('Warden drops lance and runes still block stairs',()=>{
 const s=newGame(),m=s.monsters.find(n=>n.id==='boss1'),p=place(s,1,m.pos)
 m.hp=1;p.weapon=9;assert.throws(()=>play(s,'attack',undefined,m.id));p.blade=true
 for(let i=0;i<80&&!m.defeated;i++)play(s,'attack',undefined,m.id);assert.ok(p.lance);assert.equal(portalPosition(s,1),null)
})
test('dragon demands lance and armor reduces breath',()=>{
 const s=newGame(),m=s.monsters.find(n=>n.appearance==='dragon'),p=place(s,2,m.pos)
 p.weapon=9;m.awake=true;assert.throws(()=>play(s,'attack',undefined,m.id))
 const hit=()=>{if(m.fireBreath===0)applyMonster(s,m.id,{kind:'wait'});applyMonster(s,m.id,{kind:'attack',target:p.id})}
 let start
 do{start=s.diceState;hit()}while(!p.lastIncoming.hit||p.lastIncoming.damage<2)
 const hurt=p.maxHp-p.hp;p.hp=p.maxHp;s.diceState=start
 place(s,2,s.boards[2].find(t=>t.fireMail).id);play(s,'take-fire-mail');assert.equal(p.fireMailEquipped,false);play(s,'equip-fire-mail')
 place(s,2,m.pos);hit();assert.ok(p.maxHp-p.hp<hurt)
 p.lance=true;assert.throws(()=>play(s,'attack',undefined,m.id))
 p.shield=2;p.shieldIntegrity=13;p.fireMail=false;assert.throws(()=>play(s,'attack',undefined,m.id))
 p.fireMail=true;p.lance=false;assert.throws(()=>play(s,'attack',undefined,m.id))
 p.lance=true;let hits=0;let previous=m.hp;
 for(let i=0;i<200&&!m.defeated;i++){
  play(s,'attack',undefined,m.id)
  if(p.lastRoll.hit)hits++;
  assert.equal(m.lanceHits,hits);assert.equal(m.hp,Math.max(0,previous-(p.lastRoll.applied||0)));previous=m.hp;
  assert.equal(m.defeated,m.hp===0);
 }
 assert.ok(hits>0);assert.equal(m.hp,0)
})
test('key, seer, private sight without movement or map exploration',()=>{
 const s=newGame(88,2),p=place(s,2);assert.throws(()=>play(s,'free-seer'))
 p.keys=1;play(s,'free-seer');assert.ok(p.seerStone);assert.equal(p.keys,0)
 const i=s.boards[2].find(t=>!t.void&&t.id!==12).id
 play(s,'scry',i);assert.equal(p.pos,12);assert.ok(!p.explored[2].includes(i))
 assert.ok(viewFor(s,'Ken').boards[2][i].discovered);assert.ok(!viewFor(s,'Jo').boards[2][i].discovered)
})
test('joint rotation needs consent',()=>{
 const s=newGame(88,2);play(s,'alliance-offer');s.turn=1;play(s,'alliance-accept')
 const old=s.players[0].hex.turns[0]
 play(s,'gate-propose',0);s.turn=0;play(s,'gate-decline',0)
 assert.equal(s.players[0].hex.turns[0],old)
 play(s,'gate-propose',0);s.turn=1;play(s,'gate-accept',0)
 for(const p of s.players)assert.equal(p.hex.turns[0],(old+1)%6)
})
test('seller located outside ballroom, individual admission and coinless recovery',()=>{
 const s=newGame(88,2),seller=s.merchants.find(n=>n.maskSeller)
 assert.notEqual(seller.pos,24)
 const p=place(s,4,seller.pos);p.gold=0
 play(s,'earn-mask-fee');play(s,'earn-mask-fee');play(s,'buy-mask')
 assert.equal(p.gold,0);assert.ok(p.mask);assert.ok(!s.players[1].mask)
 s.boards[4][23].mask=63;s.boards[4][23].void=false;place(s,4,23)
 p.mask=false;assert.throws(()=>play(s,'move',24));p.mask=true;play(s,'move',24)
 assert.equal(p.pos,24);assert.equal(s.boards[4][24].grandChamber,'Masquerade Ball')
})
test('meeting at the second gate requires consent for a shared rune',()=>{
 const s=newGame(88,2);s.alliances=[['Ken','Jo']]
 const m=s.monsters.find(n=>n.id==='boss1');m.hp=0;m.defeated=true;m.disposition='killed'
 for(const p of s.players){p.level=1;p.pos=m.pos;p.blade=true}
 s.guards=[];s.monsters=s.monsters.filter(n=>n.level!==1||n===m)
 play(s,'gate-propose',1);assert.equal(s.dragonPuzzle.dials[1],0)
 s.turn=1;play(s,'gate-accept',1);assert.equal(s.dragonPuzzle.dials[1],1)
})
test('spared enemy supplies a clue without requiring loyalty',()=>{
 const s=newGame(),m=s.monsters.find(n=>n.level===1&&n.type!=='boss')
 const p=place(s,1,m.pos);m.hp=0;m.disposition='subdued';m.subduedBy=p.id;m.mercyLoyal=false
 play(s,'spare',undefined,m.id);assert.ok(p.hints.length);assert.equal(m.disposition,'spared')
})
test('every guard has a room and every seller an accessible stall',()=>{
 for(let seed=0;seed<300;seed++){
  const s=newGame(seed)
  for(const m of s.monsters)assert.ok(Number.isInteger(m.pos)&&!s.boards[m.level][m.pos].void)
  const seller=s.merchants.find(n=>n.maskSeller)
  assert.ok(s.boards[4][seller.pos].maskSeller&&!s.boards[4][seller.pos].void)
 }
})
import {acceptance,invite,aligned,resetCourtAttempts} from '../court.js'
test('every dancer can decline and premium masks increase acceptance',()=>{
 for(let i=0;i<6;i++){
  assert.ok(acceptance(1,i)<acceptance(2,i)&&acceptance(2,i)<acceptance(3,i))
  const p={mask:1},s=newGame(4)
  s.guests[i].energy=1;s.guests[i].courage=.05
  invite(s,p,i,100)
  assert.ok(!p.dance)
  p.mask=3;resetCourtAttempts(p);s.guests[i].energy=12;s.guests[i].courage=.95;invite(s,p,i,200)
  assert.equal(p.dance.partner,i)
 }
})
test('dance must finish, only a correct guest awards a jewel, wrong accepted dances can continue the search',()=>{
 const s=newGame(),p=place(s,4,24);p.mask=3;s.clock=500;
 const holder=s.guests.findIndex(g=>g.jewelHolder),wrong=s.guests.findIndex(g=>!g.jewelHolder);
 play(s,'ask-dance',wrong);assert.ok(p.dance);assert.ok(!p.jewel);
 assert.throws(()=>play(s,'finish-dance'),/underway/);
 s.clock+=6000;play(s,'finish-dance');assert.ok(!p.jewel&&!p.danced);
 assert.throws(()=>play(s,'ask-dance',wrong));
 play(s,'ask-dance',holder);s.clock+=6000;play(s,'finish-dance');assert.ok(p.jewel&&p.danced);
 assert.equal(s.guests.filter(g=>g.jewelGiven).length,1);assert.throws(()=>play(s,'ask-dance',1));
})
test('gears punish a miss, keep the stone, then stop for everyone',()=>{
 const s=newGame(88,2),p=place(s,5);p.jewel=true;s.clock=0
 const hp=p.hp;play(s,'jam-gears');assert.equal(p.hp,hp-6);assert.ok(p.jewel&&!s.gearsStopped)
 s.clock=4800;play(s,'jam-gears');assert.ok(s.gearsStopped&&!p.jewel)
 assert.ok(!aligned(1279)&&aligned(1280)&&aligned(1920)&&!aligned(1921))
 s.turn=1;s.players[1].level=5;s.ap=1
 assert.ok(!legalActions(s,'Jo').some(a=>a.kind==='dash-gears'))
})
import {followers,payCompany,royalSupport} from '../rules.js'
test('hiring and payroll use real gold, and no one works without pay',()=>{
 const s=newGame(),p=place(s,5);s.gearsStopped=true;p.gold=8
 play(s,'hire-sword');play(s,'hire-sword');assert.equal(p.gold,2)
 assert.equal(followers(s,p).length,2)
 for(let i=0;i<6;i++)payCompany(s,p)
 assert.equal(p.gold,0);assert.equal(followers(s,p).length,0)
 p.gold=1;assert.equal(followers(s,p).length,0)
})
test('guards may refuse or voluntarily join after recognized deeds, never for pay',()=>{
 const s=newGame(),p=s.players[0],g=s.guards.find(n=>n.level===5)
 p.level=5;p.pos=g.a;p.gold=14;s.gearsStopped=true;g.loyal=true;g.courage=1;g.defectBias=.1
 assert.ok(!legalActions(s,p.id).some(a=>a.kind==='buy-loyalty'));p.reputation.renown=5;play(s,'rally-company',undefined,g.id);assert.equal(p.gold,14);assert.notEqual(g.allyTo,p.id)
 const other=s.guards.filter(n=>n.level===5)[1];p.pos=other.a;other.loyal=false;other.courage=.1;other.defectBias=.9
 play(s,'rally-company',undefined,other.id);assert.equal(p.gold,14);assert.equal(other.allyTo,p.id)
 assert.ok(followers(s,p).includes(other));p.gold=0;payCompany(s,p);assert.equal(other.disposition,'allied')
})
import {assessThrone,kingDecision,canStrike} from '../rules.js'
import {willFight} from '../character.js'
test('same guard numbers, different Kings, no combat or player claim, inevitable surrender when alone',()=>{
 const s=newGame(),king=s.monsters.find(n=>n.id==='boss'),p=s.players[0]
 p.level=5;p.pos=king.pos;s.gearsStopped=true;p.gold=14
 const defenders=[...s.guards,...s.monsters].filter(n=>n.level===5&&n!==king)
 for(const n of defenders.slice(3))n.disposition='surrendered'
 assert.ok(!canStrike(p,king))
 assert.ok(!legalActions(s,p.id).some(a=>a.kind==='claim-crown'||a.target===king.id&&a.kind!=='petition-crown'));assert.ok(legalActions(s,p.id).some(a=>a.kind==='petition-crown'&&a.target===king.id))
 play(s,'hire-sword');play(s,'hire-sword')
 king.courage=.18;king.judgment=.95;king.strength=3
 assert.equal(kingDecision(s,p),'surrender')
 king.courage=.94;king.judgment=.15;king.strength=8
 assert.equal(kingDecision(s,p),'hold')
 assessThrone(s,p);assert.equal(s.phase,'playing')
 p.swords=[];for(const n of defenders)n.disposition='surrendered'
 assessThrone(s,p);assert.equal(s.winner,p.id);assert.equal(king.hp,king.maxHp)
})
test('stats alter willingness and each NPC has health and strength',()=>{
 const s=newGame()
 for(const n of [...s.guests,...s.guards,...s.prisoners,...s.merchants,...s.monsters]){
  assert.ok(n.hp>0&&n.maxHp>=n.hp&&n.strength>0&&Number.isFinite(n.courage))
 }
 const n={hp:10,maxHp:10,strength:7,energy:12,courage:.7,aggression:.4}
 assert.ok(willFight(n,{strength:12}))
 assert.ok(!willFight({...n,hp:1,energy:1,strength:2},{strength:12}))
})
import {attackRoll,profile,strengthBonus} from '../combat.js'
import {executeBot} from '../ai.js'
test('d20 bounds, automatic misses, criticals, smaller damage dice and strength',()=>{
 const s=newGame(),p=s.players[0],m={id:'guard-5-1',armor:1,defenseBonus:1}
 assert.deepEqual([1,9,10,12,20].map(strengthBonus),[-2,-1,0,1,4])
 assert.equal(profile(p,m).sides,4);p.weapon=1;assert.equal(profile(p,m).sides,6)
 p.blade=true;assert.equal(profile(p,m).sides,8)
 p.role='mage';p.mana=12;p.spell=2;assert.equal(profile(p,m).sides,10)
 assert.equal(profile(p,{appearance:'dragon'}).sides,12)
 const seen=new Set()
 for(let i=0;i<500;i++){
  const r=attackRoll(s,p,m,0);seen.add(r.roll)
  assert.equal(r.hit,r.roll===20||r.roll!==1&&r.roll+r.bonus>=12)
  assert.equal(r.dice.length,r.critical?2:r.hit?1:0)
  assert.ok(r.dice.every(n=>n>=1&&n<=10))
 }
 assert.equal(seen.size,20)
})
test('backtrack from dragon level for a replacement shield before the dragon falls',()=>{
 const s=newGame(),p=place(s,2),m=s.monsters.find(n=>n.id==='boss1')
 m.defeated=true;m.hp=0;m.disposition='killed';s.dragonPuzzle.solved=true;s.dragonPuzzle.questSigilHolder=p.id
 play(s,'ascend');assert.equal(p.level,1);assert.equal(p.pos,m.pos)
 play(s,'reforge-shield');assert.equal(p.shield,0);assert.ok(p.questShieldPending);play(s,'equip-quest-shield');assert.ok(p.shield);play(s,'stairs');assert.equal(p.level,2)
})
test('seed 88 full campaign reaches the living King through legal actions',()=>{
 let s=newGame(88),p=s.players[0]
 p.bot=true
 const floors=new Set()
 for(let i=0;i<950&&s.phase==='playing';i++){
  floors.add(s.players[0].level);s.clock=i*800;s=executeBot(s)
 }
 console.log('Campaign',s.phase,s.revision,s.players[0].level,s.players[0].pos)
 assert.equal(floors.size,6)
 assert.equal(s.monsters.find(m=>m.appearance==='dragon').hp,0)
 assert.ok(s.players[0].danced)
 assert.equal(s.winner,'Ken')
})
import {survivalChoice} from '../character.js'
import {royalAllegianceOptions,applyRoyalAllegiance} from '../rules.js'
test('self preservation distinguishes escape, surrender, defection and standing firm',()=>{
 const n={hp:2,maxHp:10,strength:2,energy:1,courage:.2,aggression:.2,defectBias:.8}
 const situation={support:0,opposition:2,losses:1,escape:true,canJoin:false}
 assert.equal(survivalChoice(n,situation),'flee')
 assert.equal(survivalChoice(n,{...situation,escape:false}),'yield')
 assert.equal(survivalChoice(n,{...situation,canJoin:true}),'defect')
 assert.equal(survivalChoice(n,{...situation,support:6}),'hold')
})
test('routed guards drop an arrest and survive rather than blocking the door',()=>{
 const s=newGame(),g=s.guards.find(n=>n.level===5),p=s.players[0]
 s.gearsStopped=true;p.level=5;p.pos=g.a;p.gold=0;p.arrestGuard=g.id
 Object.assign(g,{hp:1,energy:0,strength:1,courage:0,aggression:0})
 for(const n of [...s.guards,...s.monsters])if(n.level===5&&n!==g&&n.id!=='boss')n.disposition='surrendered'
 const decision=royalAllegianceOptions(s,g)[0]
 assert.ok(['yield','flee'].includes(decision.kind))
 applyRoyalAllegiance(s,g.id,decision);assert.equal(p.arrestGuard,null);assert.equal(g.hp,1)
})
test('strength is weapon specific and armored dragon is hard to hit',()=>{
 const s=newGame(),p=s.players[0],m=s.monsters[0]
 p.strength=14
 assert.equal(profile(p,m).damageSTR,1);p.weapon=1;assert.equal(profile(p,m).damageSTR,2)
 p.blade=true;assert.equal(profile(p,m).damageSTR,3)
 const d=s.monsters.find(n=>n.appearance==='dragon')
 assert.equal(profile(p,d).damageSTR,4);p.rank=20;p.strength=22
 assert.equal(profile(p,d).bonus,10);assert.equal(profile(p,d).defense,20)
})
import {executeTurn,monsterDecision} from '../ai.js'
import {acceptsFlask} from '../rules.js'
test('miss, hit and critical each spend exactly one turn and ignore client roll fields',()=>{
 const seen=new Set()
 for(let i=1;i<150&&seen.size<3;i++){
  const s=newGame(88,2),warden=s.monsters.find(m=>m.id==='boss1')
  const p=place(s,1,warden.pos);p.blade=true;s.diceState=i*871991
  const next=executeTurn(s,p.id,{kind:'attack',target:warden.id,roll:20,damage:99999})
  const r=next.players[0].lastRoll
  seen.add(r.critical?'critical':r.hit?'hit':'miss')
  assert.equal(r.dice.length,r.critical?2:r.hit?1:0)
  assert.equal(next.turn,1);assert.equal(next.revision,1);assert.equal(next.round,1)
  assert.equal(legalActions(next,p.id).length,0)
  assert.equal(next.monsters.find(m=>m.id===warden.id).hp,Math.max(0,warden.hp-(r.applied||0)))
 }
 assert.equal(seen.size,3)
})
test('a move cannot be followed by an attack on the same turn',()=>{
 const s=newGame(88,2),p=place(s,1);p.blade=true
 const step=legalActions(s,p.id).find(a=>a.kind==='move')
 assert.ok(step)
 const next=executeTurn(s,p.id,step)
 assert.equal(next.turn,1)
 assert.throws(()=>executeTurn(next,p.id,{kind:'attack',target:'boss1'}))
})
test('NPC evaluation is independent of the hidden dice stream',()=>{
 const s=newGame(88),m=s.monsters.find(n=>n.level===1&&n.type==='goblin')
 place(s,1,m.pos);s.diceState=123
 const decision=monsterDecision(s,m),drink=acceptsFlask(s,m)
 assert.equal(s.diceState,123);s.diceState=999999
 assert.deepEqual(monsterDecision(s,m),decision);assert.equal(acceptsFlask(s,m),drink)
 assert.equal(s.diceState,999999)
})
test('unchanged dancer does not reroll a refusal',()=>{
 const s=newGame(),p=s.players[0];p.mask=1;s.guests[0].courage=.05
 for(let i=0;i<30;i++){invite(s,p,0,i);assert.ok(!p.dance)}
 assert.equal(s.diceState,undefined)
})

test('eight refusals allow an upgrade, with no automatic acceptance roll',()=>{
 const s=newGame(29),p=place(s,4,24)
 p.mask=1
 for(let i=0;i<8;i++)play(s,'ask-dance',i)
 assert.equal(p.declinedGuests.length,8)
 const seller=s.merchants.find(n=>n.maskSeller)
 place(s,4,seller.pos);p.gold=5;play(s,'buy-mask',1)
 assert.equal(p.mask,2);assert.deepEqual(p.declinedGuests,[])
 place(s,4,24)
 for(let i=0;i<8&&!p.dance;i++)play(s,'ask-dance',i)
 assert.ok(p.dance);assert.equal(s.diceState,undefined)
})
test('a risky patrol movement spends the turn on both failure and success',()=>{
 const outcomes=new Set()
 for(let i=0;i<60&&outcomes.size<2;i++){
  const s=newGame(88,2),p=s.players[0],g=s.guards.find(n=>n.level===3)
  p.level=3;p.pos=g.a;s.round=(g.a+g.b)%2?1:2;s.diceState=i*887743
  const next=executeTurn(s,p.id,{kind:'move',to:g.b})
  outcomes.add(next.players[0].pos===g.b)
  assert.equal(next.turn,1);assert.equal(next.revision,1)
 }
 assert.equal(outcomes.size,2)
})
test('incoming damage subtracts armor, not body strength, and cannot heal the player',()=>{
 const s=newGame(),p=s.players[0];p.strength=14;p.armor=2
 damagePlayer(s,p,7);assert.equal(p.hp,p.maxHp-5)
 damagePlayer(s,p,3);assert.equal(p.hp,p.maxHp-6)
})
test('merchant buys, sells and trades armor and honors challenge unlocks',()=>{
 const s=newGame(),p=place(s,1);p.blade=true;p.gold=40
 play(s,'buy-armor',1);assert.equal(p.gold,37);assert.equal(p.armor,0);assert.deepEqual(p.spareArmor,[1]);play(s,'equip-spare-armor',0);assert.equal(p.armor,1)
 play(s,'trade-armor',2);assert.equal(p.gold,31);assert.equal(p.armor,0);play(s,'equip-spare-armor',0);assert.equal(p.armor,2)
 assert.throws(()=>play(s,'buy-armor',3));s.dragonPuzzle.solved=true
 play(s,'trade-armor',3);assert.equal(p.gold,21);assert.equal(p.armor,0);play(s,'equip-spare-armor',0);assert.equal(p.armor,3)
 assert.throws(()=>play(s,'buy-armor',4));s.monsters.find(n=>n.miniBoss&&n.level===3).defeated=true
 play(s,'trade-armor',4);assert.equal(p.armor,0);play(s,'equip-spare-armor',0);assert.equal(p.armor,4);assert.equal(p.gold,5)
 play(s,'sell-armor');assert.equal(p.armor,0);assert.equal(p.gold,16)
})
test('only finishing releases provisions and money, never gear, bags or a death scene',()=>{
 const s=newGame(),m=s.monsters.find(n=>n.level===1&&n.type==='goblin')
 const p=place(s,1,m.pos),room=s.boards[1][m.pos]
 m.hp=0;m.disposition='subdued';m.subduedBy=p.id
 const supplies=[{kind:'flask',contents:'water'},{kind:'flask',contents:'healing-potion'},{kind:'food'},{kind:'torch',fuel:30}]
 const gear=['weapon','spell','armor','shield','key','bag'].map(kind=>({kind,rank:2}))
 m.inventory={wallet:4,bags:[{capacity:12,contents:[...supplies,...gear]}]};m.cargo=[...gear]
 const before=room.stash.length
 const spared=structuredClone(s);play(spared,'spare',undefined,m.id)
 assert.equal(spared.boards[1][m.pos].stash.length,before)
 play(s,'finish',undefined,m.id)
 assert.deepEqual(room.stash.slice(before).map(({rewardOwners,...item})=>{assert.deepEqual(rewardOwners,[p.id]);return item}),[...supplies,{kind:'relic',qty:4}])
 assert.equal(m.disposition,'killed');assert.equal(s.awards.length,0)
 assert.throws(()=>play(s,'finish',undefined,m.id))
})
test('a defeated guard releases supplies only when finished',()=>{
 const s=newGame(),g=s.guards.find(n=>n.level===3),p=s.players[0]
 p.level=3;p.pos=g.b;g.hp=0;g.disposition='subdued';g.defeatedBy=p.id
 const t=s.boards[3][p.pos],before=t.stash.length
 play(s,'finish-guard',undefined,g.id)
 assert.ok(t.stash.length>before);assert.ok(t.stash.slice(before).every(x=>['food','flask','relic','torch','mushroom','flint','ale'].includes(x.kind)))
 assert.equal(s.awards.length,0)
})
