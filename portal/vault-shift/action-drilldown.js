// Display only legal actions and avoid a single kitchen-sink selector.
const categories=[
 ['Equipment',/^(equip-|drop-equipped-|drop-(weapon|armor|helmet|shield|spell|bag|small-bag|large-bag))/],
 ['Food, drink & magic',/^(eat|drink|use-mana|identify-supply|scry|light-torch|snuff-torch|pixie|fairy|combat-recover)/],
 ['Explore & collect',/^(collect|search|unlock|claim|draw-water|take-torch|forage|grab|rotate|stairs|ascend)/],
 ['Quests & activities',/^(fish-|trial-|side-|activity-|gate-|rune|question-dancer|court-|ask-dance|finish-dance)/],
 ['Trade & company',/^(buy-|sell-|trade|cargo-|hire-|renew-|dismiss-|offer-|give-|entourage-)/]
];
export function actionSections(actions){
 const out=new Map();
 for(const a of actions){const label=categories.find(([,pattern])=>pattern.test(a.kind))?.[0]||'Other actions';if(!out.has(label))out.set(label,[]);out.get(label).push(a);}
 return [...out].map(([label,actions])=>({label,actions}));
}
export function renderActionDrilldown(root,{title,id,actions,blocked,describe,invoke,state={} }){
 const groups=actionSections(actions);
 if(!groups.length)return;
 const button=(label,handler,kind)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.disabled=!!blocked;b.onclick=handler;if(kind)b.dataset.kind=kind;return b;};
 function home(){
  state.category=null;state.choice=null;
  root.replaceChildren(button(title+' ('+actions.length+')',()=>showGroups()));root.firstChild.id=id;
 }
 function showGroups(){
  root.replaceChildren(button('Back',home));
  for(const group of groups)root.append(button(group.label+' ('+group.actions.length+')',()=>showGroup(group)));
 }
 function showGroup(group){
  state.category=group.label;state.choice=null;
  root.replaceChildren(button('Back to categories',()=>{state.category=null;showGroups();}));
  for(const action of group.actions)root.append(button(describe(action),()=>confirm(group,action),action.kind));
 }
 function confirm(group,action){
  state.category=group.label;state.choice=JSON.stringify(action);root.replaceChildren(button('Back to '+group.label,()=>showGroup(group)));
  const label=document.createElement('strong');label.textContent=describe(action);root.append(label,button('Confirm',()=>invoke(action),action.kind));
 }
 const initial=groups.find(g=>g.label===state.category),chosen=initial?.actions.find(a=>JSON.stringify(a)===state.choice);
 if(initial&&chosen)confirm(initial,chosen);else if(initial)showGroup(initial);else home();
}
