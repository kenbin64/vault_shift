// Keep native dialog semantics: suspend a parent instead of closing it when a child opens.
// A suspended quest remains joined; a dice request does not end a turn or exit a quest.
const stack=[];
function refresh(){
 for(let i=stack.length-1;i>=0;i--)if(!stack[i].open){stack[i].removeAttribute?.('data-modal-suspended');stack.splice(i,1);}
 const top=stack.at(-1);
 for(const dialog of stack){if(dialog===top)dialog.removeAttribute?.('data-modal-suspended');else dialog.setAttribute('data-modal-suspended','');}
 return top||null;
}
export function activeModal(){return refresh();}
export function openModal(dialog){
 if(!dialog||dialog.open)return;
 dialog.showModal();stack.push(dialog);refresh();
 dialog.addEventListener('close',()=>refresh(),{once:true});
}
