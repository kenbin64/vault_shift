import {openModal} from './modal-stack.js';
// Opening an activity presents mode when available; joining an invited party uses its mode.
function wire(dialog,party,send){
 if(!party||!send)return false;dialog.questPartyKey=party.key;dialog.questPartySend=send;
 if(!dialog.questPartyWired){dialog.questPartyWired=true;dialog.addEventListener('close',()=>{if(dialog.questPartyKey&&dialog.questPartySend)dialog.questPartySend(null,dialog.questPartyKey);});}
 return true;
}
export function questPartyEntered(dialog,party,send){if(wire(dialog,party,send)&&!party.joined&&(!party.competitiveAllowed||party.mode))send(party.key,null,party.mode??'cooperative');}
export function questPartyControls(dialog,party,send){
 const panel=document.createElement('section');panel.className='quest-party-panel';
 if(!wire(dialog,party,send))return panel;
 const text=document.createElement('p');
 text.textContent=party.joined?(party.mode==='competitive'?'Competitive participants: ':'Temporary quest allies: ')+party.members.map(x=>x.name).join(', '):party.mode?'Join this '+party.mode+' side quest.':'Choose your side quest mode.';
 panel.append(text);
 if(!party.joined){for(const mode of party.mode?[party.mode]:party.competitiveAllowed?['cooperative','competitive']:['cooperative']){const b=document.createElement('button');b.type='button';b.textContent='Enter '+mode;b.onclick=()=>{b.disabled=true;send(party.key,null,mode);};panel.append(b);}}
 return panel;
}
export function showQuestInvitation(message,accept){
 const panel=document.createElement('dialog');panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Side quest invitation');panel.className='quest-invitation';
 // Use the same upper-board location as other decisions.
 const p=document.createElement('p');p.textContent=message.name+' entered '+message.title+' ('+message.mode+'). Would you like to join?';panel.append(p);
 const join=document.createElement('button');join.type='button';join.textContent='Accept';join.dataset.decision='accept';join.disabled=!message.eligible;join.onclick=()=>{panel.close();accept();};
 const decline=document.createElement('button');decline.type='button';decline.textContent='Deny';decline.dataset.decision='deny';decline.onclick=()=>panel.close();panel.append(join,decline);
 if(!message.eligible){const hint=document.createElement('small');hint.textContent='Resolve your current encounter before joining.';panel.append(document.createElement('br'),hint);}
 const old=document.querySelector('.quest-invitation');if(old){old.close();old.remove();}panel.addEventListener('close',()=>panel.remove(),{once:true});document.body.append(panel);openModal(panel);
}
