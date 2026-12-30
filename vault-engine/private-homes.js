import {COUNT,DIRECTIONS,edge,rotateMask} from './public/hex.js';
import {FOREST_LEVEL} from './forest.js';

export const HOME_TERRITORY_LEVEL=FOREST_LEVEL+1;
const HOME_POSITIONS=[6,8,16,18];
const HOME_EXIT_BIT=DIRECTIONS[0].bit;

/** Purpose: recognize the isolated home territory. Arguments: state (object), level (number). Return: boolean. */
export function isHomeTerritory(state,level){
 return state.homeTerritoryLevel===HOME_TERRITORY_LEVEL&&level===HOME_TERRITORY_LEVEL;
}

/** Purpose: identify a player currently in their own private home. Arguments: state (object), player (object). Return: boolean. */
export function atPrivateHome(state,player){
 return !!player&&isHomeTerritory(state,player.level)&&state.boards[player.level]?.[player.pos]?.homeOwner===player.id;
}

/** Purpose: create one isolated cottage per roster member after world generation. Arguments: state (object). Return: void. */
export function installPrivateHomes(state){
 if(state.boards.length!==HOME_TERRITORY_LEVEL||!state.opening)throw Error('Home territory requires the guided forest campaign.');
 const board=Array.from({length:COUNT},(_,id)=>({id,void:true,mask:0,rotation:0,gold:0,bags:[],stash:[]}));
 state.homeTerritoryLevel=HOME_TERRITORY_LEVEL;
 for(const [index,player] of state.players.entries()){
  const id=HOME_POSITIONS[index];
  board[id]={id,homeOwner:player.id,privateHome:true,forest:true,outdoors:true,illumination:1,terrain:'land',habitatTheme:'woodland',
   mask:HOME_EXIT_BIT,rotation:5,forestEdges:['trail','trees','trees','trees','trees','trees'],
   gold:0,flask:null,weapon:0,spell:0,armor:0,food:false,key:false,prisoner:null,bags:[],stash:[],trap:null};
  player.level=HOME_TERRITORY_LEVEL;player.pos=id;player.explored[FOREST_LEVEL]=[];player.explored[HOME_TERRITORY_LEVEL]=[id];
 }
 state.boards.push(board);
}

/** Purpose: expose only own-turn departure actions; never allow an entrance into anyone else's home. Arguments: state (object), player (object), actorId (string). Return: array of action objects. */
export function privateHomeActions(state,player,actorId){
 if(!atPrivateHome(state,player)||state.phase!=='playing'||state.players[state.turn]?.id!==actorId||actorId!==player.id||state.ap!==1||state.dialogueTurn)return [];
 const home=state.boards[player.level][player.pos],actions=[{kind:'end'}];
 if(rotateMask(home.mask,home.rotation)&HOME_EXIT_BIT)actions.push({kind:'leave-home',to:state.opening.merchant});
 else actions.push({kind:'rotate',to:home.id,dir:1,steps:(6-home.rotation)%6});
 return actions;
}

/**
 * Purpose: project the aligned cottage route as a selectable preview, not a real room.
 * Arguments: state (object), player (object).
 * Return: number or null, the adjacent preview coordinate.
 */
export function privateHomeExitPreview(state,player){
 if(!atPrivateHome(state,player))return null;
 const home=state.boards[player.level][player.pos];
 if(!(rotateMask(home.mask,home.rotation)&HOME_EXIT_BIT))return null;
 const exit=edge(home.id,DIRECTIONS[0]);
 return state.boards[player.level][exit]?.void?exit:null;
}

/** Purpose: close the private opening and clear it from map history on departure. Arguments: state (object), player (object). Return: number, the merchant clearing destination. */
export function leavePrivateHome(state,player){
 if(!atPrivateHome(state,player)||!(rotateMask(state.boards[player.level][player.pos].mask,state.boards[player.level][player.pos].rotation)&HOME_EXIT_BIT))throw Error('Align thy home path before departing.');
 player.explored[HOME_TERRITORY_LEVEL]=[];
 return state.opening.merchant;
}

/** Purpose: prevent spectators from locating or inspecting a home belonging to another player. Arguments: state (object), viewer (object), actor (object). Return: boolean. */
export function maySeeHomeLocation(state,viewer,actor){
 return !isHomeTerritory(state,actor?.level)||viewer?.id===actor?.id;
}

/** Purpose: name the safe training territory separately from the forest. Arguments: state (object), player (object). Return: boolean. */
export function inHomeTerritory(state,player){
 return isHomeTerritory(state,player.level)||!!state.homeTerritoryLevel&&player.level===FOREST_LEVEL&&state.opening.safe.includes(player.pos);
}
