import {DIRECTIONS,edge,near} from './public/hex.js';
import {FOREST_LEVEL,FOREST_START} from './forest.js';

// New campaigns gain real themed districts without resizing the board or
// changing the mandatory three domain trials, Ankh, or paid lake passage.
export function installForestVillages(s){
 if(!s.forestVillages||!s.forest||s.forest.villages)return false;
 const level=FOREST_LEVEL,board=s.boards[level],trials=s.forest.trials,gnome=trials.find(t=>t.id==='gnome'),pixie=trials.find(t=>t.id==='fairy'),queen=s.forest.queen;
 const excluded=new Set([FOREST_START,s.forest.gate,queen,...(s.opening?.safe??[]),s.opening?.wilds,...s.forest.riverRoute,...trials.map(t=>t.pos)]);
 const ordinary=t=>!excluded.has(t.id)&&!t.void&&t.terrain!=='river'&&!t.sigilSeal&&!t.forestGate&&!t.queenFountain&&!t.forestDock;
 const hostile=t=>s.monsters.filter(n=>n.level===level&&n.pos===t.id&&!['imp','gnome','fairy'].includes(n.species));
 const marketAt=t=>s.merchants.some(n=>n.level===level&&n.pos===t.id);
 const select=(home)=>DIRECTIONS.map(d=>edge(home,d)).filter(i=>i!==null).map(i=>board[i]).filter(t=>ordinary(t)&&!marketAt(t)).sort((a,b)=>hostile(a).length-hostile(b).length||a.id-b.id).find(t=>{
  const needs=hostile(t).length;return !needs||board.filter(x=>x.id!==t.id&&ordinary(x)&&!marketAt(x)&&!s.monsters.some(n=>n.level===level&&n.pos===x.id)).length>=needs;
 });
 const reserve=(home,label,title)=>{
  const t=select(home);if(!t)return home;
  excluded.add(t.id);
  // Only new-game placement: keep a village initially peaceful. Displace a
  // hostile animal or roaming goblin to another dry, ordinary empty clearing.
  for(const monster of hostile(t)){
   const available=board.filter(x=>ordinary(x)&&!marketAt(x)&&!s.monsters.some(n=>n.level===level&&n.pos===x.id)).sort((a,b)=>near(t.id,a.id)-near(t.id,b.id)||a.id-b.id);
   if(!available.length)throw Error('No dry habitat for displaced creature');monster.pos=available[0].id;
  }
  t.forestVillage=label;t.villageTitle=title;return t.id;
 };
 // A corner trial can be surrounded by the tutorial, imp domain and a
 // portal. Relocate that new-game trial and its own host as a pair, never a
 // gate, lake, or player. Every village receives an independent second plot.
 const ensureDistrict=(trial)=>{
  if(select(trial.pos))return;
  const empty=t=>ordinary(t)&&!marketAt(t)&&!s.monsters.some(n=>n.level===level&&n.pos===t.id);
  const pairs=board.filter(empty).flatMap(a=>DIRECTIONS.map(d=>edge(a.id,d)).filter(id=>id!==null&&empty(board[id])).map(id=>({home:a.id,lane:id})));
  pairs.sort((a,b)=>near(trial.pos,a.home)-near(trial.pos,b.home)||a.home-b.home||a.lane-b.lane);
  if(!pairs.length)throw Error('No adjacent village district');const next=pairs[0],former=trial.pos,host=s.monsters.find(n=>n.id===trial.host);
  delete board[former].forestTrial;if(board[former].terrain==='garden')board[former].terrain='forest';excluded.delete(former);
  trial.pos=next.home;board[next.home].forestTrial=trial.id;if(trial.id==='gnome')board[next.home].terrain='garden';excluded.add(next.home);
  if(host){host.pos=next.home;host.habitat={level,home:next.home,hexes:[next.home,next.lane]};}
 };
 ensureDistrict(gnome);
 board[gnome.pos].forestVillage='gnome-games';board[gnome.pos].villageTitle='Gnome Village - Games Square';
 const market=reserve(gnome.pos,'gnome-market','Gnome Village - Market');
 ensureDistrict(pixie);
 board[pixie.pos].forestVillage='pixie-village';board[pixie.pos].villageTitle='Pixie Village - Harp Grove';
 const lane=reserve(pixie.pos,'pixie-lane','Pixie Village - Lantern Lane');
 board[queen].forestVillage='fairy-court';board[queen].villageTitle='Fairy Queen Fountain Court';
 const keeper=s.monsters.find(n=>n.id===pixie.host);if(keeper){keeper.name='Pixie Harpkeeper';keeper.visualKind='pixie';keeper.habitat={level,home:keeper.pos,hexes:[...new Set([pixie.pos,lane])]};if(lane!==pixie.pos)s.monsters.push({...structuredClone(keeper),id:'pixie-lanternkeeper',name:'Pixie Lanternkeeper',pos:lane,stationed:true});}
 const royal=s.monsters.find(n=>n.id==='fairy-queen');if(royal)royal.visualKind='fairy-queen';
 const template=s.merchants.find(n=>n.id==='forest-merchant'),stock=[{kind:'bag',capacity:12},{kind:'food',quality:'fine'},{kind:'food'},{kind:'flask',contents:'healing-potion',known:true},{kind:'flask',contents:'water',known:true},{kind:'weapon',rank:1},{kind:'spell',rank:1}];
 if(template){s.merchants.push({...structuredClone(template),id:'gnome-market-vendor',name:'Gnome Market Merchant',level,pos:market,stationed:true,villageVendor:true,introMerchant:false,tackleMerchant:false,visualKind:'gnome',inventory:{wallet:0,bags:[{capacity:12,contents:stock}]}});}
 s.forest.villages={gnome:{home:gnome.pos,market},pixie:{home:pixie.pos,lane},court:{home:queen}};return true;
}
