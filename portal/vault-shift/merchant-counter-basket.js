/**
 * Purpose: build a private multi-item counteroffer, without spending a turn or altering inventory.
 * Arguments: root (DOM element), options (public payable inventory, legal action, callbacks and rendering helpers).
 * Return: void.
 */
export function renderCounterBasket(root,{quote,action,button,node,portrait,icons,invoke,back,accept,deny,coins}){
 const selected=[];
 const label=item=>item?.contents&&item.known?item.contents.replaceAll('-',' '):item?.symbol?item.symbol+' sigil':item?.rank?'rank '+item.rank+' '+item.kind:item?.quality?item.quality+' '+item.kind:String(item?.kind||'item').replaceAll('-',' ');
 const units=row=>row.units?.length?row.units:Array.from({length:row.quantity||1},()=>row.item);
 const chosen=give=>selected.filter(x=>x.give===give).length;
 function draw(){
  root.replaceChildren(node('strong','Choose thy offer from thy belongings'),node('small','Select items to reserve for this offer. Thy possessions remain thine until the bargain is sealed.'));
  const controls=node('div','','market-final-actions');root.append(controls);
  controls.append(button('Make counteroffer','market-basket-submit',()=>invoke({...action,items:selected.map(x=>x.give)}),!selected.length));
  controls.append(button('Accept original offer','market-original-accept',()=>accept&&invoke(accept),!accept));
  if(deny)controls.append(button('Deny and exit','market-cancel',()=>invoke(deny)));
  controls.append(button('Exit counteroffer','market-back',back));
  if(coins)controls.append(button('Offer different coin price','market-pay-coins',coins));
  const available=node('div','','market-stock-list');root.append(available);
  for(const row of quote.payable||[]){
   const all=units(row),count=chosen(row.give),remaining=all.length-count,next=all[count];
   if(!remaining)continue;
   const text=label(next),same=all.slice(count).findIndex(x=>label(x)!==text);
   const quantity=same<0?remaining:same;
   const b=button(text+' ('+quantity+' available)','market-basket-add',()=>{selected.push({give:row.give,label:text});draw();},selected.length>=32);
   b.dataset.give=row.give;const img=portrait(icons,next.kind);if(img)b.prepend(img);available.append(b);
  }
  if(!available.children.length)available.append(node('small','No more available items.'));
  root.append(node('strong','Thy proposed counteroffer'));
  const reserved=node('div','','market-stock-list');root.append(reserved);
  for(const give of new Set(selected.map(x=>x.give))){
   const entries=selected.filter(x=>x.give===give),counts=new Map();
   for(const item of entries)counts.set(item.label,(counts.get(item.label)||0)+1);
   const description=[...counts].map(([name,count])=>name+' ('+count+' offered)').join(', ');
   const b=button(description+' | Remove one','market-basket-remove',()=>{const index=selected.map(x=>x.give).lastIndexOf(give);if(index>=0)selected.splice(index,1);draw();});
   b.dataset.give=give;reserved.append(b);
  }
  if(!selected.length)reserved.append(node('small','No items selected.'));
 }
 draw();
}
