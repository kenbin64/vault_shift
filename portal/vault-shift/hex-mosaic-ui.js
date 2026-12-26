// Accessible SVG fragments rendered from public, currently oriented edges only.
const SVG='http://www.w3.org/2000/svg',R=52,MID=R*Math.sqrt(3)/2;
const angles=['east','southeast','southwest','west','northwest','northeast'];
const motifs=[null,{name:'gold circle',color:'#e9b957',glyph:'circle'},{name:'jade triangle',color:'#64d4bc',glyph:'triangle'},{name:'violet diamond',color:'#cba8f3',glyph:'diamond'},{name:'rose double bar',color:'#f08a96',glyph:'bar'}];
const node=(tag,text,cls)=>{const x=document.createElement(tag);if(text)x.textContent=text;if(cls)x.className=cls;return x;};
function svg(tag,attrs={}){const x=document.createElementNS(SVG,tag);for(const [k,v] of Object.entries(attrs))x.setAttribute(k,String(v));return x;}
const point=(r,a)=>[r*Math.cos(a),r*Math.sin(a)];
function polygon(r,n,angle=0){return Array.from({length:n},(_,i)=>point(r,angle+2*Math.PI*i/n).map(x=>x.toFixed(3)).join(',')).join(' ');}
function fragment(t){
 const x=svg('svg',{viewBox:'-54 -54 108 108','aria-hidden':'true',focusable:'false'});
 x.append(svg('polygon',{points:polygon(R,6,-Math.PI/2),fill:'#20303b',stroke:'#a98b58','stroke-width':1.5}));
 x.append(svg('polygon',{points:polygon(43,6,-Math.PI/2),fill:'none',stroke:'#2f4351','stroke-width':1}));
 const active=t.edges.filter(Boolean);
 for(let d=0;d<6;d++){
  const m=motifs[t.edges[d]];if(!m)continue;const a=d*Math.PI/3,[ex,ey]=point(MID,a),[ix,iy]=point(10,a),[gx,gy]=point(29,a);
  x.append(svg('path',{d:`M ${ex} ${ey} Q ${gx} ${gy} ${ix} ${iy}`,fill:'none',stroke:m.color,'stroke-width':5,'stroke-linecap':'butt'}));
  const g=svg('g',{transform:`translate(${gx} ${gy}) rotate(${d*60})`,fill:'#20303b',stroke:m.color,'stroke-width':2.5});
  if(m.glyph==='circle')g.append(svg('circle',{r:5}));
  else if(m.glyph==='triangle')g.append(svg('polygon',{points:'-4,-6 6,0 -4,6'}));
  else if(m.glyph==='diamond')g.append(svg('polygon',{points:'-6,0 0,-5 6,0 0,5'}));
  else g.append(svg('path',{d:'M -3 -6 V 6 M 3 -6 V 6'}));
  x.append(g);
 }
 x.append(svg('circle',{r:10,fill:active.length?'#243744':'#182831',stroke:'#d5b574','stroke-width':2.2}));
 x.append(svg('circle',{r:3,fill:'#ddc38e'}));return x;
}
export function renderMosaic(dialog,q,actions,takeAction,blocked){
 dialog.append(node('p','Rotate the 19 engraved hexes to reconnect the complete geometric pattern. Every colored line must meet the same color and symbol on its neighboring hex. No lines may lead off the outer edge.','mosaic-instructions'));
 const status=node('p',`${q.progress.matched} of ${q.progress.total} connections aligned. Each clockwise rotation spends one turn.`,'mosaic-progress');status.setAttribute('aria-live','polite');dialog.append(status);
 const board=node('div',null,'mosaic-board');board.setAttribute('role','group');board.setAttribute('aria-label','Rotating geometric hex puzzle');
 const pts=q.tiles.map(t=>({t,x:Math.sqrt(3)*(t.q+t.r/2)*R,y:1.5*t.r*R}));const minX=Math.min(...pts.map(p=>p.x))-R-2,maxX=Math.max(...pts.map(p=>p.x))+R+2,minY=Math.min(...pts.map(p=>p.y))-R-2,maxY=Math.max(...pts.map(p=>p.y))+R+2;
 const w=maxX-minX,h=maxY-minY;board.style.aspectRatio=`${w}/${h}`;
 for(const {t,x,y} of pts){const b=node('button',null,'mosaic-tile');b.type='button';b.dataset.mosaicTile=String(t.id);b.style.left=`${(x-minX)/w*100}%`;b.style.top=`${(y-minY)/h*100}%`;b.style.width=`${108/w*100}%`;
  const action=actions.find(a=>a.kind==='side-mosaic-turn'&&a.to===t.id);b.disabled=!!blocked||!action;
  b.setAttribute('aria-label',`Rotate hex ${t.id+1}, row ${t.r+q.radius+1}. ${t.edges.map((v,d)=>`${angles[d]} ${v?motifs[v].name:'blank'}`).join(', ')}`);b.append(fragment(t));b.onclick=()=>{if(!b.disabled)takeAction(action)};board.append(b);}
 dialog.append(board,node('p','Match both colors and their engraved symbols: circle, triangle, diamond and double bars. Blank edges must remain blank. Use Tab and Enter to rotate with the keyboard.','mosaic-legend'));
}