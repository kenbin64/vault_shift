// The splash is a separate page-level state, not a wizard step.
const splash=document.getElementById('startup-splash');
const art=document.getElementById('opening-art');
const status=document.getElementById('startup-status');
const retry=document.getElementById('startup-retry');
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let settled=false;
retry.addEventListener('click',()=>location.reload());
export async function finishStartup(){
 if(settled)return;settled=true;
 // Wait for the actual artwork and model library; hold the completed title for two seconds.
 try{await art.decode();}catch{/* Keep the accessible title/status if artwork cannot decode. */}
 status.textContent='Adventure ready';
 await wait(Math.max(2000,3500-performance.now()));
 splash.classList.add('fade-out');
 await wait(matchMedia('(prefers-reduced-motion: reduce)').matches?0:350);
 splash.hidden=true;
 document.body.classList.remove('startup-loading');
 document.getElementById('lobby').inert=false;
}
export function failStartup(){
 if(settled)return;settled=true;
 status.textContent='Could not load the dungeon models. Please reload the game.';
 retry.hidden=false;
}
