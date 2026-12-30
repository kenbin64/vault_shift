import {matchingBagActions,groupBagItems,matchingGroupedBagActions} from './bag-actions.js';
import {openModal} from './modal-stack.js';
import {characterPortrait,visibleQuestWeapon,visibleFireMail} from './wooden-adventurer.js';
const $=id=>document.getElementById(id);
const labels={'pixie-dust':'Pixie dust','fairy-water':'Fairy fountain water','quest-blade':'Longsword','quest-lance':'Dragon Lance','fire-mail':'Fire armor','quest-shield':'Quest shield','mana-crystal':'Mana crystals','scry-relic':'Scry relics','fishing-rod':'Fishing rods','fishing-bait':'Fishing bait','tackle-bag':'Tackle bag','stored-fish':'Stored fish','turn-token':'Turn tokens',sigil:'Rune/sigil tokens',ale:'Ale',gem:'Forest gems',relic:'Gold',weapon:'Weapons',spell:'Magic',armor:'Armor',helmet:'Helmets',shield:'Shields',food:'Food',mushroom:'Mushrooms',torch:'Torches',flint:'Flint',flask:'Flasks',key:'Jail keys',bag:'Bags'};
const tip={'pixie-dust':'Fly to one adjacent chamber without turning','fairy-water':'One flask for unseen traversal or a contested item claim','quest-blade':'Earned quest sword, select to equip','quest-lance':'Required for the dragon, select to equip','fire-mail':'Select to equip for fire protection','quest-shield':'Earned shield, select to equip','mana-crystal':'One use restores up to 8 mana for a spellcaster','scry-relic':'One use reveals an adjacent chamber privately','fishing-rod':'Use at a river bank','fishing-bait':'One piece per cast','tackle-bag':'Six fish slots outside ordinary bags; carrying weight still applies','stored-fish':'Fine ration stored in tackle bag','turn-token':'Arm before committing an action: one extra turn',sigil:'Inscribe matching magical seals or offer to magical creatures',ale:'Restores energy; guards may accept it',gem:'Ordinary barter gem; not the sacred gauntlet jewel',relic:'Spend on trades and bribes',weapon:'Weapon upgrades',spell:'Magic upgrades',armor:'Reduces damage',helmet:'Protective headgear',shield:'Blocks damage until broken',food:'Restores health and strength',mushroom:'Unknown enchantment or poison',flask:'Unknown contents',key:'Escape jail',bag:'Extra carrying slots'};
const n=(p,k)=>p[k]||0;
export function counts(p){return {'pixie-dust':n(p,'pixieDust'),'fairy-water':(p.identifiedSupplies||[]).filter(x=>x==='fairy-water').length,'quest-blade':Number(!!p.blade),'quest-lance':Number(!!p.lance),'fire-mail':Number(!!p.fireMail),'quest-shield':Number((p.questShieldPending||0)>0),'mana-crystal':n(p,'manaCrystals'),'scry-relic':n(p,'scryRelics'),'fishing-rod':n(p,'fishingRods'),'fishing-bait':n(p,'fishingBait'),'tackle-bag':Number(!!p.tackleBag),'stored-fish':n(p,'fishingCatch'),relic:n(p,'gold'),gem:n(p,'gems'),ale:n(p,'ale'),sigil:p.sigils?.length||0,'turn-token':n(p,'turnTokens'),weapon:Number(p.weapon>0)+(p.spareWeapons?.length||0),spell:Number(p.spell>0)+(p.spareSpells?.length||0),armor:Number(p.armor>0)+(p.spareArmor?.length||0),helmet:Number(p.helmet>0)+(p.spareHelmets?.length||0),shield:Number(p.shield>0)+(p.spareShields?.length||0),food:n(p,'food'),mushroom:n(p,'mushrooms'),torch:(p.torches?.length||0)+Number(!!p.activeTorch),flint:n(p,'flint'),flask:n(p,'flasks')-(p.identifiedSupplies||[]).filter(x=>x==='fairy-water').length,key:n(p,'keys'),bag:(p.bags?.length||0)+Number(p.starterBag>0)};}
// Display the selected weapon, not the ordinary weapon carried on the belt
// while a special quest weapon is in hand.
export function equippedLabels(p){
 const quest=visibleQuestWeapon(p),weapon=quest==='blade'?'Longsword':quest==='lance'?'Dragon Lance':p.weapon>=1?'weapon '+p.weapon:null;
 return [weapon,...[['magic',p.spell],['armor',p.armor],['helmet',p.helmet],['shield',p.shield]].filter(([,rank])=>rank>=1).map(([name,rank])=>name+' '+rank),visibleFireMail(p)?'Fire armor':null].filter(Boolean);
}
export const positiveBelongings=p=>Object.entries(counts(p)).filter(([,quantity])=>Number.isFinite(quantity)&&quantity>=1);
export function gains(before,after){const a=counts(before),b=counts(after);return Object.keys(b).map(k=>[k,b[k]-a[k]-(k==='shield'&&before.questShieldPending&&!after.questShieldPending&&!before.shield?1:0)]).filter(([,quantity])=>quantity>0);}
function el(tag,cls,txt){const x=document.createElement(tag);x.className=cls||'';if(txt)x.textContent=txt;return x;}
function icon(k,images){const img=el('img','item-icon');img.alt=labels[k]||k;if(['quest-blade','quest-lance','fire-mail','quest-shield'].includes(k)){img.src=images[k==='quest-shield'?'shield':k==='fire-mail'?'armor':'weapon'];return img;}if(images[k]||['pixie-dust','fairy-water','mana-crystal','scry-relic','helmet','tackle-bag','stored-fish'].includes(k))img.src=images[k]||images[k==='pixie-dust'?'gem':k==='fairy-water'?'flask':k==='mana-crystal'?'gem':k==='helmet'?'armor':k==='tackle-bag'?'bag':k==='stored-fish'?'food':'spell'];return img;}
function show(title,{returnLabel='Back',inspectChild=false}={}){$('item-dialog-title').textContent=title;$('back-game').textContent=returnLabel;const d=$('item-dialog');if(!d.open)openModal(d,{inspectChild});}
function tile(k,count,images){const x=el('div','item-tile');x.title=tip[k];x.append(icon(k,images),el('strong','',String(count)),el('small','',labels[k]));return x;}
let lockerSession=null,actionControls={};
export function setupLocker(controls={}){actionControls=controls;for(const id of ['close-locker','back-game'])$(id).onclick=()=>{lockerSession=null;$('item-dialog').close();};$('item-dialog').addEventListener('close',()=>{lockerSession=null;});}

function packedGroups(p){
 const b=p.belongings;if(!b)return [];
 const out=b.bags.map(x=>({...x,label:x.starter?'Starter bag':(x.capacity===12?'Large bag':'Small bag')+' '+x.id.slice(4),icon:'bag'}));
 if(b.hands?.items.length)out.push({...b.hands,id:'hands',label:'Carried in hands',icon:null,slots:b.hands.items.length});
 if(b.tackle)out.push({...b.tackle,id:'tackle',label:'Tackle bag',icon:'tackle-bag',slots:b.tackle.items.length});
 if(b.overflow.length)out.push({id:'overflow',label:'Over capacity',icon:'bag',capacity:null,slots:b.overflow.length,items:b.overflow});
 return out;
}
function itemCaption(item){
 if(item.kind==='flask'&&item.contents)return item.contents.replaceAll('-',' ');
 if(item.kind==='mushroom'&&item.contents)return item.contents.replaceAll('-',' ')+' mushroom';
 if(item.symbol)return item.symbol+' sigil';
 return (labels[item.kind]||item.kind)+(item.rank?' · rank '+item.rank:'')+(item.quality==='fine'?' · fine ration':'')+(item.condition!=null?' | Condition '+item.condition:'')+(item.fuel!=null?' · '+item.fuel+' fuel':'');
}
function questItems(p){
 return [{kind:'equip-carried-weapon',label:'Carried weapon · rank '+p.weapon,icon:'weapon',present:p.weapon&&visibleQuestWeapon(p)}, {kind:'equip-quest-blade',label:'Longsword',icon:'quest-blade',present:p.blade&&! (visibleQuestWeapon(p)==='blade')},{kind:'equip-quest-lance',label:'Dragon Lance',icon:'quest-lance',present:p.lance&&!(visibleQuestWeapon(p)==='lance')},{kind:'equip-fire-mail',label:'Fire armor',icon:'fire-mail',present:p.fireMail&&!visibleFireMail(p)},{kind:'equip-quest-shield',label:'Quest shield',icon:'quest-shield',present:p.questShieldPending>0},{kind:'ankh',label:'Ankh',icon:'sigil',present:p.ankh},{kind:'jewel',label:'Royal jewel',icon:'gem',present:p.jewel}].filter(x=>x.present);
}
function drawLocker(){
 const session=lockerSession;if(!session)return;
 const {p,images,game,me,options}=session,groups=packedGroups(p),c=$('locker-content');
 const group=groups.find(x=>x.id===session.group);if(session.group&&!group){session.group=null;session.item=null;}
 c.replaceChildren();$('open-locker').hidden=true;
 const actions=actionControls.getActions?.()||[],items=groups.flatMap(x=>x.items);
 const chooseAction=(a,target)=>{const b=el('button','locker-action',actionControls.describe?.(a)||a.kind);b.type='button';b.onclick=()=>{const fresh=(actionControls.getActions?.()||[]).find(x=>JSON.stringify(x)===JSON.stringify(a));if(!fresh)return;$('item-dialog').close();actionControls.perform?.(fresh);};target.append(b);};
 const selectTile=(entry,parent)=>{const item=entry.item,k=item.kind==='flask'&&item.contents==='fairy-water'?'fairy-water':item.kind;const button=el('button','item-tile bag-item');button.type='button';button.title=itemCaption(item);button.append(icon(k,images),el('strong','',String(entry.quantity)),el('small','',itemCaption(item)));button.setAttribute('aria-pressed',String(session.item===entry.key));button.onclick=()=>{session.item=entry.key;drawLocker();};parent.append(button);};
 if(group){
  const back=el('button','bag-back','All belongings');back.type='button';back.onclick=()=>{session.group=null;session.item=null;drawLocker();};c.append(back,el('h3','',group.label),el('p','capacity',group.slots+(group.capacity==null?' unassigned slots':(' / '+group.capacity+' slots'))));
  if(group.items.length){const grid=el('div','item-grid');for(const entry of groupBagItems(group.items))selectTile(entry,grid);c.append(grid);}
  else c.append(el('p','capacity','This '+(group.id==='hands'?'space':'bag')+' is empty.'));
  const selected=groupBagItems(group.items).find(entry=>entry.key===session.item);
  if(selected){const panel=el('section','bag-item-actions');panel.append(el('h3','',itemCaption(selected.item)+' ('+selected.quantity+' in '+group.label+')'));const choices=matchingGroupedBagActions(selected,items,actions);for(const action of choices)chooseAction(action,panel);if(!choices.length)panel.append(el('p','capacity','No action for this item right now. You may inspect it at any time.'));c.append(panel);}
  $('item-dialog-title').textContent=group.label;return;
 }
 if(p.gold>=1){const wallet=el('div','wallet');wallet.append(icon('relic',images),el('strong','',p.gold+' gold'));c.append(wallet);}
 if(p.level===game.forest?.level&&p.currencyMushrooms>=1){const wallet=el('div','wallet');wallet.append(icon('mushroom',images),el('strong','',p.currencyMushrooms+' currency mushrooms'));c.append(wallet);}
 c.append(el('h3','','Your bags'));
 if(groups.length){const grid=el('div','item-grid');for(const bag of groups){const b=el('button','item-tile bag-container');b.type='button';if(bag.icon)b.append(icon(bag.icon,images));b.append(el('strong','',bag.label),el('small','',bag.capacity==null?bag.slots+' unassigned slots':bag.slots+' / '+bag.capacity+' slots'+(bag.slots===0?' · Empty':'')));if(bag.items.length)b.append(el('small','bag-summary',groupBagItems(bag.items).map(entry=>entry.quantity+' '+itemCaption(entry.item)).join(' | ')));b.onclick=()=>{session.group=bag.id;session.item=null;drawLocker();};grid.append(b);}c.append(grid);c.append(el('p','capacity','Bags show the current packed view of shared carrying slots. Items can shift between bags after inventory changes.'));}else c.append(el('p','capacity','No bags or carried belongings yet.'));
 const equipped=equippedLabels(p);if(p.activeTorch)equipped.push('Torch in hand');if(p.mask)equipped.push('Masquerade mask');if(equipped.length)c.append(el('p','capacity','Equipped or in hand: '+equipped.join(' | ')));
 if(p.shield)c.append(el('p','capacity','Shield rank '+p.shield+' | Condition '+p.shieldIntegrity));if(p.weapon)c.append(el('p','capacity',(visibleQuestWeapon(p)?'Carried weapon condition ':'Weapon condition ')+(p.weaponIntegrity??(40+p.weapon*16))));
 const quest=questItems(p);if(quest.length){c.append(el('h3','','Quest gear and carried equipment'));const grid=el('div','item-grid');for(const q of quest){const b=el('div','item-tile');b.append(icon(q.icon,images),el('strong','',q.label));for(const a of matchingBagActions({kind:q.kind},items,actions))chooseAction(a,b);grid.append(b);}c.append(grid);}
 if(p.fishPassageEarned)c.append(el('p','capacity','Lakekeeper Token: earned.'));
 if(p.load)c.append(el('p','capacity','Weight '+p.load.weight.toFixed(1)+' / '+p.load.weightLimit+' · Slots '+p.load.slots+'/'+p.load.slotLimit+' · '+p.load.smallBags+' small × 6 and '+p.load.largeBags+' large × 12 · Bag units '+p.load.bagUnits+'/'+p.load.maxBagUnits));
 if(p.id===me){for(const courier of (game.ownedCargo||[])){c.append(el('h3','','Courier · your cargo ('+courier.cargoCount+' / '+(courier.cargoBag??0)+') · '+(courier.active?(courier.travelCredit||0)+' hexes left':'Held at level '+courier.level+', hex '+courier.pos)));const row=el('div','item-grid');for(const item of courier.cargoItems||[])if((item.qty??1)>=1)row.append(tile(item.kind,item.qty??1,images));if(row.childElementCount)c.append(row);}}
 $('item-dialog-title').textContent=p.name+' · Belongings';
}
function lockerSignature(p,game){return JSON.stringify([p.belongings,p.load,p.weapon,p.questWeapon,p.blade,p.lance,p.fireMail,p.fireMailEquipped,p.questShieldPending,p.armor,p.helmet,p.shield,p.shieldIntegrity,p.weaponIntegrity,p.spell,p.activeTorch,p.mask,p.ankh,p.jewel,p.fishPassageEarned,p.currencyMushrooms,game.ownedCargo,actionControls.getActions?.()]);}
export function locker(p,images,game,me,options={}){
 if(p.id!==me)return;
 lockerSession={p,images,game,me,options,group:null,item:null,signature:lockerSignature(p,game)};drawLocker();show(p.name+' · Belongings',options);
}
export function refreshLocker(p,images,game,me){
 if(!lockerSession||!$('item-dialog').open)return;
 if(!p||p.id!==lockerSession.p.id||p.id!==me){$('item-dialog').close();return;}
 const signature=lockerSignature(p,game);if(signature===lockerSession.signature)return;
 Object.assign(lockerSession,{p,images,game,me,signature});drawLocker();
}
export function details(p,images){lockerSession=null;const c=$('locker-content');c.replaceChildren();$('open-locker').hidden=true;const head=el('div','profile');const portrait=el('img','item-icon');portrait.alt=p.race+' '+p.role;portrait.src=characterPortrait(p);head.append(portrait,el('h3','',p.name));c.append(head);const grid=el('dl','stats');for(const [k,v] of Object.entries({Class:p.role,Race:p.race||'Human','Weapon style':p.weaponStyle||'Weapon',Sex:p.sex||'Not specified',HP:p.hp+'/'+p.maxHp,Strength:p.strength+'/'+p.maxStrength,Energy:p.energy+'/12',Rank:p.rank,XP:p.xp,Renown:p.reputation?.renown||0,Venom:p.venom?'Requires healing potion':'None','Strength damage bonus':Math.max(0,Math.floor((p.strength-10)/4)),Armor:p.armor??"Not disclosed"})){grid.append(el('dt','',k),el('dd','',String(v)));}c.append(grid);if(p.sigils?.length)c.append(el('p','capacity','Inscribed tokens: '+p.sigils.join(', ')));show('Character');}
export function lootNotice(before,after,images,game,me){if(lockerSession&&$('item-dialog').open)return;const delta=gains(before,after);if(!delta.length)return;const c=$('locker-content');c.replaceChildren();const row=el('div','item-grid loot');for(const [k,num] of delta)row.append(tile(k,num,images));c.append(row);$('open-locker').hidden=false;$('open-locker').onclick=()=>locker(after,images,game,me);show('Loot acquired');}

export function showRevealedItems(box,t,images){
 if(!t?.bags?.some(b=>b.revealed))return;
 const items=t.bags.filter(b=>b.revealed),summary=new Map();
 const add=(kind,rank,quantity)=>{const key=kind+':'+(rank||'');const row=summary.get(key)||{kind,rank,num:0};row.num+=quantity;summary.set(key,row);};
 for(const b of items){add('bag',b.capacity,1);for(const item of b.contents||[])add(item.kind,item.rank,item.qty||1);}
 const row=el('div','revealed-items');row.append(el('small','','Revealed loot'));
 const grid=el('div','revealed-grid');for(const {kind,rank,num} of summary.values()){const entry=tile(kind,num,images);if(rank){const suffix=kind==='bag'?' · '+rank+' slots':' · Rank '+rank;entry.title+=suffix;entry.querySelector('small').textContent+=suffix;}grid.append(entry);}row.append(grid);box.append(row);
}
