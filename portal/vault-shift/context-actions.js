// A distinct speech target uses only conversation choices; object/pawn targets never open dialogue.
const words=/^(talk-|ask-|entourage-consult|enlist-noble$|request-|mercy-clue$|guide-passage$|buy-information$|barter-information$|hire-guide$|prisoner$|alliance-|npc-plead$|npc-keep$|npc-let-go$|parley|petition)/;
export const dialogueAction=kind=>words.test(kind);
export const contextualPersonActions=(legal,subject,mode='person')=>legal.filter(a=>a.target===subject&&(mode==='dialogue'?dialogueAction(a.kind):!dialogueAction(a.kind)));
export function canConverse(state,id,legal=[],viewerId){
 if(!id||id===viewerId)return false;
 if(state.players?.some(p=>p.id===id)||state.guards?.some(g=>g.id===id)||state.merchants?.some(m=>m.id===id)||state.prisoners?.some(p=>p.id===id))return true;
 const n=state.monsters?.find(m=>m.id===id);
 if(!n)return false;
 return legal.some(a=>a.target===id&&dialogueAction(a.kind))||['fairy','gnome','imp','goblin','thief','orc'].includes(n.species)||id==='boss'||id==='fairy-queen';
}
const roomKinds={
 'keyed-passage':['unlock-keyed-passage','collect'],chest:['collect'], quest:['rotate-rune','claim-dragon-cache','stairs','collect'],
 runes:['rotate-rune','claim-dragon-cache','stairs'], water:['draw-water'],torch:['take-torch'],
 food:['eat-here','collect'],flask:['drink-here','collect'],bag:['collect-bag','collect'],
 mushroom:['eat-mushroom-here','collect'],weapon:['collect'], armor:['collect'], spell:['collect']
};
export function contextActions(legal,target,{position,board,currentFloor,pending=false}){
 if(!currentFloor||pending||!target)return [];
 if(Number.isInteger(target.tile)){
   const room=board[target.tile];if(!room||room.void)return [];
   return legal.filter(a=>a.to===target.tile&&['move','sneak-guard','rotate','embark-river','attempt-unmasked-ball'].includes(a.kind));
 }
 const subject=target.actor||target.guard;
 if(subject)return contextualPersonActions(legal,subject,target.mode);
 if(!target.item||target.cell!==position||!roomKinds[target.item])return [];
 return legal.filter(a=>roomKinds[target.item].includes(a.kind));
}
