function locatedPlayer(game,id){
 return game?.players?.find(player=>player.id===id&&Number.isInteger(player.level)&&Number.isInteger(player.pos))||null;
}
export function canFocusPlayer(game,viewerId,targetId){
 if(!locatedPlayer(game,targetId))return false;
 return targetId===viewerId||game.players[game.turn]?.id===targetId||game.alliedIds?.includes(targetId)===true;
}
export function canUseCharacterView(game,viewerId){
 return game?.phase==='playing'&&game.players?.[game.turn]?.id===viewerId;
}
export function resolveFocusPlayer(game,viewerId,targetId){
 if(canFocusPlayer(game,viewerId,targetId))return locatedPlayer(game,targetId);
 return locatedPlayer(game,game?.players?.[game.turn]?.id)||locatedPlayer(game,viewerId);
}
export function resolveTurnFocus(game,viewerId,previousTurnId,requestedId){
 const activeId=game?.players?.[game.turn]?.id;
 return resolveFocusPlayer(game,viewerId,previousTurnId===activeId?requestedId:activeId);
}
