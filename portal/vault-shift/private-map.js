// The map is projected exclusively from the current viewer's server-filtered state.
// No map content is retained locally between updates: alliance sharing can disappear.
import {coordinates,DIRECTIONS} from './hex.js';

export function visitedMapLevels(game,viewer){
 const own=game?.players?.find(p=>p.id===viewer);
 if(!own||!Array.isArray(own.explored)||!Array.isArray(game.boards))return [];
 const levels=[];
 for(let level=0;level<own.explored.length;level++){
  const board=game.boards[level];if(!Array.isArray(board))continue;
  const personal=new Set((own.explored[level]||[]).filter(id=>Number.isInteger(id)&&board[id]?.id===id&&!board[id].void));
  if(!personal.size)continue; // an ally or spectator cannot reveal an unvisited level
  const shared=board.filter(t=>t?.discovered===true&&t.shared===true&&!t.clueOnly&&!t.activeFocus&&!t.void&&Number.isInteger(t.id));
  const ids=[...new Set([...personal,...shared.map(t=>t.id)])].sort((a,b)=>a-b);
  const cells=ids.map(id=>{
   const tile=board[id],known=tile?.discovered===true&&!tile.activeFocus&&!tile.clueOnly;
   return {id,mask:known&&Number.isInteger(tile.mask)?tile.mask&63:0,shared:!personal.has(id),here:own.level===level&&own.pos===id};
  });
  levels.push({level,label:game.levelNames?.[level]||'Visited level '+(level+1),cells});
 }
 const forest=game.forest?.level;return levels.sort((a,b)=>(a.level===forest?-1:a.level)-(b.level===forest?-1:b.level));
}
const R=23,STEP=Math.sqrt(3)*R;
export function layoutMapCells(cells){
 if(!cells.length)return {width:100,height:100,cells:[]};
 const positions=cells.map(cell=>{const {r,c}=coordinates(cell.id);return {...cell,x:(c+(r%2)*.5)*STEP,y:r*R*1.5};});
 const minX=Math.min(...positions.map(c=>c.x))-R-8,maxX=Math.max(...positions.map(c=>c.x))+R+8,minY=Math.min(...positions.map(c=>c.y))-R-8,maxY=Math.max(...positions.map(c=>c.y))+R+8;
 return {width:maxX-minX,height:maxY-minY,cells:positions.map(c=>({...c,x:c.x-minX,y:c.y-minY}))};
}
const html=(tag,text)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;return el;};
const svg=(tag,attrs={})=>{const el=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);return el;};
let controls=null,current=[];
function redraw(){
 if(!controls)return;
 const chosen=current.find(l=>String(l.level)===controls.select.value);
 controls.map.replaceChildren();
 if(!chosen){controls.notice.textContent='No explored hexes yet.';return;}
 const {width,height,cells}=layoutMapCells(chosen.cells);
 const picture=svg('svg',{viewBox:'0 0 '+width+' '+height,role:'img','aria-label':chosen.label+': '+cells.length+' explored hex'+(cells.length===1?'':'es')});
 for(const c of cells){
  const corners=Array.from({length:6},(_,i)=>{const a=(60*i-90)*Math.PI/180;return (c.x+R*Math.cos(a))+','+(c.y+R*Math.sin(a));}).join(' ');
  picture.append(svg('polygon',{points:corners,class:'map-cell'+(c.shared?' shared':'')+(c.here?' current':'')}));
  for(const d of DIRECTIONS)if(c.mask&d.bit)picture.append(svg('line',{x1:c.x,y1:c.y,x2:c.x+(STEP/2-2)*Math.cos(d.angle),y2:c.y+(STEP/2-2)*Math.sin(d.angle),class:'map-trail'}));
  if(c.here){picture.append(svg('circle',{cx:c.x,cy:c.y,r:5,class:'map-you'}));}
 }
 controls.map.append(picture);controls.notice.textContent=cells.length+' explored hex'+(cells.length===1?'':'es')+'.';
}
export function installPrivateMap(openModal){
 const button=html('button','Map');button.id='private-map-open';button.type='button';button.disabled=true;
 const dialog=html('dialog');dialog.id='private-map-dialog';dialog.setAttribute('aria-labelledby','private-map-title');
 const heading=html('h2','Explored map');heading.id='private-map-title';
 const close=html('button','Close');close.type='button';close.onclick=()=>dialog.close();
 const header=html('header');header.append(heading,close);
 const label=html('label','Visited level');const select=html('select');select.id='private-map-level';label.append(select);
 const map=html('div');map.className='private-map-picture';
 const legend=html('p','Gold: your location · Solid: your exploration · Dashed: allied exploration shared now.');legend.className='map-key';
 const notice=html('p');notice.setAttribute('role','status');
 dialog.append(header,label,map,legend,notice);document.body.append(dialog);
 controls={button,dialog,select,map,notice};select.onchange=redraw;
 button.onclick=()=>{if(current.length){redraw();openModal(dialog);}};
 return controls;
}
export function updatePrivateMap(game,viewer){
 if(!controls)return;
 current=visitedMapLevels(game,viewer);
 const old=controls.select.value,own=game?.players?.find(p=>p.id===viewer);
 controls.select.replaceChildren(...current.map(l=>{const o=html('option',l.label);o.value=String(l.level);return o;}));
 controls.select.value=current.some(l=>String(l.level)===old)?old:String(current.find(l=>l.level===own?.level)?.level??current[0]?.level??'');
 controls.button.disabled=!current.length;redraw();
 if(!current.length&&controls.dialog.open)controls.dialog.close();
}
