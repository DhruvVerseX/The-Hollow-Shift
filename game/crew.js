import {MeshBuilder,StandardMaterial,Color3,Engine} from './babylon'
import {TransformNode} from '@babylonjs/core/Meshes/transformNode'
import {texture} from './textures'

export function crewModels(scene){
  const actors=new Map()
  const suit=new StandardMaterial('salvage canvas',scene)
  suit.disableLighting=true;suit.emissiveColor=new Color3(.064,.104,.122)
  const stripe=new StandardMaterial('reflective tape',scene)
  stripe.disableLighting=true;stripe.emissiveColor=new Color3(.48,.61,.63)
  const haze=new StandardMaterial('crew beam',scene)
  haze.disableLighting=true;haze.emissiveColor=new Color3(.57,.72,.84)
  haze.opacityTexture=texture(scene,'beam fade',8,64,(ctx,w,h)=>{
    const grad=ctx.createLinearGradient(0,0,0,h)
    grad.addColorStop(0,'#ffffff00');grad.addColorStop(1,'#ffffff88')
    ctx.fillStyle=grad;ctx.fillRect(0,0,w,h)
  })
  haze.opacityTexture.hasAlpha=true;haze.alphaMode=Engine.ALPHA_ADD;haze.alpha=.42
  function build(){
    const root=new TransformNode('crew',scene)
    function part(parent,x,y,z,width,height,depth,material=suit){
      const m=MeshBuilder.CreateBox('gear',{width,height,depth},scene)
      m.material=material;m.parent=parent;m.position.set(x,y,z)
      return m
    }
    const legs=[-1,1].map(s=>part(root,.108*s,.42,0,.17,.83,.19))
    part(root,0,1.15,0,.49,.75,.31)
    part(root,0,1.29,0,.51,.06,.33,stripe)
    part(root,0,1.68,0,.27,.31,.26)
    part(root,0,1.81,.038,.32,.09,.38,stripe)
    part(root,0,1.2,-.185,.39,.49,.21)
    const aim=new TransformNode('aim',scene);aim.parent=root;aim.position.set(.236,1.34,.16)
    part(aim,0,0,.18,.135,.16,.45)
    const lens=part(aim,0,0,.415,.11,.11,.02,stripe)
    const cone=MeshBuilder.CreateCylinder('beam',{height:5,diameterBottom:.09,diameterTop:2.3,tessellation:12},scene)
    cone.parent=aim;cone.rotation.x=Math.PI/2;cone.position.z=2.93;cone.material=haze
    let phase=0
    return {root,update(p){
      phase+=Math.hypot(root.position.x-p.x,root.position.z-p.z)*4
      root.position.set(p.x,0,p.z);root.rotation.y=p.yaw;root.scaling.y=p.crouched?.58:1
      legs[0].rotation.x=Math.sin(phase)*.3;legs[1].rotation.x=-legs[0].rotation.x
      aim.rotation.x=p.pitch+.18
      cone.setEnabled(p.light);lens.setEnabled(p.light)
    }}
  }
  return (players,local,visible)=>{
    for(const [id,actor] of actors)if(!players[id]||players[id].out||!players[id].connected){
      actor.root.dispose();actors.delete(id)
    }
    for(const [id,p] of Object.entries(players)){
      if(id===local||p.out||!p.connected)continue
      if(!actors.has(id))actors.set(id,build())
      const actor=actors.get(id)
      actor.root.setEnabled(visible(p))
      actor.update(p)
    }
  }
}
