import {saveNote,visibleNotes,pruneNotes,visitNote} from './journal.js';
import {hasFairyWater,consumeFairyWater,ordinaryFlaskIndex,consumeOrdinaryFlask,fountainSupply,FAIRY_WATER,emitMagicCue} from './magic-items.js';
import {compatibleLoot} from './loot-claims.js';
import {installRealmPopulation} from './realm-population.js';
import {restoreOccupiedRoutes,rotationKeepsRoutes,rotationStrandsPlayer,repairUnreachableRoutes} from './rotation-navigation.js';
import {installPrivateHomes,isHomeTerritory,atPrivateHome,privateHomeActions,privateHomeExitPreview,needsHomeRecovery,canRestAtHome,homeRecoveryNotice,returnPrivateHome,leavePrivateHome,maySeeHomeLocation,inHomeTerritory} from './private-homes.js';
import {OPENING,configureOpeningMap,resetOpeningLoadout,openingProtected,introWords,guidedActions,restrictOpeningActions,equippedForWilds,mayPayWilds,alignMerchantReturn} from './guided-opening.js';
import {publicTurnWatch,rememberTurnAction} from './turn-watch.js';
import {battleAudience,recordBattleStrike,publicBattleReport} from './battle-report.js';
import {chestEquipment,sealChestProfile,projectChestGear,eligibleReward,participate,earnedItems} from './chest-rewards.js';
import {pruneQuestMembership,publicQuestParty,questKey,isRemoteQuest,questMembership,questByKey} from './quest-parties.js';
import {installActivities,activityActions,applyActivity,publicActivity,ACTIVITY_ACTIONS} from './activity-scenes.js';
import {installFishing,fishActions,applyFishing,publicFishing,pruneFishing,FISH_ACTIONS} from './river-fishing.js';
import {validRaceRole,raceAffinity,raceProfile} from '../portal/vault-shift/races.js';
import {reputationAggression,reputationVictory,reputationRecruitment,reputationTrust,faction} from './reputation.js';
import {installSigilVault,publicSigilGate,lockedSigil,speciesSigil} from './sigil.js';
import {installForestTrials,trialsComplete,trialActions,publicTrial,applyForestTrial,currentTrial} from './forest-trials.js';
import {FOREST_LEVEL,FOREST_START,makeForest,queenWords,installRiverRoute,installForestDomains} from './forest.js';
import {installForestVillages} from './forest-villages.js';
export {FOREST_LEVEL};
import {installSideChallenges,currentSide,sideChoices,applySide,publicSide} from './side-challenges.js';
import {companyKind,companyContract,activeContract,barterAffinity,barterDecision,companionReaction,refusesWages} from './entourage.js';
import {passageCredential,redeemPassage} from './passage-credentials.js';
import {installHiddenGold,chestBonus,installKeyedPassages,keyedPassageLoot} from './treasure.js';
import {noble,knave,courtResident,createCastleResidents,politicalConsent} from './castle-residents.js';
import {FIRE_ARMOR_MAX,HEALING_MAX,DRAGON_BREATH_MAX,fireCondition,breathReady,healReserve,restoreHealing,absorbFire,spendHealing} from './resource-meters.js';
import {SCRY_COST,MANA_CRYSTAL_RESTORE,restoreMana,scryActions,makeGlimpse,visibleGlimpse,ankhWarnings,installMagicLoot} from './magic-vision.js';
import {isMagical,recordDeed,eligibleDeeds,considerDeed,markConsidered,goodieKind,acceptsGoodie,magicalOfferKinds,magicalInventory,magicalRewardGoods,magicalValue} from './magical.js';
import {armorNames,armorActions,dealArmor} from './armory.js';
import {reluctance,survivalChoice,completeStats,guests,readiness,supportPower,willFight} from './character.js';
import {attackRoll,die,incomingRoll,strengthBonus,innateMagic,canRelicCast,mitigateDamage,estimateDamage} from './combat.js';
import {marketSeed,marketGoods} from './merchant-market.js';
import {marketActions,marketView,applyMarket,pendingMarketActions} from './market-rules.js';
import {masks,dancers,invite,aligned,duration,createCourtGuests,courtChoices,courtClaimed,courtPassage,courtNeedsMask,resetCourtAttempts,finishCourtDance,publicCourt,courtQuestionChoices,questionDancer,resolveCourtQuestion} from './court.js';
import {makeLock,lockActions,resolveLock} from './ring.js';
import {equipmentTrial} from './waystone.js';
import {inventoryStats,belongingsView,bagSize,receive,canReceive,receiveBlock,weaponStrength,peekDrop,removeItem,dropKinds,cargoWeight,itemWeight,weaponCondition,shieldCondition,equipSpareWeapon,equipSpareShield,equipSpareArmor,equipSpareHelmet,shieldMax} from './inventory.js';
import {questBladeReady,questLanceReady,selectedQuestWeapon,fireMailReady,grantQuestWeapon,grantQuestShield,selectQuestWeapon,selectCarriedWeapon,questShieldReady,hasAttackGear} from './equipment-state.js';
import {SIZE,COUNT,TURN,ALL_SIDES,DIRECTIONS,edge,near,heading,rotateMask,chamberNeighbor} from './public/hex.js';
export {SIZE,COUNT,near,rotateMask};
export const LEVELS=6,DRAGON_LEVEL=2,CASTLE_START=3,STAIRS=12,EXIT=24;
export const LEVEL_NAMES=['Dungeon 1 Ã‚Â· Sixfold Lock','Dungeon 2 Ã‚Â· Warden','Dungeon 3 Ã‚Â· Dragon lair','Castle 1 Ã‚Â· Gate hall','Castle 2 Ã‚Â· Upper keep','Castle 3 Ã‚Â· Throne room'];

export const CLASSES={
  warrior:{label:'Warrior',hp:12,damage:3,range:1,ability:'Heavy strike'},
  rogue:{label:'Rogue',hp:9,damage:2,range:1,ability:'Nimble adventurer'},
  mage:{label:'Mage',hp:8,damage:3,range:2,ability:'Ranged spell'},
  healer:{label:'Healer',hp:10,damage:2,range:1,ability:'Heal 3 HP'}
};
import {normalizeAppearance} from '../portal/vault-shift/character-profile.js';
import {PLAYER_COLORS,choosePlayerColor} from '../portal/vault-shift/player-colors.js';
export const COLORS=PLAYER_COLORS;
const STARTS=[12,4,20,24];
function rng(seed){let n=seed>>>0;return ()=>{n=(1664525*n+1013904223)>>>0;return n/2**32;};}
function pick(a,random){return a[Math.floor(random()*a.length)];}
const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;

export function openings(tile){return rotateMask(tile.mask,tile.rotation);}
export function neighbors(state,level,pos){
  if(isHomeTerritory(state,level))return [];
  const tiles=state.boards[level];if(tiles?.[pos]?.id!==pos||tiles[pos].void)return [];
  const mask=openings(tiles[pos]);
  return DIRECTIONS.flatMap(d=>{const next=chamberNeighbor(tiles,pos,d);return next!==null&&(mask&d.bit)&&(openings(tiles[next])&d.back)?[next]:[];});
}
function makeBoard(random,level){
  const tiles=Array.from({length:COUNT},(_,id)=>({id,mask:0,rotation:0,gold:0,flask:null,weapon:0,spell:0,armor:0,food:false,key:false,prisoner:null,bags:[],stash:[],trap:null}));
  const visited=new Set([0]),stack=[0];
  while(stack.length){
    const cell=stack.at(-1),choices=DIRECTIONS.map(d=>({d,to:edge(cell,d)})).filter(e=>e.to!==null&&!visited.has(e.to));
    if(!choices.length){stack.pop();continue;}
    const {d,to}=pick(choices,random);tiles[cell].mask|=d.bit;tiles[to].mask|=d.back;visited.add(to);stack.push(to);
  }
  for(let a=0;a<COUNT;a++)for(const d of DIRECTIONS){
    const b=edge(a,d);if(b!==null&&random()<.14){tiles[a].mask|=d.bit;tiles[b].mask|=d.back;}
  }
  tiles[STAIRS].mask=ALL_SIDES;
  if(level>=CASTLE_START)tiles[EXIT].mask=ALL_SIDES;
  const reserved=new Set([STAIRS,...(level===0?STARTS:level>=CASTLE_START?[EXIT]:[])]);
  const available=tiles.filter(t=>!reserved.has(t.id));
  for(let i=0;i<(level===0?9:8);i++){const t=pick(available,random);t.gold+=1+Number(random()<.30);}
  const flaskRooms=available.slice();
  for(let i=0;i<8;i++){
    const t=flaskRooms.splice(Math.floor(random()*flaskRooms.length),1)[0];
    t.flask=i<6?'water':'poison';
  }
  const foodRooms=available.slice();
  for(let i=0;i<6;i++)foodRooms.splice(Math.floor(random()*foodRooms.length),1)[0].food=true;
  const weaponRooms=available.slice();
  for(let i=0;i<2;i++)weaponRooms.splice(Math.floor(random()*weaponRooms.length),1)[0].weapon=level+1;
  const spellRooms=available.slice();
  for(let i=0;i<2;i++)spellRooms.splice(Math.floor(random()*spellRooms.length),1)[0].spell=level+1;
  for(let i=0;i<2;i++){const t=pick(available,random);const rarity=npcRoll(level,'armor:'+t.id+':'+i)%100;t.armor=level>=3&&rarity>=94?4:level>=2&&rarity>=80?3:rarity>=52?2:1;if(i===0)t.stash.push({kind:'shield',rank:level+1});}
  const keyRooms=available.slice();for(let i=0;i<2;i++)keyRooms.splice(Math.floor(random()*keyRooms.length),1)[0].key=true;
  const bagRooms=available.slice();
  for(let i=0;i<3;i++){
    const t=bagRooms.splice(Math.floor(random()*bagRooms.length),1)[0];
    t.bags.push({capacity:i===2?12:6,contents:i===0?[{kind:'food'}]:i===1?[{kind:'flask',contents:'water'}]:[]});
  }
  if(level>0&&level<CASTLE_START){
    const cells=available.slice();
    for(let i=0;i<2;i++)cells.splice(Math.floor(random()*cells.length),1)[0].prisoner='prisoner-'+level+'-'+i;
  }
  return tiles;
}
export function createGame({seed=1,mode='competitive',roster,startInForest=true,guidedOpening=false,freeRotation=false,fishingPassage=false,forestVillages=false}){
  if(!['competitive','cooperative'].includes(mode)||!integer(seed,0,0xffffffff)||!Array.isArray(roster)||
     !integer(roster.length,1,4)||new Set(roster.map(p=>p.id)).size!==roster.length)throw new Error('Invalid game setup.');
  const random=rng(seed),boards=Array.from({length:LEVELS},(_,level)=>makeBoard(random,level));
  const lightRandom=rng(seed^0x748ac19d);
  for(const [level,board] of boards.entries())for(const room of board){room.outdoors=false;room.illumination=level===0?1:.18;const lit=level>=CASTLE_START||level>0&&lightRandom()<.42;if(lit)room.torch={fuel:90,lit:true};}
  const waterRandom=rng(seed^0x7e17cafe);for(const [level,board] of boards.entries()){const rooms=board.filter(t=>t.id!==0&&t.id!==STAIRS&&t.id!==EXIT);const room=rooms[Math.floor(waterRandom()*rooms.length)];room.waterFeature=level>=CASTLE_START?'fountain':'pool';}
  for(const board of boards){const tile=board.find(t=>t.id!==0&&t.id!==STAIRS&&t.id!==EXIT&&t.torch);if(tile)tile.stash.push({kind:'flint'});}
  const allocated=[];const players=roster.map((p,i)=>{
    const color=choosePlayerColor(p.color,allocated);allocated.push({color});
    if(p.race!==undefined&&!validRaceRole(p.race,p.role))throw Error('That race cannot use this class.');
    if(!CLASSES[p.role]||typeof p.name!=='string'||!p.name.trim()||p.name.length>24)throw new Error('Invalid adventurer.');
    const c=CLASSES[p.role];return {id:p.id,name:p.name.trim(),role:p.role,race:p.race||'Human',sex:['Female','Male','Other'].includes(p.sex)?p.sex:'',appearance:normalizeAppearance(p.appearance,p.race||'Human'),starterBag:0,bot:!!p.bot,color,spawn:STARTS[0],
      level:0,pos:STARTS[0],explored:Array.from({length:LEVELS},(_,level)=>level===0?[STARTS[0]]:[]),weapon:0,spell:0,spareWeapons:[],spareSpells:[],spareArmor:[],bags:[6,6],tradedMerchants:[],armor:0,helmet:0,spareHelmets:[],shield:0,shieldIntegrity:0,spareShields:[],maxStrength:10,strength:10,energy:12,healthMeter:48,food:0,foodQuality:[],fishingRods:0,fishingBait:0,ale:0,sigils:[],turnTokens:0,scryRelics:0,manaCrystals:0,actionsTaken:0,mana:['mage','healer'].includes(p.role)?12:0,maxMana:['mage','healer'].includes(p.role)?12:0,healingReserve:p.role==='healer'?HEALING_MAX:0,maxHealing:p.role==='healer'?HEALING_MAX:0,venom:false,reputation:{renown:0,standings:{},victories:[]},mushrooms:[],mushroomBuff:null,flasks:[],torches:[],flint:0,activeTorch:null,keys:0,jailTurns:0,jailOrigin:null,arrestGuard:null,hints:[],paidPrisoners:[],paidDirections:[],hp:c.hp,maxHp:c.hp,gold:0,xp:0,rank:1,knockouts:0};
  });
  const bossNames=['Sixfold Lock','Dungeon Warden','Ancient Dragon'];
  const monsters=boards.flatMap((board,level)=>{
    const positions=board.map(t=>t.id).filter(id=>id!==STAIRS&&id!==EXIT&&!(level===0&&STARTS.includes(id)));
    const place=()=>positions.splice(Math.floor(random()*positions.length),1)[0];
    if(level===0)return [];
    const castle=level>=CASTLE_START;
    const bossPos=level<CASTLE_START||level===LEVELS-1?place():null;
    const count=castle?(level===LEVELS-1?5:2):2+level;
    const goblins=Array.from({length:count},(_,i)=>{
      // The deeper floors have genuine groups, not just a stronger lone monster.
      const pos=i===1&&level>0&&!castle?null:place();
      return {id:'enemy-'+level+'-'+i,level,pos,hp:4+level,maxHp:4+level,type:castle?'sentinel':'goblin',name:castle?'Sentinel':'Goblin',defeated:false,disposition:'active',awake:false};
    });
    if(level>0&&!castle)goblins[1].pos=goblins[0].pos;
    if(castle||level===DRAGON_LEVEL){
      const champion=goblins[0]; champion.name=['','','Drake Keeper','Gate Captain','Keep Marshal','Royal Champion'][level];
      champion.miniBoss=true;champion.stationed=true;champion.hp=champion.maxHp=14+level*2;
      if(castle&&level!==LEVELS-1)return goblins;
    }
    const hp=level===DRAGON_LEVEL?52:12+5*level;
    const boss={id:level===LEVELS-1?'boss':'boss'+level,level,pos:bossPos,hp,maxHp:hp,requiredWeapon:level+1,type:'boss',name:level===LEVELS-1?'King':bossNames[level],defeated:false,disposition:'active',awake:false};
    if(level===DRAGON_LEVEL){boss.appearance='dragon';boss.name='Red Dragon';boss.hp=boss.maxHp=32;boss.armor=3;boss.defenseBonus=7;boss.lanceHits=0;boss.fireBreath=DRAGON_BREATH_MAX;}
    return [...goblins,boss];
  });
  const king=monsters.find(m=>m.id==='boss');
  const dragon=monsters.find(m=>m.appearance==='dragon');const gateBoss=monsters.find(m=>m.type==='boss'&&m.level===DRAGON_LEVEL-1);const randomRune=rng(seed^0x8ea4b9);const dragonPuzzle={level:DRAGON_LEVEL-1,pos:gateBoss.pos,dials:[0,0,0],target:[1+Math.floor(randomRune()*3),1+Math.floor(randomRune()*3),1+Math.floor(randomRune()*3)],solved:false,claimed:{},questSigilHolder:null};boards[gateBoss.level][gateBoss.pos].runeGate=true;const gauntlet=monsters.filter(n=>n.level===LEVELS-1&&n.type==='sentinel').filter((n,i)=>i!==1).slice(0,3);for(const [i,n] of gauntlet.entries()){n.stationed=true;boards[n.level][n.pos].gauntletTrial='Royal Gauntlet '+(i+1);}boards[dragon.level][dragon.pos].grandChamber='Dragon lair';boards[CASTLE_START+1][EXIT].grandChamber='Masquerade Ball';boards[king.level][king.pos].grandChamber='Throne room';
  const throneGuard=monsters.filter(m=>m.level===LEVELS-1&&m.type==='sentinel').at(-1);
  throneGuard.pos=king.pos;throneGuard.name='Throne guard';throneGuard.stationed=true;
  const guards=boards.flatMap((board,level)=>{
    const edges=board.flatMap(t=>DIRECTIONS.flatMap(d=>{
      const b=edge(t.id,d);
      return b!==null&&t.id<b&&(t.mask&d.bit)&&(board[b].mask&d.back)?[{a:t.id,b}]:[];
    }));
    return Array.from({length:level>=CASTLE_START?3:2},(_,i)=>{
      const link=edges.splice(Math.floor(random()*edges.length),1)[0],hp=8+3*level;
      return {id:'guard-'+level+'-'+i,level,...link,hp,maxHp:hp,damage:3+level,bribe:level+1,rankTitle:level<CASTLE_START?'Hired dungeon guard':'Royal castle guard',loyal:random()<(level<CASTLE_START?.25:.72),merciful:random()<.55,refused:false,disposition:'active',defeated:false,defeatedBy:null};
    });
  });
  const merchants=boards.map((board,level)=>{
    const rooms=board.filter(t=>t.id!==STAIRS&&t.id!==EXIT&&!monsters.some(m=>m.level===level&&m.pos===t.id));
    return {id:'merchant-'+level,level,pos:pick(rooms,random).id,rank:level+1,name:'Mage merchant'};
  });
  const prisoners=boards.flatMap((board,level)=>board.filter(t=>t.prisoner).map(t=>{
    const temperament=pick(['grateful','grateful','grateful','grateful','grateful','independent','hostile'],random);
    return {id:t.prisoner,level,pos:t.id,status:'captive',temperament,preferredRole:pick(['guide','courier'],random),role:'captive',rescuer:null,hp:4,maxHp:4,supplies:2,earnings:0,cargo:[],cargoBag:4,carryLimit:8,lastClueRound:-5};
  }));
  const hazardRandom=rng(seed^0xa4213bef);
  for(const [level,board] of boards.entries()){
    if(level<=1)continue;
    const available=board.filter(t=>t.id!==STAIRS&&t.id!==EXIT&&!monsters.some(m=>m.type==='boss'&&m.level===level&&m.pos===t.id));
    for(let i=0;i<Math.min(5,1+Math.floor(level/2));i++){
      const t=available.splice(Math.floor(hazardRandom()*available.length),1)[0];
      const lower=level>=CASTLE_START?level-1:level<DRAGON_LEVEL?level+1:null;
      t.trap={kind:i%2===0&&lower!==null?'trapdoor':'pitfall',target:lower,damage:1+Math.floor(level/3),sprung:false};
    }
  }
  const traits=rng(seed^0x91a2f4c1);
  const speciesRandom=rng(seed^0x205be71f);
  const speciesProfiles={goblin:{cunning:.8,intelligence:.65,social:.45,mischief:.65},orc:{cunning:.45,intelligence:.72,social:.65,mischief:.25},gnome:{cunning:.7,intelligence:.8,social:.9,mischief:.3},imp:{cunning:.65,intelligence:.7,social:.4,mischief:.92},fairy:{cunning:.3,intelligence:.75,social:.85,mischief:.12},beast:{cunning:.2,intelligence:.25,social:.15,mischief:.15},thief:{cunning:.95,intelligence:.8,social:.5,mischief:.8}};
  const patterns={1:['goblin','gnome','gnome'],2:['goblin','orc','imp','fairy'],3:['goblin','gnome','gnome','orc','thief'],4:['goblin','imp','fairy','orc','gnome','beast'],5:['goblin','orc','imp','gnome','gnome','fairy','thief']};
  for(const m of monsters.filter(m=>m.type==='goblin')){
    const index=Number(m.id.split('-').at(-1)),species=patterns[m.level]?.[index]||'goblin';m.species=species;if(!m.miniBoss)m.name=species[0].toUpperCase()+species.slice(1);
    const profile=speciesProfiles[species];for(const [key,value] of Object.entries(profile))m[key]=Math.max(.05,Math.min(.99,value+(speciesRandom()-.5)*.22));
    m.lastMagicRound=-5;if(species==='fairy'){boards[m.level][m.pos].waterFeature='pool';m.waterReserve=6;}if(species==='thief')m.theftVictims=[];if(species==='fairy'&&speciesRandom()<.82)m.disposition='friendly';
  }
  for(const m of monsters)Object.assign(m,{strength:m.appearance==='dragon'?7:m.type==='boss'?3+Math.floor(m.level/2):1+Math.floor(m.level/2),courage:m.type==='boss'?.95:.25+traits()*.70,aggression:m.type==='boss'?.95:.50+traits()*.45,loyalty:m.type==='sentinel'||m.id==='boss'?'crown':'dungeon'});
  for(const g of guards)Object.assign(g,{strength:g.damage,courage:.55+traits()*.45,aggression:.55+traits()*.40,loyalty:g.loyal?'crown':'self'});
  for(const m of merchants)Object.assign(m,{hp:7+m.level,maxHp:7+m.level,strength:1+m.level,courage:.45+traits()*.45,curiosity:.35+traits()*.60,aggression:.05,loyalty:'trade',disposition:'neutral'});
  for(const n of prisoners)Object.assign(n,{strength:n.temperament==='hostile'?2:1,courage:.2+traits()*.65,aggression:n.temperament==='hostile'?.85:.10,loyalty:'self'});
  for(const npc of [...monsters,...guards]){npc.defectBias=traits();npc.maxStrength=npc.strength;npc.energy=12;if(npc.species==='fairy'&&npc.disposition==='friendly')npc.aggression=.1+speciesRandom()*.2;}
  for(const npc of [...monsters,...guards])npc.inventory=enemyInventory(seed,npc);
  for(const npc of prisoners)npc.inventory=civilianInventory(seed,npc);
  for(const npc of merchants)npc.inventory=civilianInventory(seed,npc,true);
  decorateOptionalFeatures(seed,boards,monsters,guards,merchants,prisoners);
  for(let level=0;level<=DRAGON_LEVEL;level++){
    if(level!==DRAGON_LEVEL&&npcRoll(seed,'jail-population:'+level)%3===2)continue;
    const id='jail-captive-'+level,roll=npcRoll(seed,id);
    const temperament=roll%7<4?'grateful':roll%7<6?'independent':'hostile';
    const captive={id,level,pos:level===0?STARTS[0]:STAIRS,jailCell:true,status:'captive',name:'Cellmate',temperament,preferredRole:roll%2?'guide':'courier',role:'captive',rescuer:null,hp:4,maxHp:4,strength:1,courage:.45,aggression:.12,loyalty:'self',supplies:2,earnings:0,cargo:[],carryLimit:8,lastClueRound:-5};
    if(level===DRAGON_LEVEL){captive.name='Imprisoned Seer';captive.seer=true;captive.temperament='grateful';}
    captive.inventory=civilianInventory(seed,captive);prisoners.push(captive);
  }
  const keeper=guards.find(g=>g.level===0);
  keeper.a=STAIRS;keeper.b=edge(STAIRS,DIRECTIONS[0]);
  const ball=CASTLE_START+1;
  const seller=merchants[ball];
  const stalls=DIRECTIONS.map(d=>edge(STAIRS,d)).filter(pos=>!boards[ball][pos].void&&!boards[ball][pos].sealWarden&&!monsters.some(n=>n.level===ball&&n.pos===pos));
  seller.pos=stalls[npcRoll(seed,'mask')%stalls.length];
  seller.name='Mask seller';seller.maskSeller=true;
  const stall=boards[ball][seller.pos];stall.maskSeller=true;stall.trap=null;stall.mask=ALL_SIDES;
  king.courage=.18+.77*(npcRoll(seed,'king-courage')%1000)/1000;
  king.judgment=.15+.8*(npcRoll(seed,'king-judgment')%1000)/1000;
  king.strength=3+npcRoll(seed,'king-strength')%6;king.maxStrength=king.strength;
  const vaults=boards[DRAGON_LEVEL].filter(t=>!t.void&&t.id!==STAIRS&&!t.grandChamber&&!t.sealWarden&&!t.trap);
  const vault=vaults[npcRoll(seed,'fire-mail')%vaults.length];
  vault.fireMail=true;
  const lock=makeLock(rng(seed^0xb7a261));
  for(const p of players)p.gold=1;
  for(const p of players){p.payTurns=0;p.weaponStyle=raceProfile(p).weaponStyle;
   if(p.race==='Dwarf'){p.strength=p.maxStrength=12;p.hp=p.maxHp+=2;}
   if(p.race==='Wizard'){p.maxMana=p.mana=14;}
  }
  for(const p of players)p.hex={turns:[...lock.turns],opened:[],results:{},lights:lock.lights,wish:false,message:''};
  const game={guests:createCourtGuests(seed),lock,version:freeRotation?121:119,freeRotation:!!freeRotation,fishingPassage:!!fishingPassage&&!!startInForest,forestVillages:!!forestVillages&&!!startInForest,committedActions:0,bonusTurn:null,seed,mode,boards,players,monsters,guards,merchants,prisoners,dragonPuzzle,alliances:[],allianceOffers:[],allianceDepartures:[],trust:[],disclosureRequests:[],disclosures:[],tradeOffers:[],castlePortals:[],turn:0,round:1,ap:1,shifted:false,revision:0,phase:'playing',winner:null,
    teamTarget:3*players.length,personalTarget:4,log:['Connect the six hexes. Descend through three dungeon levels, earn the strength to defeat the dragon, then ascend three castle floors and receive the living King\u0027s crown.'],aiTrace:null};
  for(const n of allNpc(game)){completeStats(n);if(isMagical(n))n.disposition='friendly';}
  for(const n of monsters)assignHabitat(game,n);
  themeHabitats(game);
  installSideChallenges(game);
  for(let level=1;level<LEVELS;level++){const choices=boards[level].filter(t=>!t.void&&![0,STAIRS,EXIT].includes(t.id)&&!t.grandChamber&&!t.sealWarden&&!t.runeGate);if(choices.length)choices[npcRoll(seed,'turn-token:'+level)%choices.length].stash.push({kind:'turn-token'});}
  if(startInForest){installForest(game,guidedOpening);installFishing(game);installForestVillages(game);}installActivities(game);
  installMagicLoot(game,FOREST_LEVEL,STAIRS);installHiddenGold(game);installKeyedPassages(game);
  for(const n of createCastleResidents(game,CASTLE_START,STAIRS,EXIT)){n.inventory=civilianInventory(seed,n);game.prisoners.push(n);}
  installRealmPopulation(game);
  for(const n of game.merchants)marketSeed(seed,n,n.level===FOREST_LEVEL);
  for(const n of allNpc(game)){
    if(isMagical(n))n.inventory=magicalInventory(seed,n);
    n.strength=Math.max(8,(n.strength??1)+7);n.maxStrength=n.strength;n.energy=12;n.rank??=1+Math.floor(Math.min(5,n.level||0)/2);if(n.level>=CASTLE_START&&n.level<LEVELS){if(n.id==='boss'){n.rank=5;n.rankTitle='King';}else if(isGuardActor(n)){n.rank=n.level-1;n.rankTitle=n.level===CASTLE_START?'Castle gate guard':n.level===CASTLE_START+1?'Keep guard':'Royal throne guard';}}
    if(n.type==='boss'&&n.appearance!=='dragon'){n.armor=2;n.defenseBonus=2;}
    if(n.type==='sentinel'||n.id.startsWith('guard-')){n.armor=1;n.defenseBonus=n.miniBoss?2:1;}
    if(n.species==='crocodile'){n.strength=n.maxStrength=14;n.armor=2;}
    if(n.species==='snake'){n.strength=n.maxStrength=10;n.armor=0;}
    if(innateMagic(n)){n.mana=n.maxMana=8;}
    if(game.guards.includes(n)||game.prisoners.includes(n)||n.type==='sentinel'){n.race=['Human','Elf','Dwarf','Halfling'][npcRoll(seed,n.id+'race')%4];}
    if(game.merchants.includes(n))n.race=['Human','Elf','Wizard'][npcRoll(seed,n.id+'race')%3];
  }
  resetOpeningLoadout(game);
  // Every board uses occupied-only rotation, including non-tutorial campaigns.
  restoreOccupiedRoutes(game);
  if(guidedOpening==='private-homes'&&startInForest)installPrivateHomes(game);
  return game;
}
function installForest(s,guided=false){
 const f=makeForest(s.seed);s.boards.push(f.tiles);s.forest={level:FOREST_LEVEL,queen:f.queen,gate:f.gate};
 if(guided)configureOpeningMap(s,f.tiles,guided==='rotating-hub'||guided==='private-homes');
 const original=s.monsters.filter(n=>isMagical(n));
 const slots=f.tiles.filter(t=>![FOREST_START,f.queen,f.gate,...(guided?OPENING.safe:[])].includes(t.id));
 let i=0;
 for(const n of original){
   const t=slots[i++%slots.length],m=structuredClone(n);
   m.id='forest-'+n.species+'-'+i;m.level=FOREST_LEVEL;m.pos=t.id;m.awake=false;m.stationed=false;m.defeated=false;m.hp=m.maxHp=6;m.disposition='friendly';delete m.habitat;
   if(m.species==='gnome'||m.species==='imp'){t.outdoors=false;t.illumination=.35;}
   s.monsters.push(m);
   n.species='goblin';n.name='Goblin';n.disposition='active';n.aggression=.65;delete n.habitat;delete n.waterReserve;delete n.consideredDeeds;n.inventory=enemyInventory(s.seed,n);
 }
 for(const board of s.boards.slice(0,LEVELS))for(const tile of board){delete tile.habitatTheme;delete tile.courtyardHome;}
 const base=original.find(n=>n.species==='goblin')||s.monsters.find(n=>n.type==='goblin');
 const fairy=s.monsters.find(n=>n.level===FOREST_LEVEL&&n.species==='fairy');
 const queen={...structuredClone(fairy||base),id:'fairy-queen',name:'Fairy Queen',species:'fairy',type:'goblin',level:FOREST_LEVEL,pos:f.queen,hp:10,maxHp:10,disposition:'friendly',stationed:true,awake:false,waterReserve:6,courage:.95,aggression:0,loyalty:'forest',habitat:{level:FOREST_LEVEL,home:f.queen,hexes:[f.queen]}};
 s.monsters.push(queen);
 for(let j=0;j<3;j++){const t=slots[(i+j)%slots.length],m={...structuredClone(base),id:'forest-creature-'+j,level:FOREST_LEVEL,pos:t.id,name:j===1?'Forest beast':'Goblin',species:j===1?'beast':'goblin',hp:4,maxHp:4,strength:1,maxStrength:1,energy:12,awake:false,stationed:false,defeated:false,disposition:'active',aggression:.35};delete m.habitat;m.inventory=enemyInventory(s.seed,m);completeStats(m);s.monsters.push(m);}
 const habitats=slots.filter(t=>!s.monsters.some(n=>n.level===FOREST_LEVEL&&n.pos===t.id));
 for(const species of ['crocodile','snake']){
  const t=habitats.find(t=>species==='crocodile'?t.forestEdges.some(e=>e==='river'||e==='bridge'):t.forestEdges.includes('trees'))||habitats[0];if(!t)continue;
  habitats.splice(habitats.indexOf(t),1);
  const m={...structuredClone(base),id:'forest-'+species,name:species==='crocodile'?'River crocodile':'Woodland snake',species,level:FOREST_LEVEL,pos:t.id,hp:species==='crocodile'?8:4,maxHp:species==='crocodile'?8:4,strength:species==='crocodile'?3:1,maxStrength:species==='crocodile'?3:1,energy:12,awake:false,stationed:true,defeated:false,disposition:'active',aggression:species==='crocodile'?.68:.42};delete m.habitat;m.inventory=enemyInventory(s.seed,m);completeStats(m);s.monsters.push(m);
 }
 const merchant={...structuredClone(s.merchants[0]),id:'forest-merchant',name:'Roaming merchant',level:FOREST_LEVEL,pos:guided?OPENING.merchant:slots[(i+4)%slots.length].id,rank:1,hp:7,maxHp:7};s.merchants.push(merchant);if(guided){const vendor={...structuredClone(merchant),id:'forest-village-vendor',name:'Woodland village vendor',pos:OPENING.supplies,stationed:true,villageVendor:true};s.merchants.push(vendor);}
 for(const n of s.monsters.filter(n=>n.level===FOREST_LEVEL&&!n.stationed&&isMagical(n)))assignHabitat(s,n);
 themeHabitats(s);f.tiles[f.queen].waterFeature='fountain';f.tiles[f.queen].queenFountain=true;
 for(const p of s.players){p.level=FOREST_LEVEL;p.pos=FOREST_START;p.explored=Array.from({length:LEVELS+1},(_,level)=>level===FOREST_LEVEL?[FOREST_START]:[]);p.forestQuest=false;p.riverVoyage=false;p.riverVoyages=0;}
 installForestTrials(s);installRiverRoute(s);installSigilVault(s);installForestDomains(s,neighbors);const starterRooms=s.boards[FOREST_LEVEL].filter(t=>!t.void&&t.terrain!=='river'&&t.id!==FOREST_START&&!t.openingZone&&!t.forestTrial&&!t.queenFountain&&!t.forestGate&&!t.forestDock&&!t.sigilSeal&&!s.monsters.some(n=>n.level===FOREST_LEVEL&&n.pos===t.id));for(let i=0;i<Math.min(s.players.length,starterRooms.length);i++){const t=starterRooms.splice(npcRoll(s.seed,'starter-equipment:'+i)%starterRooms.length,1)[0];t.weapon=1;if(i%2===0)t.armor=1;}s.boards[FOREST_LEVEL][FOREST_START].stash.push({kind:'turn-token'});s.log=['Your adventure begins in the Enchanted Forest. Complete the Imp, Gnome and Fairy trials, then find the Fairy Queen at her fountain to earn the Ankh.'];
}
// Leave the original deterministic placement and random streams intact. Features are
// added only after the complete board and its essential occupants have been assigned.
function decorateOptionalFeatures(seed,boards,monsters,guards,merchants,prisoners){
  const state={boards};
  const quiet=(t,level)=>![0,STAIRS,EXIT].includes(t.id)&&!t.grandChamber&&!t.runeGate&&!t.gauntletTrial
    &&!t.trap&&!t.prisoner&&!t.waterFeature&&!t.torch
    &&!guards.some(g=>g.level===level&&(g.a===t.id||g.b===t.id))
    &&![...merchants,...prisoners].some(n=>n.level===level&&n.pos===t.id);
  const connectedWithout=(board,level,omitted)=>{
    const remaining=board.filter(t=>!t.void&&t.id!==omitted);
    const seen=new Set([STAIRS]),queue=[STAIRS];
    for(let i=0;i<queue.length;i++)for(const n of neighbors(state,level,queue[i])){
      if(n===omitted||seen.has(n))continue;seen.add(n);queue.push(n);
    }
    return remaining.every(t=>seen.has(t.id));
  };
  for(const [level,board] of boards.entries()){
    const slots=board.filter(t=>quiet(t,level)&&!t.gold&&!t.food&&!t.flask&&!t.weapon&&!t.spell&&!t.armor&&!t.key
      &&!t.bags.length&&!t.stash.length&&!monsters.some(m=>m.level===level&&m.pos===t.id)
      &&neighbors(state,level,t.id).length===1&&connectedWithout(board,level,t.id));
    if(slots.length) slots[(seed+level)%slots.length].void=true;
    if(level>1)continue;
    const candidates=monsters.filter(m=>m.level===level&&m.type!=='boss'&&m.hp>0&&!m.stationed
      &&!board[m.pos].void&&quiet(board[m.pos],level)&&hostileGuard(m)
      &&monsters.filter(n=>n.level===level&&n.pos===m.pos).length===1
      &&connectedWithout(board,level,m.pos));
    if(!candidates.length)continue;
    const warden=candidates[(seed+level)%candidates.length];
    warden.sealStationary=true;
    board[warden.pos].sealWarden=warden.id;
  }
}
// Ordinary monsters and boss lairs keep their existing rules. Only the designated,
// still-hostile warden powers an optional room's seal.
export function sealedObstacle(s,level,pos){
 const key=s.boards[level]?.[pos]?.sealWarden;
 return key?s.monsters.find(m=>m.id===key&&m.level===level&&m.pos===pos&&hostileGuard(m))||null:null;
}
export const active=s=>s.players[s.turn];
// Detailed game messages belong to the acting adventurer, never the entire party.
export function log(s,text,owner=Object.hasOwn(s,'privateLogActor')?s.privateLogActor:active(s)?.id){
 const owners=s.logOwners??=[];while(owners.length<s.log.length)owners.push(null);
 s.log.push(text);owners.push(owner??null);if(s.log.length>35){s.log.shift();owners.shift();}
}
export function tile(s,p){return s.boards[p.level][p.pos];}
export function guardBetween(s,level,a,b){
  return s.guards?.find(g=>hostileGuard(g)&&g.level===level&&((g.a===a&&g.b===b)||(g.a===b&&g.b===a)));
}
export function passableNeighbors(s,level,pos){return neighbors(s,level,pos).filter(to=>!guardBetween(s,level,pos,to)&&!lockedSigil(s,level,to));}
export function nearbyGuards(s,p){
  return (s.guards||[]).filter(g=>hostileGuard(g)&&g.level===p.level&&(g.a===p.pos||g.b===p.pos)&&(g.level>=CASTLE_START||neighbors(s,p.level,p.pos).includes(g.a===p.pos?g.b:g.a)));
}
// A hostile room occupant or an accessible hostile doorway guard blocks all room loot.
export function lootGuarded(s,level,pos){
  return occupied(s,level,pos)||nearbyGuards(s,{level,pos}).length>0;
}
const merchantPrice=n=>2+Math.floor((n.rank-1)/2);
const currencyMushrooms=p=>(p.mushrooms||[]).filter(m=>m.known&&m.contents==='common').length;
function payMushrooms(p,n,qty){if(currencyMushrooms(p)<qty)return false;const copy=structuredClone(n);for(let i=0;i<qty;i++)if(!addNpcGood(copy,{kind:'mushroom',contents:'common',known:true}))return false;n.inventory=copy.inventory;for(let i=0;i<qty;i++)p.mushrooms.splice(p.mushrooms.findIndex(m=>m.known&&m.contents==='common'),1);return true;}
function sameRoom(a,b){return a.level===b.level&&a.pos===b.pos;}
const TRADE_KINDS=dropKinds;
const publicItem=({contents,source,rewardOwners,...item})=>rewardOwners?{...item,earned:true}:item;
const fromGiver=(item,source)=>['flask','mushroom'].includes(item.kind)?{...item,source}:item;
function initialTrust(s,observer,subject){const population=[...s.players,...allNpc(s)],a=population.find(n=>n.id===observer),b=population.find(n=>n.id===subject);return 5+raceAffinity(a?.race,b?.race);}
export function trustOf(s,observer,subject){return s.trust.find(t=>t.observer===observer&&t.subject===subject)?.points??initialTrust(s,observer,subject);}
function trustChange(s,observer,subject,delta,reason){
 let t=s.trust.find(t=>t.observer===observer&&t.subject===subject);
 if(!t){t={observer,subject,points:initialTrust(s,observer,subject),last:''};s.trust.push(t);}
 t.points=Math.max(0,Math.min(10,t.points+delta));t.last=reason;
 if(reason==='Received poison'||reason==='Drank poison'){
  const npc=[...s.monsters,...s.guards,...s.prisoners].find(n=>n.id===observer);
  if(npc&&pledgedTo(npc,subject)&&t.points<=2&&!npc.departure)npc.departure={partner:subject,choice:'wants-leave',reason:'protest'};
  const giver=[...s.monsters,...s.guards,...s.prisoners].find(n=>n.id===subject);
  if(giver&&pledgedTo(giver,observer))giver.betrayal=observer;
 }
}
function emancipatedRole(s,n){
 const odds=n.temperament==='hostile'?58:n.temperament==='independent'?34:14;
 return reluctance(n)>100-odds?'thief':'wanderer';
}
function releaseCaptive(s,n,p,{escape=false}={}){
 if(n.seer&&n.status==='captive'&&n.jailCell){
   p.seerStone=true;delete n.seer;
   saveClue(s,p,'Freed seer','You have my Seer Stone. Choose a chamber to see through walls.',{kind:'scry'});
   log(s,p.name+' freed the seer and received the Seer Stone.');
 }
  recordDeed(p,'kindness','freed:'+n.id);reputationAggression(p,{status:'captive'},2);if(n.level<CASTLE_START){reputationAggression(p,{id:'guard-standing'},-2);log(s,'The freed prisoner earns you gratitude, but dungeon guards dislike the rescue.');}
  n.status='free';delete n.jailCell;n.rescuer=p.id;
 trustChange(s,n.id,p.id,n.temperament==='grateful'?3:n.temperament==='independent'?1:0,'Freed captive');
 const willing=n.temperament==='grateful'||n.temperament==='independent'&&trustOf(s,n.id,p.id)>=7&&reluctance(n)<65;
 n.role=escape?(n.temperament==='hostile'?'hostile':'wanderer'):
  willing?n.preferredRole:n.temperament==='hostile'?'hostile':'wanderer';
 n.loyalty=!escape&&willing?p.id:'self';
 if(!escape&&willing&&n.role!=='courier')companyContract(n,p.id,'loyal');
 reactCompany(s,p,'free-prisoner',n);
 if(escape){n.level=p.level;n.pos=p.pos;n.releaseUntil=s.round+2;}
}
function coCellmates(s,p){
 return s.prisoners.filter(n=>n.jailCell&&n.status==='captive'&&n.level===p.level&&n.pos===p.pos&&n.hp>0);
}
function merchantCourier(n){return n.id==='forest-merchant'||n.id.startsWith('merchant-');}
function courierEligible(n){return !isMagical(n)&&!noble(n)&&!isGuardActor(n)&&!merchantCourier(n)&&!n.jailCell&&n.id!=='boss'&&n.status==='free'&&n.role!=='hostile';}
function companyEligible(n){return courierEligible(n)||(!isMagical(n)&&isGuardActor(n)&&!n.miniBoss&&n.id!=='boss');}
// Saved guard courier contracts retire without losing or transferring the owner's cargo.
export function retireProhibitedCouriers(s){
 let changed=false;
 for(const n of allNpc(s)){
  if(!n.courierFor||courierEligible(n))continue;
  if(n.cargo?.length){
   n.cargoOwner??=n.courierFor;n.courierRetired=true;n.retiredRoleCourier=true;
  }else n.courierRetired=false;
  n.courierFor=null;n.courierCredit=0;
  if(noble(n))n.role='noble';
  changed=true;
 }
 return changed;
}
function canPayCourier(p){return p.level===FOREST_LEVEL?currencyMushrooms(p)>=1:p.gold>=1;}
function payCourier(p,n){if(!canPayCourier(p))return false;if(p.level===FOREST_LEVEL){p.mushrooms.splice(p.mushrooms.findIndex(m=>m.known&&m.contents==='common'),1);n.mushroomWages=(n.mushroomWages||0)+1;}else{p.gold--;npcPay(n,1);}return true;}
function courierConsent(s,n,p){return trustOf(s,n.id,p.id)>=3&&reluctance(n)<30+6*trustOf(s,n.id,p.id)+reputationRecruitment(p,n);}
function recoverDepartureCargo(s,n,p){if(!n.cargo?.length||n.cargoOwner&&n.cargoOwner!==p.id)return;const together=sharingRoom(n,p),pos=together?p.pos:n.pos??n.a,room=s.boards[n.level]?.[pos];if(!room)return;for(const item of n.cargo){if(together&&receive(p,item))log(s,p.name+' recovered '+itemLabel(item)+' before the companion departed.');else{const {rewardOwners,stashOwner,groundStash,...publicItem}=item;room.stash.push({...publicItem,groundStash:true,stashOwner:p.id});log(s,itemLabel(item)+' was left on the ground in the companionÃ¢â‚¬â„¢s hex.');}}n.cargo=[];n.cargoOwner=null;}
function stopCourier(s,n,p,reason){if(n.departure?.reason==='protest'){if(n.cargo?.length){n.cargoOwner=p.id;n.protestCargo=true;}}else recoverDepartureCargo(s,n,p);n.courierFor=null;n.courierCredit=0;n.courierRetired=true;if(n.cargo?.length)n.cargoOwner=p.id;if(n.status==='free'&&n.role==='courier')n.role='wanderer';log(s,(n.name||'Courier')+' '+reason+(n.cargo?.length?' Any cargo still carried will be left here as ground loot.':''));}
function courierCandidates(s,p){
 return allNpc(s).filter(n=>courierEligible(n)&&n.hp>0&&sharingRoom(n,p)&&!n.departure&&!n.courierFor&&
  (pledgedTo(n,p.id)||n.status==='free'&&n.role!=='hostile'&&!n.allyTo&&!s.players.some(q=>q.id===n.loyalty))&&
  n.inventory?.bags.length&&(!n.cargoOwner||n.cargoOwner===p.id)&&!hiredTo(n,p.id));
}
function pledgedTo(n,id){return n.allyTo===id||n.loyalty===id||n.disposition==='allied'&&n.mercyTo===id;}
function relationshipNPCs(s,p){
 return [...s.monsters,...s.guards,...s.prisoners].filter(n=>!isMagical(n)&&n.id!=='boss'&&n.hp>0&&n.status!=='lost'&&n.level===p.level&&(n.pos===p.pos||n.a===p.pos||n.b===p.pos)&&(pledgedTo(n,p.id)||n.departure?.partner===p.id));
}
function endNpcRelationship(s,n,p){
 if(n.departure?.reason==='protest'){if(n.cargo?.length){n.cargoOwner=p.id;n.protestCargo=true;log(s,(n.name||'The companion')+' leaves in protest, carrying all entrusted cargo.');}}else recoverDepartureCargo(s,n,p);if(n.cargo?.length)n.cargoOwner=p.id;
 n.courierFor=null;
 n.loyalty=null;n.allyTo=null;n.mercyTo=null;n.betrayal=null;delete n.companyContract;
 if(n.status==='free'){n.role=emancipatedRole(s,n);delete n.releaseUntil;}
 else {n.disposition='deserted';if('loyal' in n)n.loyal=false;}
 n.departure=null;
 log(s,(n.name||'The companion')+' departed with their possessions.'+(n.role==='thief'?' They chose a life of thievery.':''));
}
function relationshipAction(s,p,a){
 const n=relationshipNPCs(s,p).find(n=>n.id===a.target);
 if(!n)throw new Error('No relationship interaction here.');
 if(a.kind==='npc-sever'){
  const wantsStay=trustOf(s,n.id,p.id)>=4&&reluctance(n)<25+6*trustOf(s,n.id,p.id);
  n.departure={partner:p.id,choice:wantsStay?'begs-stay':'wants-leave'};
  log(s,(n.name||'The companion')+(wantsStay?' asks to remain.':' chooses to leave.'));return;
 }
 if(a.kind==='npc-let-go'){endNpcRelationship(s,n,p);return;}
 if(a.kind==='npc-keep'){
  n.departure=null;n.betrayal=null;trustChange(s,n.id,p.id,1,'Allowed to remain');log(s,(n.name||'The companion')+' remains by mutual choice.');return;
 }
 if(a.kind==='npc-plead'){
  const willing=trustOf(s,n.id,p.id)>=3&&reluctance(n)<20+7*trustOf(s,n.id,p.id);
  if(willing){n.departure=null;n.betrayal=null;log(s,(n.name||'The companion')+' agreed to stay.');}
  else endNpcRelationship(s,n,p);
  return;
 }
 if(a.kind==='npc-fight'){
  distrust(s,n.id,p.id);exert(p);const before=n.hp,audience=battleAudience(s,p,canWatchDetails),roll=performStrike(s,p,n),protection=mitigateDamage(n,roll.damage);n.hp=Math.max(0,n.hp-protection.lost);recordBattleStrike(s,p,n,roll,before,n.hp,protection.lost,p,audience,protection);wearWeapon(s,p);
  n.allyTo=null;n.mercyTo=null;n.loyalty=null;n.betrayal=null;n.courierFor=null;delete n.companyContract;
  if(n.hp===0){
   if(isImmortal(n)){n.disposition='subdued';n.subduedBy=p.id;n.mercyConsidered=true;n.departure=null;if(!n.defeated){n.defeated=true;p.xp++;levelUp(s,p);}log(s,n.name+' is immortal: temporarily subdued, never killed.');return;}
   if(n.cargo?.length){s.boards[n.level][n.pos].stash.push(...n.cargo);n.cargo=[];n.cargoOwner=null;}
   n.disposition='killed';if(n.status)n.status='lost';n.departure=null;
   if(!n.defeated){n.defeated=true;p.xp++;levelUp(s,p);}
   log(s,p.name+' vanquished the former companion.');
  }else{
   n.departure={partner:p.id,choice:'fighting'};
   if(n.status==='free')n.role='hostile';else n.disposition='active';
   incomingBattle(s,n,p,true);log(s,(n.name||'The companion')+' resisted and struck back.');
  }
 }
}
function distrust(s,observer,attacker){trustChange(s,observer,attacker,-10,'Attacked');}
export function loyaltyStrength(s,npc,id){const pledged=npc.allyTo===id||npc.loyalty===id||npc.disposition==='allied'&&npc.mercyTo===id;return pledged?0.25+0.75*trustOf(s,npc.id,id)/10:0;}
function mutualTrust(s,a,b,delta,reason){trustChange(s,a,b,delta,reason);trustChange(s,b,a,delta,reason);}
function disclosedGear(p){
 return {gold:p.gold,weapon:p.weapon,spell:p.spell,armor:p.armor,food:p.food,flasks:p.flasks.length,keys:p.keys,bags:p.bags.length+Number(p.starterBag>0),tradeWeapons:p.spareWeapons.slice(),tradeSpells:p.spareSpells.slice()};
}
function disclose(s,p,a){
 if(a.kind==='player-disclose-request'){s.disclosureRequests.push({from:p.id,to:a.target});return;}
 const req=s.disclosureRequests.find(r=>r.from===a.target&&r.to===p.id);
 if(!req)throw new Error('No pending request.');
 s.disclosureRequests=s.disclosureRequests.filter(r=>r!==req);
 if(a.kind==='player-disclose-share'){
  s.disclosures=s.disclosures.filter(r=>!(r.from===p.id&&r.to===a.target));
  s.disclosures.push({from:p.id,to:a.target,round:s.round,gear:disclosedGear(p)});
  trustChange(s,a.target,p.id,1,'Shared gear');
 }else trustChange(s,a.target,p.id,-1,'Declined to reveal gear');
}
const PROPOSAL_ROUNDS=3;
function proposalPeople(s,x){
 const from=s.players.find(p=>p.id===x.from),to=s.players.find(p=>p.id===x.to);
 return s.phase==='playing'&&from&&to&&!from.jailTurns&&!to.jailTurns&&!from.arrestGuard&&!to.arrestGuard&&sameRoom(from,to)&&s.round-(x.round??s.round)<PROPOSAL_ROUNDS;
}
function allianceValid(s,x){return proposalPeople(s,x)&&!allied(s,x.from,x.to);}
export function clearProposalsFor(s,id){
 s.allianceOffers=s.allianceOffers.filter(x=>x.from!==id&&x.to!==id);
 s.tradeOffers=s.tradeOffers.filter(x=>x.from!==id&&x.to!==id);
}
function tradeValid(s,x){
 const from=s.players.find(p=>p.id===x.from),to=s.players.find(p=>p.id===x.to);
 if(!proposalPeople(s,x))return false;
 if(x.groundKey){const choice=groundTradeChoice(s,from,x.groundKey,to);return !!choice&&JSON.stringify(choice.item)===JSON.stringify(x.offered);}
 const current=peekDrop(from,x.give);
 return !!current&&JSON.stringify(current)===JSON.stringify(x.offered);
}
function pruneTrades(s){s.allianceOffers=s.allianceOffers.filter(x=>allianceValid(s,x));s.tradeOffers=s.tradeOffers.filter(x=>tradeValid(s,x));s.disclosureRequests=s.disclosureRequests.filter(x=>{const a=s.players.find(p=>p.id===x.from),b=s.players.find(p=>p.id===x.to);return a&&b&&!a.jailTurns&&!b.jailTurns&&sameRoom(a,b);});}
function tradeExchange(s,x,commit=false){
 if(!tradeValid(s,x))return false;
 const from=s.players.find(p=>p.id===x.from),to=s.players.find(p=>p.id===x.to);
 const a=structuredClone(from),b=structuredClone(to),offered=x.groundKey?x.offered:removeItem(a,x.give),requested=removeItem(b,x.want);
 if(!offered||!requested||!receive(a,fromGiver(requested,to.id))||!receive(b,fromGiver(offered,from.id)))return false;
 if(commit){
  if(x.groundKey)takeRoomLoot(s,from,x.groundKey);
  Object.assign(from,a);Object.assign(to,b);
  if(x.groundKey){noteAcquisition(s,to,offered);noteAcquisition(s,from,requested);}
 }
 return true;
}
function playerTrade(s,p,a){
 if(a.kind==='player-trade-ground-offer'){
  pruneTrades(s);const to=s.players.find(x=>x.id===a.give),loot=groundTradeChoice(s,p,a.target,to);
  if(!loot||!TRADE_KINDS.includes(a.want))throw Error('This ground item is no longer available for trade.');
  s.tradeOffers.push({from:p.id,to:to.id,give:loot.displayKind,want:a.want,offered:structuredClone(loot.item),groundKey:a.target,round:s.round});log(s,p.name+' offered a ground item for trade.');return;
 }
 if(a.kind==='player-trade-offer'){
  pruneTrades(s);
  const offered=peekDrop(p,a.give);
  s.tradeOffers.push({from:p.id,to:a.target,give:a.give,want:a.want,offered,round:s.round});
  log(s,p.name+' offered a trade.');return;
 }
 const x=s.tradeOffers.find(x=>x.to===p.id&&x.from===a.target&&tradeValid(s,x));
 if(a.kind==='player-trade-cancel'){s.tradeOffers=s.tradeOffers.filter(x=>!(x.from===p.id&&x.to===a.target));return;}
 if(!x)throw new Error('No active trade offer.');
 if(a.kind==='player-trade-accept'){
   if(!tradeExchange(s,x,true))throw new Error('Trade no longer possible.');
   mutualTrust(s,x.from,x.to,1,'Completed trade');log(s,p.name+' accepted a trade.');
 }else log(s,p.name+' declined a trade.');
 s.tradeOffers=s.tradeOffers.filter(o=>o!==x);pruneTrades(s);
}

// A held trade has already spent the initiator's AP. The recipient response cannot spend another AP.
export function heldTradeView(s,hold,id){
 if(!hold||s.dialogueTurn!==hold.from||s.ap!==0)return null;
 const x=s.tradeOffers.find(x=>x.from===hold.from&&x.to===hold.to&&tradeValid(s,x));
 if(!x)return null;
 if(id!==hold.from&&id!==hold.to)return {waiting:true};
 const sender=s.players.find(p=>p.id===hold.from),recipient=s.players.find(p=>p.id===hold.to);
 const base={id:hold.id,from:hold.from,to:hold.to,deadline:hold.deadline,giverName:sender.name,recipientName:recipient.name,give:x.give,want:x.want,offered:publicItem(x.offered),ground:!!x.groundKey,...(x.groundKey?{groundOfferLabel:itemLabel(x.offered)}:{}),recipient:id===hold.to};
 return id===hold.to?{...base,canAccept:tradeExchange(s,x),counterGive:x.groundKey?[]:TRADE_KINDS.filter(k=>!!peekDrop(recipient,k)),counterWant:x.groundKey?[]:[...TRADE_KINDS]}:base;
}
export function settleHeldTrade(s,hold,id,response,give,want){
 if(s.dialogueTurn!==hold.from||s.ap!==0||active(s).id!==hold.from)throw Error('Trade transaction is no longer pending.');
 if(id!==hold.to&&response!=='cancel')throw Error('Only the recipient may answer this trade.');
 const x=s.tradeOffers.find(x=>x.from===hold.from&&x.to===hold.to);
 if(!x)throw Error('Trade is no longer pending.');
 if(response==='accept'){
  if(!tradeExchange(s,x,true))throw Error('Trade is no longer possible; decline or propose different terms.');
  mutualTrust(s,x.from,x.to,1,'Completed trade');log(s,'Trade accepted and completed.');
 }else if(response==='counter'){
  if(x.groundKey)throw Error('Ground offers may be accepted or denied.');
  const recipient=s.players.find(p=>p.id===hold.to),offered=peekDrop(recipient,give);
  if(!tradeValid(s,x)||!TRADE_KINDS.includes(give)||!TRADE_KINDS.includes(want)||give==='relic'&&want==='relic'||!offered)throw Error('Invalid counteroffer.');
  s.tradeOffers.push({from:hold.to,to:hold.from,give,want,offered,round:s.round,counter:true});log(s,'A counteroffer was proposed.');
 }else if(response==='reject'||response==='cancel')log(s,response==='reject'?'Trade declined.':'Trade closed without exchanging goods.');
 else throw Error('Invalid trade response.');
 s.tradeOffers=s.tradeOffers.filter(o=>o!==x);pruneTrades(s);
}
export function allianceMembers(s,id){
  const members=new Set([id]);
  let changed=true;
  while(changed){
    changed=false;
    for(const pair of s.alliances)if(pair.some(x=>members.has(x)))for(const x of pair)if(!members.has(x)){members.add(x);changed=true;}
  }
  return s.players.filter(p=>members.has(p.id));
}
export function allied(s,a,b){return a!==b&&allianceMembers(s,a).some(p=>p.id===b);}
export function allianceAction(s,id,{kind,target}){
  const p=s.players.find(x=>x.id===id),other=s.players.find(x=>x.id===target);
  if(s.phase!=='playing'||!p||!other||id===target)throw new Error('Invalid alliance action.');
  if(kind==='leave'){
    const former=allianceMembers(s,id).filter(x=>x.id!==id);
    for(const member of former){s.allianceDepartures.push({left:id,affected:member.id,round:s.round});trustChange(s,member.id,id,-2,'Left alliance');}
    s.alliances=s.alliances.filter(pair=>!pair.includes(id));
    p.followPath=[];for(const q of s.players)if(q.id!==id&&q.followPath)q.followPath=q.followPath.filter(step=>step.leader!==id);
    s.allianceOffers=s.allianceOffers.filter(x=>!(x.from===id&&x.to===target||x.from===target&&x.to===id));
    log(s,p.name+' left the alliance.');return;
  }
  const incoming=s.allianceOffers.find(x=>x.from===target&&x.to===id&&allianceValid(s,x));
  if(kind==='decline'&&incoming){s.allianceOffers=s.allianceOffers.filter(x=>x!==incoming);return;}
  if(!sameRoom(p,other)||allied(s,id,target))throw new Error('You must meet in the same chamber to form an alliance.');
  if(kind==='offer'){
    pruneTrades(s);
    if(!proposalPeople(s,{from:id,to:target,round:s.round}))throw new Error('This person cannot consider an alliance here.');
    if(!s.allianceOffers.some(x=>x.from===id&&x.to===target))s.allianceOffers.push({from:id,to:target,round:s.round});
    return;
  }
  if(kind==='accept'&&incoming){
    s.alliances.push([id,target]);mutualTrust(s,id,target,1,'Joined alliance');
    s.allianceOffers=s.allianceOffers.filter(x=>!(x.from===id&&x.to===target||x.from===target&&x.to===id));
    log(s,p.name+' and '+other.name+' formed an alliance.');return;
  }
  throw new Error('No matching alliance offer.');
}
export function explored(p,level,pos){return p.explored[level]?.includes(pos)??false;}
/** Shared visibility is computed, never copied into a player's private exploration record. */
export function setMapSharing(s,id,share){
 const p=s.players.find(player=>player.id===id);
 if(!p||p.bot||typeof share!=='boolean'||s.phase!=='playing')throw Error('Invalid map-sharing choice.');
 p.mapSharing=share;
}
function sharesMapWith(p,member){return p.id===member.id||p.mapSharing!==false&&member.mapSharing!==false&&sameRoom(p,member);}
export function knownTo(s,p,level,pos){
 return allianceMembers(s,p.id).some(member=>sharesMapWith(p,member)&&explored(member,level,pos));
}
// The isolated turn scene may include common details only for the actor, allies or present viewers.
function canWatchDetails(s,viewer,actor){
 if(!viewer||!actor)return false;
 if(!maySeeHomeLocation(s,viewer,actor))return false;
 if(viewer.id===actor.id||allied(s,viewer.id,actor.id))return true;
 const quest=questMembership(s,actor.id);
 if(quest&&quest===questMembership(s,viewer.id))return true;
 return !isRemoteQuest(s,actor)&&!isRemoteQuest(s,viewer)&&sameRoom(viewer,actor);
}
export function sharedMap(s,p){
  const members=allianceMembers(s,p.id).filter(member=>sharesMapWith(p,member));
  return Array.from({length:s.boards.length},(_,level)=>isHomeTerritory(s,level)?[...(p.explored[level]||[])]:[...new Set(members.flatMap(member=>member.explored[level]||[]))]);
}

export function discover(s,p){
  for(const monster of s.monsters)if(monster.hp>0&&monster.level===p.level&&monster.pos===p.pos&&(!p.fairyVeil||!hostileGuard(monster))){
    monster.awake=true;
    if(hostileGuard(monster)&&isWanderer(monster)&&(monster.aggression??0)>=.64&&!monster.courierFor){
      const pursuit=monster.engagedAdventurers??=[];if(!pursuit.includes(p.id))pursuit.push(p.id);
    }
  }
  if(explored(p,p.level,p.pos))return;
  p.explored[p.level].push(p.pos);
  const t=tile(s,p),foes=s.monsters.filter(m=>m.hp>0&&m.level===p.level&&m.pos===p.pos);
  const contents=[...foes.map(m=>m.name), ...(t.gold?['treasure']:[]), ...(t.flask?['an unidentified flask']:[]), ...(t.weapon?['a weapon upgrade']:[]), ...(t.spell?['a magic upgrade']:[]), ...(t.armor?['armor']:[]), ...(t.food?['food']:[]), ...(t.key?['a jail key']:[]), ...(t.bags.length?['a loot bag']:[]), ...(t.stash.length?['dropped supplies']:[]), ...(t.prisoner?['a prisoner']:[]), ...(p.pos===STAIRS?['stairs']:[]), ...(p.level===LEVELS-1&&p.pos===EXIT?['the vault portal']:[])];
  log(s,p.name+' discovered '+(contents.length?contents.join(', '):'an empty chamber')+'.');
}

// The whole socket room hears a public action summary, never the contents of a private offer or unrevealed hex.
export function publicMove(s,id,a){
 const p=s.players.find(x=>x.id===id),name=p?.name||'An adventurer';
 const other=s.players.find(x=>x.id===(a.kind==='player-trade-ground-offer'?a.give:a.target));
 const to=other?' '+other.name:' an ANPC';
 const verb={'sneak-guard':p.lastSneak?.success?'slipped past a guard unnoticed':'attempted to sneak past a guard and was noticed','feed-crocodile':'offered food to a crocodile','feed-prisoner':'gave food to a captive','embark-river':'paid the mushroom toll and boarded the river boat','talk-queen':'accepted the Fairy QueenÃ¢â‚¬â„¢s quest',
  'side-totem-turn':'rotated a totem ring','side-totem-swap':'swapped two totem rings','side-mosaic-turn':'rotated a geometric hex','side-memory-reveal':'revealed a memory hex','fish-cast':'cast a fishing line','fish-reel':'reeled in a fish','fish-keep':'kept a catch','fish-release':'released a fish','fish-withdraw':'lifted the fishing line','fish-buy-rod':'bought a fishing rod','fish-buy-bait':'bought fishing bait','fish-buy-tackle':'bought a tackle bag','fish-borrow-rod':'borrowed a lakeside rod','fish-forage-bait':'foraged for fishing bait','fish-wait':'rested the fishing water','eat-stored-fish':'ate a stored fish','side-eye-turn':'rotated an Eye of Horus fragment','side-pyramid-place':'placed a pyramid stone','side-pyramid-clear':'removed a pyramid stone','side-claim':'claimed a challenge treasure',move:'entered a chamber',rotate:'rotated a chamber',stairs:'entered a portal',ascend:'returned to a previous level',
  attack:'attacked an enemy','subdue-enemy':'attempted to subdue an enemy','guard-attack':'fought a guard','guard-withdraw':'walked away from a guard','guard-bribe':'attempted to bribe a guard','guard-offer':'offered a guard a bribe',
  'submit-jail':'submitted to arrest','spare-guard':'spared a guard','finish-guard':'finished a fight','spare':'spared a defeated enemy','finish':'finished a fight',
  'use-room-item':'used a room item','swap-room-item':'swapped a carried and room item','give-room-item':'gave an item to an ally','cargo-room-item':'paid a courier to carry an item','grab-item':'grabbed a selected item',collect:'collected room loot','collect-bag':'picked up a bag','eat-here':'ate food','drink-here':'drank a flask',
  eat:'ate food',drink:'drank a flask','equip-spare-shield':'equipped a spare shield','equip-spare-weapon':'equipped a spare weapon',
  'ask-magic-reward':'asked a magical creature to consider a deed','magic-gift':'offered a magical creature a goodie','offer-flask':'offered an unidentified flask','pacify-monster':'offered peace to a defender','guide-passage':'asked a guide to open a passage','buy-information':'asked to buy a private direction','mercy-clue':'asked a spared ally for a free clue','mercy-release':'released a spared ally','request-loyalty':'asked a subdued defender for loyalty','request-guard-loyalty':'asked a subdued guard for loyalty','free-prisoner':'freed a prisoner','talk-merchant':'spoke with a merchant','talk-prisoner':'spoke with a prisoner',
  'talk-guard':'spoke with a guard','npc-sever':'asked to end a companionship','npc-plead':'asked a companion to stay','npc-keep':'accepted a companion staying',
  'npc-let-go':'let a companion depart','npc-fight':'fought a former companion','hire-courier':'offered paid courier work','hire-guide':'paid for guidance',
  'release-cellmate':'let a freed cellmate go','jail-break':'used a jail key',end:'ended their turn'
 }[a.kind];
 if(verb)return name+' '+verb+'.';
 if(a.kind.includes('trade')||a.kind==='buy-spell')return name+' '+(a.kind.endsWith('accept')?'accepted a trade with':a.kind.endsWith('decline')?'declined a trade with':'conducted a trade interaction with')+to+'.';
 if(a.kind.startsWith('alliance-'))return name+' made an alliance decision'+(other?' involving '+other.name:'')+'.';
 if(a.kind.startsWith('cargo-'))return name+' interacted with a courier.';
 if(a.kind.startsWith('drop-'))return name+' put down an item.';
 if(a.kind.startsWith('give-')||a.kind==='heal')return name+' helped'+to+'.';
 if(a.kind.startsWith('player-disclose-'))return name+' made an inventory disclosure decision.';
 return name+' interacted with'+to+'.';
}

export function viewFor(s,id){
  const p=s.players.find(x=>x.id===id);
  const result=structuredClone(s);delete result.visualCues;result.log=s.log.filter((_,i)=>s.logOwners?.[i]===id);delete result.logOwners;delete result.privateLogActor;delete result.consultationResponses;
  if(result.aiTrace){const {actor,engine,evaluations,capacity,pruned}=result.aiTrace;result.aiTrace={actor,engine,evaluations,capacity,pruned};}delete result.lastTurnWatch;delete result.turnWatchSerial;result.turnWatch=publicTurnWatch(s,p,canWatchDetails);result.levelNames=s.forest?[...LEVEL_NAMES,"Enchanted Forest"]:LEVEL_NAMES;result.forest=s.forest?{level:FOREST_LEVEL,quest:!!p.forestQuest,...publicTrial(s,p),sigilGate:publicSigilGate(s,p,neighbors)}:null;result.castleStart=CASTLE_START;result.dragonLevel=DRAGON_LEVEL;
  if(s.homeTerritoryLevel!==undefined){result.levelNames.push('Home Territory');if(inHomeTerritory(s,p))result.levelNames[FOREST_LEVEL]='Home Territory';}
  const startLevel=s.forest?FOREST_LEVEL:0;const opening=p.level===startLevel&&p.pos===p.spawn&&p.explored[startLevel].length===1?(passableNeighbors(s,startLevel,p.spawn)[0]??neighbors(s,startLevel,p.spawn)[0]):null;
  result.openingHex=s.opening&&p.level===FOREST_LEVEL&&p.pos===s.opening.start?s.opening.merchant:Number.isInteger(opening)?opening:null;
  result.opening=s.opening?{layout:s.opening.layout||'chain',rotatingHub:!!s.opening.rotatingHub,stage:p.wildsUnlocked?'explore':p.openingDone?(equippedForWilds(p)?'equipped':p.forageBagFound?'cache':'forage'):p.pos===s.opening.start?'start':'merchant',canSkip:!p.openingDone&&p.level===FOREST_LEVEL&&p.pos===s.opening.start}:null;
  if(atPrivateHome(s,p)){result.opening.stage='home';result.opening.canSkip=false;result.openingHex=null;result.opening.recovering=!!p.homeRecovery;}
  if(s.opening&&s.homeTerritoryLevel&&p.level===FOREST_LEVEL&&s.opening.safe.includes(p.pos)&&p.openingDone&&!p.wildsUnlocked&&(p.gold>0||currencyMushrooms(p)>0))result.opening.stage='portal-ready';
  if(result.opening)result.opening.recoveryNotice=homeRecoveryNotice(s,p);
  const map=sharedMap(s,p),visited=(level,pos)=>map[level]?.includes(pos)??false,activePlayer=s.players[s.turn],activeId=activePlayer?.id;
  result.rotationSafetyBlocked=!atPrivateHome(s,p)&&rotationStrandsPlayer(s,p.level,p.pos);
  result.nextPassage=nextPassageCredential(s,p);result.magicGlimpse=visibleGlimpse(p);result.ankhWarnings=ankhWarnings(s,p,adjacentDanger);result.players.forEach(other=>delete other.magicGlimpse);
  const sight=(level,pos)=>p.seerStone&&level===p.level&&p.vision?.level===level&&p.vision.pos===pos;
  const clueOnly=(level,pos)=>!visited(level,pos)&&(sight(level,pos)||(p.revealedClues||[]).some(x=>x.source==='eye'&&x.level===level&&x.pos===pos));
  const known=(level,pos)=>visited(level,pos)||clueOnly(level,pos);
  // A temporary active-position marker must not expose the live contents of an unrelated player's hex.
  const privateActiveHex=(level,pos)=>!isRemoteQuest(s,activePlayer)&&activePlayer?.level===level&&activePlayer.pos===pos&&!canWatchDetails(s,p,activePlayer);
  const knownScene=(level,pos)=>known(level,pos)&&!privateActiveHex(level,pos);
  const goal=p.paidDirection;
  const onward=goal&&goal.level===p.level&&goal.from===p.pos&&goal.pos!==p.pos?goal.pos:null;
  result.paidDirection=onward==null?null:{level:p.level,from:p.pos,to:onward,...(goal.source?{source:goal.source}:{}),...(!passableNeighbors(s,p.level,p.pos).includes(onward)?{blocked:true}:{})};
  if(p.level===CASTLE_START+1&&courtNeedsMask(p,s)){
    const seller=s.merchants.find(n=>n.maskSeller);
    result.ballHint=p.pos===STAIRS?'Find the mask seller one room '+heading(STAIRS,seller.pos).name+' of the stairs.':p.pos===seller.pos?'Mask seller Ã‚Â· 2 relics':'Masquerade Ã‚Â· No entry without a mask.';
  }
  result.seerCell=p.level===DRAGON_LEVEL&&coCellmates(s,p).some(n=>n.seer);
  delete result.questMembers;delete result.activities;result.activity=publicActivity(s,p);delete result.fishing;result.riverFishing=publicFishing(s,p,{canReceive});delete result.sideChallenges;result.sideChallenge=publicSide(currentSide(s,p),mayClaimSide(s,p,currentSide(s,p)));
  if(result.activity)result.activity.party=publicQuestParty(s,p,questKey('activity',result.activity));
  if(result.riverFishing?.atRiver)result.riverFishing.party=publicQuestParty(s,p,'fish:'+result.riverFishing.site);
  if(result.sideChallenge)result.sideChallenge.party=publicQuestParty(s,p,questKey('puzzle',result.sideChallenge));
  if(isRemoteQuest(s,p)){const type=questByKey(s,questMembership(s,p.id)).type;result.remoteQuest=type;
   if(result.activity)result.activity.id='remote-activity';
   if(result.riverFishing)result.riverFishing.site='remote-fish';
   if(result.sideChallenge)result.sideChallenge.id='remote-puzzle';
  }
  if(p.level===CASTLE_START+1&&p.pos===EXIT&&p.mask)result.court=publicCourt(s,p);delete result.guests;delete result.diceState;delete result.lock;delete result.seed;delete result.awards;delete result.sounds;result.players.forEach(player=>delete player.acquiredKinds);
  const trial=availableTrial(s,p);
  result.equipmentTrial=trial?{title:trial.title,clue:trial.clue,pattern:trial.pattern,choices:trial.choices,
   solved:trial.solved,reward:{kind:trial.reward.kind,rank:trial.reward.rank},canCarry:canReceive(p,trial.reward),blocked:receiveBlock(p,trial.reward),requiredStrength:trial.reward.kind==='weapon'?weaponStrength(trial.reward.rank):null}:null;
  result.bossAlive=bossAlive(s);
  result.unlockedLevel=unlockedLevel(s);
  result.enemiesRemaining=s.monsters.filter(m=>!progressDefeated(m)&&m.id!=='boss'&&m.level===p.level).length;
  result.kingProtected=!royalGuardsCleared(s,id);result.royalSupport=royalSupport(s,id);
  const dragon=s.monsters.find(m=>m.appearance==='dragon');result.dragonHits=dragon.lanceHits;result.dragonStatus=knownScene(dragon.level,dragon.pos)||dragon.defeated?{hp:dragon.hp,maxHp:dragon.maxHp,hits:dragon.lanceHits,fireBreath:dragon.fireBreath??DRAGON_BREATH_MAX,defeated:!!dragon.defeated}:null;
  result.company=followers(s,p).map(n=>n.name||'Royal guard');
 result.companyDetails=followers(s,p).map(n=>({name:n.name||'Royal guard',kind:companyKind(n,p.id),stance:willFight(n,s.monsters.find(m=>m.level===p.level&&m.pos===p.pos&&hostileGuard(m)))?'ready to defend':'watching',...(companyKind(n,p.id)==='barter'?{remaining:n.companyContract.remaining}:{})}));
  // A remote side quest shows its isolated activity, not the host's world location.
  const watchWorldLocation=!result.remoteQuest&&!isRemoteQuest(s,activePlayer);
  const validLocation=other=>Number.isInteger(other.level)&&Number.isInteger(other.pos)&&s.boards[other.level]?.[other.pos]?.id===other.pos&&!s.boards[other.level][other.pos].void;
  const mayLocate=other=>maySeeHomeLocation(s,p,other)&&validLocation(other)&&((watchWorldLocation&&other.id===activeId)||(allied(s,p.id,other.id)&&sharesMapWith(p,other)));
  const colocated=other=>validLocation(other)&&sameRoom(p,other);
  const homeExit=privateHomeExitPreview(s,p);
  result.boards=s.boards.map((board,level)=>board.map(t=>{
    if(level===p.level&&t.id===homeExit)return {id:t.id,homeExit:true,mask:0,rotation:0,discovered:false,frontier:true};
    if(isHomeTerritory(s,level)&&(!atPrivateHome(s,p)||t.homeOwner!==p.id))return {id:t.id,void:true,mask:0,rotation:0,gold:0,discovered:false,frontier:false};
    const visible=known(level,t.id);
    if(watchWorldLocation&&activePlayer?.level===level&&activePlayer.pos===t.id&&(!visible||privateActiveHex(level,t.id)))return {id:t.id,mask:0,rotation:0,discovered:true,frontier:false,activeFocus:true,shared:true,gold:0,weapon:0,spell:0,armor:0,food:false,flask:false,key:false,prisoner:null,bags:[],stash:[],trap:null,portal:false};
    if(clueOnly(level,t.id))return {id:t.id,mask:t.mask,rotation:t.rotation,discovered:true,clueOnly:true,frontier:false,
      gold:t.gold,...projectChestGear(t,p),food:!!t.food,flask:!!t.flask,key:!!t.key,
      portal:false,bags:(t.bags||[]).map(b=>({capacity:b.capacity})),stash:(t.stash||[]).filter(item=>eligibleReward(p,item)).map(publicItem),
      waterFeature:t.waterFeature,habitatTheme:t.habitatTheme,ambientLight:roomLight(s,level,t.id),chestCount:chestCount(s,p,t,level),
      trap:sight(level,t.id)?t.trap:undefined,grandChamber:t.grandChamber,shared:false};
    if(t.void)return {id:t.id,void:true,mask:0,rotation:0,gold:0,discovered:false,frontier:false};
    const tutorialHidden=s.opening?.layout==='hub'&&level===FOREST_LEVEL&&!p.openingDone&&s.opening.safe.includes(t.id)&&![s.opening.start,s.opening.merchant].includes(t.id);
    const frontier=!visible&&!tutorialHidden&&((s.opening?.rotatingHub&&level===FOREST_LEVEL&&p.pos===s.opening.merchant&&p.openingDone&&s.opening.safe.includes(t.id))||(s.opening?.layout==='hub'&&level===FOREST_LEVEL&&p.wildsUnlocked&&p.pos===s.opening.merchant&&t.id===s.opening.wilds)||(level===startLevel&&t.id===opening)||map[level].some(pos=>(t.sigilSeal?neighbors(s,level,pos):passableNeighbors(s,level,pos)).includes(t.id)));
    const hubMerchant=s.opening?.layout==='hub'&&level===FOREST_LEVEL&&t.id===s.opening.merchant;const exitDir=hubMerchant?DIRECTIONS.find(d=>edge(t.id,d)===s.opening.wilds):null;const hubVisual=hubMerchant&&s.opening.rotatingHub?{openingExit:p.wildsUnlocked?s.opening.wilds:null}:hubMerchant?{mask:!p.openingDone?DIRECTIONS.find(d=>edge(t.id,d)===s.opening.start).bit:p.wildsUnlocked?t.mask|exitDir.bit:t.mask,forestEdges:t.forestEdges.map((v,i)=>!p.openingDone&&edge(t.id,DIRECTIONS[i])!==s.opening.start?'trees':p.wildsUnlocked&&DIRECTIONS[i]===exitDir?'trail':v),openingExit:p.wildsUnlocked?s.opening.wilds:null}:{};
    return visible?{...t,...hubVisual,starterBagAvailable:!!(s.opening&&level===FOREST_LEVEL&&t.id===s.opening.forage&&p.level===level&&p.pos===t.id&&!p.forageBagFound),hiddenGold:undefined,...projectChestGear(t,p),sealActive:!!sealedObstacle(s,level,t.id),sealWardenName:sealedObstacle(s,level,t.id)?.name,alliedChests:t.alliedChests?.filter(c=>c.owner===id).map(c=>({owner:c.owner,unopened:!!c.items.length})),chestCount:chestCount(s,p,t,level),questChest:!!t.runeGate,ambientLight:roomLight(s,level,t.id),lootLocked:(lootItems(t,p).length>0||chestCount(s,p,t,level)>0)&&lootGuarded(s,level,t.id),trap:t.trap?.sprung?{kind:t.trap.kind,spent:true}:null,openingPortal:!!(s.opening&&level===FOREST_LEVEL&&p.wildsUnlocked&&[s.opening.merchant,s.opening.wilds].includes(t.id)),portal:level===FOREST_LEVEL?!!p.ankh&&t.forestGate||!!(s.opening&&p.wildsUnlocked&&[s.opening.merchant,s.opening.wilds].includes(t.id)):level<LEVELS-1&&portalPosition(s,level)===t.id,shared:!explored(p,level,t.id),flask:!!t.flask,bags:t.bags.map(b=>({capacity:b.capacity,...(b.revealed?{revealed:true,contents:b.contents.filter(item=>eligibleReward(p,item)).map(publicItem)}:{})})),stash:t.stash.filter(item=>eligibleReward(p,item)).map(publicItem),discovered:true,frontier:false}:{id:t.id,mask:0,rotation:0,gold:0,flask:false,weapon:0,spell:0,armor:0,food:false,key:false,prisoner:null,bags:[],stash:[],trap:null,discovered:false,portal:false,shared:false,frontier,...(frontier&&t.sigilSeal?{sigilSeal:{...t.sigilSeal}}:{})};
  }));
  result.monsters=result.monsters.filter(m=>knownScene(m.level,m.pos)).map(({companyContract,companyGifts,companyReactions,companyConsultations,protestCargo,rewardParticipants,defectBias,inventory,mercyLoyal,mercyConsidered,mercyTo,departure,betrayal,cargo,cargoOwner,courierFor,cunning,intelligence,social,mischief,lastMagicRound,consideredDeeds,theftVictims,engagedAdventurers,victoryShown,habitat,...visible})=>({...visible,travelingCourier:!!courierFor}));
  result.merchants=result.merchants.filter(m=>knownScene(m.level,m.pos)).map(({inventory,marketGreed,...visible})=>({...visible,tradeOffer:sameRoom(visible,p)&&!occupied(s,p.level,p.pos)&&!p.tradedMerchants.includes(visible.id)&&trustOf(s,visible.id,p.id)>2&&inventory?.bags.some(b=>b.contents.some(i=>i.kind==='spell'))?{kind:'spell',rank:visible.rank,relics:visible.level===FOREST_LEVEL?0:merchantPrice(visible),mushrooms:visible.level===FOREST_LEVEL?merchantPrice(visible):0,barter:'weapon'}:null}));
  result.guards=result.guards.filter(g=>!g.fled).filter(g=>g.id===p.arrestGuard||((!privateActiveHex(g.level,g.a)&&!privateActiveHex(g.level,g.b))&&(knownScene(g.level,g.a)||knownScene(g.level,g.b))&&(g.a===g.b||g.level>=CASTLE_START||neighbors(s,g.level,g.a).includes(g.b)))).map(({companyContract,companyGifts,companyReactions,rewardParticipants,loyal,merciful,loyalty,defectBias,inventory,mercyTo,departure,betrayal,cargo,cargoOwner,courierFor,...visible})=>({...visible,travelingCourier:!!courierFor,loyalty:visible.disposition==='allied'?'adventurers':visible.disposition==='deserted'?'self':visible.refused?'crown':'unknown'}));
  result.ownedCargo=allNpc(s).filter(n=>n.disposition!=='killed'&&n.status!=='lost'&&(hiredTo(n,id)||n.cargoOwner===id)).map(n=>({id:n.id,cargoCount:(n.cargo||[]).length,cargoBag:courierSlots(n),travelCredit:n.courierCredit||0,active:hiredTo(n,id),name:n.name||n.role||'Courier',level:n.level,pos:n.pos??n.a,cargoItems:(n.cargo||[]).map(({contents,source,...item})=>item)}));
  result.prisoners=result.prisoners.filter(n=>n.status!=='lost'&&(!n.jailCell||p.jailTurns>0&&sameRoom(n,p))&&knownScene(n.level,n.pos)).map(({companyContract,companyGifts,companyReactions,companyConsultations,protestCargo,temperament,preferredRole,cargo,inventory,supplies,departure,betrayal,cargoOwner,courierFor,...visible})=>({...visible,travelingCourier:!!courierFor,cargoCount:cargo.length,cargoWeight:cargoWeight({cargo}),cargoItems:visible.loyalty===id?cargo.map(({contents,source,...item})=>item):undefined,tradeOffer:visible.role==='courier'&&visible.status==='free'&&visible.loyalty===id&&trustOf(s,visible.id,p.id)>2&&sameRoom(visible,p)&&!occupied(s,p.level,p.pos)&&supplies>0?{kind:'food',relics:1}:null}));
  result.companions=[...s.monsters,...s.prisoners,...s.guards].filter(n=>n.hp>0&&pledgedTo(n,id)&&sharingRoom(n,p)).map(n=>({id:n.id,name:n.name||'Companion',role:n.role==='guide'?'Guide':hiredTo(n,id)?'Courier':'Companion'}));
  const roomLoot=tile(s,p);
  result.lootChoices=roomLoot?lootChoices(s,p,roomLoot).map(({key,item,displayKind,count,blocked})=>
    ({key,kind:displayKind,label:itemLabel(item),quantity:count,blocked})): [];
  result.alliedIds=allianceMembers(s,id).filter(x=>x.id!==id).map(x=>x.id);
  result.alliances=result.alliances.filter(pair=>pair.includes(id));
  result.allianceOffers=result.allianceOffers.filter(x=>(x.from===id||x.to===id)&&allianceValid(s,x));
  result.allianceDepartures=s.allianceDepartures.filter(x=>x.left===id||x.affected===id);
  result.trust=s.trust.filter(x=>x.observer===id).map(({points,...record})=>record);
  result.disclosureRequests=[];
  result.disclosures=[];
  result.tradeOffers=s.tradeOffers.filter(x=>(x.from===id||x.to===id)&&tradeValid(s,x)).map(({offered,requested,...x})=>({...x,offered:publicItem(offered)}));
  result.merchantMarket=marketView(s,p,marketDeps(s));result.players.forEach(other=>delete other.marketQuote);
  result.players=result.players.map(other=>{const {acquiredKinds,explored:knowledge,flasks,mushrooms,foodQuality,hints,paidPrisoners,paidDirections,paidDirection:rawDirection,paidClueKeys:rawClueKeys,revealedClues:rawClues,tradedMerchants,jailOrigin,followPath,npcOffer,...rest}=other;rest.flasks=flasks.length;rest.mushrooms=mushrooms?.length||0;rest.currencyMushrooms=currencyMushrooms(other);rest.fineFood=(foodQuality||[]).filter(x=>x==='fine').length;rest.load=inventoryStats(other);return other.id===id?{...rest,belongings:belongingsView(other),identifiedSupplies:[...flasks.filter(x=>x?.known===true).map(x=>x.contents),...(mushrooms||[]).filter(x=>x?.known===true).map(x=>x.contents)],explored:knowledge,hints:visibleNotes(p),paidPrisoners,paidDirections,tradedMerchants,jailOrigin,followPath:followPath||[],npcOffer:npcOffer&&validNpcOffer(s,other,npcOffer)?{target:npcOffer.target,give:npcOffer.give,item:{...publicItem(npcOffer.item),...(npcOffer.item.known===true?{contents:npcOffer.item.contents}:{})}}:null} :{id:rest.id,name:rest.name,role:rest.role,race:rest.race,sex:rest.sex,appearance:rest.appearance,bot:rest.bot,color:rest.color,...(known(other.level,other.pos)?{armor:rest.armor,helmet:rest.helmet,mask:rest.mask,weapon:rest.weapon,shield:rest.shield,shieldIntegrity:rest.shieldIntegrity,spell:rest.spell,questWeapon:selectedQuestWeapon(other),fireMailEquipped:!!fireMailReady(other)}:{}),riverVoyage:known(other.level,other.pos)&&!!rest.riverVoyage,dance:known(other.level,other.pos)?rest.dance:undefined,coLocated:colocated(other),level:mayLocate(other)?rest.level:null,pos:mayLocate(other)?rest.pos:null,hp:rest.hp,maxHp:rest.maxHp,rank:rest.rank,xp:rest.xp,strength:rest.strength,maxStrength:rest.maxStrength,energy:rest.energy,jailTurns:rest.jailTurns,custody:rest.custody};});
  result.visualCues=(s.visualCues??[]).filter(e=>e.actor===id||!e.private&&p.level===e.level&&p.pos===e.pos&&knownScene(e.level,e.pos));
  const visibleActors=new Set([...result.players.filter(n=>Number.isInteger(n.pos)||n.coLocated),...result.monsters,...result.guards,...result.merchants,...result.prisoners].map(n=>n.id));
  result.interactionEvents=(s.interactionEvents||[]).filter(e=>visibleActors.has(e.from)&&visibleActors.has(e.to));
  delete result.battleEvents;result.battleReport=publicBattleReport(s,p,canWatchDetails);
  result.dragonPuzzle=dragonGateVisible(s,p)?{level:s.dragonPuzzle.level,pos:s.dragonPuzzle.pos,dials:s.dragonPuzzle.dials.slice(),clues:s.dragonPuzzle.target.map(i=>RUNE_CLUES[i]),solved:s.dragonPuzzle.solved,questSigilHolder:s.dragonPuzzle.questSigilHolder===id?id:null,remaining:s.dragonPuzzle.solved?cacheRemaining(s,p):[]}:null;
  return result;
}
export function pathDistance(s,from,to,max=60,respectGuards=false){
  if(from.level===to.level&&from.pos===to.pos)return 0;
  const queue=[{level:from.level,pos:from.pos,d:0}],seen=new Set([from.level+':'+from.pos]);
  for(let i=0;i<queue.length;i++){
    const cur=queue[i];if(cur.d>=max)continue;
    const next=(respectGuards?passableNeighbors(s,cur.level,cur.pos):neighbors(s,cur.level,cur.pos)).map(pos=>({level:cur.level,pos}));
    // The unrestricted planning graph includes the tutorial's reachable trail rotations
    // and its paid portal. Physical movement, guarding and combat keep their stricter graph.
    if(!respectGuards&&s.opening&&cur.level===FOREST_LEVEL){
      const o=s.opening;
      if(cur.pos===o.merchant)next.push(...(o.rotatingHub?o.safe.filter(pos=>pos!==o.merchant).map(pos=>({level:cur.level,pos})):[{level:cur.level,pos:o.start}]),{level:cur.level,pos:o.wilds});
      if(cur.pos===o.start||cur.pos===o.wilds||o.rotatingHub&&o.safe.includes(cur.pos)&&cur.pos!==o.merchant)next.push({level:cur.level,pos:o.merchant});
    }
    if(cur.pos===STAIRS&&cur.level>0){const previous=portalPosition(s,cur.level-1);if(previous!==null)next.push({level:cur.level-1,pos:previous});}
    if(cur.level<LEVELS-1&&portalPosition(s,cur.level)===cur.pos)next.push({level:cur.level+1,pos:STAIRS});
    for(const n of next){
      const k=n.level+':'+n.pos;if(seen.has(k))continue;
      if(n.level===to.level&&n.pos===to.pos)return cur.d+1;
      seen.add(k);queue.push({...n,d:cur.d+1});
    }
  }
  return Infinity;
}
function reachable(s,a,b,range){return a.level===b.level&&pathDistance(s,a,b,range,true)<=range;}
function groundManaIndex(s,p){return s.boards[p.level]?.[p.pos]?.stash?.findIndex(item=>item.kind==='mana-crystal'&&item.groundStash===true&&eligibleReward(p,item))??-1;}
function adjacentDanger(s,p,to){const t=s.boards[p.level]?.[to];return !!(t?.trap&&!t.trap.sprung||s.monsters.some(m=>m.level===p.level&&m.pos===to&&hostileGuard(m))||s.guards.some(g=>g.level===p.level&&hostileGuard(g)&&[g.a,g.b].includes(to)));}
function occupied(s,level,pos){return s.monsters.some(m=>hostileGuard(m)&&m.level===level&&m.pos===pos);}
export function magicUser(p){return p.role==='mage'||p.role==='healer';}
// A quest weapon is an independent selected item; the ordinary weapon on
// the player's belt is not swung and cannot wear during that physical strike.
function wearWeapon(s,p){if(p.questWeapon==='blade'&&p.blade||p.questWeapon==='lance'&&p.lance)return;if(!magicUser(p)&&p.weapon){p.weaponIntegrity=Math.max(0,weaponCondition(p)-1);if(!p.weaponIntegrity){log(s,p.name+' lost a broken weapon. Equip a spare or obtain a replacement.');p.weapon=0;}}}
function playerDamage(p){return Math.max(1,(p.mushroomBuff?.kind==='power'?2:0)+CLASSES[p.role].damage+p.rank-1+combatGear(p)+Math.max(0,Math.floor((p.strength-10)/4))-(p.strength<=3?1:0)-(p.energy===0?1:0));}
export function canStrike(p,m){
 if(m.id==='boss'||isMagical(m))return false;
 if(m.type!=='boss')return true;
 if(m.appearance==='dragon')return !!(questLanceReady(p)&&fireMailReady(p)&&p.shield&&shieldCondition(p)>0);
 if(m.level===1)return !!questBladeReady(p);
 return combatGear(p)>=m.requiredWeapon;
}
export function strikeDamage(p,n){return estimateDamage(p,n);}
export function combatGear(p){return magicUser(p)?p.spell:p.maxStrength>=weaponStrength(p.weapon)?p.weapon:0;}
function collectWeapon(s,p,rank){
  if(!receive(p,{kind:'weapon',rank}))return false;
  log(s,p.name+' stored a rank '+rank+' weapon. Equip it before attacking.');return true;
}
function collectSpell(s,p,rank){
  if(!receive(p,{kind:'spell',rank}))return false;
  log(s,p.name+(!magicUser(p)||p.spell!==rank?' stored a spell for trade.':' learned a rank '+rank+' spell.'));return true;
}
export function merchantActions(s,m){
  const actions=[{kind:'wait'}];
  if(m.stationed)return actions;
  if(s.opening&&m.id===s.opening.merchantId&&s.players.some(p=>!p.wildsUnlocked))return actions;
  if(m.courierFor||m.courierRetired&&m.cargo?.length||s.round%2!==0||s.players.some(p=>p.level===m.level&&p.pos===m.pos))return actions;
  for(const to of passableNeighbors(s,m.level,m.pos).filter(to=>!openingProtected(s,m.level,to)))if(!occupied(s,m.level,to))actions.push({kind:'move',to});
  return actions;
}
// NPCs decide from need and disposition, never the hidden content of an offered flask.
export function acceptsFlask(s,n){
  const maxStrength=n.maxStrength??n.strength??1,strength=n.strength??maxStrength;
  const need=(1-n.hp/n.maxHp)+(1-strength/Math.max(1,maxStrength))+(1-(n.energy??12)/12);
  return reluctance(n)/100<Math.max(.05,Math.min(.95,.22+.38*need-.12*(n.aggression??.5)));
}
function wildlife(n){return ['crocodile','snake'].includes(n?.species);}
function goblinParley(n){return n?.species==='goblin'&&!n.miniBoss&&n.type!=='boss';}
function noBarterMonster(n){return !!n&&(n.type==='boss'||n.miniBoss&&n.species==='goblin'||['beast','imp','crocodile','snake'].includes(n.species));}
function goblinTruce(s,p,n){n.disposition='friendly';n.truceUntil=s.round+2+Math.floor((n.social??.5)*2);n.trucePlayer=p.id;for(const adventurer of s.players)adventurer.monsterThreats=adventurer.monsterThreats?.filter(id=>id!==n.id);delete n.engagedAdventurers;}
function attackingMonster(s,p,n){
 return n.type!=='boss'&&!hiredTo(n,p.id)&&!n.courierFor&&hostileGuard(n)&&p.monsterThreats?.includes(n.id)&&sameRoom(p,n);
}
function healingActions(s,p){if(!healReserve(p))return [];return [...s.players,...s.monsters,...s.prisoners,...s.guards].filter(n=>n.hp>0&&n.hp<n.maxHp&&!n.jailTurns&&n.status!=='lost'&&sameRoom(p,n)).map(n=>({kind:'heal',target:n.id}));}
function restorativeChoices(p){
 const manaNeeded=magicUser(p)&&p.mana<p.maxMana,healingNeeded=p.role==='healer'&&healReserve(p)<HEALING_MAX;
 if(!manaNeeded&&!healingNeeded&&!p.venom&&p.hp>=p.maxHp&&p.strength>=p.maxStrength&&p.energy>=12&&(p.healthMeter??48)>=48)return [];
 const items=[];if(manaNeeded&&p.manaCrystals>0)items.push({kind:'combat-recover',give:'mana-crystal'});
 if(p.food>0)items.push({kind:'combat-recover',give:'ration'});
 if(p.flasks.some(x=>x?.known===true&&x.contents==='healing-potion'))items.push({kind:'combat-recover',give:'potion'});
 if(p.mushrooms?.some(x=>x?.known===true&&x.contents==='revival'))items.push({kind:'combat-recover',give:'mushroom'});
 return items;
}
const hasUnidentified=(p,kind)=>(kind==='flask'?p.flasks:p.mushrooms||[]).some(x=>typeof x==='string'||x?.known!==true);
function monsterResponseActions(s,p,n){
 const target=n.id, actions=[{kind:'attack',target}];if(canRelicCast(p)&&n.appearance!=='dragon'&&canStrike(p,n))actions.push({kind:'cast-relic',target});
 if(n.hp<=strikeDamage(p,n))actions.push({kind:'subdue-enemy',target});
 if(wildlife(n)){if(n.species==='crocodile'&&p.food>0)actions.push({kind:'feed-crocodile',target});return actions;}
 if(p.flasks.length&&!noBarterMonster(n))actions.push({kind:'offer-flask',target});
 if(p.food>0&&(goblinParley(n)||!noBarterMonster(n)||n.species==='beast'))actions.push({kind:'pacify-monster',target,give:'food'});
 if(p.gold>0&&!noBarterMonster(n))actions.push({kind:'pacify-monster',target,give:'relic'});
 if(goblinParley(n)&&sameRoom(n,p))actions.push({kind:'talk-creature',target});
 return actions;
}
function healingPotion(s,p){restore(p,8,8,10);restoreHealing(p,HEALING_MAX);if(magicUser(p))restoreMana(p,p.maxMana);if(p.venom){p.venom=false;log(s,p.name+' cured the snake venom with a healing potion.');}if(magicUser(p))p.mushroomBuff={kind:'power',turns:4};}
function standingOnce(p,n,key,delta){const deeds=p.standingDeeds??=[];if(deeds.includes(key))return false;deeds.push(key);reputationAggression(p,n,delta);return true;}
function recordVictory(s,p,n){const gain=reputationVictory(p,n);if(gain){log(s,p.name+' gained '+gain+' renown for victory over '+(n.name||faction(n))+'.');if(!isGuardActor(n)&&!isMagical(n))reactCompany(s,p,'monster-victory',n);if(n.level<CASTLE_START&&!isGuardActor(n)&&!isMagical(n)){reputationAggression(p,{id:'guard-standing'},1);log(s,'Dungeon guards respect the defeat of a dungeon monster.');}}}
function poisonPlayer(p){p.hp=Math.max(1,p.hp-3);p.strength=Math.max(0,p.strength-4);p.energy=Math.max(0,p.energy-5);}
function drinkEnemyFlask(s,n,contents){
  n.maxStrength??=n.strength??n.damage??1;n.strength??=n.maxStrength;n.energy??=12;
  if(contents==='poison'&&(isImmortal(n)||n.appearance==='dragon')){log(s,n.name+' is immune to poison. Its health did not change.');return;}
  if(contents==='water'&&n.species==='fairy')n.waterReserve=Math.min(6,(n.waterReserve??0)+4);
  if(contents==='poison'){
    n.strength=Math.max(0,n.strength-4);n.energy=Math.max(0,n.energy-5);
    if(noBarterMonster(n)&&n.type!=='boss'){
      n.hp=0;n.disposition='killed';n.defeated=true;n.subduedBy=null;
      log(s,(n.name||'Monster')+' drank poison and vanished, leaving its belongings.');return;
    }
    n.hp=Math.max(1,n.hp-3);
    log(s,(n.name||'Guard')+' drank poison and lost health, strength and energy.');
  }else{
    const potion=contents==='healing-potion';if(potion)restoreMana(n,n.maxMana||0);
    n.hp=Math.min(n.maxHp,n.hp+(potion?8:3));n.strength=Math.min(n.maxStrength,n.strength+(potion?8:6));n.energy=Math.min(12,n.energy+(potion?10:8));
    log(s,(n.name||'Guard')+' drank '+(potion?'a healing potion':'water')+' and recovered.');
  }
}
function incomingDamage(s,n,target){
 const r=incomingRoll(s,n,target);if(r.magic)n.mana=Math.max(0,(n.mana??8)-1);if((n.energy??12)>0)n.energy--;else n.strength=Math.max(0,n.strength-1);
 target.lastIncoming=r;delete target.mitigation
 log(s,r.name+' rolled '+r.roll+' + '+r.bonus+' vs '+r.defense+(r.hit?' and rolled '+r.dice.join(' + ')+' on d'+r.sides+' for '+r.damage+' before armor.':' and missed.'))
 return r.damage
}
// Preserve the existing incoming roll and damage functions. This wrapper merely records evidence
// after the actual mitigation/capture, and is never used to decide an outcome.
function incomingBattle(s,n,p,duringAction=false,defeatCause=null){
 const before=p.hp,audience=battleAudience(s,p,canWatchDetails),damage=incomingDamage(s,n,p);
 damagePlayer(s,p,damage,duringAction,defeatCause);recordIncoming(s,n,p,before,audience,0,defeatCause);return damage;
}
function recordIncoming(s,n,p,before,audience,fireBlocked=0,defeatCause=null){
 const protection=p.mitigation||{},applied=protection.lost||0,after=Math.max(0,before-applied);
 recordBattleStrike(s,n,p,p.lastIncoming,before,after,applied,p,audience,{...protection,fireBlocked,
  resetHp:p.hp!==after?p.hp:null,defeat:after===0&&p.hp>0?(p.custody||defeatCause||'retreat'):null});
}
export function hostileGuard(n){return !isMagical(n)&&n.hp>0&&!['allied','deserted','surrendered','friendly','bribed'].includes(n.disposition);}
export function progressDefeated(m){return m.defeated||!hostileGuard(m);}
function royalSideIds(s,id){return new Set((s.mode==='cooperative'?s.players:allianceMembers(s,id)).map(p=>p.id));}
function royalDefenders(s){return [...s.guards.filter(g=>g.level===LEVELS-1),...s.monsters.filter(m=>(m.level===LEVELS-1||m.level>=CASTLE_START&&m.miniBoss)&&m.id!=='boss'&&isGuardActor(m))];}
// Paid, loyal and barter contracts have separate commitments. Only local active helpers can support.
function localCompany(s,p){return allNpc(s).filter(n=>n.hp>0&&!n.departure&&n.betrayal!==p.id&&!n.courierFor&&!n.courierRetired&&n.role!=='courier'&&sharingRoom(n,p)&&(n.allyTo===p.id||n.loyalty===p.id&&n.status==='free'));}
export function followers(s,p){
 return [...(p.gold>0?(p.swords||[]):[]),...localCompany(s,p).filter(n=>activeContract(n,p,trustOf(s,n.id,p.id)))];
}
export function payCompany(s,p){
 const crew=localCompany(s,p);
 for(const n of crew){
  if(companyKind(n,p.id)==='barter'){
   if(--n.companyContract.remaining<=0){log(s,(n.name||'Companion')+' completed the agreed barter service.');endNpcRelationship(s,n,p);}
  }else if(companyKind(n,p.id)==='loyal'&&trustOf(s,n.id,p.id)<3){
   n.departure={partner:p.id,choice:'wants-leave',reason:'protest'};log(s,(n.name||'Companion')+' no longer wishes to follow.');
  }
 }
 const paid=[...(p.swords||[]),...crew.filter(n=>companyKind(n,p.id)==='paid')];
 if(!paid.length){p.payTurns=0;return;}
 if(p.gold>0&&++p.payTurns>=6){
  const bill=Math.min(p.gold,paid.length);p.gold-=bill;p.payTurns=0;
  for(const n of paid.slice(0,bill))npcPay(n,1);
  log(s,p.name+' paid '+bill+' relics in wages.');
 }
 if(p.gold>0)return;
 for(const n of paid.filter(n=>!n.hireling))endNpcRelationship(s,n,p);
 p.swords=[];p.payTurns=0;log(s,p.name+' ran out of relics. Paid entourage members departed; loyal and prepaid barter companions remain.');
}
function companyCandidates(s,p){return allNpc(s).filter(n=>companyEligible(n)&&n.hp>0&&sharingRoom(n,p)&&!n.departure&&!n.courierFor&&!n.courierRetired&&!n.jailCell&&(!n.cargoOwner||n.cargoOwner===p.id)&&!s.players.some(q=>q.id!==p.id&&pledgedTo(n,q.id))&&(n.status==='free'&&n.role!=='hostile'||isGuardActor(n)&&!hostileGuard(n)));}
const companyGoods=['food','mushroom','gem','flask','ale'];
function companyOptions(s,p){
 const out=[];
 for(const [to,n] of (p.swords||[]).entries()){out.push({kind:'entourage-dismiss-hireling',to});if(p.payTurns>=5)out.push({kind:'entourage-refuse-hireling',to});}
 for(const n of localCompany(s,p).filter(n=>companyKind(n,p.id)==='paid'))if(p.payTurns>=5)out.push({kind:'entourage-refuse-wages',target:n.id});
 for(const n of companyCandidates(s,p)){
  const pledged=pledgedTo(n,p.id),renew=companyKind(n,p.id)==='barter'&&n.companyContract.remaining<=3;
  for(const give of companyGoods){const item=peekDrop(p,give);if(!barterAffinity(n,item)||!addNpcGood(structuredClone(n),item))continue;
   if((!pledged||renew)&&!isGuardActor(n))out.push({kind:'entourage-barter',target:n.id,give});
   else if(!(n.companyGifts?.[p.id]||[]).includes(give))out.push({kind:'entourage-gift',target:n.id,give});
  }
 }
 return out;
}
function dismissEntourage(s,p,a){
 if(!companyOptions(s,p).some(x=>x.kind===a.kind&&x.to===a.to&&x.target===a.target))throw Error('Invalid entourage dismissal.');
 if(a.kind==='entourage-dismiss-hireling'||a.kind==='entourage-refuse-hireling'){const [n]=p.swords.splice(a.to,1);log(s,n.name+(a.kind==='entourage-refuse-hireling'?' protests the refused wages and leaves.':' accepts dismissal and leaves.'));return;}
 const n=localCompany(s,p).find(x=>x.id===a.target);const prior=trustOf(s,n.id,p.id);trustChange(s,n.id,p.id,-3,'Refused agreed wages');
 if(refusesWages(n,prior)){n.departure={partner:p.id,choice:'wants-leave',reason:'protest'};log(s,(n.name||'Companion')+' protests unpaid wages and asks to depart.');}
 else{companyContract(n,p.id,'loyal');log(s,(n.name||'Companion')+' is disappointed but freely volunteers to stay without wages.');}
}
function companyOffer(s,p,a){
 const n=companyCandidates(s,p).find(x=>x.id===a.target),item=peekDrop(p,a.give);
 if(!n||!item||!companyOptions(s,p).some(x=>x.kind===a.kind&&x.target===a.target&&x.give===a.give))throw Error('Invalid entourage offer.');
 const decision=barterDecision(n,item,trustOf(s,n.id,p.id),reputationRecruitment(p,n));
 if(!decision.accepted||!addNpcGood(n,fromGiver(item,p.id))){log(s,(n.name||'Companion')+' declined your offer. Keep your item.');return;}
 removeItem(p,a.give);trustChange(s,n.id,p.id,1,a.kind==='entourage-gift'?'Received a companion gift':'Agreed to barter service');
 if(a.kind==='entourage-gift'){((n.companyGifts??={})[p.id]??=[]).push(a.give);log(s,(n.name||'Companion')+' accepted your thoughtful gift, without owing service.');return;}
 const old=companyKind(n,p.id)==='barter'?n.companyContract.remaining:0;
 companyContract(n,p.id,'barter',old+decision.turns);n.allyTo=p.id;n.loyalty=p.id;
 if(n.status==='free')n.role='companion';else n.disposition='allied';
 log(s,(n.name||'Companion')+' accepted '+decision.turns+' turns of entourage service for '+itemLabel(item)+'.');
}
function consultOptions(s,p){
 const companions=localCompany(s,p).filter(n=>activeContract(n,p,trustOf(s,n.id,p.id)));
 const opponents=[...s.monsters.filter(n=>n.id!=='boss'&&n.hp>0&&n.level===p.level&&(hostileGuard(n)||isMagical(n))&&reachable(s,p,n,1)),...s.guards.filter(g=>g.hp>0&&hostileGuard(g)&&sharingRoom(g,p))];
 return companions.flatMap(n=>opponents.length?opponents.map(foe=>({kind:'entourage-consult',target:n.id,want:foe.id})):[{kind:'entourage-consult',target:n.id}]);
}
function consultCompany(s,p,a){
 if(!consultOptions(s,p).some(x=>x.target===a.target&&x.want===a.want))throw Error('Invalid companion consultation.');
 const n=localCompany(s,p).find(x=>x.id===a.target),foe=allNpc(s).find(x=>x.id===a.want),trust=trustOf(s,n.id,p.id);
 const against=foe&&(isMagical(foe)&&(n.aggression??.5)<.7||foe.status==='captive'&&n.status==='free'||!willFight(n,foe)&&(n.courage??.5)<.35);
 const response=against?'against':trust>=3&&willFight(n,foe)?'fight':'neutral';
 (n.companyConsultations??={})[p.id]={target:foe?.id,response,round:s.round};
 (s.consultationResponses??=[]).push({actor:p.id,npc:n.id,response});
 log(s,(n.name||'Companion')+': '+(response==='against'?'I advise against this confrontation.':response==='fight'?'I am willing to fight alongside you.':'I prefer to watch and stay neutral.'));
}
function reactConsulted(s,p,target){
 for(const n of localCompany(s,p)){const advice=n.companyConsultations?.[p.id];if(!advice||advice.target!==target.id||advice.response!=='against'||advice.acted||s.round-advice.round>6)continue;advice.acted=true;trustChange(s,n.id,p.id,-2,'Ignored companion advice');log(s,(n.name||'Companion')+' objects to the chosen confrontation.');if(trustOf(s,n.id,p.id)<=2){n.departure={partner:p.id,choice:'wants-leave',reason:'protest'};log(s,(n.name||'Companion')+' refuses to continue.');}}
}
function reactCompany(s,p,event,subject){
 for(const n of relationshipNPCs(s,p).filter(n=>n!==subject&&!n.departure&&!n.courierFor&&!n.courierRetired)){
  const delta=companionReaction(n,event,!!subject&&isGuardActor(subject));if(!delta)continue;
  const key=event+':'+(subject?.id||'unknown');const seen=(n.companyReactions??={})[p.id]??=[];if(seen.includes(key))continue;seen.push(key);
  trustChange(s,n.id,p.id,delta,delta>0?'Approved '+event:'Objected to '+event);
  log(s,(n.name||'Companion')+(delta>0?' approves your decision.':' protests your decision.'));
  if(delta<0&&trustOf(s,n.id,p.id)<=2){n.departure={partner:p.id,choice:'wants-leave',reason:'protest'};log(s,(n.name||'Companion')+' refuses to continue and asks to leave.');}
 }
}
export function royalSupport(s,id){
 const side=royalSideIds(s,id),defenders=royalDefenders(s).filter(n=>n.level===LEVELS-1);
 const rival=defenders.filter(n=>n.hp>0&&n.disposition==='allied'&&n.allyTo&&!side.has(n.allyTo));
 const hostile=defenders.filter(hostileGuard);
 const p=s.players.find(q=>q.id===id);
 const political=s.prisoners.filter(n=>noble(n)&&n.hp>0&&side.has(n.politicalAlly)&&trustOf(s,n.id,n.politicalAlly)>=3).length;
 const count=s.players.filter(q=>side.has(q.id)&&!q.jailTurns&&q.level===LEVELS-1&&sameRoom(q,p)).reduce((sum,q)=>sum+followers(s,q).length,0);
 const secured=defenders.length-rival.length-hostile.length;
 const king=s.monsters.find(m=>m.id==='boss')
 const resistance=hostile.reduce((sum,n)=>sum+readiness(n),0)+rival.length*1.3
 const allegiance=defenders.filter(n=>n.hp>0&&n.allyTo&&side.has(n.allyTo)).length
 const pressure=political*1.15+count*(.65+king.judgment*.55)+allegiance*.55+secured*.18
 const resolve=resistance*(.65+king.courage)+king.courage*.8+king.strength*.08
 const ready=(count>0||political>0)&&pressure>=resolve
 return {total:defenders.length,secured,rival:rival.length,hostile:hostile.length,followers:count,political,ready}
}
// Only the King can end the siege. A living ruler never becomes a combat target.
export function kingDecision(s,p){
 const king=s.monsters.find(n=>n.id==='boss')
 if(!king||s.phase!=='playing'||!p||!sameRoom(p,king)||p.jailTurns||p.arrestGuard)return 'wait'
 const support=royalSupport(s,p.id)
 if(!support.hostile&&!support.rival)return 'surrender'
 if(!support.followers&&!support.political)return 'hold'
 return support.ready?'surrender':'hold'
}
export function assessThrone(s,actor){
 if(s.phase!=='playing')return
 const king=s.monsters.find(m=>m.id==='boss')
 const present=s.players.filter(p=>sameRoom(p,king)&&!p.jailTurns&&!p.arrestGuard)
 const challenger=present.sort((a,b)=>Number(b===actor)-Number(a===actor)||b.xp-a.xp).find(p=>kingDecision(s,p)==='surrender')
 if(!challenger){
  if(present.length&&!king.holding)log(s,'The King looks to his remaining guard and refuses to yield.')
  king.holding=!!present.length
  return
 }
 king.disposition='surrendered';king.defeated=true
 log(s,'King: You have earned my respect. My defenders can no longer prevail. I surrender my crown.');
 win(s,challenger)
 s.lastMove=s.log.at(-1)
}
// A refusal remains valid until the actual factors affecting that decision change.
function recruitmentContext(s,p,n){return JSON.stringify([followers(s,p).length,!!n.loyal,n.courage,n.defectBias,Math.round(readiness(n)*100),reputationRecruitment(p,n)]);}
function canRecruit(s,p,n,kind){return p.recruitmentRefusals?.[kind+':'+n.id]!==recruitmentContext(s,p,n);}
const recognizedDeeds=p=>(p.reputation?.renown??0)>=3||(p.deeds??[]).some(d=>['kindness','bravery','wisdom'].includes(d.kind));
function courtOptions(s,p){
 if(p.level!==LEVELS-1||p.jailTurns||p.arrestGuard)return [];
 const choices=[],crew=followers(s,p).length;
 if(p.gold<18)choices.push({kind:'earn-relics'});
 if(p.gold>=4&&(p.swords||[]).length<3)choices.push({kind:'hire-sword'});
 for(const n of royalDefenders(s).filter(n=>n.level===p.level&&hostileGuard(n))){
  const post=n.pos??n.a;
  if(![post,n.b].some(pos=>Number.isInteger(pos)&&near(p.pos,pos)<=1))continue;
  if(recognizedDeeds(p)&&canRecruit(s,p,n,'rally-company'))choices.push({kind:'rally-company',target:n.id});
 }
 return choices;
}
function courtAction(s,p,a){
 if(a.kind==='earn-relics'){p.gold+=3;log(s,p.name+' completed a palace errand for 3 relics.');return;}
 if(a.kind==='hire-sword'){
   p.gold-=3;(p.swords??=[]).push(completeStats({hireling:true,hp:10,strength:6,courage:.75,name:['Rowan','Petra','Finn'][p.swords?.length||0]}));
   log(s,p.name+' hired a sword for 3 relics.');return;
 }
 const n=royalDefenders(s).find(n=>n.id===a.target),count=followers(s,p).length;
 const score=.35+count*.16+(n.defectBias||0)*.22+reputationRecruitment(p,n)/100;
 const resolve=(n.loyal?.7:.36)+n.courage*.35+(readiness(n)-.7)*.45;
 if(score<resolve){
   (p.recruitmentRefusals??={})[a.kind+':'+n.id]=recruitmentContext(s,p,n);
   log(s,'The guard refuses. Recruit more followers or fight.');return;
 }
 const join=n.defectBias>.6;
 n.disposition=join?'allied':'surrendered';n.loyalty=join?p.id:'self';n.allyTo=join?p.id:null;
 if(join){companyContract(n,p.id,'loyal');trustChange(s,n.id,p.id,1,'Rallied to the cause');}
 if(p.guardEncounter?.target===n.id)delete p.guardEncounter;
 p.monsterThreats=p.monsterThreats?.filter(id=>id!==n.id);
 log(s,join?'A guard voluntarily joins your cause.':'A guard lowers their weapon and stands aside.');
}
export function resolvePendingGuardCounter(s,p){const id=p.pendingGuardCounter;delete p.pendingGuardCounter;if(!id)return;const g=s.guards.find(x=>x.id===id);if(!g||!hostileGuard(g)||p.jailTurns||p.fairyVeil||g.level!==p.level||!sharingRoom(g,p))return;incomingBattle(s,g,p,false);log(s,'The surviving guard responded after your bonus turn.');}
function guardEncounterAt(s,p){
 const entry=p?.guardEncounter;
 const g=entry&&s.guards.find(x=>x.id===entry.target);
 return g&&g.level===p.level&&(g.a===p.pos||g.b===p.pos)&&(hostileGuard(g)||rivalDefender(s,p,g))?{...entry,g}:null;
}
function guardOffers(p,g){
 if(g.refused)return [];
 return [...Array.from({length:Math.min(p.gold,Math.max(5,g.bribe+3))},(_,n)=>({kind:'guard-offer',target:g.id,give:n+1})),...(p.ale?[{kind:'guard-supply',target:g.id,give:'ale'}]:[]),...(p.flasks.some(x=>x?.known===true&&x.contents==='healing-potion')?[{kind:'guard-supply',target:g.id,give:'elixir'}]:[])];
}
function forgetDepartedGuards(s,p){
 for(const id of Object.keys(p.guardWithdrawn||{})){
  const g=s.guards.find(g=>g.id===id);
  if(!g||g.level!==p.level||(g.a!==p.pos&&g.b!==p.pos))delete p.guardWithdrawn[id];
 }
}
export function focusedDoorwayGuard(s,id){return guardEncounterAt(s,s.players.find(p=>p.id===id))?.target??null;}
export function guardPassageQuote(s,id,target){
 const p=s.players.find(x=>x.id===id),g=s.guards.find(x=>x.id===target);
 if(!p||!g||g.hp<=0||g.level!==p.level||(g.a!==p.pos&&g.b!==p.pos)||(!nearbyGuards(s,p).includes(g)&&!rivalDefender(s,p,g)&&guardEncounterAt(s,p)?.target!==target)||p.guardWithdrawn?.[g.id])return null;
 return {target:g.id,price:!g.refused&&!rivalDefender(s,p,g)?g.bribe:null,counter:p.guardCounters?.[g.id]??null,warned:!!p.guardWarnings?.[g.id],phase:guardEncounterAt(s,p)?.phase??null};
}
function rivalDefender(s,p,n){return n.level>=CASTLE_START&&n.level<LEVELS&&n.hp>0&&n.disposition==='allied'&&n.allyTo&&!royalSideIds(s,p.id).has(n.allyTo);}
export function royalRivals(s,id){const side=royalSideIds(s,id);return royalDefenders(s).filter(n=>n.hp>0&&n.disposition==='allied'&&n.allyTo&&!side.has(n.allyTo));}
function postsOf(n){return Number.isInteger(n.pos)?[n.pos]:[n.a,n.b]}
export function royalAllegianceOptions(s,n){
 const hold=[{kind:'hold',score:1}]
 if(n.level===0||n.type==='boss'||!hostileGuard(n)||n.disposition!=='active')return hold
 const posts=postsOf(n)
 const within=(pos,range)=>posts.some(from=>pathDistance(s,{level:n.level,pos:from},{level:n.level,pos},range)<=range)
 const nearby=s.players.filter(p=>p.level===n.level&&!p.jailTurns&&!p.fairyVeil&&within(p.pos,2)
   &&!(p.mask&&p.level===CASTLE_START+1&&p.pos===EXIT)
   &&!(p.level===LEVELS-1&&p.pos===STAIRS&&!s.gearsStopped&&!p.crossedGears))
 if(!nearby.length)return hold
 const force=p=>.55+.45*p.hp/p.maxHp+.06*Math.min(p.rank,8)+.48*followers(s,p).length
 const leader=nearby.sort((a,b)=>force(b)-force(a)||a.id.localeCompare(b.id))[0]
 const peers=[...s.monsters,...s.guards].filter(q=>!isMagical(q)&&q!==n&&q.level===n.level&&q.id!=='boss'&&q.disposition!=='friendly'&&postsOf(q).some(pos=>within(pos,3)))
 const support=peers.filter(hostileGuard).reduce((v,q)=>v+readiness(q),0)
 const losses=peers.filter(q=>!hostileGuard(q)).length
 const opposition=nearby.reduce((v,p)=>v+force(p),0)
 const escape=posts.flatMap(pos=>passableNeighbors(s,n.level,pos)).filter(pos=>!posts.includes(pos)&&!occupied(s,n.level,pos)
  &&nearby.every(p=>near(p.pos,pos)>Math.min(...posts.map(at=>near(p.pos,at)))))[0]
 const kind=survivalChoice(n,{support,opposition,losses,escape:escape!==undefined,canJoin:recognizedDeeds(leader)&&isGuardActor(n)&&!isMagical(n)})
 if(kind==='hold')return hold
 const decision={kind,score:1}
 if(kind==='defect')decision.target=leader.id
 if(kind==='flee')decision.to=escape
 return [decision,{kind:'hold',score:.1}]
}
export function applyRoyalAllegiance(s,id,action){
  const n=s.guards.find(g=>g.id===id)||s.monsters.find(m=>m.id===id);
  if(!n)throw new Error('Unknown defender');
  const lawful=royalAllegianceOptions(s,n).find(a=>a.kind===action.kind&&a.target===action.target);
  if(!lawful)throw new Error('That defender cannot make this choice now.');
  if(lawful.kind==='hold')return;
  if(lawful.kind==='defect'&&!recognizedDeeds(s.players.find(p=>p.id===lawful.target)))return;
  n.disposition=lawful.kind==='defect'?'allied':lawful.kind==='yield'?'surrendered':'deserted';
  if(lawful.kind==='flee'&&Number.isInteger(n.pos))n.pos=lawful.to;
  if(lawful.kind==='flee'&&'a' in n){n.fled=true;n.retreatTo=lawful.to;}
  n.loyalty=lawful.kind==='defect'?'adventurers':'self';
  n.allyTo=lawful.target??null;if(lawful.kind==='defect')companyContract(n,lawful.target,'loyal');n.allegianceChangedRound=s.round;
  if('loyal' in n){n.loyal=false;n.refused=false;}
  for(const p of s.players){
    if(p.arrestGuard===n.id)p.arrestGuard=null;
    if(p.guardEncounter?.target===n.id)delete p.guardEncounter;
    p.monsterThreats=p.monsterThreats?.filter(id=>id!==n.id);
  }
  if(lawful.kind==='yield'){log(s,(n.name||'A guard')+' sees no way out and yields.');return;}
  log(s,lawful.kind==='defect'?(n.name||'A royal doorway guard')+' chose to change allegiance to '+s.players.find(p=>p.id===lawful.target).name+'.':(n.name||'A royal doorway guard')+' fled the battle.');
}

function reawaken(s,p){
  for(const guard of s.guards)if((guard.disposition==='subdued'||guard.disposition==='spared-loyal')&&guard.defeatedBy===p.id&&(p.level!==guard.level||p.pos!==guard.a&&p.pos!==guard.b)){
    guard.hp=guard.maxHp;guard.disposition='active';guard.defeatedBy=null;
    log(s,'A defeated guard recovered and returned to duty.');
  }
  for(const m of s.monsters)if(m.disposition==='subdued'||m.disposition==='spared'){
    const here=p.level===m.level&&p.pos===m.pos;
    if((p.id===m.subduedBy&&!here)||(p.id!==m.subduedBy&&here)){
      m.hp=m.maxHp;m.disposition=isMagical(m)?'friendly':'active';m.subduedBy=null;
      if(isMagical(m)){m.defensiveAgainst=[];log(s,m.name+' recovered and remains peaceful, but remembers your aggression.');}else log(s,m.name+' recovered and is dangerous again.');
    }
  }
}
function oneDirection(s,p,target){
  if(!target)return null;
  const steps=passableNeighbors(s,p.level,p.pos).map(pos=>({level:p.level,pos}));
  if(p.pos===STAIRS&&p.level>0){const previous=portalPosition(s,p.level-1);if(previous!==null)steps.push({level:p.level-1,pos:previous});}if(portalPosition(s,p.level)===p.pos&&p.level<LEVELS-1)steps.push({level:p.level+1,pos:STAIRS});
  const current=pathDistance(s,p,target,60,true);
  const next=steps.map(step=>({step,d:pathDistance(s,step,target,60,true)})).filter(x=>x.d<current).sort((a,b)=>a.d-b.d)[0]?.step;
  const toward=next??(target.level===p.level?target:{level:p.level,pos:STAIRS});
  if(toward.level!==p.level||toward.pos===p.pos)return 'the stairs';
  return (heading(p.pos,toward.pos)??DIRECTIONS.filter(d=>edge(p.pos,d)!==null).sort((a,b)=>near(edge(p.pos,a),toward.pos)-near(edge(p.pos,b),toward.pos))[0])?.name??'the stairs';
}
function mercyTip(s,p,n){
 if(n.mercyRewarded)return;
 n.mercyRewarded=true;
 if(n.merciful||n.social>.72){
  p.gold++;log(s,(n.name||'The guard')+' offers a single relic in gratitude.');return;
 }
 const goal=s.monsters.find(m=>m.level===p.level&&m.id!==n.id&&(m.type==='boss'||m.miniBoss)&&!progressDefeated(m));
 if(!goal){provideHint(s,p,n.name||'Spared guard');return;}
 const direction=oneDirection(s,p,goal);
 const hint=p.level===1?'Only the longsword breaks the seal. ':p.level===5?'Clear the guard gauntlet before approaching the King. ':'';
 saveClue(s,p,n.name||'Spared guard',hint+goal.name+' is '+(goal.pos===p.pos?'here.':'toward '+direction+'.'),visitNote(goal));
}
function saveClue(s,p,source,text,fulfill){
  saveNote(p,source,text,fulfill);
  log(s,p.name+' received a private clue.');
}
function adventurerTarget(s,p){
  return s.players.filter(x=>x.id!==p.id&&!sameRoom(x,p)).sort((a,b)=>pathDistance(s,p,a)-pathDistance(s,p,b)||a.id.localeCompare(b.id))[0];
}
function provideAdventurerHint(s,p,source){
  const target=adventurerTarget(s,p);
  if(!target)return false;
  const direction=oneDirection(s,p,target);
  saveClue(s,p,source,'If you seek '+target.name+', try '+direction+'.',{kind:'meet',player:target.id});
  return true;
}
function fishingAdvice(s,p){
 if(p.level!==FOREST_LEVEL||!s.fishing?.sites?.length)return '';
 const from=s.opening&&s.opening.safe.includes(p.pos)?{...p,pos:s.opening.wilds}:p;
 const tackle=s.boards[FOREST_LEVEL].filter(t=>!t.void&&t.stash?.some(i=>i.kind==='fishing-rod'||i.kind==='fishing-bait'));
 const candidates=tackle.length?tackle:s.fishing.sites.map(site=>({id:site.pos}));
 const next=candidates.map(t=>({pos:t.id,d:pathDistance(s,from,{level:FOREST_LEVEL,pos:t.id},60,true)})).sort((a,b)=>a.d-b.d||a.pos-b.pos)[0];
 if(!next)return '';
 const direction=oneDirection(s,from,{level:FOREST_LEVEL,pos:next.pos});if(!direction)return '';
 return ' Fishing waters '+(s.opening&&s.opening.safe.includes(p.pos)?'beyond the portal, ': '')+'yonder. Try '+direction+(tackle.length?' and seek a rod and bait.':'.')+' Keep fish for food or release them for a reward. Beware crocodiles and snakes.'+(s.fishingPassage?' Release one landed fish to receive the Lakekeeper Token before entering the dungeon; the lake merchant offers tackle and a loan rod.':'');
}
function directionForNeed(s,p,source,need){
  const options=s.boards[p.level].filter(t=>t.id!==p.pos&&(need==='relics'?t.gold>0:(magicUser(p)?t.spell:t.weapon)>combatGear(p)));
  const ranked=options.map(t=>({pos:t.id,distance:pathDistance(s,p,{level:p.level,pos:t.id})})).filter(t=>Number.isFinite(t.distance)).sort((a,b)=>a.distance-b.distance||a.pos-b.pos);
  if(!ranked.length){log(s,source+': I know of no reachable source of '+need+' upon this level.');return;}
  saveClue(s,p,source,'For '+need+', try '+oneDirection(s,p,{level:p.level,pos:ranked[0].pos})+'.',visitNote({level:p.level,pos:ranked[0].pos}));
}
const INFORMATION_FEE=1;
function speakingInformants(s,p){
 return [...s.merchants.filter(n=>sameRoom(n,p)),...s.prisoners.filter(n=>n.status!=='lost'&&n.hp>0&&!n.jailCell&&sameRoom(n,p)),...s.guards.filter(n=>n.hp>0&&sharingRoom(n,p)&&!p.guardWithdrawn?.[n.id]),...s.monsters.filter(n=>n.hp>0&&n.type!=='boss'&&!noBarterMonster(n)&&sameRoom(n,p))].filter(n=>n.inventory);
}
// A purchased direction is a one-step hint, never stored as the undiscovered destination.
export function grantDirection(s,p,goal,source){
 const step=nextClueStep(s,p,goal),direction=heading(p.pos,step)?.name||oneDirection(s,p,goal);
 if(Number.isInteger(step))p.paidDirection={level:p.level,from:p.pos,pos:step,...(source?{source}:{})};
 else delete p.paidDirection;
 return direction;
}
function nextClueStep(s,p,goal){
 if(p.level!==goal.level||p.pos===goal.pos)return null;
 const distance=pathDistance(s,p,goal,60,true);
 if(!Number.isFinite(distance)){
  const adjacent=DIRECTIONS.some(dir=>chamberNeighbor(s.boards[p.level],p.pos,dir)===goal.pos);
  return adjacent?goal.pos:null;
 }
 const steps=passableNeighbors(s,p.level,p.pos).map(pos=>({pos,d:pathDistance(s,{level:p.level,pos},goal,60,true)}));
 return steps.filter(x=>x.d<distance).sort((a,b)=>a.d-b.d||a.pos-b.pos)[0]?.pos??null;
}
const RESOURCE_TOPICS=Object.freeze({fairy:['water','light'],gnome:['weapons'],imp:['food']});
const canGuideResource=(s,p,n)=>n.hp>0&&sameRoom(n,p)&&!!RESOURCE_TOPICS[n.species]&&n.disposition!=='subdued'&&!p.monsterThreats?.includes(n.id);
function guideRotation(s,p,n){
 const goal=p.paidDirection;
 if(goal?.source!==n.id||goal.level!==p.level||!canGuideResource(s,p,n)||!n.habitat||!withinHabitat(n,p.pos)||trustOf(s,n.id,p.id)<4||s.shifted)return null;
 const step=nextClueStep(s,p,goal), from=s.boards[p.level][p.pos], dest=s.boards[p.level][step];
 const d=DIRECTIONS.find(d=>chamberNeighbor(s.boards[p.level],p.pos,d)===step);
 if(!d||!dest||dest.void||passableNeighbors(s,p.level,p.pos).includes(step)||guardBetween(s,p.level,p.pos,step)||
  occupied(s,p.level,step)||sealedObstacle(s,p.level,p.pos)||sealedObstacle(s,p.level,step)||dest.grandChamber||dest.runeGate||dest.gauntletTrial)return null;
 if((rotateMask(from.mask,(from.rotation+1)%TURN)&d.bit)&&(openings(dest)&d.back)&&rotationKeepsRoutes(s,p.level,p.pos))return p.pos;

 return null;
}
function resourceInformation(s,p,n,topic){
 if(!RESOURCE_TOPICS[n.species]?.includes(topic))return null;
 return localInformation(s,p,n,topic);
}
function localInformation(s,p,n,topic){
 if(p.level===FOREST_LEVEL&&s.forest){const pos=p.forestQuest?s.forest.gate:s.forest.queen;return pos===p.pos?null:{goal:{level:FOREST_LEVEL,pos},label:p.forestQuest?"the dungeon entrance":"the Fairy QueenÃ¢â‚¬â„¢s fountain",key:"forest:"+pos};}

 const pos=n.pos??p.pos, radius=n.role==='guide'?5:3;
 return s.boards[p.level].filter(t=>!t.void&&t.id!==p.pos&&!knownTo(s,p,p.level,t.id)).map(t=>{
  const goal={level:p.level,pos:t.id}, distance=pathDistance(s,p,goal,60,true),
    knowledge=pathDistance(s,{level:p.level,pos},goal,radius,true);
  const danger=s.monsters.some(m=>m.level===p.level&&m.pos===t.id&&hostileGuard(m));
  const power=Math.max(t.weapon??0,t.spell??0,t.armor??0);
  let label=power?'equipment':t.gold?'relics':t.waterFeature?'water':danger?'danger':null;
  if(topic==='water')label=['fountain','pool'].includes(t.waterFeature)?'fresh water':null;
  if(topic==='light')label=t.torch?.fuel>0?'a torch':t.stash?.some(x=>x.kind==='flint')&&(p.activeTorch?.fuel>0||p.torches?.some(x=>x.fuel>0))?'flint':null;
  if(topic==='weapons')label=(t.weapon??0)>=p.level+1&&ordinaryChest(t)?'a rank '+t.weapon+' weapon cache':null;
  if(topic==='food')label=t.food||t.stash?.some(x=>x.kind==='food')?'food':null;
  const adjacent=DIRECTIONS.some(dir=>chamberNeighbor(s.boards[p.level],p.pos,dir)===t.id);
  return {goal,distance:adjacent?Math.min(distance,2):distance,knowledge:adjacent&&pos===p.pos?Math.min(knowledge,1):knowledge,label,power,key:n.id+':'+p.level+':'+t.id+':'+label};
 }).filter(x=>x.label&&x.knowledge<=radius&&Number.isFinite(x.distance)&&nextClueStep(s,p,x.goal)!==null&&!p.paidClueKeys?.includes(x.key))
   .sort((a,b)=>b.power-a.power||a.distance-b.distance||a.goal.pos-b.goal.pos)[0];
}
function provideHint(s,p,source){
  const foes=s.monsters.filter(m=>m.level===p.level&&!progressDefeated(m)&&!knownTo(s,p,m.level,m.pos));
  const gear=s.boards[p.level].filter(t=>!knownTo(s,p,p.level,t.id)&&(t.weapon>p.weapon||t.armor>p.armor));
  const needed=s.boards[p.level].find(t=>(magicUser(p)?t.spell:t.weapon)>=p.level+1&&(magicUser(p)?t.spell:t.weapon)>combatGear(p)&&!knownTo(s,p,p.level,t.id));
  const target=needed?{pos:needed.id,label:'useful equipment'}:foes[0]?{pos:foes[0].pos,label:'an enemy'}:gear[0]?{pos:gear[0].id,label:'useful gear'}:null;
  if(target)saveClue(s,p,source,'For '+target.label+', try '+oneDirection(s,p,{level:p.level,pos:target.pos})+'.',visitNote({level:p.level,pos:target.pos}));
  else if(!provideAdventurerHint(s,p,source))log(s,source+': I have no useful direction to offer.');
}
function bossAlive(s){return s.monsters.some(m=>m.type==='boss'&&!progressDefeated(m));}
export function royalGuardsCleared(s,id=null){
  if(id!==null){const support=royalSupport(s,id);return support.ready||(!support.hostile&&!support.rival);}
  return !royalDefenders(s).some(hostileGuard);
}
export function castLevelClear(s,level){return !royalDefenders(s).some(n=>n.level===level&&hostileGuard(n));}
export function openCastlePortals(s){
  for(let level=CASTLE_START;level<LEVELS-1;level++)if(castLevelClear(s,level)&&!s.castlePortals.includes(level)){
    s.castlePortals.push(level);log(s,'The captain of '+LEVEL_NAMES[level]+' stood down. The ascent portal is open.');
  }
}
export const DRAGON_RUNES=['Sun','Moon','Flame','Water'];
const RUNE_CLUES=['The light that rises in the east','The silver watcher of night','The element that dragons breathe','The gift that fills a fountain'];
function dragonGateVisible(s,p){return s.dragonPuzzle&&knownTo(s,p,s.dragonPuzzle.level,s.dragonPuzzle.pos);}
function dragonGateReady(s,p){const d=s.dragonPuzzle;return d&&p.level===d.level&&p.pos===d.pos&&progressDefeated(s.monsters.find(m=>m.level===d.level&&m.type==='boss'))&&!lootGuarded(s,p.level,p.pos);}
function cacheItems(p){return [magicUser(p)?{kind:'spell',rank:DRAGON_LEVEL+1}:{kind:'weapon',rank:DRAGON_LEVEL+1},{kind:'armor',rank:DRAGON_LEVEL+1},{kind:'shield',rank:DRAGON_LEVEL+1}];}
function cacheRemaining(s,p){return cacheItems(p).filter(i=>!(s.dragonPuzzle.claimed[p.id]||[]).includes(i.kind));}
export function nextPassageCredential(s,p){
 const level=p.level,open=level===FOREST_LEVEL?!!p.ankh&&!!p.forestQuest&&trialsComplete(p)&&(!s.fishingPassage||!!p.fishPassageEarned):level===0?!!s.hexOpen&&!!p.blade:level===1?portalPosition(s,1)!==null:level===2?portalPosition(s,2)!==null&&(!s.forest||!!s.castleAnkhOpened||!!p.ankh):level===3?portalPosition(s,3)!==null:level===4?portalPosition(s,4)!==null&&courtPassage(s,p):level===5?kingDecision(s,p)==='surrender':false;
 const credential=passageCredential(level,open,p.passageHistory||[]);
 return level===FOREST_LEVEL&&s.fishingPassage?{...credential,deed:credential.deed+' Release one landed fish to earn the Lakekeeper Token.'}:credential;
}
export function portalPosition(s,level){
  if(level===0)return s.hexOpen?STAIRS:null;
  if(level<0||level>=LEVELS-1)return null;
  if(level>=CASTLE_START)return s.castlePortals.includes(level)||castLevelClear(s,level)?EXIT:null;
  const boss=s.monsters.find(m=>m.level===level&&m.type==='boss');
  return boss&&progressDefeated(boss)&&(level!==DRAGON_LEVEL-1||(s.dragonPuzzle?.solved&&s.dragonPuzzle.questSigilHolder))?boss.pos:null;
}
export function unlockedLevel(s){
  let level=0;
  while(level<LEVELS-1&&portalPosition(s,level)!==null)level++;
  return level;
}
export function goalGold(s,p){
  const group=s.mode==='cooperative'?s.players:allianceMembers(s,p.id);
  const target=s.mode==='cooperative'?s.teamTarget:s.personalTarget*group.length;
  return group.reduce((sum,x)=>sum+x.gold+cargoFor(s,x.id).flatMap(n=>n.cargo).filter(i=>i.kind==='relic').reduce((total,i)=>total+(i.qty??1),0),0)>=target;
}
export function canEscape(s,p){return p.level===LEVELS-1&&p.pos===EXIT&&!bossAlive(s);}
function mayClaimSide(s,p,q){if(!q||!q.solved||q.claimed||!(q.solver===p.id||q.contributors?.includes(p.id)))return false;const copy=structuredClone(p);return receive(copy,q.reward)&&receive(copy,{kind:'turn-token'});}
function availableTrial(s,p){
 if(p.level>=DRAGON_LEVEL||p.pos!==(p.level===0?p.spawn:STAIRS)||p.equipmentCaches?.[p.level]==='claimed')return null;
 return {...equipmentTrial(s.seed,p.level),solved:p.equipmentCaches?.[p.level]==='solved',reward:{kind:magicUser(p)?'spell':'weapon',rank:p.level+1}};
}
function allianceActions(s,p,a){
 const id=p.id;
  for(const other of s.players)if(other.id!==id){
    const offer=s.allianceOffers.find(x=>x.from===other.id&&x.to===id&&allianceValid(s,x));
    if(allied(s,id,other.id))a.push({kind:'alliance-leave',target:other.id});
    else{
      if(offer){a.push({kind:'alliance-decline',target:other.id});if(sameRoom(p,other))a.push({kind:'alliance-accept',target:other.id});}
      else if(proposalPeople(s,{from:id,to:other.id})&&!s.allianceOffers.some(x=>x.from===id&&x.to===other.id&&allianceValid(s,x)))a.push({kind:'alliance-offer',target:other.id});
    }
  }
}
function matchingChoice(s,p,q,choice){
 if(!q||q.bot||p.bot||!allied(s,p.id,q.id)||!sameRoom(p,q)||q.jailTurns||q.arrestGuard)return false;
 if(choice.kind==='rotate-rune')return dragonGateReady(s,q)&&!s.dragonPuzzle.solved;
 return !q.hex.wish&&q.level===0&&q.hex.turns.join()===p.hex.turns.join()&&lockActions(s,q).some(a=>actionId(a)===actionId(choice));
}
export function canEnterRemoteQuest(s,p){return !!p&&!isHomeTerritory(s,p.level)&&!p.bot&&!p.jailTurns&&!p.arrestGuard&&!p.dance&&s.dialogueTurn!==p.id&&!lootGuarded(s,p.level,p.pos);}
// Pure public action annotation. Clients see the required chance check BEFORE choosing;
// the server still resolves the actual authorized action and its random result.
export function rollRequirement(s,id,a){
 const p=s.players.find(x=>x.id===id);if(!p||!a)return null;
 if(['attack','attack-magic','subdue-enemy','cast-relic','guard-attack','guard-cast-relic','court-attack'].includes(a.kind))return 'd20 + weapon damage die';
 if(a.kind==='court-flee'||a.kind==='sneak-guard'||a.kind==='move'&&!p.mask&&p.level>=CASTLE_START&&guardBetween(s,p.level,p.pos,a.to))return 'd20';
 if(a.kind==='activity-chance-roll')return 'd6';
 if(a.kind==='activity-chance-coin')return 'coin toss';
 if(['fish-cast','fish-reel','activity-dart-throw','activity-hunt-follow'].includes(a.kind))return 'chance check';
 return null;
}
export function annotatedLegalActions(s,id){return legalActions(s,id).map(a=>{const roll=rollRequirement(s,id,a);return roll?{...a,rollRequirement:roll}:a;});}
// One committed rotation can skip empty alignments to reach the next legal outlet.
const OUTLET_ACTIONS=new Set(['move','embark-river','sneak-guard','merchant-return','unlock-sigil','retreat']);
function outletIds(actions){return new Set(actions.filter(a=>OUTLET_ACTIONS.has(a.kind)).map(a=>a.to));}
function smartRotationActions(s,p,actions){
 const rotate=actions.find(a=>a.kind==='rotate'&&a.to===p.pos);
 if(!s.smartRotation||!rotate)return actions;
 const current=outletIds(actions),origin=s.boards[p.level][p.pos];
 const probe=structuredClone(s),testTile=probe.boards[p.level][p.pos];
 for(let steps=1;steps<TURN;steps++){
  if(!rotationKeepsRoutes(s,p.level,p.pos,steps))continue;
  testTile.rotation=(origin.rotation+steps)%TURN;
  const next=outletIds(individualActions(probe,p.id));
  if([...next].some(to=>!current.has(to))){rotate.steps=steps;return actions;}
 }
 const result=actions.filter(a=>a!==rotate);
 if(current.size||result.some(a=>['enter-wilds','return-safe','stairs','ascend'].includes(a.kind)))return result;
 // Retrace only the actual incoming trail, never an unexplored or nonadjacent hex.
 // Check the simulated alignment against all normal movement restrictions.
 const back=p.inboundHex,board=probe.boards[p.level];
 if(back?.level!==p.level||back.arrived!==p.pos||!Number.isInteger(back.pos))return result;
 const side=DIRECTIONS.find(d=>chamberNeighbor(board,p.pos,d)===back.pos);
 if(!side||board[back.pos].void||board[back.pos].sigilSeal&&!board[back.pos].sigilSeal.open||guardBetween(s,p.level,p.pos,back.pos))return result;
 testTile.rotation=origin.rotation;
 testTile.mask|=rotateMask(side.bit,-testTile.rotation);
 const prior=board[back.pos];prior.mask|=rotateMask(side.back,-prior.rotation);
 if(individualActions(probe,p.id).some(a=>a.kind==='move'&&a.to===back.pos))result.push({kind:'retreat',to:back.pos});
 return result;
}
// Magical journeys bypass only the intended obstacle, not progress gates.
function magicTravelActions(s,p,actions){
 if(!actions.length||p.jailTurns||p.arrestGuard||p.dance||sealedObstacle(s,p.level,p.pos)||guidedActions(s,p))return [];
 if(p.level===FOREST_LEVEL&&s.opening&&(s.opening.safe.includes(p.pos)||!p.wildsUnlocked))return [];
 if(!p.pixieDust&&!hasFairyWater(p))return [];
 const board=s.boards[p.level],out=[];
 for(const d of DIRECTIONS){
  const to=chamberNeighbor(board,p.pos,d);
  if(to===null||p.level===FOREST_LEVEL&&s.opening?.safe.includes(to)||sealedObstacle(s,p.level,to)||lockedSigil(s,p.level,to))continue;
  const aligned=neighbors(s,p.level,p.pos).includes(to);
  for(const kind of ['pixie-flight','fairy-invisibility']){
   if(kind==='pixie-flight'?!p.pixieDust:(!hasFairyWater(p)||!aligned))continue;
   const probe=structuredClone(s),here=probe.boards[p.level][p.pos],there=probe.boards[p.level][to];
   if(kind==='pixie-flight'){
    here.mask|=rotateMask(d.bit,-here.rotation);there.mask|=rotateMask(d.back,-there.rotation);
   }else{
    const guard=guardBetween(probe,p.level,p.pos,to);
    if(guard)probe.guards=probe.guards.filter(n=>n.id!==guard.id);
   }
   if(individualActions(probe,p.id).some(a=>a.kind==='move'&&a.to===to))out.push({kind,to});
  }
 }
 return out;
}
export function raiseCastleAlert(s,p,n){
 if(p.level<CASTLE_START||p.level>=LEVELS||p.jailTurns||!n?.id)return false;
 p.castleAlert={source:n.id,level:p.level,pos:p.pos};
 log(s,(n.name||'Castle resident')+' called for the guard. Flee through an open exit or submit to arrest.');
 return true;
}
function castleReportRisk(s,p,n){
 if(p.level<CASTLE_START||p.level>=LEVELS||p.jailTurns||p.mask&&p.level===CASTLE_START+1&&p.pos===EXIT||pledgedTo(n,p.id)||n.politicalAlly===p.id)return false;
 const trust=trustOf(s,n.id,p.id),standing=p.reputation?.standings?.guard??0;
 if(trust>2&&standing>-4)return false;
 const risk=(2-Math.min(2,trust))*.15+Math.max(0,-standing-3)*.08+(n.loyal?.35:.0)+(n.courage??.4)*.25;
 return (npcRoll(s.seed,n.id+':report:'+p.id+':'+s.round)%100)/100<Math.min(.95,risk);
}
function castleFleeActions(s,p,source){
 if(p.level<CASTLE_START||p.level>=LEVELS||sealedObstacle(s,p.level,p.pos))return [];
 return passableNeighbors(s,p.level,p.pos).filter(to=>!occupied(s,p.level,to)&&!sealedObstacle(s,p.level,to)&&
  !(s.boards[p.level][to].grandChamber==='Masquerade Ball'&&!p.mask)&&
  !(p.level===LEVELS-1&&p.pos===STAIRS&&!p.crossedGears&&!s.gearsStopped))
  .map(to=>({kind:'court-flee',target:source,to}));
}
export function legalActions(s,id){
 const homeActor=s.players.find(p=>p.id===id);
 if(homeActor&&isHomeTerritory(s,homeActor.level))return privateHomeActions(s,homeActor,id);
 const alerted=active(s);
 if(alerted.id===id&&alerted.castleAlert&&alerted.castleAlert.level===alerted.level&&alerted.castleAlert.pos===alerted.pos&&
    !alerted.jailTurns&&s.phase==='playing'&&s.ap===1&&!s.dialogueTurn){
  const reporter=allNpc(s).find(n=>n.id===alerted.castleAlert.source);
  const fight=hasAttackGear(alerted)&&reporter&&reporter.hp>0&&sharingRoom(reporter,alerted)?
    courtResident(reporter)?[{kind:'court-attack',target:reporter.id}]:
    s.guards.includes(reporter)?[{kind:'guard-attack',target:reporter.id}]:[]:[];
  return [...castleFleeActions(s,alerted,alerted.castleAlert.source),...fight,...equipmentChoices(alerted),{kind:'court-surrender',target:alerted.castleAlert.source}];
 }
 const negotiating=active(s);if(negotiating?.marketQuote){
  if(s.phase!=='playing'||s.ap!==1||s.dialogueTurn||negotiating.id!==id)return [];
  return pendingMarketActions(s,negotiating,marketDeps(s));
 }
 const remote=active(s);if(remote.courtQuestion)return remote.id===id&&s.phase==='playing'&&s.ap===1&&!s.dialogueTurn&&remote.level===CASTLE_START+1&&remote.pos===EXIT&&!remote.jailTurns?courtQuestionChoices(s,remote):[];
 if(remote.id===id&&isRemoteQuest(s,remote)){
  if(s.phase!=='playing'||s.ap!==1||s.dialogueTurn||remote.jailTurns)return [];
  const target=questByKey(s,questMembership(s,id)),out=[{kind:'end'}];
  if(!target||!canEnterRemoteQuest(s,remote)||lootGuarded(s,target.q.level,target.q.pos))return out;
  if(target.type==='activity')out.push(...activityActions(s,remote,{canReceive}));
  if(target.type==='fish')out.push(...fishActions(s,remote,{canReceive}).filter(a=>!a.kind.startsWith('fish-buy-')));
  if(target.type==='puzzle'){const q=currentSide(s,remote);out.push(...sideChoices(q));if(mayClaimSide(s,remote,q))out.push({kind:'side-claim'});}
  return out;
 }

 const p=active(s),actions=restrictDisputedLoot(s,p,smartRotationActions(s,p,individualActions(s,id))).filter(a=>{
  if(['attack','attack-magic','subdue-enemy'].includes(a.kind)){
   const n=s.monsters.find(n=>n.id===a.target);if(!n||!hasAttackGear(p))return false;
   // Charged innate spells remain ranged; physical strikes, including the depleted
   // caster's dagger, require sharing the actual chamber. Relic casting is separate.
   return magicUser(p)&&(p.mana??12)>0||sameRoom(p,n);
  }
  return !['guard-attack','npc-fight','court-attack'].includes(a.kind)||hasAttackGear(p);
 });

 if(p.id===id&&p.arrestGuard&&p.level>=CASTLE_START&&p.level<LEVELS)return actions;
 if(p.id===id)actions.push(...magicTravelActions(s,p,actions));
 if(p.id===id&&actions.length&&s.ap===1&&!p.jailTurns&&!p.arrestGuard&&!p.dance&&magicUser(p)&&p.mana<p.maxMana&&!occupied(s,p.level,p.pos)&&groundManaIndex(s,p)>=0&&(!s.sharedLootClaims||(roomLootClaim(s,p.id,'stash-'+groundManaIndex(s,p))?.players.length||0)<2))actions.push({kind:'use-mana-crystal-here'});
 if(p.id===id&&s.phase==='playing'&&s.ap>0&&!s.dialogueTurn&&p.level===LEVELS-1&&(p.pos!==STAIRS||p.crossedGears||s.gearsStopped)){
  actions.push(...courtOptions(s,p));
 }
 if(p.id!==id||p.bot||p.jailTurns||!actions.length)return actions;
 if(!p.dance&&!s.dialogueTurn)actions.push(...consultOptions(s,p));
 const choices=actions.filter(a=>['turn-lock','open-hex','rotate-rune'].includes(a.kind));
 for(const q of s.players){
  if(q===p)continue;
  for(const choice of choices)if(matchingChoice(s,p,q,choice)){
   const offer=q.gateOffer;
   const key=choice.kind==='rotate-rune'?s.dragonPuzzle.dials.join():p.hex.turns.join();
   const fields={target:q.id,give:choice.kind,to:choice.to};
   if(offer?.target===p.id&&offer.key===key&&offer.kind===choice.kind&&offer.to===choice.to&&s.round-offer.round<3){
    actions.push({...fields,kind:'gate-accept'},{...fields,kind:'gate-decline'});
   }
   actions.push({...fields,kind:'gate-propose'});
  }
 }
 return actions;
}
function weaponChoices(p){
 if(magicUser(p))return [];const indexes=p.spareWeapons.map((rank,i)=>p.maxStrength>=weaponStrength(rank)?i:-1).filter(i=>i>=0);
 if(!indexes.length)return [];return indexes.length===1&&indexes[0]===0?[{kind:'equip-spare-weapon'}]:indexes.map(to=>({kind:'equip-spare-weapon',to}));
}
function equipmentChoices(p){
 const out=weaponChoices(p);
 if(!magicUser(p)&&p.weapon&&p.questWeapon)out.push({kind:'equip-carried-weapon'});
 if(p.blade&&!questBladeReady(p))out.push({kind:'equip-quest-blade'});
 if(p.lance&&!questLanceReady(p))out.push({kind:'equip-quest-lance'});
 if(p.fireMail&&!fireMailReady(p))out.push({kind:'equip-fire-mail'});
 if(questShieldReady(p))out.push({kind:'equip-quest-shield'});
 const helmets=(p.spareHelmets||[]).map((rank,i)=>p.race!=='Halfling'||rank<=1?i:-1).filter(i=>i>=0);for(const to of helmets)out.push(to===0?{kind:'equip-spare-helmet'}:{kind:'equip-spare-helmet',to});
 const armors=(p.spareArmor||[]).map((rank,i)=>p.race!=='Halfling'||rank<=1?i:-1).filter(i=>i>=0);
 for(const to of armors)out.push({kind:'equip-spare-armor',to});
 for(const [to] of (p.spareShields||[]).entries())out.push(to===0?{kind:'equip-spare-shield'}:{kind:'equip-spare-shield',to});
 return out;
}
function individualActions(s,id){
  if(s.dialogueTurn)return [];
  if(s.phase!=='playing'||active(s).id!==id)return [];
  const p=active(s),role=CLASSES[p.role],a=[{kind:'end'}];
  if(s.ap!==1)return [];
  if(p.jailTurns>0){if(p.keys>0&&p.custody!=='rack')a.push({kind:'jail-break'});return a;}
  const gear=equipmentChoices(p),guided=guidedActions(s,p);if(guided)return [...guided,...gear];
  if(p.level===LEVELS-1&&p.pos===STAIRS&&!s.gearsStopped&&!p.crossedGears){
    if(p.jewel)a.push({kind:'jam-gears'});
    a.push({kind:'dash-gears'});
    return a;
  }
  const ring=lockActions(s,p);
  if(p.level===CASTLE_START+1&&p.pos===EXIT&&p.mask){
    if(p.dance)return [{kind:'finish-dance'}];
    if(p.courtQuestion)return courtQuestionChoices(s,p);
    a.push(...courtChoices(s,p),...courtQuestionChoices(s,p));
    if(courtPassage(s,p)&&portalPosition(s,p.level)===EXIT&&nextPassageCredential(s,p)?.earned)a.push({kind:'stairs'});
    for(const to of neighbors(s,p.level,p.pos))a.push({kind:'move',to});
    return a;
  }
  if(p.level===0&&p.pos===STAIRS){
    if(!p.hex.wish&&!p.bot)allianceActions(s,p,ring);
    if(p.blade&&!p.hex.wish&&!p.hex.turns.some(Boolean)&&nextPassageCredential(s,p)?.earned)ring.push({kind:'stairs'});
    if(!p.hex.wish)ring.push(...gear);
    if(p.gold&&!p.hex.tip&&!p.hex.wish)ring.push({kind:'buy-information',target:s.guards.find(g=>g.level===0).id});
    return [...a,...ring,...healingActions(s,p)];
  }
  if(ring.length)return [...a,...ring,...gear,...healingActions(s,p)];
  const arrest=s.guards.find(g=>g.id===p.arrestGuard&&hostileGuard(g));
  const focused=guardEncounterAt(s,p);
  if(arrest)return [...(focused?.phase==='bribe'?[]:[{kind:'guard-attack',target:arrest.id},...gear]),...castleFleeActions(s,p,arrest.id),{kind:'submit-jail',target:arrest.id}];
  if(focused){
    const {g,phase}=focused, target=g.id;
    const fight={kind:'guard-attack',target}, withdraw={kind:'guard-withdraw',target};
    if(phase==='fight')return [fight,...(canRelicCast(p)?[{kind:'guard-cast-relic',target}]:[]),{kind:'submit-jail',target},...restorativeChoices(p).map(a=>({...a,target})),...gear,...healingActions(s,p)];
    const offers=rivalDefender(s,p,g)?[]:guardOffers(p,g);
    if(phase==='bribe')return [...offers,withdraw];
    return [fight,...gear,...offers,withdraw,...(p.gold>=INFORMATION_FEE&&speakingInformants(s,p).includes(g)?[{kind:'buy-information',target}]:[])];
  }
  const threats=p.mask&&p.level===CASTLE_START+1&&p.pos===EXIT?[]:s.monsters.filter(n=>attackingMonster(s,p,n));
  if(threats.length){
    const responses=threats.flatMap(n=>monsterResponseActions(s,p,n));responses.push(...gear,{kind:'end'});
    responses.push(...restorativeChoices(p).map(a=>({...a,target:threats[0].id})),...healingActions(s,p));
    // Defensive preparation spends a turn and never disengages a speaking humanoid foe.
    for(const to of passableNeighbors(s,p.level,p.pos))if(!occupied(s,p.level,to)&&!(p.level===FOREST_LEVEL&&s.boards[p.level][to].terrain==='river'&&!p.riverVoyage))responses.push({kind:'move',to});
    if(threats.every(n=>!noBarterMonster(n))){
      if(ordinaryFlaskIndex(p)>=0)responses.push({kind:'drink'});
      if(p.food>0&&(p.hp<p.maxHp||p.strength<p.maxStrength||p.energy<12))responses.push({kind:'eat'});
    }
    return responses;
  }
  if(p.level!==FOREST_LEVEL)a.push(...armorActions(s,p));
  if(!p.bot&&!tile(s,p).searchedCache&&!lootGuarded(s,p.level,p.pos))a.push({kind:'search-cache'});
  if(tile(s,p).keyedPassage&&!tile(s,p).keyedPassage.open&&p.keys>0&&!lootGuarded(s,p.level,p.pos))a.push({kind:'unlock-keyed-passage'});
  if(!lootGuarded(s,p.level,p.pos))a.push(...fishActions(s,p,{canReceive}));
  if(!p.bot&&!lootGuarded(s,p.level,p.pos)){
   a.push(...activityActions(s,p,{canReceive}));
   const side=currentSide(s,p);
   if(side){a.push(...sideChoices(side));if(mayClaimSide(s,p,side))a.push({kind:'side-claim'});}
  }
  if(tile(s,p).maskSeller&&(!p.mask||p.mask<3&&!p.danced)){
   if(p.gold<9)a.push({kind:'earn-mask-fee'});
   masks.forEach((m,to)=>{if(to+1>(p.mask||0)&&p.gold>=m.price)a.push({kind:'buy-mask',to})});
  }
  if(p.level===1&&p.pos===s.dragonPuzzle.pos&&s.dragonPuzzle.solved&&!questShieldReady(p)&&(!p.shield||shieldCondition(p)<13))a.push({kind:'reforge-shield'});
  if(tile(s,p).fireMail&&!p.fireMail)a.push({kind:'take-fire-mail'});
  if(p.keys>0&&coCellmates(s,p).some(n=>n.seer))a.push({kind:'free-seer'});
  if(!p.bot)a.push(...scryActions(s,p));
  if(magicUser(p)&&p.mana<p.maxMana&&p.manaCrystals>0)a.push({kind:'use-mana-crystal'});
  if(p.seerStone&&!p.bot)for(const t of s.boards[p.level])if(!t.void&&t.id!==p.pos)a.push({kind:'scry',to:t.id});
  const trial=availableTrial(s,p);
  if(trial&&!p.bot){if(trial.solved){if(canReceive(p,trial.reward))a.push({kind:'trial-claim'});}else trial.choices.forEach((_,to)=>a.push({kind:'trial-answer',to}));}
  for(const give of ['flask','mushroom'])if(hasUnidentified(p,give))a.push({kind:'identify-supply',give});
  if(p.level!==FOREST_LEVEL&&!p.bot&&p.gold>=INFORMATION_FEE){
    for(const n of speakingInformants(s,p))if(!RESOURCE_TOPICS[n.species])a.push({kind:'buy-information',target:n.id});
    // Magical guides exchange earned deeds and appropriate goodies, not bribes or fees.
  }
  if(p.level!==0)for(const n of speakingInformants(s,p).filter(n=>!isMagical(n))){
    if(peekDrop(p,'food'))a.push({kind:'barter-information',target:n.id,give:'food'});
    const flask=peekDrop(p,'flask');if(flask)a.push({kind:'barter-information',target:n.id,give:'flask'});
    if(p.level===FOREST_LEVEL&&currencyMushrooms(p)>0)a.push({kind:'barter-information',target:n.id,give:'mushroom'});
  }
  for(const n of s.monsters.filter(n=>canGuideResource(s,p,n))){
    if(eligibleDeeds(p,n).length)a.push({kind:'ask-magic-reward',target:n.id});
    for(const give of magicalOfferKinds(p))if(goodieKind(n,peekDrop(p,give))&&!(p.deeds??[]).some(d=>d.key==='goodie:'+n.id+':'+give))a.push({kind:'magic-gift',target:n.id,give});
    const to=guideRotation(s,p,n);if(to!==null)a.push({kind:'guide-passage',target:n.id,to,dir:1});
  }
  for(const guard of s.guards)if(guard.disposition==='subdued'&&guard.defeatedBy===p.id&&guard.level===p.level&&(guard.a===p.pos||guard.b===p.pos))a.push({kind:'spare-guard',target:guard.id},{kind:'request-guard-loyalty',target:guard.id},{kind:'finish-guard',target:guard.id});
  if(p.food>0&&(p.hp<p.maxHp||p.strength<p.maxStrength||p.energy<12||(p.healthMeter??48)<48))a.push({kind:'eat'});
  if(p.fishingCatch>0&&(p.hp<p.maxHp||p.strength<p.maxStrength||p.energy<12||(p.healthMeter??48)<48))a.push({kind:'eat-stored-fish'});
  if(ordinaryFlaskIndex(p)>=0)a.push({kind:'drink'});
  if(p.venom&&p.flasks.some(x=>x?.known===true&&x.contents==='healing-potion'))a.push({kind:'combat-recover',give:'potion'});
  if(p.mushrooms?.length)a.push({kind:'eat-mushroom'});
  if(p.ale>0&&p.energy<12)a.push({kind:'drink-ale'});
  if(p.flint>0&&(!p.activeTorch?.lit)&&((p.activeTorch?.fuel??0)>0||p.torches?.some(t=>t.fuel>0)))a.push({kind:'light-torch'});
  if(p.activeTorch?.lit)a.push({kind:'snuff-torch'});
  a.push(...gear);
  for(const merchant of s.merchants)if(sameRoom(merchant,p)&&!occupied(s,p.level,p.pos)){
    a.push({kind:'talk-merchant',target:merchant.id});
    // Emergency labor at the safe village prevents permanent venom softlocks.
    if(s.opening&&p.level===FOREST_LEVEL&&s.opening.safe.includes(p.pos)&&p.venom&&(merchant.introMerchant||merchant.villageVendor)&&!p.flasks.some(x=>x?.known===true&&x.contents==='healing-potion')&&(p.gold<1&&currencyMushrooms(p)<1||!marketGoods(merchant,true).some(x=>x.item.kind==='flask'&&x.item.known&&x.item.contents==='healing-potion')))a.push({kind:'work-for-antidote',target:merchant.id});
    if((!p.bot||s.opening&&(merchant.introMerchant||merchant.villageVendor))&&!merchant.maskSeller)a.push(...marketActions(s,p,merchant,marketDeps(s)));
    if(trustOf(s,merchant.id,p.id)<=2||p.tradedMerchants.includes(merchant.id)||!npcItems(merchant).some(i=>i.kind==='spell'))continue;
    if((p.level===FOREST_LEVEL?currencyMushrooms(p):p.gold)>=merchantPrice(merchant)&&canReceive(p,{kind:'spell',rank:merchant.rank}))a.push({kind:'buy-spell',target:merchant.id});
    if(p.spareWeapons.length&&p.spareWeapons[0]>=Math.max(1,merchant.rank-1)&&canReceive({...p,spareWeapons:p.spareWeapons.slice(1)},{kind:'spell',rank:merchant.rank}))a.push({kind:'trade-spell',target:merchant.id});
  }
  const current=tile(s,p);
  if(current.torch?.fuel>0&&canReceive(p,{kind:'torch',fuel:current.torch.fuel}))a.push({kind:'take-torch'});
  if(current.waterFeature&&canReceive(p,fountainSupply(current)))a.push({kind:'draw-water'});
  if(p.flasks.length)for(const n of s.monsters)if(!isMagical(n)&&n.species==='fairy'&&n.hp>0&&sameRoom(n,p)&&(n.disposition==='friendly'||n.disposition==='allied'))a.push({kind:'supply-fairy-water',target:n.id});
  if(!lootGuarded(s,p.level,p.pos)){
    if(canCollectRoom(p,current))a.push({kind:'collect'});
    for(const loot of lootChoices(s,p,current)){
      if(p.bot){
       // A bot may deliberately acquire a visible weapon instead of filling its bag
       // with earlier bulk loot. This is the same validated pickup/exchange as humans.
       if(magicUser(p)||p.weapon||p.spareWeapons.length||loot.item.kind!=='weapon')continue;
       if(!loot.blocked)a.push({kind:'grab-item',target:loot.key});
       else for(const give of ['gem','ale','scry-relic','flask','food','mushroom']){
        const copy=structuredClone(p),removed=removeItem(copy,give);
        if(removed&&receive(copy,loot.item))a.push({kind:'swap-room-item',target:loot.key,give});
       }
       continue;
      }
      if(!loot.blocked)a.push({kind:'grab-item',target:loot.key});
      if(['food','flask','mushroom'].includes(loot.item.kind)&&loot.item.contents!==FAIRY_WATER)a.push({kind:'use-room-item',target:loot.key});
      // Only offer real exchanges where replacing one owned item results in valid capacity.
      if(loot.blocked)for(const give of [...dropKinds.filter(k=>k!=='bag'),'small-bag','large-bag']){
        const copy=structuredClone(p), removed=removeItem(copy,give);
        if(removed&&receive(copy,loot.item))a.push({kind:'swap-room-item',target:loot.key,give});
      }
      for(const q of s.players)if(q.id!==id&&allied(s,id,q.id)&&sameRoom(q,p)&&!q.jailTurns&&!q.arrestGuard&&canReceive(q,loot.item))
        a.push({kind:'give-room-item',target:loot.key,give:q.id});
      for(const q of s.players)if(groundTradeChoice(s,p,loot.key,q)&&!s.tradeOffers.some(x=>x.from===id&&x.to===q.id||x.to===id&&x.from===q.id))for(const want of TRADE_KINDS)if(loot.item.kind!=='relic'||want!=='relic')a.push({kind:'player-trade-ground-offer',target:loot.key,give:q.id,want});
      for(const n of allNpc(s))if(hiredTo(n,id)&&(n.courierCredit||0)>0&&sharingRoom(n,p)&&n.hp>0&&!n.departure&&(!n.cargoOwner||n.cargoOwner===id)&&
        trustOf(s,n.id,p.id)>2&&!occupied(s,p.level,p.pos)&&courierCanCarry({...n,cargo:n.cargo??[]},loot.item))
        a.push({kind:'cargo-room-item',target:loot.key,give:n.id});
    }
    if(current.bags.some(b=>canReceive(p,{kind:'bag',capacity:b.capacity})))a.push({kind:'collect-bag'});
    if(current.food||current.stash.some(x=>x.kind==='food'&&eligibleReward(p,x)))a.push({kind:'eat-here'});
    if(current.flask||current.stash.some(x=>x.kind==='flask'&&x.contents!==FAIRY_WATER&&eligibleReward(p,x)))a.push({kind:'drink-here'});
    if(current.stash.some(x=>x.kind==='mushroom'&&eligibleReward(p,x)))a.push({kind:'eat-mushroom-here'});
  }
  for(const kind of [...dropKinds,'small-bag','large-bag'])if(peekDrop(p,kind))a.push({kind:'drop-'+kind});
  for(const npc of allNpc(s))if(hiredTo(npc,id)&&sharingRoom(npc,p)&&npc.hp>0&&!npc.departure){
    npc.cargo??=[];

    for(const kind of TRADE_KINDS){const item=peekDrop(p,kind);if(npc.cargoOwner&&npc.cargoOwner!==id)continue;if((npc.courierCredit||0)>0&&trustOf(s,npc.id,p.id)>2&&item&&courierCanCarry(npc,item))a.push({kind:'cargo-'+kind,target:npc.id});}
    if(npc.cargo.length&&(!npc.cargoOwner||npc.cargoOwner===id)&&canReceive(p,npc.cargo[0]))a.push({kind:'cargo-request',target:npc.id});
    if(p.gold>=1&&trustOf(s,npc.id,p.id)>2&&npc.supplies>0&&canReceive(p,{kind:'food'})&&!occupied(s,p.level,p.pos))a.push({kind:'hire-courier-food',target:npc.id});
  }
  if(!p.bot&&canPayCourier(p)){for(const n of courierCandidates(s,p))a.push({kind:'hire-courier',target:n.id});for(const n of allNpc(s).filter(n=>hiredTo(n,id)&&sharingRoom(n,p)&&n.hp>0&&!n.departure))if((n.courierCredit||0)<=9)a.push({kind:'renew-courier',target:n.id});}
  for(const n of allNpc(s).filter(n=>hiredTo(n,id)&&sharingRoom(n,p)&&n.hp>0))a.push({kind:'dismiss-courier',target:n.id});
  for(const n of allNpc(s).filter(n=>!hiredTo(n,id)&&!n.protestCargo&&n.cargoOwner===id&&sharingRoom(n,p)&&n.hp>0))if(n.cargo?.length&&canReceive(p,n.cargo[0]))a.push({kind:'cargo-request',target:n.id});
  for(const n of s.prisoners)if(courtResident(n)&&n.status==='free'&&sameRoom(n,p)&&n.hp<=0&&n.subduedBy===p.id)
    a.push({kind:'court-spare',target:n.id},{kind:'court-finish',target:n.id});
  for(const n of s.prisoners)if(n.status==='free'&&sameRoom(n,p)&&!occupied(s,p.level,p.pos)&&(!courtResident(n)||n.hp>0)){if(courtResident(n)&&!pledgedTo(n,p.id)&&n.politicalAlly!==p.id)a.push({kind:'court-attack',target:n.id});a.push({kind:courtResident(n)?'talk-court-resident':'talk-prisoner',target:n.id});if(noble(n)){
      if(!n.politicalAlly)a.push({kind:'enlist-noble',target:n.id});
      if(n.politicalAlly===p.id&&localInformation(s,p,n))a.push({kind:'loyal-noble-information',target:n.id});
      for(const give of TRADE_KINDS.filter(kind=>kind!=='relic'&&!['food','flask'].includes(kind))){
       const item=peekDrop(p,give);if(item&&addNpcGood(structuredClone(n),item)&&localInformation(s,p,n))
        a.push({kind:'barter-information',target:n.id,give});
      }
    }
    if(!noble(n)&&p.gold>=2&&!pledgedTo(n,p.id)&&companyCandidates(s,p).includes(n))
      a.push({kind:knave(n)?'buy-knave-loyalty':'buy-prisoner-loyalty',target:n.id});if(n.releaseUntil>=s.round)a.push({kind:'release-cellmate',target:n.id});}
  for(const npc of s.prisoners)if(npc.status==='free'&&npc.role==='guide'&&sameRoom(npc,p)&&p.gold>=1&&!occupied(s,p.level,p.pos)&&s.round-npc.lastClueRound>=1)a.push({kind:'hire-guide',target:npc.id});
  if(current.prisoner&&!occupied(s,p.level,p.pos)){
    a.push({kind:'talk-prisoner',target:current.prisoner});
    if(p.gold>=1&&!p.paidPrisoners.includes(current.prisoner))a.push({kind:'prisoner',target:current.prisoner});
    if(p.keys>0)a.push({kind:'free-prisoner',target:current.prisoner});
    if(p.food>0)a.push({kind:'feed-prisoner',target:current.prisoner});
  }
  if(p.gold>=1&&!occupied(s,p.level,p.pos)&&adventurerTarget(s,p)){
    const informants=[
      ...(current.prisoner?[current.prisoner]:[]),
      ...s.merchants.filter(m=>sameRoom(m,p)).map(m=>m.id),
      ...s.prisoners.filter(n=>n.status==='free'&&n.role!=='hostile'&&sameRoom(n,p)).map(n=>n.id)
    ];
    for(const informant of informants)if(!p.paidDirections.includes(informant))a.push({kind:'ask-adventurer',target:informant});
  }
  for(const m of s.monsters)if(m.disposition==='subdued'&&m.subduedBy===p.id&&reachable(s,p,m,role.range)){a.push({kind:'spare',target:m.id});if(isGuardActor(m)&&!m.miniBoss)a.push({kind:'request-loyalty',target:m.id});if(!isImmortal(m))a.push({kind:'finish',target:m.id});}
  if(!p.bot){
    a.push(...companyOptions(s,p));
    for(const n of relationshipNPCs(s,p)){
      if(n.mercyTo===p.id&&pledgedTo(n,p.id)&&!n.departure){if(s.monsters.includes(n))a.push({kind:'mercy-release',target:n.id});if(!noBarterMonster(n))a.push({kind:'mercy-clue',target:n.id});}
      if(!n.departure){a.push({kind:'npc-sever',target:n.id});if(n.betrayal===p.id)a.push({kind:'npc-fight',target:n.id});}
      else if(n.departure.partner===p.id){
        a.push({kind:'npc-let-go',target:n.id},{kind:'npc-fight',target:n.id});
        if(n.departure.choice==='begs-stay')a.push({kind:'npc-keep',target:n.id});
        if(n.departure.choice==='wants-leave')a.push({kind:'npc-plead',target:n.id});
      }
    }
    for(const n of s.monsters)if(n.hp>0&&(isMagical(n)||!noBarterMonster(n))&&n.species&&sameRoom(n,p))a.push({kind:'talk-creature',target:n.id});
    for(const n of s.monsters)if(n.hp>0&&n.type!=='boss'&&!isMagical(n)&&noBarterMonster(n)&&sameRoom(n,p))a.push({kind:'read-creature',target:n.id});
    const offer=p.npcOffer;
    if(offer&&validNpcOffer(s,p,offer)){
      a.push({kind:'npc-trade-decline',target:offer.target});
      if(exchangeNpc(s,p,offer,false))a.push({kind:'npc-trade-accept',target:offer.target});
    }else for(const n of tradeNpcCandidates(s,p))for(const give of isMagical(n)?magicalOfferKinds(p):TRADE_KINDS)if(isMagical(n)?goodieKind(n,peekDrop(p,give)):(p.level!==FOREST_LEVEL||give!=='relic'||merchantCourier(n))&&peekDrop(p,give))a.push({kind:'npc-trade-request',target:n.id,give});
  }
  const sealed=sealedObstacle(s,p.level,p.pos);
  const gateTrial=currentTrial(s,p);
  if(!sealed)for(const to of neighbors(s,p.level,p.pos)){
    if(gateTrial&&!p.forestTrials[gateTrial.id].done&&to!==p.forestEntry)continue;
    if(lockedSigil(s,p.level,to)){const symbol=s.boards[p.level][to].sigilSeal.symbol;if((p.sigils||[]).includes(symbol))a.push({kind:'unlock-sigil',to,give:symbol});continue;}
    if(s.boards[p.level][to].grandChamber==='Masquerade Ball'&&!p.mask){if(!p.bot)a.push({kind:'attempt-unmasked-ball',to});continue;}
    const guard=guardBetween(s,p.level,p.pos,to);
    if(guard&&p.race==='Halfling'&&!p.guardWithdrawn?.[guard.id]){a.push({kind:'sneak-guard',target:guard.id,to});continue;}
    if(!guard||p.level>=CASTLE_START&&p.level<LEVELS-1&&(p.mask||(s.round+p.pos+to)%2===0)){
      if(p.level===FOREST_LEVEL&&s.boards[p.level][to].terrain==='river'&&!p.riverVoyage){
        if(currencyMushrooms(p)>0)a.push({kind:'embark-river',to});
      }else a.push({kind:'move',to});
    }
  }
  const reachableGuards=s.guards.filter(g=>g.level===p.level&&(g.a===p.pos||g.b===p.pos)&&(nearbyGuards(s,p).includes(g)||rivalDefender(s,p,g)));
  for(const guard of reachableGuards){
    if(p.guardWithdrawn?.[guard.id]){
      if(!passableNeighbors(s,p.level,p.pos).length)a.push({kind:'submit-jail',target:guard.id});
      continue;
    }
    a.push({kind:'talk-guard',target:guard.id});
    if(p.flasks.length)a.push({kind:'offer-flask',target:guard.id});
    a.push({kind:'guard-attack',target:guard.id});if(canRelicCast(p))a.push({kind:'guard-cast-relic',target:guard.id});
    if(p.gold>=guard.bribe&&!guard.refused&&!rivalDefender(s,p,guard))a.push({kind:'guard-bribe',target:guard.id});
    if(!rivalDefender(s,p,guard))a.push(...guardOffers(p,guard));
  }
  allianceActions(s,p,a);
  for(const other of s.players)if(other.id!==id&&sameRoom(p,other)&&!other.jailTurns&&!other.arrestGuard){
    const incoming=s.tradeOffers.find(x=>!x.groundKey&&x.from===other.id&&x.to===id&&tradeValid(s,x));
    const sent=s.tradeOffers.find(x=>x.from===id&&x.to===other.id&&tradeValid(s,x));
    if(incoming){a.push({kind:'player-trade-decline',target:other.id});if(tradeExchange(s,incoming))a.push({kind:'player-trade-accept',target:other.id});}
    if(sent)a.push({kind:'player-trade-cancel',target:other.id});
    else if(!incoming&&!p.bot)for(const give of TRADE_KINDS)if(peekDrop(p,give))for(const want of TRADE_KINDS)if(give!=='relic'||want!=='relic')
      a.push({kind:'player-trade-offer',target:other.id,give,want});
  }
  for(const other of s.players)if(other.id!==id&&sameRoom(p,other)&&allied(s,id,other.id)){
    if(p.food>0&&canReceive(other,{kind:'food'}))a.push({kind:'give-food',target:other.id});
    if(p.flasks.length>0&&canReceive(other,{kind:'flask',contents:p.flasks[0]}))a.push({kind:'give-flask',target:other.id});
    if(p.spareWeapons.length&&canReceive(other,{kind:'weapon',rank:p.spareWeapons[0]}))a.push({kind:'give-weapon',target:other.id});
    if(p.spareSpells.length&&canReceive(other,{kind:'spell',rank:p.spareSpells[0]}))a.push({kind:'give-spell',target:other.id});
  }
  for(let to=0;to<COUNT;to++){
    if(!sealed&&!s.shifted&&s.boards[p.level][to]?.id===to&&!s.boards[p.level][to].void&&to===p.pos&&(s.smartRotation||rotationKeepsRoutes(s,p.level,to))){
      a.push({kind:'rotate',to,dir:1});
    }
  }
  for(const m of s.monsters)if(m.id!=='boss'&&(hostileGuard(m)||rivalDefender(s,p,m))&&knownTo(s,p,m.level,m.pos)&&reachable(s,p,m,role.range)&&canStrike(p,m)){a.push({kind:'attack',target:m.id});if(canRelicCast(p)&&m.appearance!=='dragon')a.push({kind:'cast-relic',target:m.id});if(m.type!=='boss'&&m.hp<=strikeDamage(p,m))a.push({kind:'subdue-enemy',target:m.id});}
  if(p.flasks.length)for(const m of s.monsters)if(m.id!=='boss'&&!noBarterMonster(m)&&!wildlife(m)&&(hostileGuard(m)||rivalDefender(s,p,m))&&sameRoom(p,m))a.push({kind:'offer-flask',target:m.id});
  for(const m of s.monsters)if(goblinParley(m)&&hostileGuard(m)&&sameRoom(p,m)){if(p.gold>0)a.push({kind:'pacify-monster',target:m.id,give:'relic'});if(p.food>0)a.push({kind:'pacify-monster',target:m.id,give:'food'});}
  for(const m of s.monsters)if(m.species==='crocodile'&&m.hp>0&&hostileGuard(m)&&sameRoom(p,m)&&p.food>0)a.push({kind:'feed-crocodile',target:m.id});
  if(!p.bot)for(const m of s.monsters)if(isMagical(m)&&m.id!=='fairy-queen'&&m.hp>0&&sameRoom(m,p))a.push({kind:'attack-magic',target:m.id});
  a.push(...healingActions(s,p));
  if(dragonGateReady(s,p)){if(!s.dragonPuzzle.solved)for(let i=0;i<3;i++)a.push({kind:'rotate-rune',to:i,dir:1});else if(!s.dragonPuzzle.questSigilHolder&&(!s.dragonPuzzle.contributors?.length||s.dragonPuzzle.contributors.includes(p.id))||cacheRemaining(s,p).some(i=>canReceive(p,i)))a.push({kind:'claim-dragon-cache'});}
  if(p.level===FOREST_LEVEL&&s.forest){a.push(...trialActions(s,p));if(p.pos===s.forest.queen&&!p.ankh)a.push({kind:'talk-queen',target:'fairy-queen'});if(p.ankh&&p.pos===s.forest.gate&&nextPassageCredential(s,p)?.earned)a.push({kind:'stairs'});}
  if(p.level<LEVELS-1&&portalPosition(s,p.level)===p.pos&&nextPassageCredential(s,p)?.earned)a.push({kind:'stairs'});if(p.pos===STAIRS&&p.level>1&&(p.level===DRAGON_LEVEL||portalPosition(s,p.level)!==null)&&portalPosition(s,p.level-1)!==null)a.push({kind:'ascend'});
  const king=s.monsters.find(m=>m.id==='boss');
  if(king&&sameRoom(p,king)&&kingDecision(s,p)==='hold')a.push({kind:'petition-crown',target:king.id});
  if(s.opening&&p.level===FOREST_LEVEL){
   if(p.pos===s.opening.merchant&&p.openingDone){
    if(needsHomeRecovery(s,p))a.push({kind:'return-home',target:s.opening.merchantId});
    if(p.wildsUnlocked)a.push({kind:'enter-wilds',to:s.opening.layout==='hub'?s.opening.wilds:p.pos});
    else if(mayPayWilds(s,p)){if(currencyMushrooms(p)>0)a.push({kind:'pay-wilds',target:s.opening.merchantId,give:'mushroom'});if(p.gold>0)a.push({kind:'pay-wilds',target:s.opening.merchantId,give:'relic'});}
   }
   if(p.pos===s.opening.wilds&&p.wildsUnlocked)a.push({kind:'return-safe',to:p.pos});
  }
  if(s.opening&&p.level===FOREST_LEVEL&&p.pos===s.opening.forage&&!p.forageBagFound&&canReceive(p,{kind:'bag',capacity:6}))a.push({kind:'forage-bag',to:p.pos});
  return restrictOpeningActions(s,p,a);
}
export function actionId(a){return [a.kind,a.to??'',a.dir??'',a.target??'',a.give??'',a.want??''].join(':');}
function lootItems(t,p=null){
  const gear=item=>p?chestEquipment(t,p,item):item;
  return [...(t.gold?[{kind:'relic',qty:1}]:[]),
    ...(t.weapon?[gear({kind:'weapon',rank:t.weapon})]:[]),...(t.spell?[gear({kind:'spell',rank:t.spell})]:[]),
    ...(t.armor?[gear({kind:'armor',rank:t.armor})]:[]),...(t.food?[{kind:'food'}]:[]),
    ...(t.flask?[{kind:'flask',contents:t.flask}]:[]),...(t.key?[{kind:'key'}]:[]),...t.stash.filter(item=>!p||eligibleReward(p,item))];
}
function ordinaryChest(t,p){return !!(t.gold||t.weapon||t.spell||t.armor||t.key||t.bags?.length||t.stash?.some(item=>p?eligibleReward(p,item):!item.rewardOwners));}
function chestCount(s,p,t,level){return Number(t.stash?.some(item=>item.rewardOwners&&eligibleReward(p,item)))+(t.alliedChests?.filter(c=>c.owner===p.id&&c.items.length).length??0);}
function ownedChest(t,p){return t.alliedChests?.find(c=>c.owner===p.id&&c.items.length);}
function canCollectRoom(p,t){const chest=ownedChest(t,p);return chest?chest.items.some(i=>canReceive(p,i)):hasReceivableLoot(p,t);}
// Each key names an exact source within the current authoritative room/revision.
function lootChoices(s,p,t){
 const chest=ownedChest(t,p),list=[];
 const protectedRoom=p.jailTurns?'jailed':lootGuarded(s,p.level,p.pos)?'room-guarded':null;
 const add=(key,item,kind=item.kind,count=item.qty??1)=>{
   if(!item)return;
   const one=item.kind==='relic'?{...item,qty:1}:item;
   list.push({key,item:one,displayKind:kind,count,blocked:protectedRoom||receiveBlock(p,one)});
 };
 if(chest){
  chest.items.forEach((item,index)=>add('private-'+index,item,item.kind));
  return list;
 }
 if(t.gold)add('field-gold',{kind:'relic',qty:1},'relic',t.gold);
 for(const [field,item] of [['weapon',{kind:'weapon',rank:t.weapon}],['spell',{kind:'spell',rank:t.spell}],['armor',{kind:'armor',rank:t.armor}],
   ['food',{kind:'food'}],['flask',{kind:'flask',contents:t.flask}],['key',{kind:'key'}]])if(t[field])add('field-'+field,chestEquipment(t,p,item));
 t.stash.forEach((item,index)=>{if(eligibleReward(p,item))add('stash-'+index,item);});
 t.bags.forEach((bag,index)=>add('bag-'+index,{kind:'bag',capacity:bag.capacity}));
 return list;
}
/** Identify the same physical, public item, with eligibility based on the initiator's chest projection. */
export function roomLootClaim(s,from,key){
 const p=s.players.find(x=>x.id===from);
 if(!p||p.jailTurns||isRemoteQuest(s,p))return null;
 const picked=lootChoices(s,p,tile(s,p)).find(x=>x.key===key);
 if(!picked||picked.blocked||key.startsWith('private-')||picked.item.rewardOwners||!compatibleLoot(p,picked.item))return null;
 const eligible=s.players.filter(q=>{
  if(q.level!==p.level||q.pos!==p.pos||q.jailTurns||q.arrestGuard||isRemoteQuest(s,q)||!compatibleLoot(q,picked.item))return false;
  const other=lootChoices(s,q,tile(s,q)).find(x=>x.key===key);
  return !!other&&!other.blocked&&!other.item.rewardOwners&&other.item.kind===picked.item.kind&&other.item.rank===picked.item.rank;
 });
 const ordered=s.players.slice(s.turn).concat(s.players.slice(0,s.turn));
 return {players:ordered.filter(q=>eligible.includes(q)).map(q=>q.id),item:itemLabel(picked.item)};
}
function restrictDisputedLoot(s,p,actions){
 if(!s.sharedLootClaims||guidedActions(s,p))return actions;
 const choices=lootChoices(s,p,tile(s,p));
 // A direct use or transfer can be attempted even with full hands; do not
 // let lack of personal carrying capacity bypass another adventurer's claim.
 const direct=new Set(['use-room-item','swap-room-item','give-room-item','cargo-room-item']);
 actions=actions.filter(a=>{
  if(!direct.has(a.kind))return true;
  const choice=choices.find(x=>x.key===a.target);
  if(!choice||choice.item.rewardOwners||choice.key.startsWith('private-'))return true;
  return !otherGroundClaim(s,p,choice,a.kind==='give-room-item'?a.give:null);
 });
 if(!actions.some(a=>['collect','grab-item','collect-bag','use-room-item','eat-here','drink-here','eat-mushroom-here','use-mana-crystal-here'].includes(a.kind)))return actions;
 const disputed=choices.filter(x=>(roomLootClaim(s,p.id,x.key)?.players.length||0)>1||!x.key.startsWith('private-')&&!x.item.rewardOwners&&otherGroundClaim(s,p,x));
 if(!disputed.length)return actions;
 const keys=new Set(disputed.filter(x=>(roomLootClaim(s,p.id,x.key)?.players.length||0)>1).map(x=>x.key));
 const result=actions.filter(a=>!['collect','collect-bag','eat-here','drink-here','eat-mushroom-here','use-mana-crystal-here'].includes(a.kind)&&!(direct.has(a.kind)&&keys.has(a.target)));
 // Bots can select exactly one item instead of the old bulk collection.
 if(p.bot)for(const c of choices)if(!c.blocked&&compatibleLoot(p,c.item)&&!result.some(a=>a.kind==='grab-item'&&a.target===c.key))result.push({kind:'grab-item',target:c.key});
 return result;
}
export function awardClaimLoot(s,id,key){
 const p=s.players.find(x=>x.id===id);
 if(!p)throw Error('Loot claimant is no longer in the campaign.');
 grabLoot(s,p,key);
}
function takeRoomLoot(s,p,key){
 const t=tile(s,p);
 const chosen=lootChoices(s,p,t).find(x=>x.key===key);
 if(!chosen||p.jailTurns||lootGuarded(s,p.level,p.pos))throw new Error('That selected item is not accessible right now.');
 const [source,slot]=key.split('-');
 if(source==='field'||source==='stash'&&!t.stash[Number(slot)]?.groundStash||source==='bag')sealChestProfile(t,p);
 if(source==='field'){
  if(slot==='gold')t.gold--;
  else t[slot]=slot==='flask'?null:['weapon','spell','armor'].includes(slot)?0:false;
 }else{
  const pool=source==='private'?ownedChest(t,p).items:source==='bag'?t.bags:t.stash;
  const index=Number(slot),entry=pool[index];
  if(entry.kind==='relic'&&entry.qty>1)entry.qty--;
  else pool.splice(index,1);
  if(source==='bag'||chosen.item.kind==='bag')for(const item of entry.contents||[])t.stash.push(item);
 }
 return {...chosen,fromChest:source==='private'||!!chosen.item.rewardOwners,privateLoot:source==='private'||!!chosen.item.rewardOwners};
}
function grabLoot(s,p,key){
 const chosen=lootChoices(s,p,tile(s,p)).find(x=>x.key===key);
 if(!chosen||chosen.blocked)throw new Error('That selected item cannot be carried right now.');
 const taken=takeRoomLoot(s,p,key);
 if(!receive(p,taken.item))throw new Error('That selected item cannot be carried right now.');
 noteAcquisition(s,p,taken.item,taken.fromChest,taken.privateLoot);
 log(s,p.name+' grabbed '+itemLabel(taken.item)+'.');
}
// A ground barter must not pull items out of sealed or private chests, or bypass
// a shared claim. Carrying capacity of the offered item is irrelevant: it never
// enters the player's bag. The requested ware is checked independently.
function marketGroundItems(s,p){
 if(p.jailTurns||p.arrestGuard||isRemoteQuest(s,p)||lootGuarded(s,p.level,p.pos)||lockedSigil(s,p.level,p.pos)||sealedObstacle(s,p.level,p.pos))return [];
 const t=tile(s,p);
 return lootChoices(s,p,t).filter(({key,item,blocked})=>{
  if(blocked==='jailed'||blocked==='room-guarded'||item.rewardOwners||item.earned||item.stashOwner&&item.stashOwner!==p.id)return false;
  // Fields containing unsealed ordinary chest equipment and bag containers are
  // not loose objects. Food, flasks, and visible stash items are actual ground loot.
  if(!key.startsWith('stash-')&&!['field-food','field-flask'].includes(key))return false;
  if(item.kind==='bag'&&(!item.groundStash||item.contents?.length))return false;
  if(s.sharedLootClaims&&s.players.some(q=>q.id!==p.id&&sameRoom(q,p)&&!q.jailTurns&&!q.arrestGuard&&!isRemoteQuest(s,q)&&compatibleLoot(q,item)&&lootChoices(s,q,t).some(x=>x.key===key&&!x.blocked&&!x.item.rewardOwners)))return false;
  return true;
 });
}
function takeMarketGround(s,p,key,expected){
 const choice=marketGroundItems(s,p).find(x=>x.key===key&&sameGood(x.item,expected));
 if(!choice)throw Error('The offered ground item is no longer available.');
 const t=tile(s,p);
 if(key==='field-food')t.food=false;
 else if(key==='field-flask')t.flask=null;
 else{
  const index=Number(key.slice(6)),entry=t.stash[index];
  if(entry.kind==='relic'&&entry.qty>1)entry.qty--;else t.stash.splice(index,1);
 }
}
// Direct ground exchange never requires the initiator to pocket the offered item.
// The exact current source remains untouched while both players decide.
function groundTradeChoice(s,p,key,q){
 if(!q||q.id===p.id||!allied(s,p.id,q.id)||!sameRoom(p,q)||p.jailTurns||q.jailTurns||p.arrestGuard||q.arrestGuard||isRemoteQuest(s,p)||isRemoteQuest(s,q)||lootGuarded(s,p.level,p.pos)||key.startsWith('private-')||key.startsWith('bag-')||/^field-(weapon|spell|armor)$/.test(key))return null;
 const choice=lootChoices(s,p,tile(s,p)).find(x=>x.key===key);
 if(!choice||choice.item.rewardOwners||choice.item.stashOwner&&choice.item.stashOwner!==p.id||!compatibleLoot(q,choice.item))return null;
 if(s.sharedLootClaims&&otherGroundClaim(s,p,choice,q.id))return null;
 return choice;
}
function otherGroundClaim(s,p,choice,consentingId=null){
 return s.players.some(other=>{
  if(other.id===p.id||other.id===consentingId||!sameRoom(other,p)||other.jailTurns||other.arrestGuard||isRemoteQuest(s,other)||!compatibleLoot(other,choice.item))return false;
  const otherChoice=lootChoices(s,other,tile(s,other)).find(x=>x.key===choice.key);
  return otherChoice&&!otherChoice.blocked&&!otherChoice.item.rewardOwners&&otherChoice.item.kind===choice.item.kind&&otherChoice.item.rank===choice.item.rank;
 });
}
function roomItemAction(s,p,a){
 const chosen=lootChoices(s,p,tile(s,p)).find(x=>x.key===a.target);
 if(!chosen)throw new Error('Selected item is no longer here.');
 if(a.kind==='swap-room-item'){
   const copy=structuredClone(p),old=removeItem(copy,a.give);
   if(!old||!receive(copy,chosen.item))throw new Error('This swap cannot be carried.');
   const taken=takeRoomLoot(s,p,a.target);
   Object.assign(p,copy);tile(s,p).stash.push({...old,groundStash:true,stashOwner:p.id});
   noteAcquisition(s,p,taken.item,taken.fromChest,taken.privateLoot);
   log(s,p.name+' exchanged '+itemLabel(old)+' for '+itemLabel(taken.item)+'.');return;
 }
 if(a.kind==='give-room-item'){
   const q=s.players.find(x=>x.id===a.give), copy=structuredClone(q);
   if(!receive(copy,fromGiver(chosen.item,p.id)))throw new Error('Recipient cannot carry this item.');
   const taken=takeRoomLoot(s,p,a.target);Object.assign(q,copy);
   noteAcquisition(s,q,taken.item,taken.fromChest,taken.privateLoot);
   log(s,p.name+' gave '+itemLabel(taken.item)+' to '+q.name+'.');return;
 }
 if(a.kind==='cargo-room-item'){
   const n=allNpc(s).find(x=>x.id===a.give);
   const taken=takeRoomLoot(s,p,a.target);
   n.cargoOwner=p.id;
   (n.cargo??=[]).push(taken.item);log(s,p.name+' entrusted the paid courier with '+itemLabel(taken.item)+'.');return;
 }
 const {item}=takeRoomLoot(s,p,a.target);
 if(item.kind==='food')eatRation(s,p,item);
 else if(item.kind==='mushroom')eatMushroom(s,p,item);
 else if(item.kind==='flask')drinkSupply(s,p,item);
}
function soundCue(s,p,cue,privateCue=false){(s.sounds??=[]).push({cue,at:s.revision,actor:p.id,level:p.level,pos:p.pos,privateCue:privateCue||['loot','chest','magic'].includes(cue)});}
export function noteAcquisition(s,p,item,fromChest=false,privateLoot=true){
 privateLoot=true;
 if(!(s.sounds||[]).some(e=>e.actor===p.id&&e.cue==='loot'))soundCue(s,p,'loot',privateLoot);
 const seen=p.acquiredKinds??=[];
 if(!seen.includes(item.kind))seen.push(item.kind);
 const label=(item.qty>1?item.qty+' Ãƒâ€” ':'')+(itemLabel(item)||item.kind);
 (s.awards??=[]).push({at:s.revision,actor:p.id,name:p.name,role:p.role,kind:item.kind,label,fromChest,privateLoot,level:p.level,pos:p.pos});
}
export function noteItemUse(s,p,item,verb='uses',healthDelta=null){
 const label=typeof item==='string'?item:itemLabel(item)||item.kind;
 const kind=typeof item==='string'?item:item.kind;
 (s.awards??=[]).push({at:s.revision,actor:p.id,name:p.name,role:p.role,scene:'use',kind,label,verb,healthDelta,privateLoot:true,level:p.level,pos:p.pos});
}
function drinkSupply(s,p,{contents,source}){
 const before=p.hp;
 if(contents==='poison'&&source)trustChange(s,p.id,source,-3,'Received poison');
 if(contents==='poison'){poisonPlayer(p);log(s,p.name+' drank a poisoned flask! Health, strength and energy fell.');}
 else if(contents==='healing-potion'){healingPotion(s,p);log(s,p.name+' drank a healing potion and recovered health, strength and energy.');}
 else{restore(p,3,6,8);log(s,p.name+' drank fresh water and recovered health, strength and energy.');}
 const label=contents==='poison'?'a poisoned flask':contents==='healing-potion'?'a healing potion':'fresh water';
 noteItemUse(s,p,{kind:'flask'},'drinks',p.hp-before);
 s.awards.at(-1).label=label;
}
function pickupSnapshot(p){
 return {relic:p.gold,weapon:p.spareWeapons.length+Number(p.weapon>0),spell:p.spareSpells.length+Number(p.spell>0),
  armor:p.spareArmor.length+Number(p.armor>0),helmet:(p.spareHelmets?.length||0)+Number(p.helmet>0),shield:(p.spareShields?.length||0)+Number(p.shield>0),
  food:p.food,ale:p.ale||0,sigil:p.sigils?.length||0,'turn-token':p.turnTokens||0,'scry-relic':p.scryRelics||0,'mana-crystal':p.manaCrystals||0,flask:p.flasks.length,key:p.keys,torch:(p.torches?.length||0)+Number(!!p.activeTorch),
  flint:p.flint||0,mushroom:p.mushrooms?.length||0,bag:p.bags.length,'fishing-rod':p.fishingRods||0,'fishing-bait':p.fishingBait||0,'tackle-bag':Number(!!p.tackleBag),'stored-fish':p.fishingCatch||0,'pixie-dust':p.pixieDust||0,gem:p.gems||0,ankh:Number(!!p.ankh),jewel:Number(!!p.jewel),lance:Number(!!p.lance),blade:Number(!!p.blade),'fire-mail':Number(!!p.fireMail),mask:Number(!!p.mask)};
}
function capturePickup(s,p,fromChest,privateLoot,perform){
 const before=pickupSnapshot(p);perform();const after=pickupSnapshot(p);
 if(fromChest&&Object.entries(after).some(([kind,count])=>count>before[kind]))soundCue(s,p,'chest',privateLoot);
 for(const [kind,count] of Object.entries(after))if(count>before[kind])noteAcquisition(s,p,{kind,qty:count-before[kind]},fromChest,privateLoot);
}
function hasReceivableLoot(p,t){return lootItems(t,p).some(item=>(!p.bot||!['fishing-rod','fishing-bait','scry-relic'].includes(item.kind)&&(magicUser(p)||item.kind!=='mana-crystal'))&&canReceive(p,item));}
function itemLabel(item){if(item.kind==='pixie-dust')return 'one charge of pixie dust';if(item.kind==='flask'&&item.known===true&&item.contents===FAIRY_WATER)return 'fairy fountain water';if(item.kind==='helmet')return 'a protective helmet';if(item.kind==='mana-crystal')return 'a mana crystal';if(item.kind==='scry-relic')return 'a one-use scry relic';if(item.kind==='fishing-rod')return 'a fishing rod';if(item.kind==='fishing-bait')return 'fishing bait';if(item.kind==='tackle-bag')return 'a tackle bag (6 fish)';if(item.kind==='stored-fish')return 'a fish stored for food';if(item.kind==='armor')return armorNames[item.rank];return item.kind==='turn-token'?'a turn token':item.kind==='sigil'?((item.symbol||'Forest')+' sigil'):item.kind==='gem'?'a forest gem':item.kind==='mushroom'?(item.known&&item.contents==='common'?'a common mushroom':'an unidentified enchanted mushroom'):item.kind==='food'&&item.quality==='fine'?'fine rations':item.kind==='flask'?'an unidentified flask':item.kind==='bag'?(item.capacity?(bagSize(item.capacity)===12?'a large bag (12 slots)':'a small bag (6 slots)'):'a bag'):item.rank?'rank '+item.rank+' '+item.kind:item.kind;}
function openBag(s,p,t,bag){
  if(!receive(p,{kind:'bag',capacity:bag.capacity}))return false;
  log(s,p.name+' collected '+itemLabel({kind:'bag',capacity:bag.capacity})+'.');
  for(const item of bag.contents||[])t.stash.push(item);
  return true;
}
export function pickup(s,p){
  const t=tile(s,p);if(p.jailTurns||lootGuarded(s,p.level,p.pos))return;
  const chest=ownedChest(t,p);
  if(chest){
    const remaining=[];
    for(const item of chest.items){if(receive(p,item))log(s,p.name+' collected '+itemLabel(item)+' from their alliance chest.');else remaining.push(item);}
    chest.items=remaining;
    if(remaining.length)log(s,'Some chest loot remains: insufficient strength or bag space.');
    return;
  }
  if(ordinaryChest(t,p))sealChestProfile(t,p);
  t.bags=t.bags.filter(b=>{
    const load=inventoryStats(p);
    if(load.slots>=load.slotLimit-2||!p.bags.length){if(openBag(s,p,t,b))return false;}
    for(const item of b.contents||[])t.stash.push(item);
    b.contents=[];return true;
  });
  let recovered=0;
  while(t.gold&&receive(p,{kind:'relic',qty:1})){t.gold--;recovered++;}
  if(recovered)log(s,p.name+' recovered '+recovered+' relic(s).');
  for(const field of ['weapon','spell']){
    if(!t[field])continue;
    const item=chestEquipment(t,p,{kind:field,rank:t[field]});
    if(item.kind==='weapon'?collectWeapon(s,p,item.rank):collectSpell(s,p,item.rank))t[field]=0;
  }
  for(const [field,item] of [['armor',{kind:'armor',rank:t.armor}],['food',{kind:'food'}],['flask',{kind:'flask',contents:t.flask}],['key',{kind:'key'}]]){
    if(t[field]&&receive(p,chestEquipment(t,p,item))){t[field]=field==='armor'?0:field==='flask'?null:false;log(s,p.name+' collected '+itemLabel(chestEquipment(t,p,item))+'.');}
  }
  const remains=[];
  for(const item of t.stash){
    if(!eligibleReward(p,item)){remains.push(item);continue;}
    if(p.bot&&(['fishing-rod','fishing-bait','scry-relic'].includes(item.kind)||!magicUser(p)&&item.kind==='mana-crystal')){remains.push(item);continue;}
    if(item.kind==='bag'){if(!openBag(s,p,t,item))remains.push(item);}
    else if(receive(p,item))log(s,p.name+' collected '+itemLabel(item)+'.');
    else remains.push(item);
  }
  t.stash=remains;
  if(lootItems(t).length&&p.lastLootWarning!==p.level+':'+p.pos){p.lastLootWarning=p.level+':'+p.pos;log(s,p.name+' left some loot behind: insufficient strength or bag space.');}
}
function npcRoll(seed,id){let hash=seed>>>0;for(const c of id)hash=Math.imul(hash^c.charCodeAt(0),16777619)>>>0;return hash;}
function enemyInventory(seed,enemy){
  const contents=[{kind:'relic',qty:enemy.type==='boss'?2:1},...(enemy.type==='goblin'&&enemy.species!=='gnome'?[{kind:'food'}]:[])];
  // Stable seed/id hash: no rerolling a monster's reward by reopening a bag.
  let roll=seed>>>0;for(const char of enemy.id)roll=Math.imul(roll^char.charCodeAt(0),16777619)>>>0;
  if(enemy.type==='goblin'||enemy.type==='sentinel'||enemy.type==='boss'){
    const rank=enemy.level+1;
    switch(roll%8){
      case 0:case 1:contents.push({kind:'weapon',rank});break;
      case 2:case 3:contents.push({kind:'spell',rank});break;
      case 4:contents.push({kind:'flask',contents:'healing-potion'});break;
      case 5:contents.push({kind:'flask',contents:'poison'});break;
      case 6:contents.push({kind:'flask',contents:'water'});break;
    }
  }
  if(enemy.species==='snake')contents.push({kind:'flask',contents:'healing-potion'});
  if(enemy.species==='crocodile')contents.push({kind:'food',quality:'fine'},{kind:'relic',qty:2});
  if(enemy.species==='gnome'){
    const effects=['power','ward','revival','poison'];contents.push({kind:'mushroom',contents:effects[npcRoll(seed,enemy.id+'mushroom')%effects.length]});
  }
  if(enemy.species==='orc'){
    for(const item of contents)if(item.kind==='weapon'){item.rank=Math.max(1,enemy.level);item.condition=10+item.rank*4;}
    if(!contents.some(i=>i.kind==='weapon')&&roll%3===0)contents.push({kind:'weapon',rank:Math.max(1,enemy.level),condition:10+Math.max(1,enemy.level)*4});
  }
  if(enemy.type==='sentinel'||enemy.id.startsWith('guard-')){
    contents.push({kind:'food',quality:'fine'});
    if(roll%4===0)contents.push({kind:'ale'});
    if(roll%4===1)contents.push({kind:'flask',contents:'healing-potion'});
    if(!contents.some(i=>i.kind==='weapon'))contents.push({kind:'weapon',rank:enemy.level+1,condition:40+(enemy.level+1)*16});
  }
  if(roll%3===1)contents.push({kind:'torch',fuel:60})
  if(roll%5===2)contents.push({kind:'flask',contents:'water'})
  const bags=[{capacity:Math.max(isGuardActor(enemy)?8:4,contents.length),contents}];
  // Higher-level enemies occasionally carry spare empty bags; put the reward bag last.
  if(enemy.level>=5&&roll%4===1)bags.unshift({capacity:4,contents:[]});
  return {bags,wallet:0};
}
function civilianInventory(seed,npc,merchant=false){
  const roll=npcRoll(seed,npc.id),bags=[{capacity:6,contents:[{kind:'food'},{kind:'food'},{kind:'flask',contents:'water'}]}];
  if(roll%3!==0)bags.push({capacity:4,contents:[]});
  if(merchant){bags.push({capacity:6,contents:Array.from({length:4},()=>({kind:'spell',rank:npc.rank}))});}
  return {bags,wallet:0};
}
function npcItems(n){return n.inventory?.bags.flatMap(b=>b.contents)||[];}
function takeNpcItem(n,kind){
 for(const bag of n.inventory?.bags||[]){const i=bag.contents.findIndex(item=>item.kind===kind);if(i>=0)return bag.contents.splice(i,1)[0];}
 return null;
}
function npcPay(n,qty){if(n?.inventory)n.inventory.wallet+=qty;}
function allNpc(s){return [...s.monsters,...s.guards,...s.prisoners,...s.merchants];}
function cargoFor(s,id){const p=s.players.find(x=>x.id===id);return allNpc(s).filter(n=>p&&sharingRoom(n,p)&&n.cargo?.length&&(n.cargoOwner===id||!n.cargoOwner&&(n.courierFor===id||n.loyalty===id))&&n.disposition!=='killed'&&n.status!=='lost');}
function sharingRoom(n,p){return n.level===p.level&&(n.pos===p.pos||n.a===p.pos||n.b===p.pos);}
function hiredTo(n,id){return courierEligible(n)&&n.courierFor===id;}
function tradeNpcCandidates(s,p){
 return [...s.monsters.filter(n=>isMagical(n)&&canGuideResource(s,p,n)&&n.disposition==='friendly'),...s.monsters.filter(n=>!isMagical(n)&&!noBarterMonster(n)&&((n.disposition==='subdued'&&n.subduedBy===p.id)||n.disposition==='allied'||n.disposition==='friendly')&&sameRoom(n,p)),
 ...s.guards.filter(n=>['subdued','allied','bribed'].includes(n.disposition)&&n.level===p.level&&(n.a===p.pos||n.b===p.pos)),
 ...s.prisoners.filter(n=>n.status!=='lost'&&n.hp>0&&!noble(n)&&!n.jailCell&&n.role!=='hostile'&&sameRoom(n,p)),
 ...s.merchants.filter(n=>sameRoom(n,p))].filter(n=>n.inventory);
}
function npcGoods(n){
 const inv=n.inventory;
 return [...(inv.wallet?[{kind:'relic',qty:1}]:[]),...inv.bags.flatMap(b=>[...b.contents,...(!b.contents.length?[{kind:'bag',capacity:b.capacity,contents:[]}]:[])])];
}
function sameGood(a,b){return JSON.stringify(a)===JSON.stringify(b);}
function removeNpcGood(inv,item){
 if(item.kind==='relic'&&inv.wallet>=item.qty){inv.wallet-=item.qty;return true;}
 for(let i=0;i<inv.bags.length;i++){
  const b=inv.bags[i],j=b.contents.findIndex(x=>sameGood(x,item));
  if(j>=0){b.contents.splice(j,1);return true;}
  if(item.kind==='bag'&&!b.contents.length&&b.capacity===item.capacity){inv.bags.splice(i,1);return true;}
 }
 return false;
}
function addNpcGood(n,item){
 const inv=n.inventory;
 if(item.kind==='relic'){inv.wallet+=item.qty??1;return true;}
 if(item.kind==='bag'){inv.bags.push({capacity:item.capacity,contents:[]});return true;}
 const bag=inv.bags.find(b=>b.contents.length<b.capacity);
 if(!bag)return false;
 bag.contents.push(item);return true;
}
function marketDeps(s){return {forest:FOREST_LEVEL,sameRoom,occupied,groundItems:(p)=>marketGroundItems(s,p),takeGround:(p,key,item)=>takeMarketGround(s,p,key,item),trustOf:(n,p)=>trustOf(s,n.id,p.id),peekDrop,removeItem,canReceive,receive,addNpcGood,removeNpcGood,payMushrooms,currencyMushrooms,npcPay,fromGiver,log:(text)=>log(s,text),trustGain:(n,p)=>trustChange(s,n.id,p.id,1,'Completed market trade'),acquired:(p,item)=>noteAcquisition(s,p,item,true,true)};}
function validNpcOffer(s,p,o){
 const n=tradeNpcCandidates(s,p).find(n=>n.id===o.target);
 return !!n&&sameGood(peekDrop(p,o.give),o.payment)&&npcGoods(n).some(x=>sameGood(x,o.item));
}
function exchangeNpc(s,p,o,commit){
 if(!validNpcOffer(s,p,o))return false;
 const n=tradeNpcCandidates(s,p).find(n=>n.id===o.target),a=structuredClone(p),b=structuredClone(n);
 const payment=removeItem(a,o.give);
 if(!payment||!removeNpcGood(b.inventory,o.item)||!addNpcGood(b,fromGiver(payment,p.id))||!receive(a,fromGiver(o.item,n.id)))return false;
 if(n.cargo&&n.cargo.length>courierSlots(b))return false;
 if(commit){Object.assign(p,a);n.inventory=b.inventory;if(n.supplies!==undefined)n.supplies=npcItems(n).filter(i=>i.kind==='food').length;delete p.npcOffer;trustChange(s,n.id,p.id,1,'Completed trade');trustChange(s,p.id,n.id,1,'Completed trade');log(s,p.name+' traded with '+(n.name||'the guard')+'.');}
 return true;
}
function itemValue(x){return x.kind==='gem'?3:x.kind==='relic'?(x.qty??1):x.kind==='weapon'?Math.max(1,Math.ceil((1+x.rank)*(x.condition===undefined?1:Math.min(1,x.condition/(40+x.rank*16))))):x.rank?1+x.rank:x.kind==='food'&&x.quality==='fine'?2:x.kind==='bag'||x.kind==='key'?2:1;}
function npcTrade(s,p,a){
 if(a.kind==='npc-trade-decline'){delete p.npcOffer;return;}
 if(a.kind==='npc-trade-accept'){if(!exchangeNpc(s,p,p.npcOffer,true))throw new Error('Trade no longer possible.');return;}
 const n=tradeNpcCandidates(s,p).find(n=>n.id===a.target),payment=peekDrop(p,a.give),trust=trustOf(s,n.id,p.id);
 // A low-trust subdued character may choose a useful transaction, but may also refuse.
 const chance=reluctance(n);
 if(isMagical(n)?!acceptsGoodie(n,reputationTrust(p,n,trust),payment):chance>=Math.min(95,25+7*trust+(n.species==='fairy'?12:n.species==='gnome'?-8:0))||n.temperament==='hostile'){log(s,(n.name||'Guard')+' refused to barter.');return;}
 const goods=npcGoods(n).filter(x=>(x.kind!=='relic'||payment.kind!=='relic')&&itemValue(x)<=itemValue(payment)+Math.floor(trust/5)+(merchantCourier(n)?payment.kind==='relic'?1:-1:0)&&(!isMagical(n)||(x.kind==='relic'||goodieKind(n,x))&&!sameGood(payment,x)));
 if(isMagical(n))goods.sort((a,b)=>magicalValue(n,a)-magicalValue(n,b)||a.kind.localeCompare(b.kind));
 for(const item of goods){
  const offer={target:n.id,give:a.give,payment,item};
  if(exchangeNpc(s,p,offer,false)){p.npcOffer=offer;log(s,(n.name||'Guard')+' offers '+itemLabel(item)+' for '+itemLabel(payment)+'.');return;}
 }
 log(s,(n.name||'Guard')+' has nothing they wish to offer for that item.');
}
function npcDrinkTraded(s,n){
 if(!n.hp||n.disposition==='subdued'||n.status==='lost'||!n.inventory||!n.maxHp)return;
 const item=npcItems(n).find(x=>x.kind==='flask'&&x.source);
 if(!item||!acceptsFlask(s,n))return;
 if(removeNpcGood(n.inventory,item)){drinkEnemyFlask(s,n,item.contents);if(item.contents==='poison')trustChange(s,n.id,item.source,-3,'Received poison');}
}
function courierSlots(n){
 const free=n.inventory?Math.max(0,n.inventory.bags.reduce((sum,b)=>sum+b.capacity,0)-npcItems(n).length):(n.cargoBag??4);
 return Math.min(free,n.species==='gnome'||n.species==='imp'||n.race==='Halfling'?2:n.status==='free'?9:isGuardActor(n)?6:4);
}
function courierCanCarry(n,item){
 return courierEligible(n)&&!!item&&n.cargo.length<courierSlots(n)&&cargoWeight(n)+itemWeight(item)<=n.carryLimit;
}
function isImmortal(n){return isMagical(n);}
function isGuardActor(n){return n.type==='sentinel'||n.id.startsWith('guard-')||('a' in n&&'b' in n);}
// Only provisions and currency are combat rewards. Gear stays outside the loot economy.
const provisions=new Set(['relic','food','flask','torch','flint','mushroom','ale'])
function dropLoot(s,enemy){
 if(isImmortal(enemy)||enemy.lootDropped||enemy.disposition!=='killed'&&enemy.status!=='lost')return
 enemy.lootDropped=true
 const t=s.boards[enemy.level][enemy.pos??(active(s).pos===enemy.b?enemy.b:enemy.a)]
 const inv=enemy.inventory??enemyInventory(s.seed,enemy)
 const ownedCargo=enemy.retiredRoleCourier&&enemy.cargoOwner?(enemy.cargo||[]):[];
 if(ownedCargo.length)t.stash.push(...ownedCargo.map(item=>({...item,rewardOwners:[enemy.cargoOwner]})));
 const supplies=[...inv.bags.flatMap(b=>b.contents),...(ownedCargo.length?[]:enemy.cargo||[])].filter(i=>provisions.has(i.kind))
 if(inv.wallet)supplies.push({kind:'relic',qty:inv.wallet})
 t.stash.push(...earnedItems(enemy,active(s),supplies))
 enemy.cargo=[];enemy.courierFor=null;enemy.inventory={bags:[],wallet:0}
 if(supplies.length)log(s,'Supplies remain in the room.')
}
function willingCompanion(s,n,p){
 return n.hp>0&&!n.departure&&n.betrayal!==p.id&&pledgedTo(n,p.id)&&activeContract(n,p,trustOf(s,n.id,p.id))&&
 (n.status==='free'&&n.role!=='hostile'||n.disposition==='allied');
}
function travelParty(s,p,level,pos){
  if(isHomeTerritory(s,level))throw Error('No adventurer may enter a private home through the shared world.');
  if(s.boards[level][pos].grandChamber==='Masquerade Ball'&&!p.mask)throw Error('A mask is required.');
  if(level>=CASTLE_START&&level<LEVELS-1&&level===p.level&&guardBetween(s,level,p.pos,pos))log(s,p.name+' slipped past the patrol.');
  if(s.boards[level][pos].grandChamber==='Masquerade Ball')log(s,p.name+' blended into the masquerade unnoticed.');
  delete p.npcOffer;
  for(const n of s.monsters.filter(m=>m.defensiveAgainst?.includes(p.id)&&sameRoom(m,p)))n.defensiveAgainst=n.defensiveAgainst.filter(id=>id!==p.id);
  const companions=[...s.monsters,...s.prisoners,...s.guards].filter(n=>companyEligible(n)&&sharingRoom(n,p)&&willingCompanion(s,n,p)&&!n.courierRetired&&!n.courierFor&&n.role!=='courier');
  const courier=allNpc(s).find(n=>hiredTo(n,p.id)&&sharingRoom(n,p)&&n.hp>0&&!n.departure);
  const actualStep=level===p.level&&pos!==p.pos;
  if(actualStep&&DIRECTIONS.some(d=>edge(p.pos,d)===pos))p.inboundHex={level:p.level,pos:p.pos,arrived:pos};
  else delete p.inboundHex;

  if(p.paidDirection&&(p.paidDirection.level!==level||p.pos!==pos))delete p.paidDirection;
  const from={level:p.level,pos:p.pos},expected=p.followPath?.[0];
  const matching=expected&&expected.level===level&&expected.pos===pos;
  if(expected&&!matching){
    // An ally can deliberately scout a separate branch without ending the relationship.
    // Private maps become shared again only upon meeting in the same chamber.
    p.followPath=[];for(const ally of allianceMembers(s,p.id))if(ally.id!==p.id&&ally.followPath)ally.followPath=ally.followPath.filter(step=>step.leader!==p.id);
    log(s,p.name+' took a separate exploration route. Meet the party again to share maps.');
  }else if(matching)p.followPath.shift();
  const followers=allianceMembers(s,p.id).filter(q=>q.id!==p.id&&!q.jailTurns&&!q.arrestGuard);
  for(const q of followers){
    q.followPath??=[];
    const last=q.followPath.at(-1)??q;
    if(last.level===from.level&&last.pos===from.pos)q.followPath.push({level,pos,leader:p.id});
  }
  if(level===FOREST_LEVEL&&p.level===FOREST_LEVEL&&s.forest.trials?.some(t=>t.pos===pos))p.forestEntry=p.pos;
  exert(p);p.level=level;p.pos=pos;if(level!==FOREST_LEVEL||s.boards[level][pos].terrain!=='river')p.riverVoyage=false;reawaken(s,p);discover(s,p);triggerTrap(s,p);
  if(courier&&p.level===level&&p.pos===pos&&!p.jailTurns){if((courier.courierCredit||0)>0){courier.level=level;courier.pos=pos;if(s.guards.includes(courier)){courier.a=pos;courier.b=pos;}if(actualStep&&--courier.courierCredit===0)log(s,(courier.name||'Courier')+' completed the prepaid journey. Renew before the next move.');}else stopCourier(s,courier,p,'stayed behind because the travel credit expired.');}
  // Companions may follow a normal journey; they are not combatants or teleporting slaves.
  if(p.level===level&&p.pos===pos&&!p.jailTurns)for(const n of companions){if(n.habitat&&(n.habitat.level!==level||!withinHabitat(n,pos))){log(s,n.name+' stayed in its habitat.');continue;}if(n.species==='fairy'&&fairyWaterDistance(s,level,pos)>1&&(n.waterReserve??0)<2){log(s,n.name+' needs water and stopped following.');continue;}n.level=level;n.pos=pos;if(s.guards.includes(n)){n.a=pos;n.b=pos;}}

  pruneTrades(s);
  if(matching)log(s,p.name+' followed an ally into the chamber.');
  if(actualStep&&repairUnreachableRoutes(s))log(s,'A hidden return trail opened; the realm remains traversable.');
}
function exert(p){const cost=inventoryStats(p).overweight?2:1;if(p.energy>=cost)p.energy-=cost;else{p.energy=0;p.strength=Math.max(0,p.strength-1);}}
function performStrike(s,p,target,relic=false){reactConsulted(s,p,target);let rank=0,usesPower=false;if(relic){if(!canRelicCast(p))throw Error('A magical relic is required.');usesPower=!p.spareSpells?.length;rank=usesPower?1:p.spareSpells.shift();if(!usesPower)noteItemUse(s,p,{kind:'spell',rank},'uses');}const result=attackRoll(s,p,target,supportPower(s,p,followers(s,p).filter(n=>{const advice=n.companyConsultations?.[p.id];return !advice||advice.target!==target.id||s.round-advice.round>6||advice.response==='fight';})),{relicRank:rank});if(result.magic&&magicUser(p)){p.mana=Math.max(0,(p.mana??12)-1);p.castThisTurn=true;}if(usesPower&&p.mushroomBuff?.kind==='power')p.mushroomBuff=null;return result;}
function restore(p,hp,strength,energy){
  p.hp=Math.min(p.maxHp,p.hp+hp);p.strength=Math.min(p.maxStrength,p.strength+strength);p.energy=Math.min(12,p.energy+energy);
}
function levelUp(s,p){
  while(p.xp>=p.rank*3){p.rank++;p.maxHp+=2;p.hp=Math.min(p.maxHp,p.hp+2);p.maxStrength+=2;p.strength=Math.min(p.maxStrength,p.strength+2);log(s,p.name+' reached rank '+p.rank+' and gained carrying strength.');}
}
export function expireCampaign(s){
 if(s.phase!=='playing')return false;
 const leader=s.players.slice().sort((a,b)=>b.xp-a.xp||a.id.localeCompare(b.id))[0];
 s.phase='finished';s.timedOut=true;s.winner=leader?.id??'dungeon';s.crownedId=null;s.winnerIds=leader?[leader.id]:[];s.supportingIds=[];s.revision++;
 log(s,'Time expired. The king retains his crown. '+(leader?leader.name+' leads the expedition with '+leader.xp+' XP.':'No adventurer claimed the crown.'));
 return true;
}
function win(s,p){
  s.phase='finished';
  const group=s.mode==='cooperative'?s.players:allianceMembers(s,p.id);
  const crowned=group.slice().sort((a,b)=>b.xp-a.xp||Number(b.id===p.id)-Number(a.id===p.id)||a.id.localeCompare(b.id))[0];
  s.winner=crowned.id;
  s.winnerIds=[crowned.id];
  s.supportingIds=group.filter(x=>x.id!==crowned.id).map(x=>x.id);
  s.crownedId=crowned.id;
  redeemPassage(crowned,passageCredential(5,true,crowned.passageHistory||[]),s.round);
  log(s,'The living King surrendered and awarded the crown to '+crowned.name+(group.length>1?' (highest experience among the supporting adventurers).':'!'));
}
export function triggerTrap(s,p){
  const trap=tile(s,p).trap;
  if(!trap||trap.sprung||p.jailTurns)return false;
  trap.sprung=true;
  if(trap.kind==='trapdoor'&&trap.target!==null&&trap.target<=unlockedLevel(s)){
    p.level=trap.target;p.pos=STAIRS;reawaken(s,p);discover(s,p);
    log(s,p.name+' fell through a trapdoor into '+LEVEL_NAMES[p.level]+'.');
  }else log(s,p.name+' triggered a pitfall.');
  damagePlayer(s,p,trap.damage,true);
  return true;
}
function resolveDeedLock(s,p,a){
 const before=p.hex.rewarded,returned=p.hex.returned;
 const result=resolveLock(s,p,a,{log,travelParty,capturePlayer});
 if(result&&!before&&p.hex.rewarded)recordDeed(p,'clever','sixfold-lock');
 if(result&&!returned&&p.hex.returned)recordDeed(p,'trick','hidden-return-stair');
 return result;
}
export function applyCore(s,id,action){
 const p=active(s),before=new Map(s.players.map(q=>[q.id,pickupSnapshot(q)]));
 const result=applyCoreInternal(s,id,action);
 // Include committed transfers and other award paths that do not call noteAcquisition directly.
 for(const q of s.players){if(q.id===id&&result.kind.startsWith('equip-'))continue;const old=before.get(q.id),after=pickupSnapshot(q);
  for(const [kind,count] of Object.entries(after))if(count>(old?.[kind]||0)&&!s.awards.some(e=>e.actor===q.id&&e.kind===kind&&e.scene!=='use'))noteAcquisition(s,q,{kind,qty:count-(old?.[kind]||0)},false,true);
 }
 if(!s.preview)for(const player of s.players)pruneNotes(s,player,{...result,actor:id});if(!s.preview&&!(result.kind.startsWith('market-')&&p.marketQuote&&s.ap===1)&&!(result.kind==='question-dancer'&&p.courtQuestion))rememberTurnAction(s,p,result.kind,canWatchDetails);return result;
}
function applyCoreInternal(s,id,action){
  const legal=legalActions(s,id).find(a=>actionId(a)===actionId(action));
  if(!legal)throw new Error('Illegal action '+actionId(action));
  const p=active(s);s.awards=[];s.sounds=[];s.visualCues=[];delete p.fairyVeil;s.consultationResponses=[];delete p.magicGlimpse;
  // Dice describe only this uncertain outcome, never an unrelated subsequent deterministic action.
  delete p.lastRoll;delete p.lastSneak;delete p.lastIncoming;delete p.mitigation;
  if(ACTIVITY_ACTIONS.has(legal.kind)){const r=applyActivity(s,p,legal,{canReceive,receive});if(r.item){noteAcquisition(s,p,r.item,false,isRemoteQuest(s,p));soundCue(s,p,'loot',isRemoteQuest(s,p));}log(s,p.name+': '+r.message);s.ap--;return legal;}
  if(FISH_ACTIONS.has(legal.kind)){const priorBait=p.fishingBait||0;const r=applyFishing(s,p,legal,{canReceive,receive,removeItem,eat:(player,item)=>eatRation(s,player,item)});if(legal.kind==='fish-cast'&&(p.fishingBait||0)<priorBait)noteItemUse(s,p,'fishing-bait');if(r.clue){const anchor=isRemoteQuest(s,p)?questByKey(s,questMembership(s,p.id))?.q:null;const from=anchor?{...p,level:anchor.level,pos:anchor.pos}:p;const goal={level:FOREST_LEVEL,pos:p.forestQuest?s.forest.gate:s.forest.queen};saveClue(s,p,'Whisper carp','From the river, try '+oneDirection(s,from,goal)+' for '+(p.forestQuest?'the dungeon entrance':'the Fairy Queen')+'.',visitNote(goal));log(s,p.name+' released a fish.');}else log(s,p.name+': '+r.message);if(r.passageToken){log(s,p.name+' earned the Lakekeeper Token by releasing a fish.');soundCue(s,p,'magic',true);}if(r.acquired&&r.item){noteAcquisition(s,p,r.item,false,isRemoteQuest(s,p));soundCue(s,p,'loot',isRemoteQuest(s,p));}s.ap--;return legal;}
  const forestTrial=applyForestTrial(s,p,legal);if(forestTrial){log(s,forestTrial.message);if(forestTrial.completed){p.xp+=2;levelUp(s,p);recordDeed(p,forestTrial.id==='fairy'?'wisdom':forestTrial.id==='imp'?'trick':'clever','forest-'+forestTrial.id);standingOnce(p,{species:forestTrial.id},'trial:'+forestTrial.id,2);const symbol=speciesSigil(forestTrial.id);tile(s,p).stash.push({kind:'sigil',symbol,rewardOwners:[p.id]});if(forestTrial.id==='fairy')tile(s,p).stash.push({kind:'pixie-dust',rewardOwners:[p.id]});log(s,'The domain guardian awarded the '+symbol+' sigil. Collect the token from this chamber.');soundCue(s,p,'loot');}s.ap--;return legal;}
  if(['buy-armor','sell-armor','trade-armor'].includes(legal.kind)){
    dealArmor(p,legal);log(s,p.name+' '+(legal.kind==='sell-armor'?'sold ':'acquired ')+legal.label+' for '+legal.price+' relics.');s.ap--;return legal;
  }
  if(['earn-relics','hire-sword','rally-company'].includes(legal.kind)){courtAction(s,p,legal);s.ap--;return legal;}
  if(legal.kind==='gate-propose'){
    p.gateOffer={kind:legal.give,to:legal.to,target:legal.target,round:s.round,key:legal.give==='rotate-rune'?s.dragonPuzzle.dials.join():p.hex.turns.join()};
    s.ap--;return legal;
  }
  delete p.gateOffer;
  if(legal.kind==='gate-accept'||legal.kind==='gate-decline'){
    const partner=s.players.find(q=>q.id===legal.target);
    delete partner.gateOffer;
    if(legal.kind==='gate-decline'){s.ap--;return legal;}
    const choice={kind:legal.give,to:legal.to,dir:legal.give==='rotate-rune'?1:undefined};
    if(choice.kind==='rotate-rune')return applyCore(s,id,choice);
    resolveDeedLock(s,partner,choice);s.ap=1;
    resolveDeedLock(s,p,choice);return legal;
  }
  if(resolveDeedLock(s,p,legal))return legal;
  if(s.interactionEvents&&legal.target&&[...s.players,...s.guards,...s.monsters,...s.merchants,...s.prisoners].some(n=>n.id===legal.target))s.interactionEvents.push({from:id,to:legal.target,kind:legal.kind});
  if(legal.kind.startsWith('player-trade-')){playerTrade(s,p,legal);s.ap--;return legal;}
  if(legal.kind.startsWith('npc-trade-')){npcTrade(s,p,legal);s.ap--;return legal;}
  if(['npc-sever','npc-let-go','npc-keep','npc-plead','npc-fight'].includes(legal.kind)){relationshipAction(s,p,legal);s.ap--;return legal;}
  if(legal.kind.startsWith('drop-')){
    const item=removeItem(p,legal.kind.slice(5));tile(s,p).stash.push({...item,groundStash:true,stashOwner:p.id});log(s,p.name+' put down '+itemLabel(item)+'.');s.ap--;return legal;
  }
  if(['use-room-item','swap-room-item','give-room-item','cargo-room-item'].includes(legal.kind)){roomItemAction(s,p,legal);s.ap--;return legal;}
  if(legal.kind.startsWith('cargo-')){
    const npc=allNpc(s).find(n=>n.id===legal.target);
    if(legal.kind==='cargo-request'){
      if(npc.cargo.length&&receive(p,npc.cargo[0])){const item=npc.cargo.shift();if(!npc.cargo.length){npc.cargoOwner=null;if(npc.retiredRoleCourier){delete npc.retiredRoleCourier;npc.courierRetired=false;}}log(s,'Entrusted cargo returned: '+itemLabel(item)+'.');}
    }else{
      const kind=legal.kind.slice(6),item=peekDrop(p,kind);
      if(!occupied(s,p.level,p.pos)&&courierCanCarry(npc,item)){npc.cargoOwner=p.id;npc.cargo.push(removeItem(p,kind));log(s,'A paid courier accepted '+itemLabel(item)+'.');}
      else log(s,'The courier declined to take cargo while in danger.');
    }
    s.ap--;return legal;
  }
  switch(legal.kind){
    case 'unlock-sigil':{const t=s.boards[p.level][legal.to],symbol=t.sigilSeal.symbol;if(!lockedSigil(s,p.level,legal.to)||!removeItem(p,'sigil:'+symbol))throw Error('Matching sigil required');t.sigilSeal.open=true;noteItemUse(s,p,{kind:'sigil',symbol});soundCue(s,p,'magic');recordDeed(p,'clever','sigil-vault:'+legal.to);log(s,'The '+symbol+' sigil opened the enchanted chamber. Its hidden prize awaits.');break;}
    case 'embark-river':{const i=p.mushrooms.findIndex(m=>m.known&&m.contents==='common');if(i<0)throw Error('One common mushroom toll required.');p.mushrooms.splice(i,1);p.riverVoyage=true;p.riverVoyages=(p.riverVoyages||0)+1;travelParty(s,p,p.level,legal.to);soundCue(s,p,'passage');log(s,p.name+' paid the boatman one mushroom and boarded the river boat.');break;}
    case 'sneak-guard':{
      const g=s.guards.find(x=>x.id===legal.target);
      const roll=die(s,20),bonus=3+(p.energy>=6?2:0)+(p.armor===0?1:0)-(inventoryStats(p).overweight?2:0),awareness=10+Math.round((g.courage??.5)*3+(g.aggression??.5)*2)+(g.loyal?1:0);
      const success=roll===20||roll!==1&&roll+bonus>=awareness;p.lastSneak={roll,bonus,awareness,success};
      log(s,'Halfling sneak: d20 '+roll+' + '+bonus+' vs guard awareness '+awareness+'.');
      if(success){recordDeed(p,'trick','sneak:'+g.id);travelParty(s,p,p.level,legal.to);log(s,p.name+' slipped past the guard unnoticed.');}
      else{exert(p);p.guardEncounter={target:g.id,phase:'challenge'};log(s,'The guard noticed '+p.name+'. You remain in the current chamber.');}
      break;}
    case 'return-home':{returnPrivateHome(s,p);soundCue(s,p,'passage');log(s,p.name+' returned to their own cottage to recover.');break;}
    case 'rest-home':{if(!canRestAtHome(s,p))throw Error('Rest is available at thine own cottage when thee needs recovery.');restore(p,p.maxHp,p.maxStrength,12);p.healthMeter=48;delete p.homeRecovery;log(s,p.name+' rested at home and recovered health, strength and energy.');break;}
    case 'leave-home':{const destination=leavePrivateHome(s,p);travelParty(s,p,FOREST_LEVEL,destination);soundCue(s,p,'passage');log(s,p.name+' stepped forth from home, seeking adventure. The merchant awaits in Home Territory.');break;}
    case 'merchant-return':{const to=alignMerchantReturn(s,p);travelParty(s,p,p.level,to);soundCue(s,p,'passage');log(s,'The merchant realigned the return road and welcomed '+p.name+'.');break;}
    case 'retreat':{travelParty(s,p,p.level,legal.to);log(s,p.name+' retraced the incoming trail.');break;}
    case 'pixie-flight':case 'fairy-invisibility':{
      const kind=legal.kind,level=p.level,pos=legal.to;
      if(kind==='pixie-flight'){
       if(!removeItem(p,'pixie-dust'))throw Error('No pixie dust remains.');
      }else{
       if(!consumeFairyWater(p))throw Error('No fairy fountain water remains.');
       p.fairyVeil={untilRound:s.round};
      }
      travelParty(s,p,level,pos);
      if(p.level===level&&p.pos===pos)emitMagicCue(s,p,kind,kind==='fairy-invisibility');
      noteItemUse(s,p,kind==='pixie-flight'?'pixie-dust':{kind:'flask',known:true,contents:FAIRY_WATER});
      log(s,p.name+(kind==='pixie-flight'?' flew on pixie dust.':' travelled under the fairy fountain veil.'));
      break;
    }
    case 'move':{
      if(!p.mask&&p.level>=CASTLE_START&&guardBetween(s,p.level,p.pos,legal.to)){
        const roll=die(s,20),bonus=(p.role==='rogue'?4:2)+(p.energy>=6?1:0)
        p.lastSneak={roll,bonus,awareness:11,success:roll+bonus>=11};
        log(s,'Slip past patrol: '+roll+' + '+bonus+' vs 11.')
        if(roll+bonus<11){log(s,'The patrol spotted you. You stay in place.');break;}
        recordDeed(p,'trick','patrol:'+guardBetween(s,p.level,p.pos,legal.to).id);
      }
      travelParty(s,p,p.level,legal.to);break;
    }
    case 'rotate':{
      exert(p);s.shifted=true;soundCue(s,p,'rotate');const t=s.boards[p.level][legal.to];t.rotation=((t.rotation+(legal.steps??legal.dir))%TURN+TURN)%TURN;
      log(s,p.name+' shifted a chamber.');break;}
    case 'talk-queen':if(!trialsComplete(p)){log(s,'Fairy Queen: Complete all three domain trials, then return for the Ankh.');break;}p.forestQuest=true;p.ankh=true;log(s,queenWords);soundCue(s,p,'passage');break;
    case 'stairs':case 'ascend':{
      if(legal.kind==='stairs'){const token=redeemPassage(p,nextPassageCredential(s,p),s.round);log(s,p.name+' redeemed the '+token+' passage credential.');}
      if(p.level===FOREST_LEVEL){if(s.fishingPassage&&!p.fishPassageEarned)throw Error('Release a fish for the Lakekeeper Token first.');if(!p.ankh||!p.forestQuest||!trialsComplete(p))throw Error('The Fairy Queen must grant the Ankh.');travelParty(s,p,0,STAIRS);soundCue(s,p,'passage');log(s,p.name+' entered the dungeon on the Fairy QueenÃ¢â‚¬â„¢s quest.');break;}
      if(p.level===1&&legal.kind==='stairs'&&!p.lance){grantQuestWeapon(p,'lance');log(s,p.name+' collected a Dragon Lance at the defeated WardenÃ‚Â·s gate.');}
      const destination=p.level+(legal.kind==='stairs'?1:-1);if(p.level===DRAGON_LEVEL&&destination===CASTLE_START&&s.forest){if(!s.castleAnkhOpened&&!p.ankh)throw Error('The Ankh opens the entrance to the castle.');if(p.ankh){s.castleAnkhOpened=true;p.ankh=false;noteItemUse(s,p,'ankh');log(s,p.name+' placed the Ankh in the castle gate. It remains behind.');}}travelParty(s,p,destination,legal.kind==='stairs'?STAIRS:portalPosition(s,destination));soundCue(s,p,'passage');log(s,p.name+' took the stairs to '+LEVEL_NAMES[p.level]+'.');break;}
    case 'cast-relic':case 'attack-magic':case 'subdue-enemy':case 'attack':{
      const m=s.monsters.find(x=>x.id===legal.target);
      participate(m,p);
      if(legal.kind!=='attack-magic'&&!canStrike(p,m))throw Error('Required quest equipment missing.');
      const magical=isMagical(m);if(magical){m.defensiveAgainst??=[];if(!m.defensiveAgainst.includes(p.id))m.defensiveAgainst.push(p.id);const points=reputationAggression(p,m,-2);log(s,p.name+' loses standing with '+faction(m)+'s ('+points+').');}else reputationAggression(p,m,-1);
      distrust(s,m.id,p.id);
      const before=m.hp,audience=battleAudience(s,p,canWatchDetails),roll=performStrike(s,p,m,legal.kind==='cast-relic');exert(p);
      if(!roll.hit){recordBattleStrike(s,p,m,roll,before,before,0,p,audience);log(s,p.name+' missed '+m.name+' on a d20 roll of '+roll.roll+'.');break;}
      const dragon=m.appearance==='dragon';
      let damage=roll.damage;
      if(magicUser(p)&&isImmortal(m))damage=Math.ceil(damage/2);
      const mitigation=mitigateDamage(m,damage);damage=mitigation.lost;
      if(dragon){m.lanceHits++;m.weakened=damage>=8;}
      p.lastRoll.applied=damage;
      m.hp=Math.max(0,m.hp-damage);recordBattleStrike(s,p,m,roll,before,m.hp,damage,p,audience,mitigation);soundCue(s,p,magicUser(p)?'magic':'hit');
      if(!magical&&m.hp>0&&m.type!=='boss'&&!m.courierFor&&!hiredTo(m,p.id)){
        const threat=p.monsterThreats??=[];if(!threat.includes(m.id))threat.push(m.id);
        const pursuit=m.engagedAdventurers??=[];if(!pursuit.includes(p.id))pursuit.push(p.id);
        m.awake=true;
      }
      if(!dragon&&!questBladeReady(p)&&!questLanceReady(p)&&!roll.magic)wearWeapon(s,p);if(dragon)log(s,'Dragon Lance dealt '+damage+' HP damage. Red Dragon: '+m.hp+'/'+m.maxHp+' HP.'+(m.weakened?' Weakened breath.':''));else log(s,p.name+(magicUser(p)?' cast a spell on ':' struck ')+m.name+' for '+damage+(magicUser(p)&&isImmortal(m)?' (magic resistance).':'.'));
      if(m.hp===0){
        const first=!m.defeated;m.defeated=true;
        if(first&&m.type==='boss'&&m.level===1){grantQuestWeapon(p,'lance');log(s,p.name+' won the Dragon Lance. Strike the dragon with it.');}
        if(first){p.xp+=m.type==='boss'?3:1;levelUp(s,p);recordVictory(s,p,m);if(dragon){const hoard=s.boards[m.level][m.pos];hoard.dragonHoard=true;hoard.stash.push(...earnedItems(m,p,[{kind:'relic',qty:18},{kind:'gem'},{kind:'gem'},{kind:'food',quality:'fine'},{kind:'food',quality:'fine'},{kind:'flask',contents:'healing-potion'},{kind:'turn-token'},{kind:'bag',capacity:12}]));log(s,'The defeated Red Dragon left an optional hoard. Carry only what fits, or use a paid courier; the castle route does not require taking it.');}if(!magical)recordDeed(p,'bravery','defeated:'+m.id);else{const reward={kind:'spell',rank:1};tile(s,p).stash.push(...earnedItems(m,p,[reward]));log(s,m.name+' released a small magic essence (rank 1 spell). It remains here for collection.');}}
        if(m.type!=='boss'||legal.kind==='subdue-enemy'){m.disposition='subdued';m.subduedBy=p.id;m.mercyConsidered=legal.kind==='subdue-enemy';log(s,m.name+(isImmortal(m)?' is immortal and temporarily stunned. It cannot be killed.':' is subdued. Spare it or finish the fight.'));}
        else {m.disposition='vanquished';log(s,m.name+' was defeated.');}
        
        if(first&&m.type==='boss'&&m.level<LEVELS-1)log(s,m.level===DRAGON_LEVEL-1?'The defeated guardian revealed the sealed rune gate. Solve the puzzle to enter the dragon lair.':'The defeated boss revealed a portal in its lair to level '+(m.level+2)+'!');

      }
      break;}
    case 'rotate-rune':{
      const d=s.dragonPuzzle;d.contributors??=[];if(!d.contributors.includes(p.id))d.contributors.push(p.id);d.dials[legal.to]=(d.dials[legal.to]+1)%DRAGON_RUNES.length;
      log(s,p.name+' rotated rune '+(legal.to+1)+' to '+DRAGON_RUNES[d.dials[legal.to]]+'.');
      if(!d.solved&&d.dials.every((n,i)=>n===d.target[i])){recordDeed(p,'clever','rune-gate');d.solved=true;d.solver=p.id;p.xp+=3;levelUp(s,p);log(s,'The three runes resonate. '+p.name+' earned 3 XP. Open the unique quest chest and take its Dragon Sigil to unlock the dragon portal.');}
      break;
    }
    case 'claim-dragon-cache':{
      const d=s.dragonPuzzle;d.claimed[p.id]??=[];
      if(!d.questSigilHolder&&(!d.contributors?.length||d.contributors.includes(p.id))){d.questSigilHolder=p.id;log(s,p.name+' uncovered the unique Dragon Sigil in the large quest chest. The unlocked route is shared.');}
      for(const item of cacheRemaining(s,p))if(receive(p,item)){d.claimed[p.id].push(item.kind);log(s,p.name+' claimed '+itemLabel(item)+' from the dragon gate cache.');}
      if(cacheRemaining(s,p).length)log(s,'Some cache equipment requires more strength or bag capacity. It remains available.');
      break;
    }
    case 'take-torch':{const t=tile(s,p),torch=t.torch;if(torch&&receive(p,{kind:'torch',fuel:torch.fuel})){t.torch=null;noteAcquisition(s,p,{kind:'torch'});log(s,p.name+' took a wall torch.');}break;}
    case 'light-torch':{if(!p.activeTorch?.fuel){const i=p.torches.findIndex(t=>t.fuel>0);p.activeTorch={...p.torches.splice(i,1)[0],lit:true};}else p.activeTorch.lit=true;log(s,p.name+' lit a torch using flint.');noteItemUse(s,p,'torch','lights');break;}
    case 'snuff-torch':p.activeTorch.lit=false;log(s,p.name+' extinguished a torch to save fuel.');noteItemUse(s,p,'torch','extinguishes');break;
    case 'draw-water':if(receive(p,fountainSupply(tile(s,p))))log(s,p.name+(tile(s,p).queenFountain?' filled a flask with fairy fountain water.':' filled a water flask from the pool or fountain.'));break;
    case 'supply-fairy-water':{
      const n=s.monsters.find(x=>x.id===legal.target);
      if(n.waterReserve>=6){log(s,n.name+' declined more water for now.');break;}
      const {contents}=removeItem(p,'flask');drinkEnemyFlask(s,n,contents);
      if(contents==='water')trustChange(s,n.id,p.id,1,'Received water supplies');
      else if(contents==='poison')trustChange(s,n.id,p.id,-2,'Offered poisoned water');
      break;
    }
    case 'mercy-release':{
      const n=relationshipNPCs(s,p).find(x=>x.id===legal.target);
      endNpcRelationship(s,n,p);n.mercyTo=null;n.disposition='deserted';n.departure=null;n.allyTo=null;n.loyalty='self';
      log(s,n.name+' left to tend its wounds, keeping its belongings.');break;
    }
    case 'mercy-clue':{
      const n=relationshipNPCs(s,p).find(x=>x.id===legal.target),name=s.guards.includes(n)?'Guard':n.name;
      const clue=localInformation(s,p,n);
      if(!clue){log(s,name+': I have no useful direction nearby.');break;}
      (p.paidClueKeys??=[]).push(clue.key);
      const direction=grantDirection(s,p,clue.goal,n.id);
      saveClue(s,p,name,'For '+clue.label+', try '+direction+'.',visitNote(clue.goal));
      log(s,name+': I shared a direction for free. Follow the private sign.');break;
    }
    case 'guide-passage':{
      const n=s.monsters.find(x=>x.id===legal.target),t=s.boards[p.level][legal.to];
      t.rotation=(t.rotation+1)%TURN;s.shifted=true;soundCue(s,p,'rotate');
      log(s,n.name+': I can open this passage, but my place is here.');break;
    }
    case 'loyal-noble-information':case 'barter-information':case 'buy-information':{
      if(p.level===0){
        const guard=s.guards.find(g=>g.id===legal.target);
        const i=s.lock.rooms.findIndex((v,i)=>v==='blade'&&!p.hex.opened.includes(i));
        p.gold--;npcPay(guard,1);p.hex.tip=true;
        p.hex.message=i<0?'The blade is already yours.':'Guard: The '+DIRECTIONS[i].name+' door holds the longsword.';
        if(i>=0){saveClue(s,p,'Lock keeper',p.hex.message,{kind:'blade-door',door:i});log(s,'Guard: Thy direction is written in a private note.');}break;
      }
      const loyal=legal.kind==='loyal-noble-information',barter=legal.kind==='barter-information',topic=barter||loyal?undefined:legal.give,n=(topic?s.monsters.filter(x=>canGuideResource(s,p,x)):speakingInformants(s,p)).find(x=>x.id===legal.target);
      const name=courtResident(n)?n.name:s.guards.includes(n)?'Guard':s.prisoners.includes(n)?'Prisoner':n.name||'Informant';
      const clue=topic?resourceInformation(s,p,n,topic):localInformation(s,p,n), trust=trustOf(s,n.id,p.id);
      const reluctant=goblinParley(n)?reluctance(n)>=45+trust*4+(n.cunning??.5)*10:topic&&trust<4&&reluctance(n)>=30+trust*15;
      if(n.temperament==='hostile'||trust<-2||reluctant){
        const refusal=n.species==='fairy'?'The water is quiet today. Keep your relic.':n.species==='gnome'?'I will keep that secret. Keep your relic.':n.species==='imp'?'Go sniff it out yourself. Keep your relic.':'I will not sell you information. Keep your relic.';
        log(s,name+': '+refusal);break;
      }
      if(!clue){log(s,name+': I have no useful directions to sell here. Keep your relic.');break;}
      if(barter){if(legal.give==='mushroom'&&p.level===FOREST_LEVEL){if(!payMushrooms(p,n,1)){log(s,name+': I cannot accept that payment.');break;}}else{const item=peekDrop(p,legal.give);if(!item||!addNpcGood(n,item)){log(s,name+': I cannot accept that payment.');break;}removeItem(p,legal.give);}}else if(!loyal){p.gold-=INFORMATION_FEE;npcPay(n,INFORMATION_FEE);}
      (p.paidClueKeys??=[]).push(clue.key);trustChange(s,n.id,p.id,1,'Paid for a clue service');
      const direction=grantDirection(s,p,clue.goal,topic?n.id:undefined);
      saveClue(s,p,name,'For '+clue.label+', try '+direction+'.',visitNote(clue.goal));
      const lead=topic==='water'?'Follow the sound of fresh water.':topic==='light'?'A little light goes a long way.':topic==='weapons'?'A good blade is worth getting your boots dirty.':topic==='food'?'My nose says there is food that way.': 'This will get you started in the right direction.';
      log(s,name+': '+lead+' Check your private clues.');break;
    }
    case 'side-totem-turn':case 'side-totem-swap':case 'side-mosaic-turn':case 'side-memory-reveal':case 'side-eye-turn':case 'side-pyramid-place':case 'side-pyramid-clear':{
      const q=currentSide(s,p);if(!q)throw Error('You are not in this challenge chamber.');
      const solved=applySide(q,legal);q.contributors??=[];if(!q.contributors.includes(p.id))q.contributors.push(p.id);soundCue(s,p,'rotate');
      if(solved){q.solver=p.id;p.xp+=2;levelUp(s,p);recordDeed(p,'clever','side:'+q.id);for(const ally of s.players){if(ally.id!==p.id&&q.contributors.includes(ally.id)){ally.xp+=1;levelUp(s,ally);recordDeed(ally,'clever','side:'+q.id);}}
        if(q.kind==='eye'&&!isRemoteQuest(s,p)){
          const board=s.boards[p.level],goal=DIRECTIONS.map(d=>chamberNeighbor(board,p.pos,d)).find(id=>Number.isInteger(id)&&!board[id].void&&!knownTo(s,p,p.level,id));
          if(Number.isInteger(goal)){const dest={level:p.level,pos:goal};(p.revealedClues??=[]).push({...dest,source:'eye'});grantDirection(s,p,dest);saveClue(s,p,'Eye of Horus','The completed eye reveals the hidden chamber '+oneDirection(s,p,dest)+'.',visitNote(dest));}
          else log(s,'The Eye of Horus sees no unrevealed adjacent chamber.');
        }
        soundCue(s,p,'magic');log(s,p.name+' solved '+q.title+' and earned 2 XP. The unique treasure cache is open.');
      }else log(s,p.name+' adjusted a stone in '+q.title+'.');break;
    }
    case 'side-claim':{
      const q=currentSide(s,p);if(!mayClaimSide(s,p,q)||!receive(p,q.reward))throw Error('The cache is not yours or your bag is full.');
      q.claimed=true;receive(p,{kind:'turn-token'});tile(s,p).stash.push(...chestBonus(q.kind,p).map(item=>({...item,rewardOwners:[p.id]})));noteAcquisition(s,p,q.reward,true,true);if(q.kind==='totem')soundCue(s,p,'victory');log(s,p.name+' claimed the '+q.title+' treasure.');break;
    }
    case 'trial-answer':{
      const trial=availableTrial(s,p);
      if(legal.to!==trial.answer){log(s,'The waystone did not open. The clue is still visible.');break;}
      recordDeed(p,'clever','waystone:'+p.level);(p.equipmentCaches??={})[p.level]='solved';const earned=1+Math.floor(p.level/2);p.xp+=earned;levelUp(s,p);log(s,p.name+' solved '+trial.title+' and earned '+earned+' XP. The equipment cache is open.');break;
    }
    case 'trial-claim':{
      const trial=availableTrial(s,p);if(!receive(p,trial.reward))throw new Error('No room for the reward.');
      (p.equipmentCaches??={})[p.level]='claimed';noteAcquisition(s,p,trial.reward,true,true);log(s,p.name+' claimed the waystone equipment.');break;
    }
    case 'identify-supply':{
      const tank=legal.give==='flask'?p.flasks:p.mushrooms;
      const i=tank.findIndex(x=>typeof x==='string'||x.known!==true),raw=tank[i];
      tank[i]={...(typeof raw==='string'?{contents:raw}:raw),known:true};
      log(s,p.name+' identified a carried supply.');break;
    }
    case 'work-for-antidote':{const merchant=s.merchants.find(n=>n.id===legal.target);log(s,p.name+' helped '+merchant.name+' prepare a remedy and drank the earned healing potion.');const before=p.hp;healingPotion(s,p);noteItemUse(s,p,'flask','drinks',p.hp-before);s.awards.at(-1).label='a healing potion';soundCue(s,p,'heal');break;}
    case 'combat-recover':{
      if(legal.give==='mana-crystal'){if(!removeItem(p,'mana-crystal'))throw Error('Missing mana crystal.');restoreMana(p,MANA_CRYSTAL_RESTORE);noteItemUse(s,p,'mana-crystal');log(s,p.name+' consumed a mana crystal while fighting.');}
      else if(legal.give==='ration')eatRation(s,p,removeItem(p,'food'));
      else if(legal.give==='potion'){
        const i=p.flasks.findIndex(x=>x?.known===true&&x.contents==='healing-potion');p.flasks.splice(i,1);const before=p.hp;healingPotion(s,p);noteItemUse(s,p,'flask','drinks',p.hp-before);s.awards.at(-1).label='a healing potion';log(s,p.name+' used a known healing potion while fighting.');
      }else {
        const i=p.mushrooms.findIndex(x=>x?.known===true&&x.contents==='revival');const [item]=p.mushrooms.splice(i,1);eatMushroom(s,p,item);
      }
      const g=s.guards.find(x=>x.id===legal.target);
      if(g&&guardEncounterAt(s,p)?.phase==='fight'){if(p.pendingGuardCounter===g.id)delete p.pendingGuardCounter;soundCue(s,p,'hit');incomingBattle(s,g,p,true);log(s,'The guard struck while '+p.name+' recovered.');}
      break;
    }
    case 'pacify-monster':{
      const n=s.monsters.find(m=>m.id===legal.target), gift=legal.give;
      const attempts=p.pacifyAttempts??={}, attempt=(attempts[n.id]??0)+1;attempts[n.id]=attempt;
      const base=gift==='food'?(n.species==='beast'?0.66:0.39):(n.species==='goblin'?0.70:noBarterMonster(n) ? .13 : .55);
      const chance=Math.max(.05,Math.min(.80,base-(n.aggression??.5)*.25+trustOf(s,n.id,p.id)*.035));
      const item=peekDrop(p,gift);
      if(item&&reluctance(n)<100*chance&&addNpcGood(n,item)){
        removeItem(p,gift);if(goblinParley(n))goblinTruce(s,p,n);else{n.disposition='friendly';p.monsterThreats=p.monsterThreats.filter(id=>id!==n.id);delete n.engagedAdventurers;}
        log(s,n.name+' accepted '+(gift==='food'?'food':'a relic')+' and stopped attacking.');
      }else log(s,n.name+' refused '+(gift==='food'?'food':'the relic')+' and remained hostile.');
      break;
    }
    case 'feed-crocodile':{
      const n=s.monsters.find(m=>m.id===legal.target);if(!n||n.species!=='crocodile'||!removeItem(p,'food'))throw Error('A ration is required for a crocodile.');
      const appetite=.45+(1-(n.energy??12)/12)*.35+(1-n.hp/n.maxHp)*.15-(n.aggression??.5)*.20,accepted=(n.lastFedRound??-10)<s.round-1&&appetite>=.30;
      n.lastFedRound=s.round;if(accepted){n.disposition='friendly';n.satedUntil=s.round+2;n.energy=Math.min(12,(n.energy??12)+2);for(const q of s.players)q.monsterThreats=q.monsterThreats?.filter(id=>id!==n.id);delete n.engagedAdventurers;log(s,'The crocodile snapped up your ration and is temporarily sated.');}else log(s,'The crocodile ignored the ration and remains dangerous.');break;
    }
    case 'offer-flask':{
      const n=s.monsters.find(m=>m.id===legal.target)||s.guards.find(g=>g.id===legal.target);
      if(acceptsFlask(s,n)){const {contents}=removeItem(p,'flask'),alive=n.hp>0,hadXP=!!n.defeated;drinkEnemyFlask(s,n,contents);if(alive&&n.hp===0){if(!hadXP){n.defeated=true;p.xp++;levelUp(s,p);recordVictory(s,p,n);}}trustChange(s,n.id,p.id,contents==='poison'?-2:1,contents==='poison'?'Drank poison':'Received a drink');}
      else log(s,(n.name||'Guard')+' refused the offered flask.');break;
    }
    case 'read-creature':{
      const n=s.monsters.find(x=>x.id===legal.target);
      const gesture=n.species==='beast'?'lowers its head and watches your hands.':n.species==='goblin'?'glances from your hands to the nearest opening.':n.species==='imp'?'grins, then shrinks back into the shadows.':'watches without speaking.';
      log(s,n.name+' '+gesture);break;
    }
    case 'magic-gift':{
      const n=s.monsters.find(x=>x.id===legal.target),item=peekDrop(p,legal.give);
      if(!goodieKind(n,item)||!acceptsGoodie(n,reputationTrust(p,n,trustOf(s,n.id,p.id)),item)||!addNpcGood(n,item)){log(s,n.name+': No thank you. Keep your goodie.');break;}
      removeItem(p,legal.give);recordDeed(p,'goodie',n.id+':'+legal.give);standingOnce(p,n,'gift:'+n.id+':'+legal.give,1);trustChange(s,n.id,p.id,1,'An appropriate gift');
      if(item.kind==='flask'&&item.contents==='water')n.waterReserve=Math.min(6,(n.waterReserve??0)+4);
      log(s,n.name+': A thoughtful gift! Ask me what you have earned.');break;
    }
    case 'ask-magic-reward':{
      const n=s.monsters.find(x=>x.id===legal.target),decision=considerDeed(p,n,reputationTrust(p,n,trustOf(s,n.id,p.id)));
      if(!decision){log(s,n.name+': Show me something new.');break;}
      markConsidered(p,n,decision.deed,decision.accepted);
      if(!decision.accepted){log(s,n.name+': I value deeds differently. Show me something else.');break;}standingOnce(p,n,'honored:'+n.species+':'+decision.deed.key,1);
      const symbol=speciesSigil(n.species);const awarded=p.sigilDeedAwards??=[];if(symbol&&decision.deed.kind!=='goodie'&&!awarded.includes(symbol)){awarded.push(symbol);const item={kind:'sigil',symbol};if(receive(p,item)){noteAcquisition(s,p,item);log(s,n.name+': Your deed earned a '+symbol+' sigil.');}else{tile(s,p).stash.push(item);log(s,n.name+': Your deed earned a '+symbol+' sigil. Your bag is full; collect it here.');}soundCue(s,p,'magic');break;}
      const goods=magicalRewardGoods(n,npcGoods(n));
      // A gift is transferred from the creature's actual inventory. Full bags leave an owned cache.
      const reward=goods[0];
      if(reward&&(decision.deed.kind==='goodie'||(n.social??.5)>.65)){
        if(!removeNpcGood(n.inventory,reward))throw Error('Deed reward no longer available.');
        if(receive(p,fromGiver(reward,n.id))){noteAcquisition(s,p,reward);log(s,n.name+': Your deed earned '+itemLabel(reward)+'.');}
        else{tile(s,p).stash.push({...reward,rewardOwners:[p.id]});log(s,n.name+': Your deed earned '+itemLabel(reward)+'. Collect it here when you have room.');}
        soundCue(s,p,'magic');break;
      }
      const clue=(RESOURCE_TOPICS[n.species]??[]).map(topic=>resourceInformation(s,p,n,topic)).find(Boolean);
      if(magicUser(p)&&p.mana<=p.maxMana-3&&(n.mana||0)>=2){n.mana-=2;restoreMana(p,5);soundCue(s,p,'magic',true);log(s,n.name+': Your deed earned a mana blessing.');break;}
      if(clue&&decision.deed.kind!=='bravery'){
        (p.paidClueKeys??=[]).push(clue.key);const direction=grantDirection(s,p,clue.goal,n.id);
        saveClue(s,p,n.name,'For '+clue.label+', try '+direction+'.',visitNote(clue.goal));
        log(s,n.name+': Your deed earned this direction.');
      }else if(p.hp<p.maxHp||p.strength<p.maxStrength||p.energy<12){restore(p,3,2,3);soundCue(s,p,'magic');log(s,n.name+': Your deed earned a restorative blessing.');}
      else if(reward&&removeNpcGood(n.inventory,reward)){if(!receive(p,fromGiver(reward,n.id)))tile(s,p).stash.push({...reward,rewardOwners:[p.id]});else noteAcquisition(s,p,reward);soundCue(s,p,'magic');log(s,n.name+': Your deed earned '+itemLabel(reward)+'.');}
      else log(s,n.name+': Your deed is remembered. I have nothing to spare today.');
      break;
    }
    case 'talk-creature':{
      const n=s.monsters.find(x=>x.id===legal.target),trust=trustOf(s,n.id,p.id),roll=reluctance(n);
      let words;
      if(isMagical(n))words=n.species==='fairy'?'Wisdom, kindness, water, healing elixirs, magic and shiny jewels are dear to me.':n.species==='gnome'?'Show me ingenuity or strength. I treasure mushrooms, coins and jewels.':'I prize cunning riddles, mushrooms and magical objects.';
      else if(n.disposition==='friendly')words=n.species==='fairy'?'You tread lightly enough. What is it you seek?':n.species==='gnome'?'Mind the mushrooms and we can talk.':'We can talk. My belongings stay with me.';
      else if(goblinParley(n)&&roll<25+trust*6+(n.social??.5)*15+(1-n.hp/n.maxHp)*20){goblinTruce(s,p,n);trustChange(s,n.id,p.id,1,'Cunning negotiation');words='Fine. We have a temporary truce. No promises beyond that.';}
      else if(goblinParley(n))words='I owe you nothing. Make a better offer, or go away.';
      else if(n.species==='orc'&&roll<25+trust*8){n.disposition='friendly';trustChange(s,n.id,p.id,1,'Agreed to parley');words='I will lower my blade. Show me what you have to trade, if you like.';}
      else if(n.species==='orc')words='Save your breath. I do not trust you yet.';
      else if(n.species==='gnome')words='A garden keeps its secrets. Ask, but do not expect a promise.';
      else if(n.species==='fairy')words='The water hears everything. I do not promise what I may tell.';
      else if(n.species==='thief'&&roll<15+trust*8){n.disposition='friendly';words='A fair swap beats a brawl. Show me what you have.';}
      else if(n.species==='thief')words='Easy. I make no deals in the dark.';
      else words='I have nothing to say to you.';
      if(p.level===FOREST_LEVEL&&isMagical(n)&&n.species!=='imp'&&!p.fishingRods)words+=fishingAdvice(s,p);
      log(s,n.name+': '+words);break;
    }
    case 'market-ground-ask':case 'market-ask':case 'market-ask-gold':case 'market-sell':case 'market-counter':case 'market-barter-counter':case 'market-barter-basket':case 'market-cancel':case 'market-commit':{applyMarket(s,p,legal.kind==='market-barter-basket'?{...legal,items:action.items}:legal,marketDeps(s));if(p.marketQuote)return legal;break;}
    case 'pay-wilds':{const m=s.merchants.find(n=>n.id===s.opening.merchantId);if(!mayPayWilds(s,p)||p.wildsUnlocked)throw Error('The portal payment is unavailable.');if(legal.give==='mushroom'){if(!payMushrooms(p,m,1))throw Error('The portal requires one mushroom.');}else{if(p.gold<1)throw Error('The portal requires one gold piece.');p.gold--;npcPay(m,1);}p.wildsUnlocked=true;log(s,'Roaming merchant: Thy payment is received. Enter the portal, brave traveler.'+(!equippedForWilds(p)?' I counsel thee to gather thy bag and arms before facing the wilds.':'')+(homeRecoveryNotice(s,p)?' Thy energy or strength is spent. Heal thyself or return to thy cottage first.':''));soundCue(s,p,'passage');break;}
    case 'enter-wilds':travelParty(s,p,FOREST_LEVEL,s.opening.wilds);soundCue(s,p,'passage');log(s,p.name+' entered the wilds through the paid portal.');break;
    case 'return-safe':travelParty(s,p,FOREST_LEVEL,s.opening.merchant);soundCue(s,p,'passage');log(s,p.name+' returned to the merchant clearing.');break;
    case 'skip-intro':p.openingDone=true;s.boards[FOREST_LEVEL][s.opening.start].rotation=0;log(s,p.name+' aligned the trail and skipped the introductory conversation.');break;
    case 'forage-bag':{if(!receive(p,{kind:'bag',capacity:6}))throw Error('No room for another bag.');p.forageBagFound=true;if(s.opening.rotatingHub){
 const owner=[p.id],kind=magicUser(p)?'spell':'weapon';
 // Reserve one basic class-appropriate kit for each player, not a race to clear the starter cache.
 tile(s,p).stash.unshift({kind:'relic',qty:2,rewardOwners:owner},{kind,rank:1,rewardOwners:owner},{kind:'food',rewardOwners:owner},{kind:'food',rewardOwners:owner},{kind:'flask',contents:'healing-potion',known:true,rewardOwners:owner},{kind:'flask',contents:'water',known:true,rewardOwners:owner});
 }else tile(s,p).stash.push({kind:magicUser(p)?'spell':'weapon',rank:1,rewardOwners:[p.id]},{kind:'food',rewardOwners:[p.id]},{kind:'food',rewardOwners:[p.id]},{kind:'flask',contents:'healing-potion',known:true,rewardOwners:[p.id]});noteAcquisition(s,p,{kind:'bag',capacity:6},false,false);log(s,p.name+' picked up a small bag and uncovered a cache of journey supplies.');soundCue(s,p,'loot');break;}
    case 'talk-merchant':{
      const merchant=s.merchants.find(m=>m.id===legal.target);
       if(s.opening&&merchant.id===s.opening.merchantId&&!p.openingDone){p.openingDone=true;log(s,(s.opening.rotatingHub?"Roaming merchant: Turn my clearing's trail to reach each safe grove. Find your small bag first, then your arms, food, water and healing potion. Seek the large bag in the other grove for spare supplies. Search woods and tall grass for hidden treasure. I counsel thee to return equipped; one mushroom or coin opens the wilds. Beyond the portal, beware serpents in the grass and crocodiles by the waters.":introWords)+fishingAdvice(s,p));break;}
      const cost=merchantPrice(merchant),forest=p.level===FOREST_LEVEL,missing=Math.max(0,cost-(forest?currencyMushrooms(p):p.gold));
      const currency=qty=>qty+' '+(forest?(qty===1?'mushroom':'mushrooms'):(qty===1?'gold piece':'gold pieces'));
      const offer=p.tradedMerchants.includes(merchant.id)?'Our bargain for magic is already sealed, traveler. Seek another merchant.':
        'Hear me, traveler! My offer is thus: rank '+merchant.rank+' magic for '+currency(cost)+' or a comparable spare weapon. '+
        (missing?'Thou must gather '+currency(missing)+' more ere I part with my magic. ':'')+
        (!p.spareWeapons.length?'Thou hast no spare weapon to barter. ':'')+
        (!canReceive(p,{kind:'spell',rank:merchant.rank})?'Make room in thy pack before we seal the bargain.':'');
      log(s,merchant.name+': '+offer+fishingAdvice(s,p));
      if(p.level!==FOREST_LEVEL&&p.gold<merchantPrice(merchant)&&!p.spareWeapons.length)directionForNeed(s,p,merchant.name,'relics');
      if(combatGear(p)<p.level+1)directionForNeed(s,p,merchant.name,magicUser(p)?'magic':'a stronger weapon');break;
    }
    case 'trade-spell':case 'buy-spell':{
      const merchant=s.merchants.find(m=>m.id===legal.target);
      if(legal.kind==='buy-spell'){if(p.level===FOREST_LEVEL){if(!payMushrooms(p,merchant,merchantPrice(merchant))){log(s,merchant.name+': Alas, our exchange cannot be completed. Let us seek another bargain.');break;}}else{p.gold-=merchantPrice(merchant);npcPay(merchant,merchantPrice(merchant));}}else{const item=removeItem(p,'weapon');merchant.inventory.bags.at(-1).contents.push(item);}takeNpcItem(merchant,'spell');
      trustChange(s,merchant.id,p.id,1,'Completed trade');p.tradedMerchants.push(merchant.id);collectSpell(s,p,merchant.rank);log(s,p.name+' traded with '+merchant.name+'.');break;
    }
    case 'give-weapon':{receive(s.players.find(x=>x.id===legal.target),removeItem(p,'weapon'));break;}
    case 'give-spell':{collectSpell(s,s.players.find(x=>x.id===legal.target),p.spareSpells.shift());break;}
    case 'talk-court-resident':{
      const n=s.prisoners.find(n=>n.id===legal.target);
      if(castleReportRisk(s,p,n)){raiseCastleAlert(s,p,n);break;}
      log(s,n.name+(noble(n)?': I sell useful information for coin or goods, and offer it freely to a claimant I support.':': I trade items, offer paid loyalty, and may carry supplies for fair wages.'));
      break;
    }
    case 'buy-knave-loyalty':case 'buy-prisoner-loyalty':{
      const n=companyCandidates(s,p).find(n=>n.id===legal.target&&n.status==='free'&&!noble(n));
      if(!n||!courierConsent(s,n,p)){log(s,'The knave declined your offer. Keep your gold.');break;}
      p.gold-=2;npcPay(n,2);n.allyTo=p.id;n.loyalty=p.id;n.role='companion';companyContract(n,p.id,'loyal');
      trustChange(s,n.id,p.id,1,'Paid loyalty contract');log(s,(n.name||'The prisoner')+' accepted 2 gold for their loyalty.');break;
    }
    case 'enlist-noble':{const n=s.prisoners.find(n=>n.id===legal.target),support=royalSupport(s,p.id);if(recognizedDeeds(p)&&politicalConsent(n,trustOf(s,n.id,p.id),p.reputation?.renown??0,support.secured)){n.politicalAlly=p.id;log(s,n.name+' pledged political support for '+p.name+'.');}else log(s,n.name+' declined to endorse you. Earn more respect through deeds.');break;}
    case 'talk-prisoner':{
      const npc=s.prisoners.find(n=>n.id===legal.target);
      if(npc.status==='free'){
        log(s,npc.role==='thief'?'Prisoner: My business is my own. What do you offer?':npc.temperament==='hostile'?'Prisoner: I owe you no service.':'Prisoner: I choose where I go now. If you have business, name it.');
        break;
      }
      if(npc.temperament==='hostile'){log(s,'Prisoner: Leave me be.');break;}
      log(s,npc.temperament==='grateful'?'Prisoner: I heard a useful whisper through the bars. One relic for what I know. If you have a jail key, I would welcome fresh air.':'Prisoner: I can tell you what I know for one relic. A jail key can open this cell, but my next step is mine.');
      if(!p.gold)directionForNeed(s,p,'Prisoner','relics');
      if(combatGear(p)<p.level+1)directionForNeed(s,p,'Prisoner',magicUser(p)?'magic':'a stronger weapon');break;
    }
    case 'feed-prisoner':{const n=s.prisoners.find(n=>n.id===legal.target&&n.status==='captive');const item=peekDrop(p,'food');if(!n||!item||!addNpcGood(n,item)){log(s,'The prisoner cannot accept food.');break;}removeItem(p,'food');standingOnce(p,n,'food:'+n.id,1);trustChange(s,n.id,p.id,2,'Given food');recordDeed(p,'kindness','fed:'+n.id);log(s,'Prisoner: Thank you for the food. The cell remains locked until you find a key.');break;}
    case 'free-prisoner':{
      const npc=s.prisoners.find(n=>n.id===legal.target&&n.status==='captive');
      if(!npc||p.keys<1)throw new Error('A jail key is required to free this captive.');p.keys--;noteItemUse(s,p,'key');
      releaseCaptive(s,npc,p);tile(s,p).prisoner=null;
      log(s,p.name+' used one jail key to free a captive. The captive chose to '+(npc.role==='guide'?'act as a guide':npc.role==='courier'?'act as a courier':npc.role==='hostile'?'remain hostile':'wander independently')+'.');
      if(npc.role==='guide')log(s,'The freed guide is available for paid clues.');
      break;
    }
    case 'earn-mask-fee':p.gold++;log(s,p.name+' earned a relic helping the mask seller.');break;
    case 'buy-mask':p.gold-=masks[legal.to].price;p.mask=legal.to+1;resetCourtAttempts(p);p.ballMessage='';log(s,p.name+' donned the '+masks[legal.to].name+' mask.');break;
    case 'question-dancer':{
      const r=questionDancer(s,p,legal.to);if(!r)throw Error('Invalid court question.');
      log(s,p.ballMessage);if(r.pending)return legal;break;
    }
    case 'court-pay':case 'court-refuse':{
      const r=resolveCourtQuestion(s,p,legal.kind==='court-pay');if(!r)throw Error('Invalid court response.');
      log(s,p.ballMessage);if(r.capture)p.castleAlert={source:r.source,level:p.level,pos:p.pos};break;
    }
    case 'ask-dance':invite(s,p,legal.to,s.clock??0);log(s,p.ballMessage);break;
    case 'finish-dance':{
      if(!p.bot&&(s.clock??0)-p.dance.start<duration)throw Error('The dance is still underway.');
      if(!finishCourtDance(s,p,s.clock??0))throw Error('The dance is still underway.');recordDeed(p,'kindness','masquerade-dance');log(s,p.ballMessage);break;
    }
    case 'jam-gears':{
      if(aligned(s.clock??0)){noteItemUse(s,p,'jewel');recordDeed(p,'clever','stopped-gauntlet');p.jewel=false;s.gearsStopped=true;log(s,'The jewel jams the gears. The gauntlet stops for everyone.');}
      else{log(s,'The teeth strike you! You keep the jewel.');damagePlayer(s,p,6,true);}
      break;
    }
    case 'dash-gears':{
      damagePlayer(s,p,aligned(s.clock??0)?3:9,true);
      if(!p.jailTurns){p.crossedGears=true;recordDeed(p,'bravery','crossed-gauntlet');}
      log(s,p.name+' risked a dash through the moving gears.');break;
    }
    case 'reforge-shield':grantQuestShield(p,Math.max(2,p.shield));log(s,'The Warden forge prepared your shield. Equip it on your turn.');break;
    case 'take-fire-mail':p.fireMail=true;p.fireMailEquipped=false;p.fireMailCondition=FIRE_ARMOR_MAX;log(s,p.name+' found fire-resistant armor. Equip it before facing the dragon.');break;
    case 'free-seer':{
      const seer=coCellmates(s,p).find(n=>n.seer);
      p.keys--;releaseCaptive(s,seer,p);noteItemUse(s,p,'key');break;
    }
    case 'scry-mana':case 'scry-relic':{
      if(!scryActions(s,p).some(a=>a.kind===legal.kind&&a.to===legal.to))throw Error('Only adjacent scry is available.');
      if(legal.kind==='scry-mana')p.mana-=SCRY_COST;else if(!removeItem(p,'scry-relic'))throw Error('Scry relic missing.');
      if(legal.kind==='scry-relic')noteItemUse(s,p,'scry-relic');
      p.magicGlimpse=makeGlimpse(s,p,legal.to,adjacentDanger);soundCue(s,p,'magic',true);log(s,p.name+' glimpsed an adjacent chamber in private.');break;
    }
    case 'use-mana-crystal-here':{const i=groundManaIndex(s,p);if(i<0||!magicUser(p)||p.mana>=p.maxMana)throw Error('No loose mana crystal available.');tile(s,p).stash.splice(i,1);restoreMana(p,MANA_CRYSTAL_RESTORE);soundCue(s,p,'magic',true);log(s,p.name+' consumed one visible mana crystal in this chamber.');noteItemUse(s,p,'mana-crystal');const encounter=guardEncounterAt(s,p);if(encounter?.phase==='fight'){if(p.pendingGuardCounter===encounter.g.id)delete p.pendingGuardCounter;incomingBattle(s,encounter.g,p,true);log(s,'The guard struck while '+p.name+' recovered.');}break;}
    case 'use-mana-crystal':{if(!magicUser(p)||p.mana>=p.maxMana||!removeItem(p,'mana-crystal'))throw Error('Mana crystal cannot be used.');restoreMana(p,MANA_CRYSTAL_RESTORE);soundCue(s,p,'magic',true);log(s,p.name+' consumed a mana crystal.');noteItemUse(s,p,'mana-crystal');break;}
    case 'scry':{
      p.vision={level:p.level,pos:legal.to};
      const tile=s.boards[p.level][legal.to];
      const features=[tile.grandChamber,tile.fireMail&&'fire-resistant armor',tile.trap&&!tile.trap.sprung&&'trap',tile.key&&'key',tile.weapon&&'weapon',tile.gold&&'gold',tile.food&&'food',tile.prisoner&&'prisoner',tile.waterFeature,tile.torch&&'torch',
        ...s.monsters.filter(m=>m.hp>0&&m.level===p.level&&m.pos===legal.to).map(m=>m.name),
        ...s.guards.filter(g=>g.level===p.level&&g.hp>0&&[g.a,g.b].includes(legal.to)).map(()=> 'guard')].filter(Boolean);
      p.vision.text='Room '+(legal.to+1)+' Ã‚Â· '+(features.join(', ')||'No visible threats or supplies');
      saveClue(s,p,'Seer Stone',p.vision.text,visitNote(p.vision));break;
    }
    case 'jail-break':{
      const rescued=coCellmates(s,p);
      p.keys--;noteItemUse(s,p,'key');p.jailTurns=0;delete p.custody;const origin=p.jailOrigin;p.jailOrigin=null;
      p.level=origin.level;p.pos=origin.pos;reawaken(s,p);discover(s,p);s.ap=0;
      for(const n of rescued)releaseCaptive(s,n,p,{escape:true});
      if(rescued.length)log(s,'The same jail key also freed '+rescued.length+' cellmate'+(rescued.length===1?'':'s')+'; they left the cell with you.');
      log(s,p.name+' used a jail key. The key dissolved and the adventurer returned to the capture location.');break;
    }
    case 'ask-adventurer':{p.gold--;const npc=s.prisoners.find(n=>n.id===legal.target);if(npc){npc.earnings++;npcPay(npc,1);trustChange(s,npc.id,p.id,1,'Paid for information');}p.paidDirections.push(legal.target);provideAdventurerHint(s,p,'Paid informant');break;}
    case 'prisoner':{p.gold--;const npc=s.prisoners.find(n=>n.id===legal.target);if(npc){npc.earnings++;npcPay(npc,1);trustChange(s,npc.id,p.id,1,'Paid for information');}p.paidPrisoners.push(legal.target);provideHint(s,p,'Prisoner');break;}
    case 'release-cellmate':{
      const n=s.prisoners.find(x=>x.id===legal.target);
      endNpcRelationship(s,n,p);break;
    }
    case 'entourage-consult':{consultCompany(s,p,legal);break;}
    case 'entourage-dismiss-hireling':case 'entourage-refuse-hireling':case 'entourage-refuse-wages':{dismissEntourage(s,p,legal);break;}
    case 'entourage-barter':case 'entourage-gift':{companyOffer(s,p,legal);break;}
    case 'hire-courier':{
      const n=courierCandidates(s,p).find(n=>n.id===legal.target);
      if(!courierConsent(s,n,p)){log(s,n.status==='free'&&!courtResident(n)?'Prisoner: I declined your courier offer. Keep your relic.':(n.name||'Companion')+' declined courier work.');break;}
      if(!payCourier(p,n))throw Error('Courier payment unavailable');
      for(const old of allNpc(s).filter(x=>hiredTo(x,p.id)&&x.id!==n.id))stopCourier(s,old,p,'was dismissed when the new courier accepted.');
      n.courierFor=p.id;n.courierCredit=3;n.courierRetired=false;delete n.protestCargo;if(n.status==='free'){n.allyTo=p.id;n.loyalty=p.id;n.role='courier';delete n.releaseUntil;}n.cargo??=[];n.carryLimit=n.status==='free'?Math.max(8,n.carryLimit||0):Math.max(4,(n.strength??4)*2);trustChange(s,n.id,p.id,1,'Hired as courier');log(s,(n.name||'Courier')+' accepted three prepaid hexes of courier travel.');break;
    }
    case 'renew-courier':{const n=allNpc(s).find(x=>x.id===legal.target);if(!courierConsent(s,n,p)){log(s,(n.name||'Courier')+' declined to renew.');break;}if(!payCourier(p,n))throw Error('Payment unavailable');n.courierCredit=(n.courierCredit||0)+3;log(s,(n.name||'Courier')+' accepted another three prepaid hexes.');break;}
    case 'dismiss-courier':{const n=allNpc(s).find(x=>x.id===legal.target);stopCourier(s,n,p,'was dismissed.');break;}
    case 'hire-guide':{const npc=s.prisoners.find(n=>n.id===legal.target);p.gold--;npc.earnings++;npcPay(npc,1);trustChange(s,npc.id,p.id,1,'Paid for guidance');npc.lastClueRound=s.round;provideHint(s,p,'Paid guide');break;}
    case 'hire-courier-food':{const npc=s.prisoners.find(n=>n.id===legal.target);p.gold--;npc.earnings++;npcPay(npc,1);trustChange(s,npc.id,p.id,1,'Paid for supplies');npc.supplies--;takeNpcItem(npc,'food');receive(p,{kind:'food'});log(s,'A willing courier delivered food for one relic.');break;}
    case 'spare':case 'request-loyalty':{
      const m=s.monsters.find(x=>x.id===legal.target);if(legal.kind==='spare'){mercyTip(s,p,m);recordDeed(p,'kindness','spared:'+m.id);reactCompany(s,p,'mercy',m);}if(legal.kind==='request-loyalty')m.mercyConsidered=true;trustChange(s,m.id,p.id,3,'Spared');
      const roll=reluctance(m)/100;
      // Different NPCs have different willingness. Deliberately subduing an enemy is a strong mercy signal.
      if(isGuardActor(m)&&!m.miniBoss&&m.mercyConsidered&&(m.mercyLoyal===true||m.mercyLoyal!==false&&roll<.25+.35*trustOf(s,m.id,p.id)/10)){
        m.hp=Math.max(1,Math.floor(m.maxHp/2));m.disposition='allied';m.allyTo=p.id;m.mercyTo=p.id;m.loyalty=p.id;companyContract(m,p.id,'loyal');m.subduedBy=null;log(s,m.name+': I accept your mercy and offer my loyalty.');
      }else if(legal.kind==='request-loyalty'){m.disposition='subdued';log(s,m.name+': I will not pledge loyalty.');}
      else{m.disposition='spared';log(s,p.name+' spared '+m.name+'. It may recover when you leave.');}
      break;}
    case 'finish':{const m=s.monsters.find(x=>x.id===legal.target);if(isImmortal(m))throw new Error('Immortal creatures cannot be killed.');reactCompany(s,p,'cruelty',m);m.disposition='killed';m.subduedBy=null;dropLoot(s,m);log(s,p.name+' finished the defeated '+m.name+'.');break;}
    case 'talk-guard':{
      const guard=s.guards.find(g=>g.id===legal.target);
      p.guardEncounter={target:guard.id,phase:'challenge'};
      if(castleReportRisk(s,p,guard)){raiseCastleAlert(s,p,guard);break;}
      log(s,'Guard: None shall pass!');
      if(!guard.loyal&&combatGear(p)<p.level+1)directionForNeed(s,p,'Guard',magicUser(p)?'magic':'a stronger weapon');break;
    }
    case 'guard-cast-relic':case 'guard-attack':{
      const guard=s.guards.find(g=>g.id===legal.target);
      participate(guard,p);
      const mercyAlready=p.guardEncounter?.target===guard.id&&p.guardEncounter.mercyOffered;
      p.guardEncounter={target:guard.id,phase:'fight',mercyOffered:!!mercyAlready};
      const before=guard.hp,audience=battleAudience(s,p,canWatchDetails),roll=performStrike(s,p,guard,legal.kind==='guard-cast-relic'),protection=mitigateDamage(guard,roll.damage),damage=protection.lost;p.lastRoll.applied=damage;
      if(!damage)log(s,p.name+' missed the guard.');
      reputationAggression(p,guard,-1);exert(p);guard.hp=Math.max(0,guard.hp-damage);recordBattleStrike(s,p,guard,roll,before,guard.hp,damage,p,audience,protection);soundCue(s,p,roll.magic?'magic':'hit');if(!roll.magic)wearWeapon(s,p);distrust(s,guard.id,p.id);
      if(!guard.hp){if(p.castleAlert?.source===guard.id)delete p.castleAlert;
        if(!guard.defeated){p.xp++;levelUp(s,p);recordVictory(s,p,guard);}guard.defeated=true;guard.defeatedBy=p.id;guard.disposition='subdued';
        for(const other of s.players)if(other.arrestGuard===guard.id)other.arrestGuard=null;
        log(s,p.name+' defeated the doorway guard. Spare or finish the guard; the passage is open.');
      }
      else {
        // An attack and the surviving opponent's response are one complete action, even with an armed bonus token.
        if(p.pendingGuardCounter===guard.id)delete p.pendingGuardCounter;distrust(s,p.id,guard.id);incomingBattle(s,guard,p,true);log(s,p.name+' struck the guard for '+damage+' damage; the guard struck back.');
        if(!p.jailTurns&&!mercyAlready&&p.hp<=p.maxHp/2){
          p.guardEncounter.mercyOffered=true;log(s,'Guard: Yield and I will spare you. You can go to jail or keep fighting.');
        }
      }break;
    }
    case 'guard-supply':{
      const guard=s.guards.find(g=>g.id===legal.target),isAle=legal.give==='ale';
      p.guardEncounter={target:guard.id,phase:'bribe'};
      const warnings=p.guardWarnings??={},counters=p.guardCounters??={};
      if(warnings[guard.id]){p.arrestGuard=guard.id;delete warnings[guard.id];delete counters[guard.id];log(s,'Guard: I warned you. You are under arrest.');break;}
      if(guard.loyal){warnings[guard.id]=true;delete counters[guard.id];log(s,'Guard: I will not be bought with supplies. Offer again and face arrest.');break;}
      const need=isAle?(1-(guard.energy??12)/12):(1-guard.hp/guard.maxHp);
      const preference=(isAle?.38:.46)+need*.45+(guard.cunning??.5)*.12+trustOf(s,guard.id,p.id)*.02;
      if(reluctance(guard)>=100*Math.min(.95,preference)){log(s,'Guard: Keep your '+legal.give+'. I prefer coins.');break;}
      if(isAle){removeItem(p,'ale');guard.energy=Math.min(12,(guard.energy??12)+4);}
      else{const i=p.flasks.findIndex(x=>x?.known===true&&x.contents==='healing-potion');p.flasks.splice(i,1);guard.hp=Math.min(guard.maxHp,guard.hp+8);}
      delete counters[guard.id];trustChange(s,guard.id,p.id,1,'Accepted a supply for passage');guard.disposition='bribed';
      for(const other of s.players)if(other.arrestGuard===guard.id)other.arrestGuard=null;
      soundCue(s,p,'passage');log(s,'Guard: I accept your '+legal.give+'. You may pass.');provideAdventurerHint(s,p,'Bribed guard');break;
    }
    case 'guard-offer':{
      const guard=s.guards.find(g=>g.id===legal.target), offer=legal.give;
      p.guardEncounter={target:guard.id,phase:'bribe'};
      const warnings=p.guardWarnings??={},counters=p.guardCounters??={};
      if(warnings[guard.id]){
        p.arrestGuard=guard.id;delete warnings[guard.id];delete counters[guard.id];
        log(s,'Guard: I reject your bribe, brute! I offer you jail instead of fighting. You will lose three turns.');break;
      }
      if(guard.loyal){
        warnings[guard.id]=true;delete counters[guard.id];log(s,'Guard: Keep your relics. Offer again and you go to jail.');break;
      }
      if(offer<guard.bribe){
        counters[guard.id]=guard.bribe;
        log(s,'Guard: Not enough. Make it '+guard.bribe+(guard.bribe===1?' relic':' relics')+' and you can pass.');break;
      }
      delete counters[guard.id];p.gold-=offer;npcPay(guard,offer);trustChange(s,guard.id,p.id,1,'Paid for passage');guard.disposition='bribed';
      for(const other of s.players)if(other.arrestGuard===guard.id)other.arrestGuard=null;
      soundCue(s,p,'passage');log(s,'Guard: I shouldnÃ¢â‚¬â„¢t, but give me the loot. You may pass.');provideAdventurerHint(s,p,'Paid guard');break;
    }
    case 'guard-bribe':{
      const guard=s.guards.find(g=>g.id===legal.target);p.guardEncounter={target:guard.id,phase:'bribe'};if(guard.loyal){guard.refused=true;p.arrestGuard=guard.id;log(s,'Guard: I reject your bribe, brute! I offer you jail instead of fighting. You will lose three turns.');break;}
      p.gold-=guard.bribe;npcPay(guard,guard.bribe);trustChange(s,guard.id,p.id,1,'Paid for passage');guard.disposition='bribed';for(const other of s.players)if(other.arrestGuard===guard.id)other.arrestGuard=null;
      log(s,'Guard: I shouldnÃ¢â‚¬â„¢t, but give me the loot. You may pass.');provideAdventurerHint(s,p,'Bribed guard');break;
    }
    case 'guard-withdraw':{
      const id=legal.target;(p.guardWithdrawn??={})[id]=true;delete p.guardEncounter;
      if(p.guardWarnings)delete p.guardWarnings[id];if(p.guardCounters)delete p.guardCounters[id];
      log(s,p.name+' walked away from the guarded doorway.');break;
    }
    
    case 'unlock-keyed-passage':{const room=tile(s,p);if(!room.keyedPassage||room.keyedPassage.open||!removeItem(p,'key'))throw Error('A key and unopened passage are required.');room.keyedPassage.open=true;noteItemUse(s,p,'key');room.stash.push(...keyedPassageLoot(p.level,p).map(item=>({...item,rewardOwners:[p.id]})));recordDeed(p,'clever','keyed-passage:'+p.level+':'+p.pos);soundCue(s,p,'chest',true);log(s,p.name+' opened the hidden keyed passage and earned a treasure chest.');break;}
    case 'search-cache':{const room=tile(s,p);room.searchedCache=true;if(room.hiddenGold){room.gold=(room.gold||0)+room.hiddenGold;delete room.hiddenGold;log(s,p.name+' found concealed gold. It is available to whoever collects it first.');}else log(s,p.name+' searched the hex but found no hidden cache.');break;}
    case 'attempt-unmasked-ball':{if(p.mask||s.boards[p.level][legal.to]?.grandChamber!=='Masquerade Ball')throw Error('Invalid masquerade entry.');log(s,'The ball guards caught '+p.name+' without a mask. To the rack!');capturePlayer(s,p,true,false);break;}
    case 'petition-crown':log(s,'King: You have not earned my respect. To the rack!');capturePlayer(s,p,true,false);break;
    case 'court-attack':{
      const n=s.prisoners.find(n=>n.id===legal.target&&courtResident(n));
      if(!n||n.hp<=0)throw Error('Court opponent unavailable.');
      const before=n.hp,audience=battleAudience(s,p,canWatchDetails),roll=performStrike(s,p,n),protection=mitigateDamage(n,roll.damage);
      n.hp=Math.max(0,n.hp-protection.lost);recordBattleStrike(s,p,n,roll,before,n.hp,protection.lost,p,audience,protection);exert(p);wearWeapon(s,p);
      trustChange(s,n.id,p.id,-3,'Attacked court resident');reputationAggression(p,{id:'guard-standing'},-2);
      if(n.hp===0){n.subduedBy=p.id;delete p.castleAlert;log(s,n.name+' yields. Offer mercy or finish the fight.');}
      else{incomingBattle(s,n,p,true);if(!p.jailTurns)raiseCastleAlert(s,p,n);}
      break;
    }
    case 'court-spare':case 'court-finish':{
      const n=s.prisoners.find(n=>n.id===legal.target&&courtResident(n));
      if(!n||n.hp>0||n.subduedBy!==p.id)throw Error('Court opponent not subdued.');
      delete n.subduedBy;
      if(legal.kind==='court-finish'){
       if(n.cargo?.length){tile(s,p).stash.push(...n.cargo.map(i=>({...i,...(n.cargoOwner?{rewardOwners:[n.cargoOwner]}:{})})));n.cargo=[];n.cargoOwner=null;}
       n.status='lost';n.courierFor=null;log(s,p.name+' finished the defeated court resident.');break;
      }
      n.hp=Math.max(1,Math.floor(n.maxHp/2));recordDeed(p,'kindness','spared:'+n.id);trustChange(s,n.id,p.id,5,'Spared');
      if(noble(n)){n.politicalAlly=p.id;log(s,n.name+' accepted mercy and pledged political support.');}
      else{n.allyTo=p.id;n.loyalty=p.id;n.role='companion';companyContract(n,p.id,'loyal');log(s,n.name+' accepted mercy and pledged loyalty.');}
      break;
    }
    case 'court-flee':{
      const guard=allNpc(s).find(n=>n.id===legal.target),roll=die(s,20),bonus=(p.role==='rogue'?4:2)+(p.energy>=6?1:0),awareness=12+Math.round((guard?.courage??.5)*2);
      const success=roll===20||roll!==1&&roll+bonus>=awareness;
      p.lastSneak={roll,bonus,awareness,success};delete p.castleAlert;
      if(success){p.arrestGuard=null;delete p.guardEncounter;delete p.pendingGuardCounter;travelParty(s,p,p.level,legal.to);log(s,p.name+' escaped the castle guards.');}
      else{log(s,'The castle guards intercepted '+p.name+'.');capturePlayer(s,p,true,false);}
      break;
    }
    case 'court-surrender':case 'submit-jail':delete p.castleAlert;soundCue(s,p,'surrender');capturePlayer(s,p,true,false);break;
    case 'spare-guard':case 'request-guard-loyalty':{
      const guard=s.guards.find(g=>g.id===legal.target);if(legal.kind==='spare-guard'){mercyTip(s,p,guard);recordDeed(p,'kindness','spared:'+guard.id);reactCompany(s,p,'mercy',guard);}guard.mercyAttempted=true;trustChange(s,guard.id,p.id,3,'Spared guard');
      if(guard.merciful){guard.loyal=false;guard.loyalty='adventurers';guard.mercyTo=p.id;guard.refused=false;guard.disposition='allied';if(legal.kind==='request-guard-loyalty'){guard.hp=Math.max(1,Math.floor(guard.maxHp/2));guard.allyTo=p.id;companyContract(guard,p.id,'loyal');log(s,'Guard: I accept your mercy and offer my loyalty.');}else{log(s,'The spared guard changed loyalty and will let adventurers pass.');}}
      else if(legal.kind==='request-guard-loyalty'){guard.disposition='subdued';log(s,'Guard: I will not pledge loyalty.');}
      else{guard.disposition='spared-loyal';log(s,'The spared guard remains loyal and may recover.');}
      break;
    }
    case 'finish-guard':{const guard=s.guards.find(g=>g.id===legal.target);reactCompany(s,p,'cruelty',guard);guard.disposition='killed';guard.defeatedBy=null;dropLoot(s,guard);log(s,p.name+' finished the defeated guard.');break;}
    case 'alliance-offer':case 'alliance-accept':case 'alliance-decline':case 'alliance-leave':
      allianceAction(s,id,{kind:legal.kind.slice('alliance-'.length),target:legal.target});break;
    case 'give-food':{receive(s.players.find(x=>x.id===legal.target),removeItem(p,'food'));recordDeed(p,'kindness','shared-food:'+legal.target);log(s,p.name+' shared food with an ally.');break;}
    case 'give-flask':{receive(s.players.find(x=>x.id===legal.target),fromGiver(removeItem(p,'flask'),p.id));log(s,p.name+' shared an unidentified flask with an ally.');break;}
    case 'grab-item':grabLoot(s,p,legal.target);break;
    case 'collect':{const t=tile(s,p);capturePickup(s,p,chestCount(s,p,t,p.level)>0,!!ownedChest(t,p),()=>pickup(s,p));break;}
    case 'collect-bag':{
      const t=tile(s,p),index=t.bags.findIndex(b=>canReceive(p,{kind:'bag',capacity:b.capacity}));
      if(index>=0){capturePickup(s,p,false,!!ownedChest(t,p),()=>{const bag=t.bags.splice(index,1)[0];openBag(s,p,t,bag);pickup(s,p);});}break;
    }
    case 'eat-here':{
      const t=tile(s,p);let item;if(t.food){t.food=false;item={kind:'food'};}else [item]=t.stash.splice(t.stash.findIndex(x=>x.kind==='food'&&eligibleReward(p,x)),1);
      eatRation(s,p,item);break;
    }
    case 'drink-here':{
      const t=tile(s,p);let contents,source;
      if(t.flask){contents=t.flask;t.flask=null;}else ({contents,source}=t.stash.splice(t.stash.findIndex(x=>x.kind==='flask'&&x.contents!==FAIRY_WATER&&eligibleReward(p,x)),1)[0]);
      drinkSupply(s,p,{contents,source});break;
    }
    case 'equip-spare-weapon':case 'equip-spare-helmet':case 'equip-spare-armor':case 'equip-spare-shield':case 'equip-carried-weapon':case 'equip-quest-blade':case 'equip-quest-lance':case 'equip-fire-mail':case 'equip-quest-shield':{
     let ok=false;
     if(legal.kind==='equip-spare-weapon')ok=equipSpareWeapon(p,legal.to??null);
     else if(legal.kind==='equip-spare-helmet')ok=equipSpareHelmet(p,legal.to??0);
     else if(legal.kind==='equip-spare-armor')ok=equipSpareArmor(p,legal.to);
     else if(legal.kind==='equip-spare-shield')ok=equipSpareShield(p,legal.to??0);
     else if(legal.kind==='equip-carried-weapon')ok=selectCarriedWeapon(p);
     else if(legal.kind==='equip-quest-blade')ok=selectQuestWeapon(p,'blade');
     else if(legal.kind==='equip-quest-lance')ok=selectQuestWeapon(p,'lance');
     else if(legal.kind==='equip-fire-mail'&&p.fireMail){p.fireMailEquipped=true;ok=true;}
     else if(legal.kind==='equip-quest-shield'&&questShieldReady(p)){
      p.shield=Math.max(p.shield||0,p.questShieldPending);p.shieldIntegrity=shieldMax(p.shield);p.questShieldPending=0;ok=true;
     }
     if(!ok)throw Error('Cannot equip that item.');
     log(s,p.name+' prepared equipment.');
     const equipment=legal.kind.includes('lance')?'lance':legal.kind.includes('blade')?'weapon':legal.kind.includes('mail')?'armor':legal.kind.includes('helmet')?'helmet':legal.kind.includes('armor')?'armor':legal.kind.includes('shield')?'shield':'weapon';
     noteItemUse(s,p,equipment,'equips');
     if(legal.label)s.awards.at(-1).label=legal.label.replace(/^Equip\s+/i,'');
     const encounter=guardEncounterAt(s,p);if(encounter?.phase==='fight'){if(p.pendingGuardCounter===encounter.g.id)delete p.pendingGuardCounter;incomingBattle(s,encounter.g,p,true);log(s,'The guard struck while '+p.name+' changed equipment.');}
     break;
    }
    case 'eat':eatRation(s,p,removeItem(p,'food'));break;
    case 'eat-stored-fish':eatRation(s,p,removeItem(p,'stored-fish'));break;
    case 'drink-ale':removeItem(p,'ale');restore(p,0,0,4);log(s,p.name+' drank ale and regained energy.');noteItemUse(s,p,'ale','drinks',0);break;
    case 'eat-mushroom':eatMushroom(s,p,removeItem(p,'mushroom'));break;
    case 'eat-mushroom-here':{const t=tile(s,p),[item]=t.stash.splice(t.stash.findIndex(x=>x.kind==='mushroom'&&eligibleReward(p,x)),1);eatMushroom(s,p,item);break;}
    case 'drink':{
      drinkSupply(s,p,consumeOrdinaryFlask(p));break;
    }
    case 'heal':{const ally=[...s.players,...s.monsters,...s.prisoners,...s.guards].find(x=>x.id===legal.target);if(!spendHealing(p,ally))throw Error('Healing reserve or target unavailable.');for(const enemy of [...s.monsters,...s.guards])if(enemy.hp>0&&enemy.rewardParticipants?.includes(ally.id)&&enemy.level===ally.level&&((enemy.pos??enemy.a)===ally.pos||enemy.b===ally.pos))participate(enemy,p);recordDeed(p,'kindness','healed:'+ally.id);log(s,p.name+' healed '+ally.name+'.');break;}
    case 'end':if(p.jailTurns>0){p.jailTurns--;log(s,p.name+(p.jailTurns?' waits in '+(p.custody==='rack'?'the rack':'jail')+'; '+p.jailTurns+' lost turn(s) remain.':' served three turns and is released at the level entrance.'));if(!p.jailTurns){p.jailOrigin=null;delete p.custody;}}s.ap=0;break;
  }
  forgetDepartedGuards(s,p);
  if(p.monsterThreats)p.monsterThreats=p.monsterThreats.filter(id=>s.monsters.some(n=>n.id===id&&attackingMonster(s,p,n)));
  if(p.guardEncounter&&!p.arrestGuard&&!guardEncounterAt(s,p))delete p.guardEncounter;
  if(legal.kind!=='end'&&legal.kind!=='jail-break')s.ap--;
  return legal;
}
function eatRation(s,p,item){
 const before=p.hp;const fine=item?.quality==='fine';p.healthMeter=Math.min(48,(p.healthMeter??48)+(fine?48:40));restore(p,fine?7:4,fine?6:4,fine?8:5);log(s,p.name+(fine?' ate fine rations.':' ate food and recovered health, strength and energy.'));
 noteItemUse(s,p,item?.kind==='stored-fish'?'stored-fish':{kind:'food',quality:item?.quality},'eats',p.hp-before);
}
function eatMushroom(s,p,item){
 if(!item)return;
 const before=p.hp;
 if(item.contents!=='poison'){restore(p,magicUser(p)?p.maxHp:Math.floor(p.maxHp/2),2,4);emitMagicCue(s,p,'mushroom-heal');p.healthMeter=Math.min(48,(p.healthMeter??48)+12);}
 switch(item.contents){
  case 'common':log(s,p.name+' ate a nourishing mushroom.');break;
  case 'power':case 'ward':p.mushroomBuff={kind:item.contents,turns:4};if(item.contents==='power')restoreMana(p,4);log(s,p.name+' gained a temporary '+item.contents+' enchantment.');break;
  case 'revival':restore(p,0,p.maxStrength,12);if(magicUser(p))restoreMana(p,p.maxMana);log(s,p.name+' recovered health and full strength from a revival mushroom.');break;
  case 'poison':p.strength=Math.max(0,p.strength-3);p.energy=Math.max(0,p.energy-4);p.hp=Math.max(1,p.hp-1);if(item.source)trustChange(s,p.id,item.source,-3,'Received poison');log(s,p.name+' ate a poisoned mushroom.');break;
 }
 noteItemUse(s,p,{kind:'mushroom'},'eats',p.hp-before);s.awards.at(-1).label=item.contents==='poison'?'a poisoned mushroom':'a mushroom';
}
function capturePlayer(s,p,duringAction=false,loseGold=true,defeatCause=null){
  const custody=p.guardEncounter?.target;
  if(custody){if(p.guardWarnings)delete p.guardWarnings[custody];if(p.guardCounters)delete p.guardCounters[custody];}
  delete p.castleAlert;delete p.guardEncounter;delete p.guardWithdrawn;delete p.monsterThreats;
  p.knockouts++;p.riverVoyage=false;if(loseGold)p.gold=Math.max(0,p.gold-2);
  p.custody=defeatCause==='dragon'||p.level===FOREST_LEVEL?'retreat':p.level>=CASTLE_START?'rack':'jail';p.jailTurns=p.custody==='retreat'?0:3;p.jailOrigin=p.jailTurns?{level:p.level,pos:p.pos}:null;p.arrestGuard=null;
  p.pos=p.level===0||p.level===FOREST_LEVEL?p.spawn:STAIRS;if(p.level===FOREST_LEVEL)p.healthMeter=Math.max(24,p.healthMeter??0);reawaken(s,p);discover(s,p);p.hp=p.maxHp;p.strength=p.maxStrength;p.energy=12;delete p.magicGlimpse;
  if(duringAction&&active(s).id===p.id)s.ap=1;
  log(s,p.name+(p.custody==='retreat'?' was defeated and returned to the area entrance.':p.custody==='rack'?' was taken to the castle rack. Three lost turns.':' was captured and jailed at this level entrance. Three lost turns, or use a jail key.'));if(p.custody==='retreat')delete p.custody;
}
export function damagePlayer(s,p,damage,duringAction=false,defeatCause=null){
  if(damage<=0)return;
  if(p.jailTurns>0)return;
  const hadShield=!!p.shield,m=mitigateDamage(p,damage);p.mitigation=m;
  if(m.shield)log(s,p.name+' shield blocked '+m.shield+' damage.');
  if(hadShield&&!p.shield)log(s,p.name+' shield broke.');
  p.hp=Math.max(0,p.hp-m.lost);
  if(p.hp===0)capturePlayer(s,p,duringAction,true,defeatCause);
}
export function roomLight(s,level,pos){
 const room=s.boards[level]?.[pos];if(!room)return 0;
 const fairy=s.monsters.some(n=>n.species==='fairy'&&n.level===level&&n.pos===pos&&n.disposition!=='killed');const torch=room.torch?.lit&&room.torch.fuel>0||s.players.some(p=>p.level===level&&p.pos===pos&&p.activeTorch?.lit&&p.activeTorch.fuel>0);
 return Math.max(room.illumination??.75,fairy?.9:0,torch?.75:0);
}
export function fairyWaterDistance(s,level,pos){
 const board=s.boards[level];if(!board?.[pos])return Infinity;
 const queue=[[pos,0]],seen=new Set([pos]);
 for(let i=0;i<queue.length;i++){const [at,d]=queue[i];if(board[at].waterFeature)return d;for(const n of passableNeighbors(s,level,at))if(!seen.has(n)){seen.add(n);queue.push([n,d+1]);}}
 return Infinity;
}
function fairyMayMove(s,m,to){
 const current=fairyWaterDistance(s,m.level,m.pos),next=fairyWaterDistance(s,m.level,to);
 return next<=1||(current>1&&next<current);
}
const HOME_SPECIES=new Set(['fairy','imp','gnome']);
export function isWanderer(m){return m.type!=='boss'&&!isGuardActor(m)&&!HOME_SPECIES.has(m.species)&&!m.stationed&&!m.sealStationary;}
function assignHabitat(s,m){
 if(!HOME_SPECIES.has(m.species))return;
 const home=m.pos,span=m.species==='fairy'?1:2,terrain=s.boards[m.level];
 const steps=[[home,0]],seen=new Set([home]);
 for(let i=0;i<steps.length;i++){
  const [from,d]=steps[i];if(d>=span)continue;
  for(const to of neighbors(s,m.level,from)){
   if(seen.has(to)||terrain[to].outdoors&&m.species!=='fairy')continue;
   seen.add(to);steps.push([to,d+1]);
  }
 }
 m.habitat={level:m.level,home,hexes:[...seen]};
}
function themeHabitats(s){
 const mapping={gnome:'garden',fairy:'waterside',imp:'woodland'},natives=s.monsters.filter(n=>n.habitat);
 for(const n of natives){const tile=s.boards[n.level][n.habitat.home];tile.habitatTheme=mapping[n.species];tile.courtyardHome=true;}
 for(const n of natives)for(const id of n.habitat.hexes){const t=s.boards[n.level][id];if(!t.habitatTheme)t.habitatTheme=mapping[n.species];}
 for(const n of natives){
  const home=n.habitat.home,theme=mapping[n.species],allowed=new Set(n.habitat.hexes.filter(id=>s.boards[n.level][id].habitatTheme===theme));
  const kept=[home],seen=new Set(kept);for(let i=0;i<kept.length;i++)for(const id of neighbors(s,n.level,kept[i]))if(allowed.has(id)&&!seen.has(id)){kept.push(id);seen.add(id);}
  n.habitat.hexes=kept;
  const t=s.boards[n.level][home];
  if(n.species==='fairy') t.waterFeature=((s.seed+home+n.level)%2===0)?'fountain':'pool';
  if(n.species==='gnome'&&!t.stash.some(i=>i.kind==='mushroom'))t.stash.push({kind:'mushroom',contents:['revival','ward','power','poison'][((s.seed+home+n.level)>>>0)%4]});
 }
}
function withinHabitat(m,to){return !m.habitat||m.habitat.level===m.level&&m.habitat.hexes.includes(to);}
export function habitatScore(s,m,level,pos){
 const room=s.boards[level]?.[pos];if(!room)return -1;
 if(m.species==='fairy'){const d=fairyWaterDistance(s,level,pos);return d===0?1:d===1?.65:Number.isFinite(d)?Math.max(-1,.5-d*.2):-1;}
 if(m.species==='gnome')return room.outdoors?-1:1-roomLight(s,level,pos);
 if(m.species==='imp')return 1-roomLight(s,level,pos);
 if(m.species==='orc')return room.outdoors?-.75:roomLight(s,level,pos);
 return 0;
}
function stealable(p){return dropKinds.filter(k=>!k.startsWith('equipped-')&&k!=='bag').map(k=>({kind:k,item:peekDrop(p,k)})).filter(x=>x.item).sort((a,b)=>itemValue(b.item)-itemValue(a.item)||a.kind.localeCompare(b.kind));}
function canSteal(m,p){return stealable(p).some(x=>{const copy=structuredClone(m);return addNpcGood(copy,x.item);});}
export function monsterActions(s,m){
 if(m.id==='fairy-queen')return [{kind:'wait'}];
  if(m.hp<=0)return [];
  const a=[{kind:'wait'}];
  // Magical residents never initiate violence. Immediate defense is only against their aggressor.
  if(isMagical(m)){
    if((m.mana||0)<(m.maxMana||0)-3&&npcItems(m).some(i=>i.kind==='mana-crystal'))a.push({kind:'recharge-magic'});
    if(m.species==='fairy'&&(m.mana||0)>=2&&s.round-(m.lastMagicRound??-5)>=3)for(const p of s.players)if(!p.jailTurns&&sameRoom(m,p)&&(p.hp<p.maxHp||magicUser(p)&&p.mana<p.maxMana||p.role==='healer'&&healReserve(p)<HEALING_MAX)&&trustOf(s,m.id,p.id)>=5)a.push({kind:'bless',target:p.id});
    for(const p of s.players)if(!p.jailTurns&&sameRoom(m,p)&&m.defensiveAgainst?.includes(p.id))a.push({kind:'defend-magic',target:p.id});
    if(!m.stationed)for(const to of passableNeighbors(s,m.level,m.pos).filter(to=>!openingProtected(s,m.level,to)))if(withinHabitat(m,to)&&!occupied(s,m.level,to)&&(m.species!=='fairy'||fairyMayMove(s,m,to)))a.push({kind:'move',to});
    return a;
  }
  if(m.id==='boss'||m.disposition==='surrendered')return a;
  if(m.appearance==='dragon'&&!breathReady(m))return a;
  if(m.disposition==='allied'){if(m.species==='fairy'&&(m.waterReserve??0)<2&&fairyWaterDistance(s,m.level,m.pos)>1)for(const to of passableNeighbors(s,m.level,m.pos).filter(to=>!openingProtected(s,m.level,to)))if(withinHabitat(m,to)&&fairyMayMove(s,m,to)&&!occupied(s,m.level,to))a.push({kind:'move',to});return a;}
  if(m.disposition==='friendly'){
    if(m.species==='fairy'&&s.round-(m.lastMagicRound??-5)>=3&&!occupied(s,m.level,m.pos))
      for(const p of s.players)if(!p.jailTurns&&sameRoom(m,p)&&(p.hp<p.maxHp||p.energy<12))a.push({kind:'bless',target:p.id});
    if(m.species==='fairy'&&fairyWaterDistance(s,m.level,m.pos)>0)for(const to of passableNeighbors(s,m.level,m.pos).filter(to=>!openingProtected(s,m.level,to)))if(withinHabitat(m,to)&&fairyMayMove(s,m,to)&&!occupied(s,m.level,to))a.push({kind:'move',to});
    return a;
  }
  if(m.disposition==='deserted'){for(const to of passableNeighbors(s,m.level,m.pos).filter(to=>!openingProtected(s,m.level,to)))if(!isGuardActor(m)&&withinHabitat(m,to)&&!occupied(s,m.level,to)&&(m.species!=='fairy'||fairyMayMove(s,m,to)))a.push({kind:'move',to});return a;}
  if(!m.awake&&!s.players.some(p=>!p.fairyVeil&&explored(p,m.level,m.pos))&&!s.prisoners.some(n=>n.status==='free'&&!courtResident(n)&&n.hp>0&&reachable(s,m,n,1))&&!(isWanderer(m)&&s.round>1&&s.players.some(p=>p.level===m.level&&!p.jailTurns&&!p.fairyVeil)))return a;
  for(const p of s.players)if(!p.fairyVeil&&!openingProtected(s,p.level,p.pos)&&!p.jailTurns&&!(p.level===LEVELS-1&&p.pos===STAIRS&&!s.gearsStopped&&!p.crossedGears)&&!(p.mask&&p.level===CASTLE_START+1&&(!m.miniBoss||p.pos===EXIT))&&knownTo(s,p,m.level,m.pos)&&(m.appearance==='dragon'?reachable(s,m,p,1):sameRoom(m,p))){
    if(m.species==='thief'&&sameRoom(m,p)&&!m.theftVictims?.includes(p.id)&&canSteal(m,p))a.push({kind:'steal',target:p.id});
    a.push({kind:'attack',target:p.id});if(m.species==='imp'&&p.energy>0&&s.round-(m.lastMagicRound??-5)>=2)a.push({kind:'hex',target:p.id});
  }
  for(const npc of s.prisoners)if(npc.status==='free'&&!courtResident(npc)&&npc.hp>0&&(m.appearance==='dragon'?reachable(s,m,npc,1):sameRoom(m,npc)))a.push({kind:'attack-npc',target:npc.id});
  if(m.species==='gnome'&&m.hp<m.maxHp*.65&&npcItems(m).some(i=>i.kind==='mushroom'))a.push({kind:'eat-mushroom'});
  if(m.type==='boss'||isGuardActor(m)||m.stationed||m.sealStationary||m.courierFor)return a;
  for(const to of passableNeighbors(s,m.level,m.pos).filter(to=>!openingProtected(s,m.level,to))){
    if(!withinHabitat(m,to))continue;
    if(m.species==='gnome'&&s.boards[m.level][to].outdoors)continue;if(m.species==='fairy'&&!fairyMayMove(s,m,to))continue;
    if(!occupied(s,m.level,to)||m.species==='gnome'&&s.monsters.some(n=>n.id!==m.id&&n.species==='gnome'&&hostileGuard(n)&&n.level===m.level&&n.pos===to)&&!s.monsters.some(n=>n.species!=='gnome'&&hostileGuard(n)&&n.level===m.level&&n.pos===to))a.push({kind:'move',to});
  }
  return a;
}
// Only actual abandoned player stashes are eligible. One item per entering NPC
// per round, and never protected quest flags or entrusted cargo. The decision
// depends on stable disposition, cunning and needs, not a hidden dice roll.
const STASH_GOODS=new Set(['helmet','turn-token','mana-crystal','scry-relic','sigil','ale','food','mushroom','gem','flask','relic','key','torch','flint','weapon','spell','armor','shield','bag']);
export function attemptStashTheft(s,n){
 if(!n||n.lastStashAttempt===s.round||n.hp<=0||n.courierFor||n.cargoOwner||n.disposition==='allied'||isMagical(n)||n.type==='boss')return false;
 const thief=n.species==='thief'||n.role==='thief',wanderer=isWanderer(n)&&['goblin','orc'].includes(n.species);
 if(!thief&&!wanderer)return false;
 n.lastStashAttempt=s.round;
 const room=s.boards[n.level]?.[n.pos];if(!room)return false;
 const willingness=(n.cunning??.35)*.55+(n.aggression??.2)*.25+(npcItems(n).length<2?.23:0);
 if(!thief&&willingness<.63)return false;
 const choices=room.stash.map((item,index)=>({item,index})).filter(({item})=>item.groundStash&&STASH_GOODS.has(item.kind)&&item.stashOwner!==n.id&&addNpcGood(structuredClone(n),item));
 if(!choices.length)return false;
 const best=choices.sort((a,b)=>itemValue(b.item)-itemValue(a.item)||a.index-b.index)[0];
 const {groundStash,stashOwner,...ordinary}=best.item;
 if(!addNpcGood(n,ordinary))return false;
 room.stash.splice(best.index,1);if(stashOwner)trustChange(s,stashOwner,n.id,-2,'Stole abandoned stash');
 log(s,(n.name||'A wandering thief')+' took '+itemLabel(ordinary)+' from an abandoned ground stash.');return true;
}
export function applyMonster(s,id,action){
  const m=s.monsters.find(x=>x.id===id);
  const a=monsterActions(s,m).find(x=>actionId(x)===actionId(action));if(!a)throw new Error('Illegal monster action');
  if(a.kind!=='wait')m.awake=true;else{if(m.appearance==='dragon')m.fireBreath=DRAGON_BREATH_MAX;m.energy=Math.min(12,(m.energy??12)+1);/* Mana does not regenerate on wait. */}
  if(a.kind==='move'){if(m.energy>0)m.energy--;else m.strength=Math.max(0,(m.strength??10)-1);m.lastRoamFrom=m.pos;m.pos=a.to;attemptStashTheft(s,m);}
  if(a.kind==='steal'){
    const p=s.players.find(n=>n.id===a.target);m.theftVictims??=[];m.theftVictims.push(p.id);
    const item=stealable(p).find(x=>addNpcGood(structuredClone(m),x.item));
    const chance=(die(s,20)-1)*5;
    if(item&&chance<Math.min(92,45+40*(m.cunning??.8))){
      addNpcGood(m,removeItem(p,item.kind));trustChange(s,p.id,m.id,-4,'Stole an item');
      log(s,m.name+' stole '+itemLabel(item.item)+' from '+p.name+'.');
    }else log(s,m.name+' tried to steal from '+p.name+' but failed.');
    if(s.interactionEvents)s.interactionEvents.push({from:m.id,to:p.id,kind:'steal'});
  }
  if(a.kind==='eat-mushroom'){
    const item=takeNpcItem(m,'mushroom');if(item?.contents==='revival'){m.hp=m.maxHp;m.strength=m.maxStrength;m.energy=12;}
    else if(item?.contents==='poison'){m.strength=Math.max(0,m.strength-2);m.energy=Math.max(0,m.energy-4);}
    else if(item){m.mushroomBuff={kind:item.contents,turns:3};}
    log(s,m.name+' consumed an enchanted mushroom.');
  }
  if(a.kind==='recharge-magic'&&takeNpcItem(m,'mana-crystal'))restoreMana(m,MANA_CRYSTAL_RESTORE);
  if(a.kind==='bless'||a.kind==='hex'){
    m.mana=Math.max(0,(m.mana||0)-2);
    const p=s.players.find(x=>x.id===a.target);m.lastMagicRound=s.round;
    if(s.interactionEvents)s.interactionEvents.push({from:m.id,to:p.id,kind:a.kind});
    if(a.kind==='bless'){restore(p,1,0,2);restoreMana(p,4);restoreHealing(p,3);log(s,m.name+' offered a small restorative blessing.');}
    else {p.energy=Math.max(0,p.energy-2);trustChange(s,p.id,m.id,-1,'Magical mischief');log(s,m.name+' cast a mischievous energy hex.');}
  }
  if(a.kind==='attack-npc'){
    if(s.interactionEvents)s.interactionEvents.push({from:m.id,to:a.target,kind:'attack'});
    const npc=s.prisoners.find(n=>n.id===a.target);npc.hp=Math.max(0,npc.hp-mitigateDamage(npc,incomingDamage(s,m,npc)).lost);
    log(s,m.name+' pursued a freed captive instead of an adventurer.');
    if(!npc.hp){npc.status='lost';if(npc.cargo?.length){s.boards[npc.level][npc.pos].stash.push(...npc.cargo.map(i=>({...i,groundStash:true,stashOwner:npc.cargoOwner})));npc.cargo=[];npc.cargoOwner=null;}npc.courierFor=null;log(s,'The captive was lost to the dungeon.');}
  }
  if(a.kind==='defend-magic'){const p=s.players.find(x=>x.id===a.target);incomingBattle(s,m,p);p.energy=Math.max(0,p.energy-1);log(s,m.name+' defensively repelled its aggressor.');}
  if(a.kind==='attack'){
    if(s.interactionEvents)s.interactionEvents.push({from:m.id,to:a.target,kind:'attack'});
    const p=s.players.find(x=>x.id===a.target),before=p.hp,audience=battleAudience(s,p,canWatchDetails);const dragon=m.appearance==='dragon';if(dragon){m.fireBreath=0;if(sameRoom(m,p))emitMagicCue(s,m,'dragon-fire',false,p,s.revision);}const dmg=incomingDamage(s,m,p);if(!dmg){recordIncoming(s,m,p,before,audience);return;}
    distrust(s,p.id,m.id);const fire=dragon&&fireMailReady(p);
    const breath=m.weakened?Math.max(1,dmg-2):dmg;delete m.weakened;const protection=fire?absorbFire(p,breath):{damage:breath,blocked:0};
    damagePlayer(s,p,protection.damage,false,dragon?'dragon':null);recordIncoming(s,m,p,before,audience,protection.blocked,dragon?'dragon':null);if(m.species==='snake'&&(p.mitigation?.lost||0)>0){if(!p.venom)log(s,p.name+' was bitten by a venomous snake. A healing potion is required.');p.venom=true;}if(protection.blocked)log(s,'Fire armor absorbed '+protection.blocked+' heat; '+fireCondition(p)+' protection remains.');soundCue(s,p,'hit');if(!p.jailTurns&&m.type!=='boss'&&!m.courierFor&&!hiredTo(m,p.id)){const threats=p.monsterThreats??=[];if(!threats.includes(m.id))threats.push(m.id);const pursuit=m.engagedAdventurers??=[];if(!pursuit.includes(p.id))pursuit.push(p.id);}
    log(s,(m.name)+' struck '+p.name+' for '+dmg+'.');
  }
}
export function prisonerActions(s,n){
  if(n.status!=='free'||!n.hp)return [];
  const actions=[{kind:'wait'}];
  const others=s.players.filter(p=>p.level===n.level&&!p.jailTurns&&(!['hostile','thief'].includes(n.role)||!p.fairyVeil));
  if(n.courierFor||n.courierRetired&&n.cargo?.length||others.some(p=>sameRoom(n,p)&&willingCompanion(s,n,p)))return actions;
  if(n.releaseUntil>=s.round)return actions;
  if(n.role==='thief')for(const p of others)if(sameRoom(n,p)&&!n.theftVictims?.includes(p.id)&&canSteal(n,p)&&trustOf(s,n.id,p.id)<6)actions.push({kind:'steal',target:p.id});
  if(n.role==='hostile')for(const p of others)if(reachable(s,n,p,1))actions.push({kind:'attack',target:p.id});
  
  
  for(const to of passableNeighbors(s,n.level,n.pos))if(!occupied(s,n.level,to))actions.push({kind:'move',to});
  return actions;
}
export function applyPrisoner(s,id,action){
  const n=s.prisoners.find(x=>x.id===id),a=prisonerActions(s,n).find(x=>actionId(x)===actionId(action));
  if(!a)throw new Error('Illegal captive action.');
  if(a.kind==='move'){n.pos=a.to;attemptStashTheft(s,n);}
  if(a.kind==='steal'){
    const p=s.players.find(x=>x.id===a.target),item=stealable(p).find(x=>addNpcGood(structuredClone(n),x.item));
    (n.theftVictims??=[]).push(p.id);
    if(item&&die(s,20)<=15){addNpcGood(n,removeItem(p,item.kind));distrust(s,p.id,n.id);log(s,(n.name||'A freed prisoner')+' stole '+itemLabel(item.item)+' from '+p.name+'.');}
    else log(s,(n.name||'A freed prisoner')+' reached for a loose item but took nothing.');
  }
  if(a.kind==='attack'){if(s.interactionEvents)s.interactionEvents.push({from:n.id,to:a.target,kind:'attack'});const victim=s.players.find(p=>p.id===a.target);incomingBattle(s,n,victim);log(s,'A hostile freed captive attacked an adventurer.');}
}
export function endTurn(s,{retainActor=false}={}){
  const actor=active(s);payCompany(s,actor);if(actor.activeTorch?.lit&&--actor.activeTorch.fuel<=0){actor.activeTorch=null;log(s,actor.name+' s torch burned out.');}
  if(!retainActor&&s.turn===s.players.length-1){for(const [level,board] of s.boards.entries())for(const t of board)if(t.torch?.lit&&s.players.some(p=>knownTo(s,p,level,t.id))&&--t.torch.fuel<=0){t.torch.lit=false;t.torch.fuel=0;}for(const n of s.monsters)if(n.species==='fairy'){if(fairyWaterDistance(s,n.level,n.pos)<=1)n.waterReserve=6;else n.waterReserve=Math.max(0,(n.waterReserve??0)-2);}}
  if(!retainActor&&s.turn===s.players.length-1)for(const n of s.monsters)if(n.mushroomBuff&&--n.mushroomBuff.turns<=0)n.mushroomBuff=null;
  const hungry=active(s);if(magicUser(hungry))delete hungry.castThisTurn;if(hungry.venom&&!hungry.jailTurns){hungry.hp=Math.max(1,hungry.hp-1);hungry.energy=Math.max(0,hungry.energy-1);log(s,hungry.name+' suffers snake venom. Only a healing potion clears it.');}if(hungry.mushroomBuff&&--hungry.mushroomBuff.turns<=0)hungry.mushroomBuff=null;
  
  if(!hungry.jailTurns&&hungry.level!==0&&!(hungry.mask&&hungry.level===CASTLE_START+1&&hungry.pos===EXIT)){
    const before=hungry.healthMeter??48;
    hungry.healthMeter=Math.max(0,before-1);
    if(hungry.healthMeter===0){hungry.hp=Math.max(0,hungry.hp-1);log(s,hungry.name+' lost one HP from hunger.');if(hungry.hp===0)capturePlayer(s,hungry,false,false);}
  }
  for(const n of s.prisoners)if(n.status==='free'&&n.releaseUntil!==undefined&&n.releaseUntil<s.round){
    delete n.releaseUntil;if(!n.courierFor&&n.role==='wanderer')n.role=emancipatedRole(s,n);
  }
  pruneTrades(s);pruneQuestMembership(s);pruneFishing(s);for(const n of [...s.monsters,...s.guards,...s.prisoners,...s.merchants]){
  if(n.disposition==='friendly'&&goblinParley(n)&&n.truceUntil!=null&&s.round>=n.truceUntil){const trust=trustOf(s,n.id,n.trucePlayer);if(trust<6||(n.cunning??.5)>.75){n.disposition='active';delete n.truceUntil;log(s,n.name+' chose to end its temporary truce.');}else n.truceUntil=s.round+2;}
  if(n.disposition==='friendly'&&n.species==='crocodile'&&n.satedUntil!=null&&s.round>=n.satedUntil){n.disposition='active';delete n.satedUntil;log(s,'The crocodile is hungry and dangerous again.');}
  npcDrinkTraded(s,n);
  if(n.departure?.choice==='wants-leave'){
   const partner=s.players.find(p=>p.id===n.departure.partner);
   if(partner&&!relationshipNPCs(s,partner).includes(n))endNpcRelationship(s,n,partner);
  }
 }s.ap=1;s.shifted=false;if(retainActor&&!actor.jailTurns)return false;s.turn=(s.turn+1)%s.players.length;
  if(s.turn===0){s.round++;return true;}return false;
}




