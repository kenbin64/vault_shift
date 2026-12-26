/** The first opener fixes ordinary chest gear; later players may take remaining items unchanged. */
export function sealChestProfile(room,player){
  room.chestProfile??={magic:['mage','healer'].includes(player.role),race:player.race||'Human'};
}
export function chestEquipment(room,player,item){
  const profile=room.chestProfile??{magic:['mage','healer'].includes(player.role),race:player.race||'Human'};
  if(item.kind==='weapon'||item.kind==='spell')return {...item,kind:profile.magic?'spell':'weapon'};
  if(item.kind==='armor'&&profile.race==='Halfling')return {...item,rank:Math.min(1,item.rank)};
  return item;
}

export function projectChestGear(room,player){
  const result={weapon:0,spell:0,armor:0};
  for(const field of ['weapon','spell','armor'])if(room[field]){
    const item=chestEquipment(room,player,{kind:field,rank:room[field]});
    result[item.kind]=Math.max(result[item.kind]||0,item.rank);
  }
  return result;
}

/** Participation is recorded only during actual actions; ordinary ground stashes stay public. */
export const eligibleReward=(player,item)=>!item.rewardOwners||item.rewardOwners.includes(player.id);
export function participate(actor,player){
  actor.rewardParticipants??=[];
  if(!actor.rewardParticipants.includes(player.id))actor.rewardParticipants.push(player.id);
}
export function earnedItems(actor,player,items){
  participate(actor,player);
  return items.map(item=>({...item,rewardOwners:actor.rewardParticipants.slice()}));
}
