import {openModal} from './modal-stack.js';
// Private resume keys belong to the individual adventurer, never the public invite.
const STORE='vault-shift.resume-keys.v1';
const $=id=>document.getElementById(id);
const valid=t=>!!t&&/^[0-9A-F]{10}$/.test(t.code||'')&&/^[0-9a-f]{64}$/.test(t.token||'')&&typeof t.name==='string'&&t.name.length<=24;
let tickets=[];try{const raw=JSON.parse(localStorage.getItem(STORE)||'[]');if(Array.isArray(raw))tickets=raw.filter(valid).slice(0,30);}catch{}
let active=null,callbacks,current=null;
function remember(ticket){if(!valid(ticket))throw Error('Invalid private resume key.');const entry={format:'vault-shift-resume-key',version:1,code:ticket.code,token:ticket.token,name:ticket.name,host:!!ticket.host};tickets=[entry,...tickets.filter(t=>t.token!==entry.token)].slice(0,30);try{localStorage.setItem(STORE,JSON.stringify(tickets));}catch{}refresh();return entry;}
function refresh(){const select=$('saved-campaign');if(!select)return;const opt=tickets.map((t,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=t.name+' – '+t.code+(t.host?' (host)':'');return o;});if(!opt.length){const o=document.createElement('option');o.textContent='No saved campaigns on this device';o.value='';opt.push(o);}select.replaceChildren(...opt);$('resume-saved').disabled=!tickets.length;}
function download(data,filename){const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
export function receiveResumeKey(message){active=remember(message);renderCampaign(current);}
export function chooseResumeKey(ticket,cosmetic){active=remember(ticket);callbacks.resume(active,cosmetic);}
export function resumeSavedCharacter(code,name,cosmetic){const matches=tickets.filter(t=>t.code===code&&t.name===name);if(matches.length!==1)throw Error('Return to the first step and load the private key for this character.');chooseResumeKey(matches[0],cosmetic);}
export function setupCampaignControls(options){callbacks=options;refresh();$('resume-saved').onclick=()=>{const t=tickets[Number($('saved-campaign').value)];if(t)chooseResumeKey(t);};$('import-campaign').onclick=()=>$('campaign-file').click();$('campaign-file').onchange=async e=>{const f=e.target.files?.[0];if(!f)return;try{if(f.size>8*1024*1024)throw Error('Saved campaign file is too large.');const doc=JSON.parse(await f.text());let ticket=doc;if(doc.format==='vault-shift-offline-campaign'){if(!callbacks.importOffline)throw Error('Open the standalone offline game to restore this private checkpoint.');await callbacks.importOffline(doc);const row=doc.room.roster.find(p=>p.id===doc.room.host);ticket={code:doc.code,token:doc.token,name:row.name,host:true};}else if(doc.format!=='vault-shift-resume-key'||doc.version!==1)throw Error('Choose a Vault Shift private resume key or offline checkpoint.');chooseResumeKey(ticket);$('saved-status').textContent='Private campaign key loaded.';}catch(err){$('saved-status').textContent=err.message;}finally{e.target.value='';}};
 $('campaign-button').onclick=()=>openModal($('campaign-dialog'));$('campaign-close').onclick=()=>$('campaign-dialog').close();
 $('save-campaign').onclick=()=>callbacks.command('save-campaign');$('resume-campaign').onclick=()=>callbacks.command('resume-campaign');$('resume-with-ai').onclick=()=>callbacks.command('resume-campaign',true);
 $('campaign-reconnect').onclick=()=>{if(active)chooseResumeKey(active);};
 $('download-resume-key').onclick=()=>{if(active)download(active,'Vault-Shift-'+active.code+'-PRIVATE-resume-key.json');};
 $('download-offline-campaign').onclick=async()=>{try{const backup=await callbacks.exportOffline(active.token);download(backup,'Vault-Shift-'+active.code+'-PRIVATE-offline-campaign.json');}catch(e){$('campaign-state').textContent=e.message;}};
}
export function renderCampaign(value){
 current=value;if(!value||!callbacks)return;const {room,game,you,connected,pending,offline}=value;
 const started=!!game&&game.phase==='playing',host=started&&room.host===you,paused=started&&room.paused,missing=room?.missing||[];
 $('campaign-button').hidden=!started;$('campaign-banner').hidden=!paused;
 if(paused)$('campaign-banner').textContent='Campaign saved and paused · '+(host?'Open Campaign to resume when ready.':'Waiting for the host to resume.');
 $('campaign-state').textContent=!connected?'Disconnected. Reconnect with your private key.':paused?'Saved and paused. Time, world and adventurers are preserved.'+(missing.length?' Waiting for: '+missing.map(p=>p.name).join(', ')+'.':' Everyone is connected.'):started?(host?'Save and pause the adventure whenever you need a break.':'Only the host can save or resume the campaign.'):'No campaign in progress.';
 $('save-campaign').hidden=!host||paused;$('save-campaign').disabled=!connected||pending;
 $('resume-campaign').hidden=!host||!paused;$('resume-campaign').disabled=!connected||pending||missing.length>0;
 $('resume-with-ai').hidden=!host||!paused||!missing.length;$('resume-with-ai').disabled=!connected||pending;
 $('resume-with-ai').textContent='Resume with AI for '+missing.length+' absent player'+(missing.length===1?'':'s');
 $('download-resume-key').hidden=!active||!started||offline;
 $('download-offline-campaign').hidden=!active||!host||!offline||!paused;
 $('campaign-reconnect').hidden=connected||!active;
 if(!started&&$('campaign-dialog').open)$('campaign-dialog').close();
}
export function currentResumeKey(){return active;}
