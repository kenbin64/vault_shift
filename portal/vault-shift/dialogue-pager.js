/** Split dialogue at word boundaries; presentation state never changes the game turn. */
export function dialoguePages(text,limit=150){
 const words=String(text??'').trim().split(/\s+/u).filter(Boolean),pages=[];
 let page='';
 for(const word of words){
  if(page&&page.length+word.length+1>limit){pages.push(page);page='';}
  page+=(page?' ':'')+word;
 }
 if(page)pages.push(page);
 return pages.length?pages:[''];
}
export class DialoguePager{
 constructor(text,previous,next,count){this.text=text;this.previous=previous;this.next=next;this.count=count;this.index=0;this.key=null;this.pages=[''];previous.onclick=()=>this.move(-1);next.onclick=()=>this.move(1);}
 update(speech){const key=speech?JSON.stringify([speech.actor,speech.revision,speech.speaker,speech.text]):null;if(key!==this.key){this.key=key;this.pages=dialoguePages(speech?.text);this.index=0;}this.draw();}
 move(delta){this.index=Math.max(0,Math.min(this.pages.length-1,this.index+delta));this.draw();}
 draw(){const paged=this.pages.length>1;this.text.textContent=this.pages[this.index];this.previous.hidden=!paged;this.next.hidden=!paged;this.count.hidden=!paged;this.previous.disabled=this.index===0;this.next.disabled=this.index===this.pages.length-1;this.count.textContent=(this.index+1)+' / '+this.pages.length;}
}