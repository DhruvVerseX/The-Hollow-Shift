import {LoadAssetContainerAsync} from '@babylonjs/core/Loading/sceneLoader'
import '@babylonjs/loaders/glTF/glTFFileLoader'
import '@babylonjs/loaders/glTF/2.0/glTFLoader'
import {TransformNode} from '@babylonjs/core/Meshes/transformNode'
import {texture} from './textures'
import {Color3,MeshBuilder,StandardMaterial} from './babylon'
import {clear,distance} from './sim/navigation.mjs'

const libraries=new WeakMap()
const clamp=x=>Math.min(1,Math.max(0,x))

// The two CC0 models are unrigged. Give each instance its own deformable
// geometry, while sharing the compressed files, materials and GPU textures.
export function figure(scene,name){
  const root=new TransformNode(name,scene)
  if(!libraries.has(scene))libraries.set(scene,{})
  const library=libraries.get(scene)
  const ghost=name==='greta'
  let pose=()=>{}
  library[name]??=LoadAssetContainerAsync('/assets/'+name+'.glb',scene)
  library[name].then(container=>{
    if(root.isDisposed())return
    const instance=container.instantiateModelsToScene(n=>name+' '+n,false,{doNotInstantiate:true})
    const axis=instance.rootNodes[0]
    axis.parent=root
    const body=axis.getChildMeshes()[0]
    body.makeGeometryUnique()
    const mat=body.material
    mat.emissiveTexture=mat.albedoTexture
    mat.emissiveColor=ghost?new Color3(.26,.34,.39):new Color3(.16,.21,.25)
    mat.directIntensity=.18
    const rest=body.getVerticesData('position').slice(),v=rest.slice()
    body.setVerticesData('position',v,true)
    axis.position.y=-body.getBoundingInfo().boundingBox.minimum.y
    pose=(stride,bend)=>{
      for(let i=0;i<v.length;i+=3){
        const x=rest[i],y=rest[i+1],z=rest[i+2]
        if(ghost){
          const hair=clamp((y-.44)*4),hem=clamp(-y*1.6)
          v[i]=x+(y-.62)*hair*bend+hem*stride*.045
          v[i+1]=y-x*hair*bend
          v[i+2]=z+hair*Math.abs(bend)*.18+hem*stride*x*.35
        }else{
          const leg=clamp(-y*1.14),arm=clamp((Math.abs(x)-.21)*9)*clamp((.55-y)*2)
          const swing=stride*Math.sign(x)
          v[i+2]=z+swing*(leg*.32-arm*.18)
          v[i+1]=y+leg*(Math.max(0,swing)*.08+Math.abs(stride)*.035)-bend*clamp(y+.9)*.48
        }
      }
      body.updateVerticesData('position',v)
    }
  }).catch(error=>console.error('Could not load '+name,error))
  return {root,pose:(...args)=>pose(...args)}
}

export function apparition(scene,cam,mill){
  const {root,pose}=figure(scene,'greta')
  const eyes=new TransformNode('under the veil',scene)
  eyes.parent=root
  const iris=new StandardMaterial('clouded eyes',scene)
  iris.disableLighting=true
  iris.emissiveColor=new Color3(.56,.68,.75)
  iris.diffuseTexture=texture(scene,'eye',128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,62)
    for(const [r,col] of [[0,'#112025'],[.14,'#1a2b31'],[.19,'#e6e5cc'],[.36,'#97a7a4'],[.45,'#27363b'],[.48,'#727875'],[.75,'#232122'],[1,'#030305']])g.addColorStop(r,col)
    c.fillStyle=g;c.fillRect(0,0,128,128)
    for(let x=0;x<128;x++){
      const edge=30+Math.pow((x-64)/12,2)+Math.sin(x*3)*3
      c.fillStyle='#020406'
      c.fillRect(x,0,1,edge);c.fillRect(x,137-edge,1,edge)
    }
    c.fillStyle='white';c.beginPath();c.arc(54,56,5,0,Math.PI*2);c.fill()
  })
  for(const sign of [-1,1]){
    const eye=MeshBuilder.CreatePlane('glint',{width:.044,height:.021},scene)
    eye.parent=eyes;eye.material=iris;eye.rotation.y=Math.PI
    eye.position.x=sign*.029;eye.rotation.z=sign*.1
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let time=0,tilt=0,until=0,ready=0,dead=false,near=false
  function hide(){
    root.setEnabled(false);root.parent=null
    document.body.classList.remove('seized')
    dead=near=false;until=ready=time=0
  }
  hide()
  return {hide,draw(view,dt,now){
    const p=view.player,g=view.ghosts.find(g=>g.active)
    const caught=p.out&&!view.ending&&view.phase!=='dawn'
    const close=g&&g.state==='Hunt'&&g.target===view.localId&&distance(p,g)<3.2&&clear(view.world,p,g)
    if(!reduced.matches&&!view.paused){
      if(caught&&!dead)until=now+830
      else if(close&&!near&&!caught&&now>ready){until=now+235;ready=now+45000}
    }
    near=close;dead=caught
    const scare=now<until&&!view.paused
    document.body.classList.toggle('seized',scare&&caught)
    root.setEnabled(scare||Boolean(!caught&&g&&mill.inView(g)))
    if(!root.isEnabled())return
    if(!view.paused)time+=dt
    eyes.setEnabled(scare||g?.state==='Hunt')
    if(scare){
      const t=1-(until-now)/(caught?830:235)
      root.parent=cam
      root.position.set(.19*.19*Math.cos(t*7)+.007*Math.sin(t*18),-1.755,.406+1.12*Math.pow(1-t,6))
      root.rotation.set(0,Math.PI,.035*Math.sin(t*26))
      const bend=.19*Math.cos(t*7)
      eyes.position.set(.19*bend,1.755,.155+Math.abs(bend)*.18)
      eyes.rotation.z=-bend
      pose(0,bend)
      return
    }
    root.parent=null
    const hunt=g.state==='Hunt'
    root.position.set(g.x,.055+.039*Math.sin(time*2.3),g.z)
    root.rotation.set(hunt?.095:0,g.yaw,0)
    const target=hunt?-.35:g.state==='Search'?.49:Math.sin(time*.91)*.115
    tilt+=(target-tilt)*Math.min(1,dt*14)
    eyes.position.set(.19*tilt,1.755,.155+Math.abs(tilt)*.18)
    eyes.rotation.z=-tilt
    pose(Math.sin(time*(hunt?9:3)),tilt)
  }}
}
