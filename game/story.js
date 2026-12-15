import {Scene,FreeCamera,Vector3 as V,Color3 as C,Color4,StandardMaterial,MeshBuilder,PointLight} from './babylon'
import {Texture} from '@babylonjs/core/Materials/Textures/texture'
import {arrival} from './arrival'
import {captivity} from './captivity'

const $=id=>document.getElementById(id)

// Separate scenes keep the car and the private holding room out of the
// mill's shadow lists, navigation graph and shared multiplayer coordinates.
function stage(engine){
  const scene=new Scene(engine)
  scene.clearColor=new Color4(.008,.012,.018,1)
  scene.fogMode=Scene.FOGMODE_EXP2;scene.fogDensity=.038
  scene.fogColor=new C(.055,.085,.13)
  const cam=new FreeCamera('story',new V(),scene)
  cam.minZ=.025;cam.maxZ=75;cam.fov=1.07
  function mat(name,color,map,glow=0){
    const m=new StandardMaterial(name,scene)
    m.diffuseColor=C.FromHexString(color)
    m.specularColor=new C(.13,.14,.15);m.specularPower=48
    if(typeof map==='string')m.diffuseTexture=new Texture('/assets/'+map+'_diff_1k.jpg',scene)
    else if(map)m.diffuseTexture=map
    if(glow){m.emissiveColor=m.diffuseColor.scale(glow);m.disableLighting=true}
    return m
  }
  function set(mesh,m,x,y,z,parent){
    mesh.material=m;mesh.position.set(x,y,z);mesh.parent=parent??null
    if(m.diffuseTexture?.url?.includes('_diff_')){
      const pos=mesh.getVerticesData('position'),norm=mesh.getVerticesData('normal'),uv=mesh.getVerticesData('uv')
      for(let i=0,j=0;i<pos.length;i+=3,j+=2){
        uv[j]=(Math.abs(norm[i])>.7?pos[i+2]+z:pos[i]+x)/2.6
        uv[j+1]=(Math.abs(norm[i+1])>.7?pos[i+2]+z:pos[i+1]+y)/2.6
      }
      mesh.setVerticesData('uv',uv)
    }
    return mesh
  }
  function box(m,x,y,z,width,height,depth,parent){
    return set(MeshBuilder.CreateBox(m.name,{width,height,depth},scene),m,x,y,z,parent)
  }
  function rod(m,x,y,z,r,h,parent){
    return set(MeshBuilder.CreateCylinder(m.name,{diameter:r*2,height:h,tessellation:24},scene),m,x,y,z,parent)
  }
  function light(x,y,z,color,intensity,range){
    const l=new PointLight('practical',new V(x,y,z),scene)
    l.diffuse=C.FromHexString(color);l.specular=l.diffuse.scale(.46);l.intensity=intensity;l.range=range
    return l
  }
  const steel=mat('steel','#979491','rusty_metal_02'),black=mat('black','#14191f')
  const brick=mat('brick','#afa9a4','brick_wall_001'),cement=mat('cement','#999ba1','concrete_floor_02')
  const amber=mat('lamp','#ffb955',null,1.3),red=mat('warning','#ff3920',null,1.15)
  return {scene,cam,box,rod,light,mat,set,steel,black,brick,cement,amber,red}
}

export function story(main,playerCam,net,audio){
  let active,shot
  function clear(){
    if(!shot)return
    $('view').style.opacity='1'
    $(active).hidden=true
    shot.scene.dispose()
    active=shot=null
  }
  $('pickAction').onclick=()=>net.use()
  $('skip').onclick=()=>{if(active==='arrival')shot.skip()}
  $('cellLeave').onclick=() => {clear();$('leave').click()}
  return (view,dt)=>{
    const type=view?.sequence
    if(active!==type)clear()
    if(!type||!$('loading').hidden)return
    if(!shot){
      active=type
      const kit=stage(main.getEngine())
      shot=type==='arrival'?arrival(kit,net,audio):captivity(kit,playerCam)
      $(type).hidden=false
      shot.scene=kit.scene
    }
    shot.frame(view,dt)
    shot.background?.()
    return shot.scene
  }
}
