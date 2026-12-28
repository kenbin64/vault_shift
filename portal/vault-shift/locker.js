import {openModal} from './modal-stack.js';
import {characterPortrait} from './wooden-adventurer.js';
const $=id=>document.getElementById(id);
const labels={'mana-crystal':'Mana crystals','scry-relic':'Scry relics','fishing-rod':'Fishing rods','fishing-bait':'Fishing bait','turn-token':'Turn tokens',sigil:'Rune/sigil tokens',ale:'Ale',gem:'Forest gems',relic:'Gold',weapon:'Weapons',spell:'Magic',armor:'Armor',helmet:'Helmets',shield:'Shields',food:'Food',mushroom:'Mushrooms',torch:'Torches',flint:'Flint',flask:'Flasks',key:'Jail keys',bag:'Bags'};
const tip={'mana-crystal':'One use restores up to 8 mana for a spellcaster','scry-relic':'One use reveals an adjacent chamber privately','fishing-rod':'Use at a river bank','fishing-bait':'One piece per cast','turn-token':'Arm before committing an action: one extra turn',sigil:'Inscribe matching magical seals or offer to magical creatures',ale:'Restores energy; guards may accept it',gem:'Ordinary barter gem; not the sacred gauntlet jewel',relic:'Spend on trades and bribes',weapon:'Weapon upgrades',spell:'Magic upgrades',armor:'Reduces damage',helmet:'Protective headgear',shield:'Blocks damage until broken',food:'Restores health and strength',mushroom:'Unknown enchantment or poison',flask:'Unknown contents',key:'Escape jail',bag:'Extra carrying slots'};
const n=(p,k)=>p[k]||0;
export function counts(p){return {'mana-crystal':n(p,'manaCrystals'),'scry-relic':n(p,'scryRelics'),'fishing-rod':n(p,'fishingRods'),'fishing-bait':n(p,'fishingBait'),relic:n(p,'gold'),gem:n(p,'gems'),ale:n(p,'ale'),sigil:p.sigils?.length||0,'turn-token':n(p,'turnTokens'),weapon:Number(p.weapon>0)+(p.spareWeapons?.length||0),spell:Number(p.spell>0)+(p.spareSpells?.length||0),armor:Number(p.armor>0)+(p.spareArmor?.length||0),helmet:Number(p.helmet>0)+(p.spareHelmets?.length||0),shield:Number(p.shield>0)+(p.spareShields?.length||0),food:n(p,'food'),mushroom:n(p,'mushrooms'),torch:(p.torches?.length||0)+Number(!!p.activeTorch),flint:n(p,'flint'),flask:n(p,'flasks'),key:n(p,'keys'),bag:(p.bags?.length||0)+Number(p.starterBag>0)};}
export function gains(before,after){const a=counts(before),b=counts(after);return Object.keys(b).filter(k=>b[k]>a[k]).map(k=>[k,b[k]-a[k]]);}
function el(tag,cls,txt){const x=document.createElement(tag);x.className=cls||'';if(txt)x.textContent=txt;return x;}
function icon(k,images){const img=el('img','item-icon');img.alt=labels[k]||k;if(images[k]||['mana-crystal','scry-relic','helmet'].includes(k))img.src=images[k]||images[k==='mana-crystal'?'gem':k==='helmet'?'armor':'spell'];return img;}
function show(title){$('item-dialog-title').textContent=title;const d=$('item-dialog');if(!d.open)openModal(d);}
function tile(k,count,images){const x=el('div','item-tile');x.title=tip[k];x.append(icon(k,images),el('strong','',String(count)),el('small','',labels[k]));return x;}
export function setupLocker(){for(const id of ['close-locker','back-game'])$(id).onclick=()=>$('item-dialog').close();}
export function locker(p,images,game,me){
 const c=$('locker-content');c.replaceChildren();$('open-locker').hidden=true;
 const entrusted=(game.ownedCargo||[]).flatMap(c=>c.cargoItems||[]);const owned=counts(p);for(const item of entrusted)owned[item.kind]=(owned[item.kind]||0)+(item.qty||1);
 const wallet=el('div','wallet');wallet.append(icon(p.level===game.forest?.level?'mushroom':'relic',images),el('strong','',p.level===game.forest?.level?(p.currencyMushrooms||0)+' currency mushrooms':p.gold+' gold'));c.append(wallet);
 const grid=el('div','item-grid');for(const [k,num] of Object.entries(counts(p)))if(k!=='relic')grid.append(tile(k,num,images));c.append(grid);if(p.sigils?.length)c.append(el('p','capacity','Inscribed tokens: '+p.sigils.join(', ')));
 if(p.id===me&&entrusted.length)c.append(el('p','capacity','Total booty (including courier cargo): '+Object.entries(owned).filter(([,v])=>v).map(([k,v])=>v+' '+labels[k]).join(' | ')));
 c.append(el('p','capacity','Weight '+p.load.weight.toFixed(1)+' / '+p.load.weightLimit+' · Slots '+p.load.slots+'/'+p.load.slotLimit+' · '+p.load.smallBags+' small × 6 and '+p.load.largeBags+' large × 12 · Bag units '+p.load.bagUnits+'/'+p.load.maxBagUnits));
 if(p.weapon||p.spell||p.armor||p.shield)c.append(el('p','capacity','Equipped: weapon '+p.weapon+' · magic '+p.spell+' · armor '+p.armor));
 if(p.shield)c.append(el('p','capacity','Shield rank '+p.shield+' | Condition '+p.shieldIntegrity));if(p.weapon)c.append(el('p','capacity','Weapon condition '+(p.weaponIntegrity??(40+p.weapon*16))));
 if(p.id===me){for(const courier of (game.ownedCargo||[])){
   c.append(el('h3','','Courier · your cargo ('+courier.cargoCount+' / '+(courier.cargoBag??0)+') · '+(courier.active?(courier.travelCredit||0)+' hexes left':'Held at level '+courier.level+', hex '+courier.pos)));
   const row=el('div','item-grid');for(const item of courier.cargoItems||[])row.append(tile(item.kind,item.qty||1,images));c.append(row);
 }} show(p.name+' · Wallet & items');
}
export function details(p,images){const c=$('locker-content');c.replaceChildren();$('open-locker').hidden=true;const head=el('div','profile');const portrait=el('img','item-icon');portrait.alt=p.race+' '+p.role;portrait.src=characterPortrait(p);head.append(portrait,el('h3','',p.name));c.append(head);const grid=el('dl','stats');for(const [k,v] of Object.entries({Class:p.role,Race:p.race||'Human','Weapon style':p.weaponStyle||'Weapon',Sex:p.sex||'Not specified',HP:p.hp+'/'+p.maxHp,Strength:p.strength+'/'+p.maxStrength,Energy:p.energy+'/12',Rank:p.rank,XP:p.xp,Renown:p.reputation?.renown||0,Venom:p.venom?'Requires healing potion':'None','Strength damage bonus':Math.max(0,Math.floor((p.strength-10)/4)),Armor:p.armor??"Not disclosed"})){grid.append(el('dt','',k),el('dd','',String(v)));}c.append(grid);if(p.sigils?.length)c.append(el('p','capacity','Inscribed tokens: '+p.sigils.join(', ')));show('Character');}
export function lootNotice(before,after,images,game,me){const delta=gains(before,after);if(!delta.length)return;const c=$('locker-content');c.replaceChildren();const row=el('div','item-grid loot');for(const [k,num] of delta)row.append(tile(k,num,images));c.append(row);$('open-locker').hidden=false;$('open-locker').onclick=()=>locker(after,images,game,me);show('Loot acquired');}

export function showRevealedItems(box,t,images){
 if(!t?.bags?.some(b=>b.revealed))return;
 const items=t.bags.filter(b=>b.revealed),summary=new Map();
 const add=(kind,rank,quantity)=>{const key=kind+':'+(rank||'');const row=summary.get(key)||{kind,rank,num:0};row.num+=quantity;summary.set(key,row);};
 for(const b of items){add('bag',b.capacity,1);for(const item of b.contents||[])add(item.kind,item.rank,item.qty||1);}
 const row=el('div','revealed-items');row.append(el('small','','Revealed loot'));
 const grid=el('div','revealed-grid');for(const {kind,rank,num} of summary.values()){const entry=tile(kind,num,images);if(rank){const suffix=kind==='bag'?' · '+rank+' slots':' · Rank '+rank;entry.title+=suffix;entry.querySelector('small').textContent+=suffix;}grid.append(entry);}row.append(grid);box.append(row);
}
