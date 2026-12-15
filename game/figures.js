import {LoadAssetContainerAsync} from '@babylonjs/core/Loading/sceneLoader'
import '@babylonjs/loaders/glTF/glTFFileLoader'
import '@babylonjs/loaders/glTF/2.0/glTFLoader'
import {TransformNode} from '@babylonjs/core/Meshes/transformNode'
import {Texture} from '@babylonjs/core/Materials/Textures/texture'
import {Color3,Mesh,StandardMaterial} from './babylon'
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
          v[i]=x-(y-.62)*hair*bend+hem*stride*.045
          v[i+1]=y+x*hair*bend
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

export function apparition(scene,cam,mill,audio){
  const {root,pose}=figure(scene,'greta')
  // Model the brow, bridge and recessed mouth on a curved facial shell.
  const face=new Mesh('Greta • veil',scene)
  face.parent=root;face.isPickable=false
  const uv=[],vertices=[],indices=[]
  for(let j=0;j<=48;j++)for(let i=0;i<=48;i++){
    const u=i/48,v=j/48,x=u*2-1,y=v*2-1
    const ridge=(a,b,w,h)=>Math.exp(-(((x-a)/w)**2+((y-b)/h)**2))
    const depth=.168-.048*x*x-.027*y*y+.019*ridge(0,.08,.12,.22)
      -.012*ridge(0,-.36,.19,.14)-.009*ridge(Math.sign(x)*.31,.43,.17,.11)
    vertices.push(x*.112*(1-.14*y*y),y*.139,depth)
    uv.push(u,v)
    const n=j*49+i
    if(i&&j)indices.push(n-50,n-49,n,n-50,n,n-1)
  }
  face.setVerticesData('position',vertices);face.setVerticesData('uv',uv);face.setIndices(indices)
  const skin=new StandardMaterial('cold skin',scene)
  skin.disableLighting=true;skin.backFaceCulling=false
  skin.diffuseTexture=new Texture('/assets/veil.png',scene)
  skin.emissiveColor=new Color3(.83,.91,1)
  face.material=skin
  function turn(bend,swing){
    face.position.set(.15*bend,1.72,Math.abs(bend)*.18)
    face.rotation.z=-bend
    pose(swing,bend)
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let time=0,tilt=0,until=0,ready=0,dead=false,near=false
  function hide(){
    root.setEnabled(false);root.parent=null
    document.body.classList.remove('seized','ambushed')
    dead=near=false;until=ready=time=0
  }
  hide()
  return {hide,draw(view,dt,now,glimpse){
    const p=view.player,g=view.ghosts.find(g=>g.active)
    const caught=view.sequence!=='cell'&&p.out&&!view.ending&&view.phase!=='dawn'
    const close=view.sequence!=='cell'&&g&&g.state==='Hunt'&&g.target===view.localId&&distance(p,g)<3.2&&clear(view.world,p,g)
    if(caught&&!dead&&!view.paused)audio.scare(true)
    if(!reduced.matches&&!view.paused){
      if(caught&&!dead)until=now+830
      else if(close&&!near&&!caught&&now>ready){ready=now+45000;audio.scare(false)}
    }
    near=close;dead=caught
    const scare=now<until&&!view.paused
    const rush=!scare&&!caught&&!view.paused&&ready-now>44650
    document.body.classList.toggle('ambushed',rush)
    document.body.classList.toggle('seized',scare&&caught)
    root.setEnabled(!!glimpse||scare||Boolean(!caught&&g&&mill.inView(g)))
    if(!root.isEnabled())return
    if(!view.paused)time+=dt
    if(scare){
      const t=clamp(1-(until-now)/830)
      const snap=clamp((t-.09)*3.8)
      const bend=.22-.45*snap
      const zoom=.335
      root.parent=cam
      root.position.set(.15*bend+.006*Math.sin(t*22),-1.727,zoom+1.45*(1-snap)**3+.03*t)
      root.rotation.set(0,Math.PI+.09*Math.sin(t*9),0)
      turn(bend,0)
      return
    }
    root.parent=null
    if(glimpse){
      root.position.set(glimpse.x,.035,glimpse.z)
      root.rotation.set(.045,glimpse.yaw,0)
      turn(.27,0)
      return
    }
    const hunt=g.state==='Hunt'
    root.position.set(g.x,.055+.039*Math.sin(time*2.3),g.z)
    root.rotation.set(rush?.23:hunt?.095:0,g.yaw,0)
    const watching=g.seen&&g.state==='Patrol'
    const target=rush?.41:hunt?-.18:watching?.26:g.state==='Search'?.24:Math.sin(time*.91)*.115
    tilt+=(target-tilt)*Math.min(1,dt*14)
    turn(tilt,Math.sin(time*(hunt?9:3)))
  }}
}
