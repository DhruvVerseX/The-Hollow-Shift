import {texture,random} from './textures'
import {TransformNode} from '@babylonjs/core/Meshes/transformNode'
import {MeshBuilder,StandardMaterial,Color3,Mesh} from './babylon'

export function hands(scene,cam,build){
  const rig=new TransformNode('hands',scene)
  rig.parent=cam
  const grain=texture(scene,'worn leather',128,128,c=>{
    const rand=random(42)
    for(let i=0;i<128*128;i++){
      const y=i>>7,x=i%128
      const light=32+Math.sin(y/128*Math.PI)*125+rand()*74
      c.fillStyle='rgb('+light+','+light+','+light+')'
      c.fillRect(x,y,1,1)
    }
  })
  const palette=new Map()
  function material(hex){
    if(!palette.has(hex)){
      const m=new StandardMaterial(hex,scene)
      m.disableLighting=true;m.emissiveColor=Color3.FromHexString(hex).scale(1.65);m.diffuseTexture=grain
      palette.set(hex,m)
    }
    return palette.get(hex)
  }
  function glove(side){
    const grip=new TransformNode('grip',scene)
    grip.parent=rig
    const parts=[]
    function shape(color,x,y,z,w,h,d,angle=0,tube=false){
      const mesh=tube?MeshBuilder.CreateCylinder('band',{diameterTop:w,diameterBottom:d,height:h,tessellation:24},scene):
        MeshBuilder.CreateSphere('leather',{diameterX:w,diameterY:h,diameterZ:d,segments:10},scene)
      mesh.material=material(color);mesh.position.set(x*side,y,z)
      mesh.rotation.z=angle*side;parts.push(mesh)
      return mesh
    }
    const leather='#201b18',edge='#40362e',coat='#0d1a21'
    shape(coat,.071,-.108,-.119,.145,.32,.18,.5,true).rotation.x=.91
    for(let i=0;i<5;i++)shape(i===2?'#95703d':i%2?'#14252c':coat,.044+i*.005,-.061-i*.008,-.066-i*.011,.143,.017,.14,.48,true).rotation.x=.91
    shape(leather,.042,-.008,-.009,.094,.124,.112,.16)
    for(let i=0;i<4;i++){
      const y=.038-i*.025
      shape(edge,.007,y,.044,.112-i*.006,.031,.044,.05)
      shape(leather,-.032,y,.021,.036,.029,.07)
      shape('#342b23',-.032,y,-.006,.031,.028,.031)
    }
    shape(edge,.003,.024,-.043,.105,.041,.048,-.47)
    shape('#534236',-.032,.04,-.041,.046,.034,.041,-.32)
    if(side===1){
      for(const [z,r,h,col] of [[0,.062,.28,'#101619'],[.124,.092,.071,'#242e32'],[.16,.096,.012,'#536066'],[-.14,.071,.027,'#242e32']]){
        shape(col,0,.04,z,r,h,r,0,true).rotation.x=Math.PI/2
      }
      for(let j=0;j<7;j++)shape('#080e11',0,.04,.093+j*.008,.094,.004,.094,0,true).rotation.x=Math.PI/2
    }
    const mesh=Mesh.MergeMeshes(parts,true,true,undefined,false,true)
    mesh.parent=grip;mesh.renderingGroupId=2;mesh.isPickable=false
    return grip
  }
  const right=glove(1),left=glove(-1)
  let held,kind,change=0
  rig.setEnabled(false)
  return {hide:()=>rig.setEnabled(false),draw(p,item){
    rig.setEnabled(!p.out)
    const t=performance.now()*.001,pace=p.sprinting?12:2.8
    if(kind!==item?.kind){
      held?.dispose();kind=item?.kind;change=t
      if(kind){
        held=build(kind);held.parent=left
        held.scaling.setAll(kind==='ledger'?.52:kind==='battery'?.55:.62)
        held.position.set(kind==='ledger'?.055:0,kind==='key'?.035:.058,0)
        held.rotation.set(-.21,.34,kind==='key'?1.2:-.12)
        for(const m of [held,...held.getChildMeshes()])m.renderingGroupId=2
      }
    }
    const x=Math.min(.265,.23*scene.getEngine().getAspectRatio(cam))
    const sway=Math.sin(t*pace)*(p.sprinting?.016:.003)
    right.position.set(x+sway,-.194+sway,.402)
    right.rotation.set(-.15,-.27,-.32)
    left.position.set(-x+sway,(kind?-.184:-.25)-sway-.22*Math.max(0,1-(t-change)*5),.422)
    left.rotation.set(.06,.26,.18)
  }}
}
