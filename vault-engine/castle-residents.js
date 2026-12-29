/** Court figures are not guards or prisoners. Their social class survives role changes. */
export const noble=n=>n.courtClass==='noble';
export const knave=n=>n.courtClass==='knave';
export const courtResident=n=>noble(n)||knave(n);
export function createCastleResidents(s,castleStart,stairs,exit){
 const result=[];
 for(let level=castleStart;level<=castleStart+2;level++){
  const rooms=s.boards[level].filter(t=>!t.void&&t.id!==stairs&&t.id!==exit&&!t.prisoner&&!t.grandChamber&&!t.gauntletTrial&&!t.trap&&!s.monsters.some(n=>n.level===level&&n.pos===t.id)&&!s.merchants.some(n=>n.level===level&&n.pos===t.id));
  for(const [i,kind] of ['noble','knave','noble','knave'].entries()){
   const tile=rooms.splice((s.seed+level*17+i*31)%Math.max(1,rooms.length),1)[0];if(!tile)continue;
   result.push({id:'court-'+kind+'-'+level+(i>=2?'-guest':''),name:kind==='noble'?(i<2?['Baron','Countess','Duke'][level-castleStart]:['Lady of the Gate','Viscount','Royal advisor'][level-castleStart]):(i<2?['Castle knave','Hall knave','Royal knave'][level-castleStart]:['Stable attendant','Keep attendant','Royal steward'][level-castleStart]),courtClass:kind,level,pos:tile.id,status:'free',role:kind,race:'Human',temperament:'independent',hp:7,maxHp:7,strength:kind==='knave'?4:2,maxStrength:kind==='knave'?4:2,energy:12,courage:.35+((s.seed+31*level+i)%40)/100,aggression:.12,social:.65,loyalty:'self',cargo:[],cargoBag:kind==='knave'?4:0,carryLimit:kind==='knave'?8:0,earnings:0,supplies:0,lastClueRound:-5});
  }
 }
 return result;
}
export function politicalConsent(n,trust,renown,secured){
 return trust>=3&&(.05*trust+.035*renown+.05*secured+(n.social??.5)*.35)>=(.58+(n.courage??.5)*.22);
}
