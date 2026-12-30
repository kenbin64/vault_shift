// Native dialogs keep their existing state when a child is shown. A required
// conversation remains foreground even if another asynchronous modal arrives.
const stack=[];
const wired=new WeakSet();
let priorityDialog=null;
function refresh(){
 for(let i=stack.length-1;i>=0;i--)if(!stack[i].open){stack[i].removeAttribute?.('data-modal-suspended');stack.splice(i,1);}
 if(priorityDialog&&!priorityDialog.open)priorityDialog=null;
 const top=stack.at(-1);
 for(const dialog of stack){if(dialog===top)dialog.removeAttribute?.('data-modal-suspended');else dialog.setAttribute('data-modal-suspended','');}
 return top||null;
}
function show(dialog){
 dialog.showModal();stack.push(dialog);
 if(!wired.has(dialog)){wired.add(dialog);dialog.addEventListener('close',refresh);}
 refresh();
}
// Native top-layer order, not z-index, controls visibility and focus. Only the
// priority conversation is briefly re-presented; its pager/listeners survive.
function foreground(dialog){
 if(refresh()===dialog)return;
 if(dialog.open){dialog.close();refresh();}
 show(dialog);
}
export function activeModal(){return refresh();}
export function releaseModalPriority(dialog){if(priorityDialog===dialog)priorityDialog=null;}
export function openModal(dialog,{priority=false,inspectChild=false}={}){
 if(!dialog)return;
 refresh();
 if(priority){foreground(dialog);priorityDialog=dialog;return;}
 if(dialog.open)return;
 const protectedDialog=priorityDialog;
 const focus=protectedDialog?.contains(document.activeElement)?document.activeElement:null;
 // Only an explicit read-only belongings or notes inspection from the required
 // conversation may sit above that dialogue. Other asynchronous modals still
 // defer to priority; the conversation is never closed or acknowledged here.
 const authorizedInspection=inspectChild&&['item-dialog','notes-modal'].includes(dialog.id)&&protectedDialog?.id==='dialogue-modal'&&!!focus;
 show(dialog);
 if(protectedDialog&&!authorizedInspection){foreground(protectedDialog);priorityDialog=protectedDialog;focus?.focus({preventScroll:true});}
}
