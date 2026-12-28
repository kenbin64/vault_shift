// Discovery caches are finite and generated once. Ordinary consumables stay out of treasure chests.
export function installHiddenGold(s){
 for(const [level,board] of s.boards.entries()){
  const eligible=board.filter(t=>!t.void&&!t.openingZone&&!t.grandChamber&&!t.forestGate&&!t.queenFountain&&!t.forestDock&&!t.forestTrial&&t.terrain!=='river'&&t.id!==12&&t.id!==24);
  if(!eligible.length)continue;
  const t=eligible[((s.seed>>>0)+31*level)%eligible.length];t.hiddenGold=2+((s.seed+level)>>>0)%4;
 }
}
export function chestBonus(kind,player){
 const rank=Math.min(3,1+Math.floor(Math.min(player.level,5)/2));
 const byKind={eye:[{kind:'relic',qty:3},{kind:'scry-relic'}],pyramid:[{kind:'helmet',rank},{kind:'bag',capacity:6}],mosaic:[{kind:'weapon',rank},{kind:'armor',rank}],memory:[{kind:'mana-crystal'},{kind:'shield',rank}],totem:[{kind:'helmet',rank},{kind:'relic',qty:2}]};
 return [...(byKind[kind]||[{kind:'relic',qty:2}]),...(kind==='pyramid'||kind==='totem'?[{kind:'key'}]:[])].map(item=>({...item,...(item.kind==='weapon'&&['mage','healer'].includes(player.role)?{kind:'spell'}:{})}));
}

// A key can open a small optional side passage in the current hex. This does
// not block any ordinary path or alter the campaign's required equipment.
export function installKeyedPassages(s){
 for(const level of [1,2,4]){
  const board=s.boards[level],choices=board.filter(t=>!t.void&&!t.openingZone&&t.id!==12&&t.id!==24&&!t.grandChamber&&!t.sideChallenge&&!t.runeGate&&!t.trap&&!t.prisoner&&!s.monsters.some(n=>n.level===level&&n.pos===t.id));
  if(choices.length)choices[((s.seed>>>0)+level*23)%choices.length].keyedPassage={open:false};
 }
}
export function keyedPassageLoot(level,player){return [{kind:'relic',qty:2+level},{kind:'turn-token'},{kind:['mage','healer'].includes(player.role)?'spell':'shield',rank:Math.min(3,1+Math.floor(level/2))}];}
