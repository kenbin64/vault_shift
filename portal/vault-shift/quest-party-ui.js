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
 const panel=document.createElement('aside');panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Side quest invitation');panel.className='quest-invitation';
 Object.assign(panel.style,{position:'fixed',right:'1rem',top:'4.5rem',zIndex:'999',maxWidth:'min(350px, 90vw)',padding:'1rem',background:'#21334b',border:'1px solid #d4aa68',borderRadius:'.45rem',color:'#fff2cf'});
 const p=document.createElement('p');p.textContent=message.name+' entered '+message.title+' ('+message.mode+'). Would you like to join?';panel.append(p);
 const join=document.createElement('button');join.type='button';join.textContent='Join';join.disabled=!message.eligible;join.onclick=()=>{panel.remove();accept();};
 const decline=document.createElement('button');decline.type='button';decline.textContent='Decline';decline.onclick=()=>panel.remove();panel.append(join,decline);
 if(!message.eligible){const hint=document.createElement('small');hint.textContent='Resolve your current encounter before joining.';panel.append(document.createElement('br'),hint);}
 document.querySelector('.quest-invitation')?.remove();document.body.append(panel);
}
