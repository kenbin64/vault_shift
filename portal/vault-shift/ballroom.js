import * as T from 'three'
// Paired dancers orbit an open center. Each couple turns on a separate local axis.
export function ballroom(parent){
 const groups=[],palette=[0x8b2150,0x186b78,0x6443a8,0x234576,0xab482d,0x216848]
 const sphere=new T.SphereGeometry(1,12,9)
 const gold=new T.MeshStandardMaterial({color:0xffd581,metalness:.48,roughness:.34,emissive:0x563306})
 const dark=new T.MeshStandardMaterial({color:0x12132a})
 function mesh(root,shape,mat,x,y,z){
  const obj=new T.Mesh(shape,mat);obj.position.set(x,y,z);root.add(obj);return obj
 }
 function oval(root,mat,x,y,z,w,h,d){
  mesh(root,sphere,mat,x,y,z).scale.set(w,h,d)
 }
 const floor=mesh(parent,new T.CylinderGeometry(2.96,3,.05,48),dark,0,.19,0)
 for(const radius of [1.18,2.85])mesh(floor,new T.TorusGeometry(radius,.022,6,56),gold,0,.04,0).rotation.x=Math.PI/2
 for(let i=0;i<8;i++){
  const pair=new T.Group();parent.add(pair);groups.push(pair)
  for(let j=0;j<2;j++){
   const body=new T.Group();pair.add(body);body.position.z=j?.28:-.28;body.rotation.y=j?Math.PI:0;body.scale.set(.6,1,.6)
   const satin=new T.MeshStandardMaterial({color:palette[(i+3*j)%6],roughness:.42})
   const skin=new T.MeshStandardMaterial({color:[0xb4714c,0xf4bd93,0x86533a][(i+j)%3]})
   mesh(body,new T.CylinderGeometry(.16,j?.29:.43,.64,14),satin,0,.33,0)
   oval(body,satin,0,.78,0,.23,.29,.17)
   oval(body,skin,0,1.17,0,.18,.21,.17)
   oval(body,dark,0,1.28,-.045,.2,.15,.18)
   for(const side of [-1,1]){
    oval(body,gold,side*.089,1.2,.145,.121,.074,.049)
    oval(body,dark,side*.084,1.2,.19,.041,.025,.012)
    oval(body,satin,side*.25,.86,.19,.075,.079,.29)
    oval(body,skin,side*.25,.86,.44,.067,.068,.065)
   }
   oval(body,gold,.14,1.46,0,.047,.17,.04)
  }
 }
 const lamp=new T.PointLight(0xffc178,28,14);lamp.position.set(0,3,0);parent.add(lamp)
 return (ms,state,actors,center)=>groups.forEach((g,i)=>{
  const guest=state.players.find(p=>p.level===4&&p.pos===24&&p.dance?.partner===i)
  const actor=guest&&actors.get(guest.id)
  const dancer=g.children[i%2];g.children[0].visible=!actor||dancer===g.children[0];g.children[1].visible=!actor||dancer===g.children[1]
  if(actor){
   const t=Math.max(0,Date.now()+state.clockOffset-guest.dance.start)/6000
   const a=t*2*Math.PI
   const x=Math.cos(a),z=Math.sin(a)
   // Both models face +Z locally; account for the selected dancer's local yaw.
   g.position.set(.65*x,.24,.65*z);g.rotation.y=Math.atan2(-x,-z)-dancer.rotation.y
   const origin=parent.getWorldPosition(new T.Vector3())
   const radial=parent.localToWorld(new T.Vector3(x,0,z)).sub(origin).normalize()
   const guestPosition=origin.clone().addScaledVector(radial,-1.3)
   const partnerPosition=dancer.getWorldPosition(new T.Vector3())
   const actorParent=actor.group.parent
   if(actorParent){actorParent.worldToLocal(guestPosition);actorParent.worldToLocal(partnerPosition)}
   actor.group.position.set(guestPosition.x,actor.target.y,guestPosition.z)
   actor.group.rotation.y=Math.atan2(partnerPosition.x-guestPosition.x,partnerPosition.z-guestPosition.z)
   return
  }
  const t=ms*.001,a=i*Math.PI/4+t*.13,r=2.06+.16*Math.sin(1.4*t+i)
  g.position.set(r*Math.cos(a),.23+.025*Math.sin(3*t+i),r*Math.sin(a))
  g.rotation.y=a+t*.76+.18*Math.sin(t*2+i)
 })
}
