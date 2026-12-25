// Point-up hexagon board. Each side uses a distinct bit; opposite sides are three steps apart.
export const SIZE=5, COUNT=SIZE*SIZE, TURN=6, ALL_SIDES=63;
export const DIRECTIONS=[
 ['east','E',1,0,2],['southeast','SE',0,1,4],['southwest','SW',-1,1,16],
 ['west','W',-1,0,8],['northwest','NW',0,-1,1],['northeast','NE',1,-1,32]
].map(([name,short,dq,dr,bit],i)=>Object.freeze({name,short,dq,dr,bit,angle:i*Math.PI/3,back:[8,1,32,2,4,16][i]}));
export function coordinates(id){const r=Math.floor(id/SIZE),c=id%SIZE;return {q:c-Math.floor(r/2),r,c};}
export function edge(id,d){
 if(!Number.isInteger(id)||id<0||id>=COUNT||!d)return null;
 const {q,r}=coordinates(id),row=r+d.dr,col=q+d.dq+Math.floor(row/2);
 return row>=0&&row<SIZE&&col>=0&&col<SIZE?row*SIZE+col:null;
}
export function near(a,b){const aa=coordinates(a),bb=coordinates(b),q=aa.q-bb.q,r=aa.r-bb.r;return Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r));}
export function heading(a,b){return DIRECTIONS.find(d=>edge(a,d)===b);}
export function rotateMask(mask,n){
 const steps=((n%TURN)+TURN)%TURN;
 return DIRECTIONS.reduce((value,d,i)=>mask&d.bit?value|DIRECTIONS[(i+steps)%TURN].bit:value,0);
}
// Rendering only: rules still use tile IDs, six edges and the same masks.
export const ROOM_SCALE=1.48, APOTHEM=2.35*ROOM_SCALE, SPACING=2*APOTHEM+.09;
export function actorSlot(index,total,grandScale=1){
 if(total<=1)return {x:0,z:0};
 const inner=total<=6||index<6, n=inner?Math.min(total,6):total-6;
 const angle=(inner?index:index-6)*2*Math.PI/n+(inner?Math.PI/4:Math.PI/12);
 const r=(inner?1.30:2.42)*Math.min(grandScale,1.45);
 return {x:r*Math.cos(angle),z:r*Math.sin(angle)};
}
export function world(id){const {r,c}=coordinates(id);return {x:(c+(r%2)*.5-(SIZE-1)/2)*SPACING,z:(r-(SIZE-1)/2)*SPACING*Math.sqrt(3)/2};}

// The coordinate grid is a bound, not proof that a chamber occupies a coordinate.
export function chamberNeighbor(board,id,d){
 if(board?.[id]?.id!==id||board[id].void)return null;
 const next=edge(id,d);
 return next!==null&&board[next]?.id===next&&!board[next].void?next:null;
}
export function exteriorSides(board,id){
 return board?.[id]?.id===id&&!board[id].void?DIRECTIONS.filter(d=>chamberNeighbor(board,id,d)===null):[];
}
