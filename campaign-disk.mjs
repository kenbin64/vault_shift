import fs from 'node:fs';
import path from 'node:path';
// The folder is intentionally outside the site's served assets. No route exposes saved games.
export function diskCampaigns(directory){
 const root=path.resolve(directory);const file=code=>{if(!/^[0-9A-F]{10}$/.test(code))throw Error('Invalid campaign code');return path.join(root,code+'.json')};
 return {
  load(code){const p=file(code);if(!fs.existsSync(p))return null;if(fs.statSync(p).size>8*1024*1024)throw Error('Campaign save is too large.');const s=JSON.parse(fs.readFileSync(p,'utf8'));if(s.code!==code||s.paused!==true||!s.game)throw Error('Invalid campaign save.');return s;},
  save(code,room){fs.mkdirSync(root,{recursive:true});const p=file(code),tmp=p+'.tmp';fs.writeFileSync(tmp,JSON.stringify(room),{encoding:'utf8',mode:0o600});fs.renameSync(tmp,p);},
  remove(code){const p=file(code);if(fs.existsSync(p))fs.unlinkSync(p);}
 };
}
