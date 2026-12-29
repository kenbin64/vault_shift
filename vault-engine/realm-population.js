// Distribute modest, real optional resources rather than creating more mandatory fights.
// New worlds only: old saves retain their authored loot, discoveries and progress.
export function installRealmPopulation(s){
 if(s.realmPopulationInstalled)return false;
 s.realmPopulationInstalled=true;
 for(let level=0;level<6;level++){
  const board=s.boards[level],ordinary=board.filter(t=>!t.void&&![12,24].includes(t.id)&&!t.grandChamber&&!t.runeGate&&!t.sealWarden&&!t.trap&&!t.prisoner&&!t.sideChallenge&&!t.maskSeller&&!t.fireMail&&!t.keyedPassage
  &&!s.monsters.some(n=>n.level===level&&n.pos===t.id)&&!s.merchants.some(n=>n.level===level&&n.pos===t.id)&&!s.prisoners.some(n=>n.level===level&&n.pos===t.id));
  const richness=t=>Number(!!t.gold)+Number(!!t.food)+Number(!!t.flask)+Number(!!t.weapon)+Number(!!t.spell)+Number(!!t.armor)+Number(!!t.key)+(t.bags?.length||0)+(t.stash?.length||0);
  const ranked=ordinary.filter(t=>richness(t)<=1).sort((a,b)=>richness(a)-richness(b)||((a.id*17+s.seed+level*13)%25)-((b.id*17+s.seed+level*13)%25));
  const count=Math.min(4,ranked.length);
  for(let i=0;i<count;i++){
   const room=ranked[i],choice=(i+level+s.seed)%3;
   const item=choice===0?{kind:'food'}:choice===1?{kind:'flask',contents:'water'}:{kind:'relic',qty:1};
   // Never place loot into a hidden reward, or overwrite existing resources.
   room.stash.push(item);
  }
 }
 return true;
}
