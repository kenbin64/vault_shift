import {DIRECTIONS,edge} from './hex.js';
// A distinct speech target uses only conversation choices; object/pawn targets never open dialogue.
const words=/^(talk-|ask-|entourage-consult|enlist-noble$|loyal-noble-information$|request-|mercy-clue$|guide-passage$|buy-information$|barter-information$|hire-guide$|prisoner$|alliance-|npc-plead$|npc-keep$|npc-let-go$|parley|petition)/;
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
 'keyed-passage':['unlock-keyed-passage','collect'],chest:['collect'],'opening-portal':['enter-wilds','return-safe'], quest:['rotate-rune','claim-dragon-cache','stairs','collect'],
 runes:['rotate-rune','claim-dragon-cache','stairs'], water:['draw-water'],torch:['take-torch'],
 food:['eat-here','collect'],flask:['drink-here','collect'],bag:['collect-bag','collect'],
 relic:['collect'],key:['collect'],'starter-bag':['forage-bag'],
 'pixie-dust':['collect'],mushroom:['eat-mushroom-here','collect'],weapon:['collect'], armor:['collect'], spell:['collect']
};
export function contextActions(legal,target,{position,board,currentFloor,pending=false}){
 if(!currentFloor||pending||!target)return [];
 if(Number.isInteger(target.tile)){
   const room=board[target.tile];if(!room||room.void)return [];
   if(room.homeExit||room.privateHome&&target.tile===position){const leave=legal.find(a=>a.kind==='leave-home');if(leave)return [leave];}
   const choices=legal.filter(a=>(a.kind==='skip-intro'&&target.tile===position||a.to===target.tile&&['move','court-flee','pixie-flight','fairy-invisibility','sneak-guard','rotate','embark-river','attempt-unmasked-ball','forage-bag','enter-wilds','return-safe','unlock-sigil','merchant-return'].includes(a.kind)));
   if(choices.length||target.tile===position)return choices;
   return DIRECTIONS.some(d=>edge(position,d)===target.tile)?legal.filter(a=>a.kind==='rotate'&&a.to===position):[];
 }
 const subject=target.actor||target.guard;
 if(subject)return contextualPersonActions(legal,subject,target.mode);
 if(!target.item||target.cell!==position||!roomKinds[target.item])return [];
 return legal.filter(a=>roomKinds[target.item].includes(a.kind));
}
