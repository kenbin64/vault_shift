// All customization is cosmetic and profile files are saved on the player's device.
import {appearanceDefaults,normalizeAppearance,createPreset,readPreset,EYE_STYLES} from './character-profile.js';
import {characterPortrait} from './wooden-adventurer.js';
const $=id=>document.getElementById(id),key='vault-shift.saved-character.v1';
const colors={skin:'skin',eyes:'eyes',hair:'hair',body:'body'};
let angle=.42,refreshTimer,lastRace='Human';
export function currentAppearance(){
 const a={};for(const field of Object.keys(colors))a[field]=$('avatar-'+field).value;
 a.eyeStyle=$('avatar-eyestyle').value;a.hairStyle=$('avatar-hairstyle').value;a.glasses=$('avatar-glasses').checked;a.beard=$('avatar-beard').checked;
 return normalizeAppearance(a,$('race').value);
}
export function currentCharacter(){return {name:$('name').value,race:$('race').value,role:$('role').value,sex:$('sex').value||'Other',color:$('player-color').value,appearance:currentAppearance()};}
function setAppearance(a){const v=normalizeAppearance(a,$('race').value);for(const field of Object.keys(colors))$('avatar-'+field).value=v[field];$('avatar-eyestyle').value=v.eyeStyle;$('avatar-hairstyle').value=v.hairStyle;$('avatar-glasses').checked=v.glasses;$('avatar-beard').checked=v.beard;}
export function previewCharacter(){const p=currentCharacter(),img=$('lobby-avatar');img.alt=p.race+' '+p.role+' customized wooden character';img.src=characterPortrait(p,angle);img.style.borderColor=p.color||'#FFC000';$('avatar-label').textContent=(p.name.trim()||'Adventurer')+' | '+p.race+' '+p.role;}
// Organize the existing lobby controls into accessible wizard steps without changing
// host/join/resume handlers or the campaign controls.
function installWizard(){
 const card=$('lobby').querySelector('.card'),builder=$('character-builder'),controls=builder.querySelector('.look-controls'),preview=builder.querySelector('.look-preview');
 const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;};
 const label=id=>$(id).closest('label');
 const oldRaceBox=$('race').closest('.character-choices'),oldColorBox=$('player-color').closest('.character-choices');
 const preset=controls.querySelector('.preset-buttons'),status=$('character-status'),header=make('div','wizard-header');
 const titles=['Type & class','Appearance','Name & color','Ready to play'],descriptions=['Choose your adventurer type. All heroes begin with simple wooden-toy clothes.','Mix and match any look. Race-specific clothes and wooden props are cosmetic.','Choose your name, banner and base color. Save a reusable character if you wish.','Start a new game or join your friends.'];
 const steps=titles.map((t,i)=>{const panel=make('section','wizard-step');panel.id='character-step-'+(i+1);panel.append(make('h3','wizard-heading',t),make('p','wizard-description',descriptions[i]));return panel;});
 const wizard=make('div','character-wizard');builder.before(wizard);
 const indicator=make('ol','wizard-progress');const dots=titles.map((t,i)=>{const li=make('li','',String(i+1)+' · '+t);indicator.append(li);return li;});header.append(indicator);
 wizard.append(header,...steps);
 steps[0].append(label('race'),label('role'));const loadExisting=make('button','','Load a saved character');loadExisting.type='button';loadExisting.onclick=()=>$('avatar-file').click();steps[0].append(loadExisting);
 const eyeLabel=make('label','','Eye shape'),eyes=make('select');eyes.id='avatar-eyestyle';for(const shape of EYE_STYLES){const item=make('option','',shape[0].toUpperCase()+shape.slice(1));item.value=shape;eyes.append(item);}eyeLabel.append(eyes);
 controls.querySelector('h3')?.remove();controls.insertBefore(label('sex'),controls.firstChild);controls.insertBefore(eyeLabel,label('avatar-hairstyle'));
 controls.querySelector('.avatar-colors').setAttribute('aria-label','Choose any skin, iris, hair or clothing color');
 preview.querySelector('small').textContent='Race sets the outfit style. Wooden props and hats are cosmetic. Combat weapons, protective helmets, armor and shields must be earned.';
 steps[1].append(builder);
 steps[2].append(label('name'),label('player-color'),preset,status);
 steps[3].append(label('mode'),label('max'),$('solo'),$('host'),$('join').closest('.join-row'));
 oldRaceBox.remove();oldColorBox.remove();
 const actions=make('div','wizard-actions'),back=make('button','','Back'),next=make('button','primary','Next');back.type=next.type='button';back.id='character-back';next.id='character-next';actions.append(back,next);wizard.append(actions);
 const resume=$('saved-campaign-tools');if(resume)resume.classList.add('wizard-resume');
 let active=0;const show=(i,focus=true)=>{active=i;if(i===2)steps[2].append(preview);else builder.append(preview);steps.forEach((n,j)=>n.hidden=j!==i);dots.forEach((n,j)=>{if(j===i)n.setAttribute('aria-current','step');else n.removeAttribute('aria-current');});back.hidden=i===0;next.hidden=i===3;next.textContent=i===2?'Review & play':'Next';if(focus){steps[i].querySelector('select,input,button')?.focus();card.scrollTop=0;}};
 back.onclick=()=>show(active-1);next.onclick=()=>{if(active===2){const name=$('name');if(!name.value.trim()){name.focus();showStatus('Enter an adventurer name first.');return;}}show(active+1);};
 // An unassigned color previews Yellow; choosing a color changes the base immediately.
 // Existing auto-assigned presets remain compatible with multiplayer.
 show(0,false);
}
function showStatus(text){$('character-status').textContent=text;}
export function setupCharacterPicker(raceOptions){
 installWizard();setAppearance(appearanceDefaults($('race').value));
 const apply=p=>{$('name').value=p.name;$('race').value=p.race;raceOptions();$('role').value=p.role;$('sex').value=p.sex;$('player-color').value=p.color;lastRace=p.race;setAppearance(p.appearance);previewCharacter();};
 const load=t=>apply(readPreset(t));
 try{const saved=localStorage.getItem(key);if(saved){load(saved);showStatus('Loaded your saved character.');}}catch{showStatus('Saved character not available; customize a new one.');}
 const later=()=>{clearTimeout(refreshTimer);refreshTimer=setTimeout(previewCharacter,90);};
 for(const field of ['skin','eyes','hair','body','eyestyle','hairstyle','glasses','beard'])$('avatar-'+field).addEventListener('input',later);
 $('name').addEventListener('input',later);$('sex').addEventListener('change',previewCharacter);
 $('race').addEventListener('change',()=>{const old=appearanceDefaults(lastRace),current=currentAppearance();if(current.body.toUpperCase()===old.body.toUpperCase())current.body=appearanceDefaults($('race').value).body;if(current.eyeStyle===old.eyeStyle)current.eyeStyle=appearanceDefaults($('race').value).eyeStyle;lastRace=$('race').value;setAppearance(current);previewCharacter();});
 $('avatar-turn').onclick=()=>{angle=(angle+Math.PI/2)%(Math.PI*2);previewCharacter();};
 $('avatar-reset').onclick=()=>{setAppearance(appearanceDefaults($('race').value));angle=.42;previewCharacter();showStatus('Default look restored.');};
 $('avatar-save').onclick=()=>{
  try{const preset=createPreset(currentCharacter()),data=JSON.stringify(preset,null,2);try{localStorage.setItem(key,data);}catch{}const url=URL.createObjectURL(new Blob([data],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=preset.name.replace(/[^a-z0-9_-]/gi,'_')+'.vault-character.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);showStatus('Character saved on this device and downloaded.');}catch(e){showStatus(e.message);}
 };
 $('avatar-load').onclick=()=>$('avatar-file').click();
 $('avatar-file').onchange=async e=>{const file=e.target.files?.[0];if(!file)return;try{if(file.size>8192)throw Error('Character preset is too large.');load(await file.text());showStatus('Character loaded. Save again to keep it on this device.');}catch(err){showStatus(err.message);}finally{e.target.value='';}};
 previewCharacter();
}
