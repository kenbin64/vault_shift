/** Entourage contracts are distinct from paid carrying contracts. Legacy voluntary pledges are loyal. */
export const companyKind=(n,id)=>n.hireling?'paid':n.companyContract?.owner===id?n.companyContract.kind:'loyal';
export function companyContract(n,id,kind,remaining){n.companyContract={owner:id,kind,...(kind==='barter'?{remaining}: {})};}
export function activeContract(n,p,trust){
 const kind=companyKind(n,p.id);
 if(kind==='paid')return p.gold>0;
 if(kind==='barter')return n.companyContract.remaining>0&&trust>=3;
 return trust>=3;
}
export function barterAffinity(n,item){
 if(!item)return 0;
 const guard=n.status!=='free';
 if(item.kind==='flask'&&(!item.known||!['water','healing-potion'].includes(item.contents)))return 0;
 if(item.kind==='mushroom'&&(!item.known||item.contents==='poison'))return 0;
 const values=guard?{ale:.96,gem:.9,food:.65,flask:.9,mushroom:.48}:{food:.95,mushroom:.8,flask:.85,gem:.72,ale:.57};
 let value=values[item.kind]??0;
 if(value&&item.kind==='food'&&(n.energy??12)<5)value+=.16;
 if(value&&item.kind==='flask'&&n.hp<n.maxHp/2&&item.contents==='healing-potion')value+=.16;
 return Math.min(1,value);
}
export function barterDecision(n,item,trust,renown=0){
 const value=barterAffinity(n,item),social=n.social??.5,courage=n.courage??.5,aggression=n.aggression??.5;
 const score=.55*value+.17*social+.12*courage+.035*trust+.005*renown;
 const threshold=.56+.25*aggression+(n.loyal?.12:0);
 const accepted=value>0&&trust>=3&&score>=threshold&&n.temperament!=='hostile';
 return {accepted,turns:accepted?(value>=.88?6:value>=.68?4:3):0};
}
/** Only direct witnesses react. Faction is a tendency, conscience and aggression alter it. */
export function companionReaction(n,event,subjectIsGuard=false){
 const captive=n.status==='free', aggression=n.aggression??.5,social=n.social??.5;
 if(event==='free-prisoner')return captive?(social>=.3?2:1):-(n.loyal||aggression>.5?3:2);
 if(event==='monster-victory')return captive?1:2;
 if(event==='mercy')return captive?2:subjectIsGuard?1:aggression>.65?-1:1;
 if(event==='cruelty')return captive?-3:aggression>.7?0:-2;
 return 0;
}
export function refusesWages(n,trust){return !(trust>=8&&(n.social??.5)>=.7&&(n.aggression??.5)<=.35);}
