import {figure} from './figures'
import {MeshBuilder,StandardMaterial,Color3,Engine} from './babylon'
import {TransformNode} from '@babylonjs/core/Meshes/transformNode'
import {texture} from './textures'

export function crewModels(scene){
  const actors=new Map()
  const haze=new StandardMaterial('crew beam',scene)
  haze.disableLighting=true;haze.emissiveColor=new Color3(.57,.72,.84)
  haze.opacityTexture=texture(scene,'beam fade',8,64,(ctx,w,h)=>{
    const grad=ctx.createLinearGradient(0,0,0,h)
    grad.addColorStop(0,'#ffffff00');grad.addColorStop(1,'#ffffff88')
    ctx.fillStyle=grad;ctx.fillRect(0,0,w,h)
  })
  haze.opacityTexture.hasAlpha=true;haze.alphaMode=Engine.ALPHA_ADD;haze.alpha=.42
  const shade=new StandardMaterial('floor shadow',scene)
  shade.disableLighting=true;shade.alpha=.74
  function build(extra){
    const {root,pose}=figure(scene,'miner')
    const aim=new TransformNode('aim',scene);aim.parent=root;aim.position.set(0,1.76,.14)
    const cone=MeshBuilder.CreateCylinder('beam',{height:5,diameterBottom:.09,diameterTop:2.3,tessellation:12},scene)
    cone.parent=aim;cone.rotation.x=Math.PI/2;cone.position.z=2.93;cone.material=haze
    const shadow=MeshBuilder.CreateDisc('shadow',{radius:.32,tessellation:12,sideOrientation:2},scene)
    shadow.material=shade;shadow.parent=root;shadow.rotation.x=Math.PI/2;shadow.scaling.y=extra?4:2
    const tag=MeshBuilder.CreatePlane('crew name',{width:1.12,height:.28},scene)
    tag.parent=root;tag.billboardMode=7
    const ink=new StandardMaterial('callsign',scene)
    tag.material=ink;ink.disableLighting=true;ink.emissiveColor=new Color3(.86,.93,1)
    ink.useAlphaFromDiffuseTexture=true
    let phase=0,code
    root.onDisposeObservable.add(()=>ink.dispose(false,true))
    return {root,update(p){
      if(code!==(p.name||p.code)||!ink.diffuseTexture){
        code=p.name||p.code
        ink.diffuseTexture?.dispose()
        ink.diffuseTexture=texture(scene,'name',512,128,c=>{
          c.font='bold 76px Arial';c.textAlign='center'
          c.lineWidth=9;c.strokeStyle='#081015';c.fillStyle='#edf5f7'
          const title=code||'Crew'
          c.strokeText(title,256,91,480);c.fillText(title,256,91,480)
        })
        ink.diffuseTexture.hasAlpha=true
      }
      const d=Math.hypot(root.position.x-p.x,root.position.z-p.z)
      phase+=d*4
      root.position.set(p.x,0,p.z);root.rotation.y=p.yaw
      pose(Math.sin(phase)*Math.min(1,d*28),p.crouched?1:0)
      tag.position.y=p.crouched?1.65:2.13
      aim.position.y=p.crouched?1.28:1.76
      shadow.position.set(0,.049,-.46)
      aim.rotation.x=p.pitch+.18
      cone.setEnabled(p.light)
    }}
  }
  return (players,local,visible)=>{
    for(const [id,actor] of actors)if(!players[id]||players[id].out||!players[id].connected){
      actor.root.dispose();actors.delete(id)
    }
    for(const [id,p] of Object.entries(players)){
      if(id===local||p.out||!p.connected)continue
      if(!actors.has(id))actors.set(id,build(p.extra))
      const actor=actors.get(id)
      actor.root.setEnabled(visible(p))
      actor.update(p)
    }
  }
}
