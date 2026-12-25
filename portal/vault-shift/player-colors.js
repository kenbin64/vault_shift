// Match the shared FastTrack palette exactly, including its Orange/brown hue.
export const PLAYER_COLORS=['#FFC000','#0050B5','#CC0000','#4B0082','#A0522D','#006400'];
export const COLOR_NAMES=['Yellow','Blue','Red','Purple','Orange','Green'];
export function choosePlayerColor(requested,roster=[]){const used=new Set(roster.map(p=>p.color));if(requested&&(!PLAYER_COLORS.includes(requested)||used.has(requested)))throw Error('Choose an available player color.');return requested||PLAYER_COLORS.find(c=>!used.has(c));}
export const avatarKey=p=>`${p.race||'Human'}:${p.role}`;
