import {openingBotAction,needsForestCure} from './guided-opening.js';
import {log,noteItemUse} from './rules.js';
import {projectChestGear} from './chest-rewards.js';
import {courtNeedsMask} from './court.js';
import {isMagical} from './magical.js';
import {lockedSigil} from './sigil.js';
import {publicFishing} from './river-fishing.js';
import {botTrialAction,trialsComplete} from './forest-trials.js';
import {FOREST_LEVEL} from './forest.js';
import {willFight,readiness} from './character.js';
import {solve} from './ring.js';
import {inventoryStats,weaponStrength,canReceive,removeItem,receive} from './inventory.js';
import {branchRank} from './vendor/mxyz/workbench/lazy-rank.js';
import {DIRECTIONS,edge,near} from './public/hex.js';
import {retireProhibitedCouriers,resolvePendingGuardCounter,assessThrone,followers,DRAGON_LEVEL,openings,canStrike,neighbors,passableNeighbors,active,applyCore,applyMonster,endTurn,legalActions,monsterActions,pathDistance,actionId,STAIRS,EXIT,LEVELS,CASTLE_START,castLevelClear,openCastlePortals,knownTo,unlockedLevel,portalPosition,royalGuardsCleared,royalRivals,hostileGuard,royalAllegianceOptions,applyRoyalAllegiance,progressDefeated,trustOf,combatGear,magicUser,merchantActions,prisonerActions,applyPrisoner} from './rules.js';
import {publicMove,habitatScore,isWanderer} from './rules.js';

const bounded=n=>Math.max(.02,Math.min(1,n));
export function allianceInterest(s,p,other){
 const trust=trustOf(s,p.id,other.id),need=(1-p.hp/p.maxHp)*.24+Math.max(0,other.strength-p.strength)*.025+Math.max(0,other.rank-p.rank)*.04;
 return bounded(.46+(trust-5)*.08+need+(s.mode==='cooperative'?.08:0));
}
const dist=(s,a,b)=>{const d=pathDistance(s,a,b);return Number.isFinite(d)?d:60;};
function closest(s,p,targets,respectGuards=false){
  if(!targets.length)return 60;
  const names=new Set(targets.map(t=>t.level+':'+t.pos)),start=p.level+':'+p.pos;
  if(names.has(start))return 0;
  const queue=[{level:p.level,pos:p.pos,d:0}],seen=new Set([start]);
  for(let i=0;i<queue.length;i++){
    const cur=queue[i];if(cur.d>=60)continue;
    const links=(respectGuards?passableNeighbors(s,cur.level,cur.pos):neighbors(s,cur.level,cur.pos)).map(pos=>({level:cur.level,pos}));
    if(cur.pos===STAIRS&&cur.level>0){const prev=portalPosition(s,cur.level-1);if(prev!==null)links.push({level:cur.level-1,pos:prev});}
    if(cur.level<LEVELS-1&&portalPosition(s,cur.level)===cur.pos)links.push({level:cur.level+1,pos:STAIRS});
    for(const next of links){
      const key=next.level+':'+next.pos;if(seen.has(key))continue;
      if(names.has(key))return cur.d+1;seen.add(key);queue.push({...next,d:cur.d+1});
    }
  }
  return 60;
}
function objectives(s,p){
  if(p.level===CASTLE_START+1&&courtNeedsMask(p,s))return [s.merchants.find(n=>n.maskSeller)];
  const boss=s.monsters.find(m=>m.level===p.level&&m.id!=='boss'&&(m.type==='boss'||m.miniBoss)&&hostileGuard(m)&&canStrike(p,m)&&knownTo(s,p,p.level,m.pos));
  if(boss&&p.level>=unlockedLevel(s))return [boss];
  const needy=p.strength<Math.min(7,p.maxStrength/2)||p.energy<2;
  if(needy&&!p.food&&!p.flasks.length){
    const supplies=s.boards[p.level].filter(t=>knownTo(s,p,p.level,t.id)&&(t.food||t.flask||t.stash.some(item=>item.kind==='food'||item.kind==='flask'))).map(t=>({level:p.level,pos:t.id}));
    if(supplies.length)return supplies;
  }
  // With the entire castle secured, resolve any rival pledges before approaching the throne.
  // Search across unlocked levels, not just the floor the adventurer happens to be on.
  if(unlockedLevel(s)===LEVELS-1&&p.level>=CASTLE_START&&royalGuardsCleared(s)){
    const rivalGroups=royalRivals(s,p.id);
    if(rivalGroups.length){
      const observed=rivalGroups.flatMap(n=>Number.isInteger(n.pos)?[{level:n.level,pos:n.pos}]:[{level:n.level,pos:n.a},{level:n.level,pos:n.b}]).filter(n=>knownTo(s,p,n.level,n.pos));
      if(observed.length)return observed;
      const unknown=s.boards.flatMap((board,level)=>level>=CASTLE_START?board.filter(t=>!knownTo(s,p,level,t.id)).map(t=>({level,pos:t.id})):[]);
      if(unknown.length)return unknown;
    }else if(p.level===LEVELS-1){
      const king=s.monsters.find(m=>m.id==='boss');
      if(knownTo(s,p,king.level,king.pos))return [king];
    }
  }
  if((p.healthMeter??48)<10&&!p.food){const supply=s.boards[p.level].filter(t=>knownTo(s,p,p.level,t.id)&&(t.food||t.stash.some(i=>i.kind==='food'))&&!stateEnemy(s,p,t.id)).map(t=>({level:p.level,pos:t.id}));if(supply.length)return supply;}
  if(s.dragonPuzzle&&!s.dragonPuzzle.solved&&p.level===s.dragonPuzzle.level&&knownTo(s,p,p.level,s.dragonPuzzle.pos)&&s.monsters.some(m=>m.type==='boss'&&m.level===p.level&&progressDefeated(m)))return [{level:p.level,pos:s.dragonPuzzle.pos}];
  if(p.level<unlockedLevel(s))return [{level:p.level,pos:portalPosition(s,p.level)}];
  const enemies=s.monsters.filter(m=>m.id!=='boss'&&!progressDefeated(m)&&m.level===p.level&&canStrike(p,m));
  const known=enemies.filter(m=>knownTo(s,p,m.level,m.pos));
  const inaccessible=t=>s.monsters.some(m=>m.level===p.level&&m.pos===t.id&&m.type==='boss'&&hostileGuard(m)&&!canStrike(p,m)&&knownTo(s,p,m.level,m.pos));
  const knownWeapons=s.boards[p.level].map(t=>({...t,...projectChestGear(t,p)})).filter(t=>knownTo(s,p,p.level,t.id)&&!inaccessible(t)&&(magicUser(p)?t.spell:t.weapon)>combatGear(p)&&canReceive(p,magicUser(p)?{kind:'spell',rank:t.spell}:{kind:'weapon',rank:t.weapon})).map(t=>({level:p.level,pos:t.id}));
  if(combatGear(p)<p.level+1&&knownWeapons.length)return knownWeapons;
  if(known.length)return known;
  if(p.level>=CASTLE_START){
    if(p.level===LEVELS-1&&royalGuardsCleared(s,p.id)){
      const king=s.monsters.find(m=>m.id==='boss');
      if(knownTo(s,p,king.level,king.pos))return [king];
    }else{
      const posts=s.guards.filter(g=>hostileGuard(g)&&g.level===p.level&&(knownTo(s,p,g.level,g.a)||knownTo(s,p,g.level,g.b))).flatMap(g=>[{level:g.level,pos:g.a},{level:g.level,pos:g.b}]);
      if(posts.length)return posts;
      const rivals=royalRivals(s,p.id).filter(n=>n.level===p.level||p.level===LEVELS-1).flatMap(n=>Number.isInteger(n.pos)?[{level:n.level,pos:n.pos}]:[{level:n.level,pos:n.a},{level:n.level,pos:n.b}]).filter(n=>knownTo(s,p,n.level,n.pos));
      if(rivals.length)return rivals;
    }
  }
  const unknown=s.boards[p.level].filter(t=>!knownTo(s,p,p.level,t.id)).map(t=>({level:p.level,pos:t.id}));
  const gear=s.boards[p.level].map(t=>({...t,...projectChestGear(t,p)})).filter(t=>knownTo(s,p,p.level,t.id)&&!inaccessible(t)&&(((magicUser(p)?t.spell:t.weapon)>combatGear(p)&&canReceive(p,magicUser(p)?{kind:'spell',rank:t.spell}:{kind:'weapon',rank:t.weapon}))||t.armor>p.armor&&canReceive(p,{kind:'armor',rank:t.armor}))).map(t=>({level:p.level,pos:t.id}));
  return gear.length?gear:unknown.length?unknown:[{level:p.level,pos:STAIRS}];
}
function stateEnemy(s,p,pos){return s.monsters.some(m=>m.level===p.level&&m.pos===pos&&hostileGuard(m));}
function danger(s,p){
  return s.monsters.filter(m=>m.id!=='boss'&&hostileGuard(m)&&m.level===p.level&&knownTo(s,p,m.level,m.pos)&&dist(s,p,m)<=1).length;
}
// When a portal is already open, route toward its known coordinate instead of farming items.
// Search by aligned trail length so a detour does not reverse the target.
function nearestUnexplored(s,p,unknown){
 const targets=new Set(unknown.map(t=>t.id));
 const queue=new Set([p.pos]);
 for(const pos of queue){
  if(targets.has(pos))return pos;
  for(const next of neighbors(s,p.level,pos))queue.add(next);
 }
 return null;
}
function approachGate(s,p,actions){
 let goal=portalPosition(s,p.level);
 if(p.level===CASTLE_START+1&&courtNeedsMask(p,s))goal=s.merchants.find(n=>n.maskSeller).pos;
 if(p.level===DRAGON_LEVEL&&goal===null&&!p.shield)goal=STAIRS;
 if(goal===null&&p.level===CASTLE_START+1&&p.mask&&!p.danced)goal=EXIT;
 if(goal===null&&p.level>=DRAGON_LEVEL){
  const visible=s.monsters.filter(m=>m.level===p.level&&knownTo(s,p,p.level,m.pos));
  const priority=visible.find(m=>m.id==='boss'&&royalGuardsCleared(s,p.id)||m.id!=='boss'&&!m.defeated&&canStrike(p,m)&&hostileGuard(m)&&(m.type==='boss'||m.miniBoss||p.level===LEVELS-1));
  const unknown=s.boards[p.level].filter(t=>!t.void&&!knownTo(s,p,p.level,t.id)&&!(p.level===CASTLE_START+1&&t.id===EXIT));
  goal=s.boards[p.level].find(t=>!p.fireMail&&t.fireMail&&knownTo(s,p,p.level,t.id))?.id??priority?.pos??nearestUnexplored(s,p,unknown);
 }
 if(goal===null||p.pos===goal||!p.level)return;
 const board=s.boards[p.level], queue=[goal], dist=new Map([[goal,0]]);
 for(const pos of queue)for(const d of DIRECTIONS){
  const j=edge(pos,d);
  if(j===null||board[j].void||dist.has(j)||(s.occupiedRotation&&!neighbors(s,p.level,pos).includes(j)))continue;
  dist.set(j,dist.get(pos)+1);queue.push(j);
 }
 const options=DIRECTIONS.filter(d=>dist.get(edge(p.pos,d))<dist.get(p.pos));
 for(const d of options){
  const move=actions.find(a=>['move','sneak-guard'].includes(a.kind)&&a.to===edge(p.pos,d));
  if(move)return move;
 }
 const side=options.find(d=>openings(board[p.pos])&d.bit)??options[0];
 if(!side)return;
 const j=edge(p.pos,side);
 const cell=!(openings(board[p.pos])&side.bit)&&!!(openings(board[j])&side.back)?p.pos:null;
 if(cell===null)return actions.find(a=>a.kind==='guard-attack'&&s.guards.some(g=>g.id===a.target&&(g.a===j||g.b===j)));
 return actions.find(a=>a.kind==='rotate'&&a.to===cell);
}
function forestDecision(s,p,actions){
 const intro=openingBotAction(s,p,actions);if(intro)return intro;
 const incoming=actions.find(a=>a.kind==='alliance-accept');if(incoming){const q=s.players.find(x=>x.id===incoming.target);return allianceInterest(s,p,q)>=.5?incoming:actions.find(a=>a.kind==='alliance-decline'&&a.target===q.id)||incoming;}
 const immediate=botTrialAction(s,p,actions)||(p.venom?actions.find(a=>a.kind==='combat-recover'&&a.give==='potion'):null)||actions.find(a=>a.kind==='unlock-sigil')||actions.find(a=>a.kind==='stairs'||a.kind==='talk-queen'&&trialsComplete(p));if(immediate)return immediate;
 if(s.fishingPassage&&!p.fishPassageEarned&&p.pos===s.forest.riverRoute[0]){
  const q=publicFishing(s,p),choose=kind=>actions.find(a=>a.kind===kind);
  const cast=actions.filter(a=>a.kind==='fish-cast'),reel=actions.filter(a=>a.kind==='fish-reel');
  const visible=q?.visibleFish||[],density=to=>visible.filter(f=>f.zone===to).length;
  const fish=choose('fish-release')||choose('fish-borrow-rod')||choose('fish-forage-bait')||choose('fish-wait')||reel[0]||cast.sort((a,b)=>density(b.to)-density(a.to)||a.to-b.to)[0];
  if(fish)return fish;
 }
 if(s.opening){const t=s.boards[FOREST_LEVEL][p.pos],collect=actions.find(a=>a.kind==='collect');
  if(collect&&(t.weapon&&!magicUser(p)&&!p.weapon||t.spell&&magicUser(p)&&!p.spell||p.healthMeter<35&&(t.food||t.stash.some(x=>x.kind==='food'))||p.venom&&t.stash.some(x=>x.kind==='flask'&&x.known&&x.contents==='healing-potion')))return collect;
 }
 if(!p.mushrooms?.some(m=>m.known&&m.contents==='common')&&actions.some(a=>a.kind==='collect')){const t=s.boards[FOREST_LEVEL][p.pos];if(t.stash?.some(m=>m.kind==='mushroom'&&m.known&&m.contents==='common'))return actions.find(a=>a.kind==='collect');}
 if(p.healthMeter<25){const food=actions.find(a=>a.kind==='eat'||a.kind==='eat-here'||a.kind==='eat-stored-fish')||actions.find(a=>a.kind==='eat-mushroom-here')||(p.mushrooms?.length>1?actions.find(a=>a.kind==='eat-mushroom'):null);if(food)return food;}
 const attack=actions.find(a=>a.kind==='attack');if(attack&&actions.every(a=>a.kind!=='move'))return attack;
 const pick=actions.find(a=>a.kind==='drink-here'&&(p.hp<p.maxHp||p.energy<5));if(pick)return pick;
 const map=new Set(p.explored[FOREST_LEVEL]||[]);
 const recover=s.opening&&needsForestCure(p)&&!s.opening.safe.includes(p.pos);const targets=recover?[s.opening.wilds]:p.ankh?(s.fishingPassage&&!p.fishPassageEarned?[s.forest.riverRoute[0]]:[s.forest.gate]):trialsComplete(p)?[s.forest.queen]:s.forest.trials.filter(t=>!p.forestTrials[t.id].done).map(t=>t.pos);
 const hasToll=p.riverVoyage||p.mushrooms?.some(m=>m.known&&m.contents==='common');
 const visible=targets.filter(pos=>map.has(pos));const supplies=[...map].filter(pos=>(!s.opening||s.opening.safe.includes(pos)===s.opening.safe.includes(p.pos))&&s.boards[FOREST_LEVEL][pos].stash?.some(m=>m.kind==='mushroom'&&m.known&&m.contents==='common'));
 const weapons=!magicUser(p)&&!p.weapon&&!p.spareWeapons.length?[...map].filter(pos=>pos!==p.pos&&(!s.opening||s.opening.safe.includes(pos)===s.opening.safe.includes(p.pos))&&(s.boards[FOREST_LEVEL][pos].weapon||s.boards[FOREST_LEVEL][pos].stash.some(i=>i.kind==='weapon'&&(!i.rewardOwners||i.rewardOwners.includes(p.id))))):[];
 const wanted=weapons.length?new Set(weapons):s.opening&&visible.length?new Set([...visible,...(!hasToll?supplies:[])]):!hasToll&&supplies.length?new Set(supplies):visible.length?new Set(visible):null;
 const seen=new Set([p.pos]),q=[{pos:p.pos,first:null}];
 for(const cur of q){
   if(cur.first!==null&&(wanted?wanted.has(cur.pos):!map.has(cur.pos))){
    const move=actions.find(a=>['move','embark-river'].includes(a.kind)&&a.to===cur.first);if(move)return move;
    if(attack)return attack;
    const dir=DIRECTIONS.find(d=>edge(p.pos,d)===cur.first);
    if(dir){
      const board=s.boards[FOREST_LEVEL];
      if(board[cur.first].terrain==='river'&&!p.riverVoyage&&!p.mushrooms?.some(m=>m.known&&m.contents==='common')){const collect=actions.find(a=>a.kind==='collect');if(collect)return collect;}
      const cell=!(openings(board[p.pos])&dir.bit)&&!!(openings(board[cur.first])&dir.back)?p.pos:null;
      const rotate=actions.find(a=>a.kind==='rotate'&&a.to===cell);if(rotate)return rotate;
    }
   }
   if(!map.has(cur.pos))continue;
   for(const d of DIRECTIONS){const pos=edge(cur.pos,d);if(pos!==null&&!seen.has(pos)&&(!s.occupiedRotation||neighbors(s,FOREST_LEVEL,cur.pos).includes(pos))&&(!s.opening||s.opening.safe.includes(cur.pos)===s.opening.safe.includes(pos))&&!lockedSigil(s,FOREST_LEVEL,pos)&&(hasToll||s.boards[FOREST_LEVEL][pos].terrain!=='river')){
     seen.add(pos);q.push({pos,first:cur.first??pos});
   }}
 }
 return attack||actions.find(a=>a.kind==='subdue-enemy')||actions.find(a=>a.kind==='pacify-monster')||actions.find(a=>a.kind==='embark-river')||actions.find(a=>a.kind==='move')||actions.find(a=>a.kind==='end');
}
export function botDecision(state){
  const p=active(state),actions=legalActions(state,p.id);
  if(p.marketQuote){const action=actions.find(a=>a.kind==='market-commit')||actions.find(a=>a.kind==='market-cancel');if(action)return {action,trace:{actor:p.name,chosen:actionId(action),engine:'Merchant negotiation'}};}
  if(p.castleAlert||p.arrestGuard){const a=actions.find(x=>x.kind==='court-flee')||actions.find(x=>x.kind==='court-surrender');if(a)return {action:a,trace:{actor:p.name,chosen:actionId(a),engine:'Castle arrest response'}};}
  const prepare=actions.find(a=>a.kind==='equip-quest-blade'&&p.level<=1||a.kind==='equip-quest-lance'&&p.level===2||a.kind==='equip-fire-mail'||a.kind==='equip-quest-shield'||a.kind==='equip-spare-weapon'&&!p.weapon||a.kind==='equip-spare-shield'&&!p.shield||a.kind==='equip-spare-armor'&&!p.armor||a.kind==='equip-spare-helmet'&&!p.helmet);
  if(prepare)return {action:prepare,trace:{actor:p.name,chosen:actionId(prepare),engine:'Equipment preparation'}};
  if(!magicUser(p)&&!p.weapon&&!p.spareWeapons.length){
   const weapon=actions.find(a=>a.kind==='grab-item'||a.kind==='swap-room-item');
   if(weapon)return {action:weapon,trace:{actor:p.name,chosen:actionId(weapon),engine:'Acquire visible weapon'}};
  }
  const manaAction=magicUser(p)&&!p.jailTurns?(p.mana<=p.maxMana-5&&actions.find(a=>a.kind==='use-mana-crystal-here'||a.kind==='use-mana-crystal'||a.kind==='combat-recover'&&a.give==='mana-crystal')||p.mana<=4&&actions.find(a=>a.kind==='combat-recover'&&a.give==='potion')||p.mana<=4&&p.flasks[0]?.known&&p.flasks[0].contents==='healing-potion'&&actions.find(a=>a.kind==='drink')||p.mana<=4&&p.mushrooms?.[0]?.known&&['power','revival'].includes(p.mushrooms[0].contents)&&actions.find(a=>a.kind==='eat-mushroom')||!p.manaCrystals&&state.boards[p.level][p.pos].stash?.some(i=>i.kind==='mana-crystal'&&(!i.rewardOwners||i.rewardOwners.includes(p.id)))&&actions.find(a=>a.kind==='collect')||p.mana<=3&&!p.manaCrystals&&actions.find(a=>a.kind==='identify-supply'&&a.give==='flask')):null;
  if(manaAction)return {action:manaAction,trace:{actor:p.name,chosen:actionId(manaAction),engine:'Finite mana management'}};
  if(p.level===state.homeTerritoryLevel){const action=actions.find(a=>a.kind==='rest-home')||actions.find(a=>a.kind==='leave-home')||actions.find(a=>a.kind==='rotate');if(action)return {action,trace:{actor:p.name,chosen:actionId(action),engine:'Private home departure rules'}};}
  if(p.level===FOREST_LEVEL){const action=forestDecision(state,p,actions);if(action)return {action,trace:{actor:p.name,chosen:actionId(action),engine:'Forest path rules'}};}
  const targets=objectives(state,p),before=closest(state,p,targets);
  const crew=followers(state,p).length
  const pick=actions.find(a=>a.kind==='reforge-shield')
    ||actions.find(a=>a.kind==='ascend'&&p.level===DRAGON_LEVEL&&!p.shield&&portalPosition(state,p.level)===null)

    ||actions.find(a=>a.kind==='earn-relics'&&p.gold<7)
    ||actions.find(a=>a.kind==='hire-sword'&&crew<3)
    ||actions.find(a=>a.kind==='rally-company'&&crew<4)
    ||actions.find(a=>a.kind==='rally-company'&&crew>=4)
    ||actions.find(a=>a.kind==='buy-mask'&&courtNeedsMask(p,state))
    ||actions.find(a=>a.kind==='earn-mask-fee'&&courtNeedsMask(p,state))
    ||actions.find(a=>a.kind==='equip-quest-blade'&&p.level<=1||a.kind==='equip-quest-lance'&&p.level===2||a.kind==='equip-fire-mail'||a.kind==='equip-quest-shield'||a.kind==='equip-spare-weapon'&&!p.weapon||a.kind==='equip-spare-shield'&&!p.shield||a.kind==='equip-spare-armor'&&!p.armor)
    ||actions.find(a=>['stairs','finish-dance','jam-gears','dash-gears'].includes(a.kind))
    ||actions.find(a=>a.kind==='court-pay')||actions.find(a=>a.kind==='court-refuse')
    ||actions.find(a=>a.kind==='ask-dance')
    ||actions.find(a=>a.kind==='finish'&&state.monsters.some(m=>m.id===a.target&&m.miniBoss))
    ||actions.find(a=>a.kind==='attack'&&state.monsters.some(m=>m.id===a.target&&(m.type==='boss'||m.miniBoss)))
    ||actions.find(a=>a.kind==='take-fire-mail')||actions.find(a=>a.kind==='search-wall'&&a.to===solve(p.hex.lights)[0])
    ||actions.find(a=>a.kind==='turn-lock'&&p.hex.turns[a.to])
    ||actions.find(a=>a.kind==='fairy-wish'&&a.target==='health')
    ||(p.level===0&&actions.find(a=>a.kind==='stairs'))
    ||actions.find(a=>a.kind==='open-hex')||actions.find(a=>a.kind==='attack'&&p.level===LEVELS-1)
    ||actions.find(a=>a.kind==='eat'&&p.healthMeter<12)
    ||approachGate(state,p,actions);
  if(pick)return {action:pick,trace:{actor:p.name,chosen:actionId(pick),engine:'Campaign rules'}};
  // A directly legal target is already visible to the active player, even before its hex is visited.
  const permittedTargets=new Set(actions.map(a=>a.target).filter(Boolean));
  const rows=actions.map(action=>{
    const next=structuredClone(state),prevGold=p.gold,prevHp=p.hp;next.preview=true;
    // The bot scores a fog-limited projection, not undiscovered treasure or foes.
    next.monsters=next.monsters.map(m=>knownTo(state,p,m.level,m.pos)||permittedTargets.has(m.id)?m:{...m,pos:-1});
    for(const [level,board] of next.boards.entries())for(const t of board)if(!knownTo(state,p,level,t.id)){t.gold=0;t.flask=null;t.weapon=0;t.spell=0;t.armor=0;t.food=false;t.key=false;t.prisoner=null;t.bags=[];t.stash=[];t.trap=null;}
    next.players.find(x=>x.id===p.id).flasks=p.flasks.map(x=>x?.known?x:'water');
    next.players.find(x=>x.id===p.id).mushrooms=(p.mushrooms||[]).map(x=>x?.known?x:{contents:'unknown'});
    const prevMonsters=next.monsters.reduce((sum,m)=>sum+m.hp,0);
    if(!legalActions(next,p.id).some(a=>actionId(a)===actionId(action)))return {id:actionId(action),name:action.kind,action,goal:.02,safety:.02,role:.02};
    applyCore(next,p.id,action);const n=active(next);
    const after=closest(next,n,targets),delta=before-after,gain=n.gold-prevGold;
    const dmg=prevMonsters-next.monsters.reduce((a,m)=>a+m.hp,0);
    let goal=bounded(.30+.13*delta+.15*gain+.14*Math.max(0,combatGear(n)-combatGear(p))+.08*Math.max(0,n.armor-p.armor)+.10*dmg+.06*Math.max(0,n.hp-prevHp));
    if(action.kind==='move'||action.kind==='sneak-guard'||action.kind==='stairs'||action.kind==='ascend')goal=bounded(goal+.10+(!knownTo(state,p,n.level,n.pos)?.15:0));
    if(action.kind==='rotate'&&delta===0)goal=.19;
    if(action.kind==='equip-spare-weapon')goal=combatGear(n)>combatGear(p)?.99:.08;
    if(action.kind==='equip-spare-shield')goal=n.shield>p.shield?.92:.08;
    if(action.kind==='equip-spare-armor')goal=n.armor>p.armor?.94:.08;
    if(action.kind==='equip-spare-helmet')goal=n.helmet>p.helmet?.91:.08;
    if(action.kind==='rotate-rune')goal=state.dragonPuzzle.dials[action.to]!==state.dragonPuzzle.target[action.to]?1:.03;
    if(action.kind==='claim-dragon-cache')goal=.99;
    if(action.kind==='finish')goal=.65;
    if(action.kind==='spare')goal=.45;
    if(action.kind==='prisoner'||action.kind==='ask-adventurer'||action.kind==='hire-guide'||action.kind==='hire-courier-food')goal=.12;
    if(action.kind==='free-prisoner')goal=.43;
    if(action.kind==='jail-break')goal=1;
    if(action.kind==='trade-spell'||action.kind==='buy-spell')goal=magicUser(p)&&combatGear(p)<p.level+1?.98:.10;
    if(action.kind==='guard-attack')goal=bounded(.80+.06*(combatGear(p)+p.rank));
    if(action.kind==='submit-jail'){
      const guard=state.guards.find(g=>g.id===action.target),risk=(guard.damage??3+guard.level)-Math.min(2,p.armor);
      goal=p.hp<=Math.max(1,risk)*2&&guard.hp>combatGear(p)+p.rank+2?1:.18;
    }
    if(action.kind==='spare-guard')goal=state.guards.find(g=>g.id===action.target)?.mercyAttempted?.12:.60;
    if(action.kind==='finish-guard')goal=state.guards.find(g=>g.id===action.target)?.mercyAttempted?.92:.57;
    if(action.kind==='guard-bribe')goal=p.gold>=5?.98:.70;
    if(action.kind==='give-food'||action.kind==='give-flask')goal=.10;
    if(action.kind.startsWith('alliance-')){const other=state.players.find(q=>q.id===action.target),interest=allianceInterest(state,p,other);goal=action.kind==='alliance-accept'?interest:action.kind==='alliance-decline'?1-interest:action.kind==='alliance-offer'&&interest>.73?interest:.08;}
    if(action.kind==='player-trade-accept'){
      const offer=state.tradeOffers.find(o=>o.from===action.target&&o.to===p.id);
      const utility=k=>k==='food'?(p.food<2?.85:.30):k==='flask'?(p.flasks.length<2?.65:.25):k==='relic'?.30:k==='bag'?.60:['weapon','spell','armor','shield'].includes(k)?.65:.35;
      goal=bounded(.42+utility(offer?.give)-utility(offer?.want));
    }
    if(action.kind==='player-trade-decline')goal=trustOf(state,p.id,action.target)<5?.83:.38;
    if(action.kind==='player-disclose-share')goal=trustOf(state,p.id,action.target)>=5?.39:.07;
    if(action.kind==='player-disclose-decline')goal=trustOf(state,p.id,action.target)<5?.43:.08;
    if(['eat','drink','eat-here','drink-here'].includes(action.kind)){
      goal=bounded(.10+.09*(p.maxHp-p.hp)+.055*(p.maxStrength-p.strength)+.045*(12-p.energy));if(action.kind.startsWith('eat')&&(p.healthMeter??48)<12)goal=1;
    }
    if(action.kind==='eat-mushroom'||action.kind==='eat-mushroom-here')goal=p.hp<p.maxHp/3?.75:.18;
    if(action.kind==='collect-bag')goal=n.bags.length>p.bags.length&&inventoryStats(p).slots>=inventoryStats(p).slotLimit-1?.88:.09;
    if(['collect','grab-item'].includes(action.kind)){
      const gearGain=combatGear(n)>combatGear(p)||n.armor>p.armor;
      const supplyGain=n.food>p.food||n.flasks.length>p.flasks.length;
      const lootGain=n.gold>p.gold||n.keys>p.keys||n.bags.length>p.bags.length;
      goal=gearGain?.98:supplyGain?.87:lootGain?.69:.07;
    }
    if(action.kind.startsWith('drop-')){
      const load=inventoryStats(p);
      goal=load.overweight&&['drop-weapon','drop-armor','drop-spell','drop-bag','drop-relic','drop-key'].includes(action.kind)?.78:.03;
    }
    if(action.kind.startsWith('cargo-'))goal=.08;
    if(['eat','eat-here'].includes(action.kind)&&(p.strength<5||p.energy<2))goal=1;
    if(['drink','drink-here'].includes(action.kind)&&(p.strength<5||p.energy<2))goal=1;

    if(action.kind.startsWith('talk-')||action.kind==='offer-flask')goal=.02;
    if(action.kind==='end')goal=.03;
    if(action.kind==='attack'&&state.monsters.some(m=>m.id===action.target&&m.level===p.level))goal=1;
    if(action.kind==='stairs'&&p.level<unlockedLevel(state)&&targets.every(t=>t.level>p.level||t.level===p.level&&t.pos===portalPosition(state,p.level)))goal=1;
    if(action.kind==='ascend'&&targets.some(t=>t.level<p.level)&&after<before)goal=.96;
    if(next.phase==='finished'&&next.winner!=='dungeon')goal=1;
    const safety=bounded(.98-.16*danger(next,n)*(1.3-n.hp/n.maxHp));
    const role=bounded(action.kind==='heal'?.95:action.kind==='attack'?.91:action.kind==='end'?.1:.76);
    return {id:actionId(action),name:action.kind,action,goal,safety,role};
  });
  const relations=[{label:'Y: objective progress',evaluate:c=>c.goal},
    {label:'C: health and nearby threats',evaluate:c=>c.safety},
    {label:'B: class/turn context',evaluate:c=>c.role}];
  const ranked=branchRank(rows,relations,'xy');
  const selected=rows.find(c=>c.id===ranked.winners[0]?.id);
  return {action:selected.action,trace:{actor:p.name,engine:'MXYZ branchRank',evaluations:ranked.evaluations,
    capacity:ranked.capacity,pruned:ranked.pruned,score:ranked.bestScore,chosen:actionId(selected.action),proof:ranked.proof}};
}
export function monsterDecision(s,m){
  const targets=[...s.players.filter(p=>!p.jailTurns&&p.level===m.level&&(!hostileGuard(m)||!p.fairyVeil)),...s.prisoners.filter(n=>n.status==='free'&&n.hp>0&&n.level===m.level)];
  const options=monsterActions(s,m);
  if(isMagical(m)){const recharge=options.find(a=>a.kind==='recharge-magic');if(recharge&&!m.defensiveAgainst?.length)return recharge;const defender=options.find(a=>a.kind==='defend-magic');if(defender){const aggressor=s.players.find(p=>p.id===defender.target);const escape=options.filter(a=>a.kind==='move').sort((a,b)=>near(b.to,aggressor.pos)-near(a.to,aggressor.pos))[0];if(escape&&near(escape.to,aggressor.pos)>0)return escape;return defender;}}
  const engaged=targets.filter(n=>m.engagedAdventurers?.includes(n.id));
  const hunters=isWanderer(m)&&engaged.length>0;
  const distance=(origin)=>closest(s,origin,hunters?engaged:targets,true);
  const before=distance(m);
  if(m.type!=='boss'&&m.disposition==='active'&&targets.length&&!willFight(m,targets[0])){
    const escape=options.filter(a=>a.kind==='move'&&distance({...m,pos:a.to})>before).sort((a,b)=>distance({...m,pos:b.to})-distance({...m,pos:a.to}))[0]
    if(escape)return escape
  }
  if(isWanderer(m)&&!engaged.length&&m.disposition==='active'&&!options.some(a=>['attack','attack-npc','hex','steal'].includes(a.kind))){
    const open=options.filter(a=>a.kind==='move');const fresh=open.filter(a=>a.to!==m.lastRoamFrom);const choices=fresh.length?fresh:open;
    if(choices.length){
      const score=a=>habitatScore(s,m,m.level,a.to)+(m.aggression-.5)*.2*(before-distance({...m,pos:a.to}))
      return choices.sort((a,b)=>score(b)-score(a)||a.to-b.to)[0]
    }
  }
  if(hunters&&m.disposition==='active'&&willFight(m,engaged[0])){
    const strike=options.find(a=>a.kind==='attack'&&engaged.some(p=>p.id===a.target));if(strike)return strike;
    const routes=options.filter(a=>a.kind==='move').map(a=>({a,d:distance({...m,pos:a.to})})).filter(x=>x.d<before).sort((a,b)=>a.d-b.d||a.a.to-b.a.to);
    if(routes.length)return routes[0].a;
  }
  if(!targets.length){if(m.species==='fairy'){const moves=options.filter(a=>a.kind==='move').sort((a,b)=>habitatScore(s,m,m.level,b.to)-habitatScore(s,m,m.level,a.to));if(moves.length&&habitatScore(s,m,m.level,moves[0].to)>habitatScore(s,m,m.level,m.pos))return moves[0];}return options.find(a=>a.kind==='wait');}
  const retreat=m.disposition==='deserted'||!hunters&&((m.species==='thief'&&m.theftVictims?.length>0)||(m.type!=='boss'&&m.hp/m.maxHp<(m.species==='gnome'?.55:.40)&&m.courage<(m.species==='gnome'?.65:.42)));
  const pack=s.monsters.filter(n=>n.id!==m.id&&n.species==='gnome'&&n.hp>0&&n.level===m.level&&hostileGuard(n));
  const rows=options.map(action=>{
    const to=action.kind==='move'?{...m,pos:action.to}:m;
    const after=distance(to);
    let goal=(action.kind==='attack'||action.kind==='attack-npc')?(retreat?.45:bounded(.78+.22*(m.aggression??.9))):action.kind==='move'?bounded(.45+.13*(retreat?after-before:before-after)):.09;
    if(action.kind==='move'&&!retreat&&['goblin','beast','imp'].includes(m.species)&&after<before)goal=bounded(goal-.65*Math.max(0,.6-(m.aggression??.5)));
    if(action.kind==='wait'&&['goblin','beast','imp'].includes(m.species))goal=bounded(goal+1.2*Math.max(0,.6-(m.aggression??.5)));
    if(action.kind==='attack'&&m.engagedAdventurers?.includes(action.target))goal=willFight(m,engaged[0])?1:.55;
    if(action.kind==='steal'&&!m.engagedAdventurers?.length)goal=.99;if(action.kind==='eat-mushroom')goal=m.hp<m.maxHp*.35?.9:.65;
    if(action.kind==='hex')goal=bounded(.7+.29*(m.mischief??.7));if(action.kind==='bless')goal=.80+.18*(m.social??.8);
    if(action.kind==='move'&&['gnome','imp','orc','fairy'].includes(m.species))goal=bounded(goal+.22*(habitatScore(s,m,to.level,to.pos)-habitatScore(s,m,m.level,m.pos)));
    if(m.species==='gnome'&&action.kind==='move'&&pack.length)goal=bounded(goal+.10*(closest(s,m,pack,true)-closest(s,to,pack,true))+.06*Number(pack.some(n=>n.pos===action.to)));
    if(m.species==='goblin'&&action.kind==='attack'){const victim=targets.find(n=>n.id===action.target);if(victim)goal=bounded(goal-.18*(victim.hp/victim.maxHp)+.07*(m.cunning??.8));}

    return {id:actionId(action),name:action.kind,action,goal,context:(action.kind==='attack'||action.kind==='attack-npc')?1:.72};
  });
  const result=branchRank(rows,[{label:'Y: nearest adventurer',evaluate:c=>c.goal},{label:'C: engagement',evaluate:c=>c.context}],'xy');
  return rows.find(r=>r.id===result.winners[0].id).action;
}
export function merchantDecision(s,m){
  const players=s.players.filter(p=>p.level===m.level);
  const before=closest(s,m,players);
  const rows=merchantActions(s,m).map(action=>{
    const after=action.kind==='move'?closest(s,{...m,pos:action.to},players):before;
    return {id:actionId(action),name:action.kind,action,goal:action.kind==='move'?bounded(.30+.18*(m.curiosity??.6)+.12*(before-after)+.8*(readiness(m)-.65)):.18};
  });
  const ranked=branchRank(rows,[{label:'Y: approach potential customers',evaluate:r=>r.goal}],'xy');
  return rows.find(r=>r.id===ranked.winners[0].id).action;
}
export function prisonerDecision(s,n){
  const players=s.players.filter(p=>p.level===n.level&&!p.jailTurns&&(!['hostile','thief'].includes(n.role)||!p.fairyVeil));
  const targets=n.role==='guide'?players.filter(p=>p.id===n.rescuer):n.role==='courier'?players.filter(p=>p.hp<p.maxHp||p.energy<12):n.role==='hostile'?players:[];
  const before=closest(s,n,targets);
  const options=prisonerActions(s,n);
  const rows=options.map(action=>{
    const after=action.kind==='move'?closest(s,{...n,pos:action.to},targets):before;
    const goal=action.kind==='steal'?bounded(.35+.55*readiness(n)):action.kind==='attack'?bounded(.12+.65*readiness(n)+.23*(n.aggression??.8)):['clue','deliver'].includes(action.kind)?1:action.kind==='move'?bounded(.12+.48*readiness(n)+.13*(before-after)):.12;
    return {id:actionId(action),name:action.kind,action,goal};
  });
  const ranked=branchRank(rows,[{label:'Y: autonomous captive role',evaluate:r=>r.goal}],'xy');
  return rows.find(r=>r.id===ranked.winners[0].id).action;
}
export function royalAllegianceDecision(s,n){
  const options=royalAllegianceOptions(s,n);
  const candidates=options.map(action=>({id:actionId(action),action,score:action.score}));
  const ranked=branchRank(candidates,[{label:'Y: independent loyalty and survival',evaluate:c=>c.score}],'xy');
  return candidates.find(c=>c.id===ranked.winners[0].id).action;
}
export function executeTurn(state,id,action,{trace=null,holdTurn=false}={}){
  if(state.dialogueTurn)throw new Error('Dismiss the current dialogue before taking another turn.');
  if(state.ap!==1||active(state).id!==id||state.phase!=='playing')throw new Error('This adventurer does not have an unused action this turn.');
  const wantBonus=action.useTurnToken===true,oldActor=active(state);
  if(action.useTurnToken!==undefined&&typeof action.useTurnToken!=='boolean')throw new Error('Invalid turn token request.');
  if(wantBonus&&(!(oldActor.turnTokens>0)||state.bonusTurn===id||oldActor.jailTurns||oldActor.castleAlert||['end','submit-jail','court-flee','court-surrender'].includes(action.kind)))throw new Error('A turn token is unavailable for this action.');
  const next=structuredClone(state);retireProhibitedCouriers(next);next.interactionEvents=[];next.battleEvents=[];next.privateLogActor=id;delete next.deferGuardCounterFor;
  applyCore(next,id,action);const actor=next.players.find(p=>p.id===id);
  // Resolve the attacked resident's autonomous response before this adventurer's
  // transaction completes, not at the end of another player's turn.
  if(['attack','attack-magic','cast-relic','subdue-enemy'].includes(action.kind)){
    const foe=next.monsters.find(m=>m.id===action.target&&m.id!=='boss'&&m.hp>0);
    if(foe&&!actor.jailTurns){
      const options=monsterActions(next,foe),counter=options.find(a=>['attack','defend-magic','hex'].includes(a.kind)&&a.target===id);
      if(counter){
        let response=monsterDecision(next,foe);
        if(response.target&&response.target!==id)response=counter;
        applyMonster(next,foe.id,response);
        foe.lastResponseRound=next.round;
      }
    }
  }
  // A still-pending merchant negotiation is a revision, but not a completed turn.
  // Only the terminal outcome consumes an action point, bonus or world tick.
  if(next.ap===1&&actor.marketQuote&&['market-ground-ask','market-ask','market-ask-gold','market-sell','market-counter','market-barter-counter','market-barter-basket'].includes(action.kind)){
    next.lastMove=publicMove(next,id,action);next.revision++;if(trace)next.aiTrace=trace;
    delete next.privateLogActor;return next;
  }
  if(next.ap===1&&action.kind==='question-dancer'&&active(next).courtQuestion){
    if(wantBonus)throw new Error('A turn token may only be used when the court transaction is completed.');
    next.lastMove=publicMove(next,id,action);next.revision++;delete next.privateLogActor;return next;
  }
  if(next.ap!==0)throw new Error('An accepted action must use exactly one action point.');next.committedActions=(next.committedActions??0)+1;actor.actionsTaken=(actor.actionsTaken??0)+1;
  if(state.bonusTurn===id){delete next.bonusTurn;resolvePendingGuardCounter(next,actor);}
  if(wantBonus&&next.phase==='playing'&&!actor.jailTurns){if(!removeItem(actor,'turn-token'))throw new Error('Keep one turn token for the bonus action.');next.pendingBonus=id;noteItemUse(next,actor,'turn-token');log(next,actor.name+' spent one turn token for a single bonus action.',id);}
  else if(wantBonus){resolvePendingGuardCounter(next,actor);}
  next.lastMove=publicMove(next,id,action);if(next.phase==='playing')openCastlePortals(next);next.revision++;if(trace)next.aiTrace=trace;
  if(holdTurn&&next.phase==='playing'&&next.ap===0){delete next.privateLogActor;next.dialogueTurn=id;return next;}
  return finishTurn(next);
}
export function dismissDialogueTurn(state,id,{unspoken=false,acknowledge=false}={}){
  if(state.phase!=='playing'||!state.dialogueTurn||state.dialogueTurn!==id||active(state).id!==id)
    throw new Error('Only the adventurer who started the dialogue can dismiss it.');
  const next=structuredClone(state);
  delete next.dialogueTurn;if(!unspoken)next.revision++;
  if(acknowledge)log(next,active(next).name+': So be it.',id);
  return finishTurn(next);
}
function finishTurn(next){
  // End-turn NPC world events must not reveal another adventurer's exact private inventory.
  next.privateLogActor=null;
  if(next.phase==='playing'&&next.ap===0){
    const actor=active(next)
    const bonus=next.pendingBonus===actor.id;delete next.pendingBonus;const wrap=endTurn(next,{retainActor:bonus});if(bonus&&!actor.jailTurns)next.bonusTurn=actor.id;else if(bonus){receive(actor,{kind:'turn-token'});resolvePendingGuardCounter(next,actor);delete next.bonusTurn;}
    assessThrone(next,actor);
    if(wrap&&next.phase==='playing'){
      const acted=new Set(next.monsters.filter(m=>m.lastResponseRound===next.round-1).map(m=>m.id));
      for(const n of [...next.guards,...next.monsters])if(!acted.has(n.id)&&n.level>0&&n.type!=='boss'&&hostileGuard(n)){
        const decision=royalAllegianceDecision(next,n);
        if(decision.kind!=='hold'){applyRoyalAllegiance(next,n.id,decision);acted.add(n.id);}
      }
      for(const m of next.monsters)if(m.hp>0&&!acted.has(m.id))applyMonster(next,m.id,monsterDecision(next,m));
      for(const npc of next.prisoners)if(npc.status==='free'&&npc.hp)applyPrisoner(next,npc.id,prisonerDecision(next,npc));
      for(const p of next.players)delete p.fairyVeil;
      openCastlePortals(next);
      assessThrone(next,actor);
      for(const merchant of next.merchants){if(merchant.maskSeller)continue;const choice=merchantDecision(next,merchant);if(choice.kind==='move')merchant.pos=choice.to;}
    }
  }
  const enemies=next.interactionEvents.filter(e=>e.kind==='attack'&&!next.players.some(p=>p.id===e.from)&&next.players.some(p=>p.id===e.to));
  if(enemies.length)next.lastMove+=' '+enemies.map(e=>'An enemy attacked '+next.players.find(p=>p.id===e.to).name+'.').join(' ');
  delete next.privateLogActor;return next;
}
export function executeBot(state){
  const choice=botDecision(state);
  return executeTurn(state,active(state).id,choice.action,{trace:choice.trace});
}



