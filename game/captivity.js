import {Plane} from '@babylonjs/core/Maths/math.plane'
import {TransformNode} from '@babylonjs/core/Meshes/transformNode'
import {hallDoor,door,nearLock,nearPick,needle,target,tolerance,PICK,SEARCH,OPEN} from './sim/cell.mjs'

const $=id=>document.getElementById(id)
export function captivity(kit,playerCam){
  const {scene,cam,box,rod,mat,light,black,steel,amber,red,brick,cement}=kit
  const paint=mat('cell paint','#42605f','concrete_floor_02')
  const glow=mat('daylight','#81cbf8',null,1.15)
  const brass=mat('brass','#ffbc53',null,.65)
  scene.autoClear=false
  cam.fov=playerCam.fov
  box(cement,0,-.11,2.5,5,.22,5.5)
  box(steel,0,.018,door.z+.13,1.65,.036,.58)
  box(cement,0,3.37,3,5,.22,7)
  box(brick,0,1.65,-.1,5,3.3,.2)
  for(const s of [-1,1]){
    box(brick,s*2.43,1.65,2.5,.18,3.3,5.2)
    box(paint,s*2.32,.59,2.5,.11,1.18,5)
    box(brick,s*1.59,1.65,5.12,1.61,3.3,.24)
    box(steel,s*.82,1.24,4.99,.093,2.48,.22)
    rod(steel,2.14,1.61,3.72+s*.17,.094,3.24)
    for(const y of [.4,1.55,2.89])rod(black,2.14,y,3.72+s*.17,.12,.09)
    for(const z of [.53,2.32])rod(black,1.96+s*.35,.34,z,.043,.68)
  }
  box(brick,0,2.89,5.11,1.64,.86,.24)
  box(black,0,2.51,4.98,1.78,.15,.22)
  box(red,0,2.72,4.86,.4,.08,.11)
  box(steel,1.96,.69,1.43,.85,.09,2.19)
  box(paint,1.96,.85,1.43,.84,.23,2.17)
  box(cement,1.96,1.041,.69,.69,.14,.41).rotation.y=.13
  box(glow,2.31,2.54,1.44,.09,.64,1.42)
  for(let i=0;i<=6;i++)box(black,2.22,2.54,.74+i*.234,.065,.77,.05)
  for(const y of [2.18,2.91])box(steel,2.27,y,1.44,.31,.11,1.61)
  // A steel door with an exterior bolt visible through the barred hatch.
  const hinge=new TransformNode('cell door',scene);hinge.position.set(-.78,0,5.04)
  box(paint,.78,.68,0,1.56,1.36,.114,hinge)
  box(paint,.78,2.16,0,1.56,.54,.114,hinge)
  for(const x of [.165,1.395])box(paint,x,1.625,0,.33,.53,.114,hinge)
  for(let i=0;i<7;i++)box(steel,.39+i*.13,1.625,0,.045,.53,.06,hinge)
  for(const y of [.22,1.32,1.93,2.28])box(steel,.78,y,-.071,1.54,.055,.033,hinge)
  const bolt=box(steel,.64,1.49,5.17,1.28,.13,.12)
  box(black,1.27,1.16,-.097,.21,.29,.12,hinge)
  box(brass,1.27,1.17,-.165,.101,.13,.02,hinge)
  box(black,1.27,1.17,-.178,.021,.066,.01,hinge)
  for(const z of [1.66,2.5])for(const x of [-2.16,-1.35])rod(steel,x,.42,z,.038,.84)
  box(steel,-1.77,.89,2.08,1.04,.103,1.06)
  box(black,-1.8,1,2.48,.85,.12,.22)
  rod(black,-2.03,1.36,2.47,.024,.71)
  box(black,-1.84,1.71,2.47,.46,.105,.19)
  box(amber,-1.84,1.646,2.47,.43,.027,.17)
  const pick=new TransformNode('lockpick',scene);pick.position.set(-1.5,.965,2.08)
  box(black,0,0,-.076,.059,.033,.24,pick)
  box(brass,0,0,.145,.023,.024,.211,pick)
  box(brass,.017,0,.251,.046,.02,.019,pick)
  for(const z of [-.143,-.024])box(brass,0,0,z,.061,.034,.016,pick)
  pick.rotation.y=-.53
  light(-1.75,1.48,2.24,'#ffb761',1.84,3.9)
  light(1.97,2.36,1.58,'#70bff9',1.41,5.9)
  light(0,2.49,4.38,'#ff4824',1.23,3.65)
  light(.5,1.5,5.85,'#c6ecff',1.2,2.4)
  let angle=0
  // Render the mill from the matching point behind the east wall. Clip its
  // duplicate door and let the cell walls and moving door mask the hall.
  const plane=new Plane(1,0,0,-(hallDoor.x-.35))
  const savedPosition=playerCam.position.clone()
  function background(){
    const hall=playerCam.getScene(),previous=hall.clipPlane
    savedPosition.copyFrom(playerCam.position)
    const yaw=playerCam.rotation.y
    try{
      playerCam.position.set(hallDoor.x+door.z-cam.position.z,cam.position.y,hallDoor.z+cam.position.x)
      playerCam.rotation.y=yaw-Math.PI/2
      hall.clipPlane=plane
      hall.render()
    }finally{
      hall.clipPlane=previous
      playerCam.position.copyFrom(savedPosition)
      playerCam.rotation.y=yaw
    }
  }
  return {background,frame({player:p,tick},dt){
    cam.position.set(playerCam.position.x,1.6,playerCam.position.z)
    cam.rotation.copyFrom(playerCam.rotation)
    pick.setEnabled(p.cell===SEARCH)
    const open=p.cell===OPEN,atDoor=nearLock(p),take=p.cell===SEARCH&&nearPick(p)
    const picking=p.cell>=PICK&&!open&&atDoor
    if(open)angle=Math.min(1,angle+dt*2.7)
    bolt.position.x=.64+Math.min(1,angle*4)*1.38
    hinge.rotation.y=-1.55*angle
    $('tumbler').hidden=!picking
    $('pickAction').disabled=!picking&&!take
    const hint=open?'Walk through the door':take?'Take lockpick':p.cell===SEARCH?
      'Locked from outside. Find the lockpick.':picking?'Press when the needle is in gold':'Lockpick found. Approach the door.'
    if($('cellHint').textContent!==hint)$('cellHint').textContent=hint
    if(picking){
      const n=p.cell-PICK
      $('pins').textContent='◆'.repeat(n)+'◇'.repeat(3-n)
      $('zone').style.left=(target(p.cell)-tolerance)*100+'%'
      $('zone').style.width=2*tolerance*100+'%'
      $('needle').style.left=needle(tick)*100+'%'
    }
  }}
}
