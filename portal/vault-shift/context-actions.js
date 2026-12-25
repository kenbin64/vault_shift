const roomKinds={
 chest:['collect'], quest:['rotate-rune','claim-dragon-cache','stairs','collect'],
 runes:['rotate-rune','claim-dragon-cache','stairs'], water:['draw-water'],torch:['take-torch'],
 food:['eat-here','collect'],flask:['drink-here','collect'],bag:['collect-bag','collect'],
 mushroom:['eat-mushroom-here','collect'],weapon:['collect'], armor:['collect'], spell:['collect']
};
export function contextActions(legal,target,{position,board,currentFloor,pending=false}){
 if(!currentFloor||pending||!target)return [];
 if(Number.isInteger(target.tile)){
   const room=board[target.tile];if(!room||room.void)return [];
   return legal.filter(a=>a.to===target.tile&&['move','sneak-guard','rotate','embark-river'].includes(a.kind));
 }
 const subject=target.actor||target.guard;
 if(subject)return legal.filter(a=>a.target===subject);
 if(!target.item||target.cell!==position||!roomKinds[target.item])return [];
 return legal.filter(a=>roomKinds[target.item].includes(a.kind));
}
