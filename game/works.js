import {LoadAssetContainerAsync} from '@babylonjs/core/Loading/sceneLoader'
import {TransformNode} from '@babylonjs/core/Meshes/transformNode'
import {Color3,PointLight,Vector3} from './babylon'

// Metres relative to the south threshold. Keep each prop attached to
// its room even when the server changes the order of the wings.
export function works(scene){
  const rooms=new Map(),assets=new Map()
  function room(id){
    if(!rooms.has(id))rooms.set(id,new TransformNode(id+' fittings',scene))
    return rooms.get(id)
  }
  function prop(id,name,x,y,z,yaw=0,size=1){
    const parent=room(id)
    if(!assets.has(name))assets.set(name,LoadAssetContainerAsync('/assets/works/'+name+'_1k.gltf',scene))
    assets.get(name).then(container=>{
      if(scene.isDisposed)return
      const instance=container.instantiateModelsToScene(n=>n,false,{doNotInstantiate:true})
      const axis=instance.rootNodes[0]
      const mount=new TransformNode(name,scene)
      mount.parent=parent;mount.position.set(x,y,z);mount.rotation.y=yaw
      mount.scaling.setAll(size);axis.parent=mount
      for(const m of axis.getChildMeshes()){
        if(name==='industrial_caged_sconce'&&m.name!==name+'_c'){m.setEnabled(false);continue}
        m.receiveShadows=true;m.isPickable=false
        const mat=m.material
        if(!mat?.albedoTexture)continue
        mat.emissiveTexture=mat.albedoTexture
        mat.emissiveColor=new Color3(.067,.09,.12)
        mat.environmentIntensity=.12
      }
    }).catch(e=>console.error('Could not load '+name,e))
  }
  const crate='wooden_crate_01'
  prop('hall','industrial_storage_cart',-5.02,0,9.96,.03,1.04)
  prop('hall','tool_cart',-3.68,0,9.95,-.08,.9)
  prop('hall','portable_generator',.67,0,7.35,Math.PI-.29,1.48)
  prop('hall',crate,1.88,0,7.48,.13,1.44)
  prop('hall',crate,1.9,.49,7.45,-.04,1.27)
  prop('hall',crate,1.71,0,6.76,-.17,1.13)
  for(const z of [7.5,17.5,27.5]){
    prop('hall','hanging_industrial_lamp',-2.1,5.91,z,0,1.35)
    prop('hall','industrial_caged_sconce',3.45,2.45,z-.47,Math.PI,1.65)
  }
  for(const z of [3,10,11]){
    prop('dock',crate,-4.6,z===3?2.6:1.5,z,0,1.5)
  }
  for(const [x,z] of [[-2,4],[1.96,8.5]])prop('break',crate,x,.94,z,.15,.86)
  prop('boiler','portable_generator',4.85,2.15,8,Math.PI/2,1.45)
  prop('offices','hanging_industrial_lamp',0,3.33,8.3,0,.83)
  for(const z of [3,9])prop('break','hanging_industrial_lamp',0,3.55,z,0,.78)

  const moon=new PointLight('broken skylight',new Vector3(-4.6,3.5,10.8),scene)
  moon.diffuse=new Color3(.36,.64,1);moon.range=12;moon.intensity=58
  const amber=new PointLight('inspection bulb',new Vector3(1.23,1.58,7.22),scene)
  amber.diffuse=new Color3(1,.43,.135);amber.range=6;amber.intensity=10
  return (world,visible)=>{
    for(const r of world.rooms){
      const node=rooms.get(r.id)
      if(!node)continue
      node.position.set(r.x,0,r.z);node.setEnabled(visible.has(r.id))
    }
    moon.setEnabled(visible.has('hall'))
    amber.setEnabled(visible.has('hall'))
  }
}
