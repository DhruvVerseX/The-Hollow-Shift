import {cellRoom} from './cellRoom'
import {hallDoor,door as cellDoor} from './sim/cell.mjs'
import {weathering} from './weathering'
import {dressings} from './dressing'
import {exterior,glazing,serviceLine} from './exterior'
import {millGeometry,endWall} from './mill'
import {hall as hallChunk} from './sim/chunks.mjs'
import {pillars,looms,partition} from './sim/layout.mjs'
import {MeshBuilder, Mesh, Vector3 as V, Color3 as C, PBRMaterial, StandardMaterial, Engine} from './babylon'
import {texture,surfaces,random} from './textures'

export function hall(scene){
  const maps=surfaces(scene)
  const groups=new Map(),casters=[]
  function pbr(name,color,glow,set=maps.concrete){
    const m=new PBRMaterial(name,scene)
    m.albedoColor=C.FromHexString(color)
    m.albedoTexture=set.color
    m.metallicTexture=set.arm
    m.useRoughnessFromMetallicTextureGreen=true
    m.useRoughnessFromMetallicTextureAlpha=false
    m.useMetallnessFromMetallicTextureBlue=true
    m.useAmbientOcclusionFromMetallicTextureRed=true
    m.metallic=1;m.roughness=1
    m.bumpTexture=set.normal
    m.invertNormalMapX=m.invertNormalMapY=true
    m.emissiveTexture=set.color
    m.emissiveColor=new C(.006,.014,.024).scale(glow)
    return m
  }
  function lit(name,color,map){
    const m=new StandardMaterial(name,scene)
    m.diffuseColor=C.Black();m.disableLighting=true;m.emissiveColor=color;m.diffuseTexture=map
    return m
  }
  const wall=pbr('cement','#a1a5aa',1),iron=pbr('iron','#a4998a',.23,maps.rust),black=pbr('tar','#252829',.095)
  const base=pbr('paint','#375050',.52),paper=pbr('paper','#e8dcc1',2)
  const brick=pbr('fired brick','#c9c4ba',1.8,maps.brick)
  const frame=pbr('oxidized window frame','#293237',.18,maps.rust)
  frame.directIntensity=.035;frame.specularIntensity=.06
  const valley=exterior(scene)
  const utility=lit('weathered utility line',new C(.033,.051,.062))
  utility.fogEnabled=false
  const glass=lit('windows',new C(.58,.68,.76),glazing(scene))
  glass.useAlphaFromDiffuseTexture=true;glass.backFaceCulling=false
  const wet={}
  for(const [key,t] of Object.entries(maps.concrete)){
    wet[key]=t.clone()
    wet[key].uScale=4;wet[key].vScale=8
  }
  wet.normal.level=.27
  const slab=pbr('floor','#979ea2',1,wet)
  slab.roughness=.43
  slab.emissiveTexture=maps.floor;slab.emissiveColor=new C(.85,.95,1)
  slab.reflectionTexture=maps.night
  slab.environmentIntensity=.09
  function group(mesh,m,x,y,z){
    // Tile concrete at a consistent physical scale across box faces.
    if(m instanceof PBRMaterial&&!m.printed){
      const pos=mesh.getVerticesData('position'),norm=mesh.getVerticesData('normal')
      const uv=mesh.getVerticesData('uv')
      for(let i=0,j=0;i<pos.length;i+=3,j+=2){
        uv[j]=(Math.abs(norm[i])>.7?pos[i+2]+z:pos[i]+x)/3
        uv[j+1]=(Math.abs(norm[i+1])>.7?pos[i+2]+z:pos[i+1]+y)/3
      }
      mesh.setVerticesData('uv',uv)
    }
    mesh.position.set(x,y,z);mesh.material=m
    if(!groups.has(m))groups.set(m,[])
    groups.get(m).push(mesh)
    return mesh
  }
  function box(m,x,y,z,width,height,depth){
    return group(MeshBuilder.CreateBox('part',{width,height,depth},scene),m,x,y,z)
  }
  function rod(m,a,b,r){
    const v=b.subtract(a)
    const mesh=group(MeshBuilder.CreateCylinder('pipe',{diameter:r*2,height:v.length(),tessellation:10},scene),m,...a.add(b).scale(.5).asArray())
    mesh.rotation.z=-Math.atan2(v.x,Math.hypot(v.y,v.z))
    mesh.rotation.x=Math.atan2(v.z,v.y)
  }
  const leaf=lit('fallen leaves',new C(.43,.245,.116))
  leaf.backFaceCulling=false
  const bulb=lit('emergency',new C(14,.46,.095))
  bulb.fogEnabled=false
  const tungsten=lit('filament',new C(3.7,1.48,.36))
  const cellWindow=lit('cell window',new C(.25,.57,.92))
  const dressing=dressings(scene,{box,rod,group,pbr,base,black,wall,iron,paper,bulb,lit})
  // Batch moving panels separately so both faces respond to the same state.
  function hallPanels(id,merge){
    if(id==='cell'){
      const dx=0,dz=0
      box(base,dx,.68,dz,.114,1.36,1.56)
      box(base,dx,2.16,dz,.114,.54,1.56)
      for(const side of [-1,1])box(base,dx,1.625,dz+side*.615,.114,.53,.33)
      for(let i=-3;i<=3;i++)rod(iron,new V(dx,1.35,dz+i*.13),new V(dx,1.9,dz+i*.13),.03)
      for(const y of [.22,1.32,1.93,2.28])box(iron,dx-.071,y,dz,.033,.055,1.54)
      for(const y of [.42,1.14,2.11])rod(iron,new V(dx-.134,y-.095,dz-.71),new V(dx-.134,y+.095,dz-.71),.043)
      box(iron,dx-.13,1.49,dz+.25,.12,.13,1.28)
      for(const offset of [-.23,.54,.8])box(black,dx-.15,1.49,dz+offset,.176,.214,.073)
      box(black,dx-.11,1.14,dz+.5,.11,.28,.18)
      box(iron,dx-.195,1.17,dz+.4,.087,.052,.31)
      box(iron,.108,1.17,.4,.09,.052,.31)
      return [{meshes:merge(),dz:-1.74}]
    }
    const leaves=[]
    for(const side of [-1,1]){
      const x=side*.897
      box(iron,x,1.7,0,1.76,3.39,.11)
      box(black,x,1.69,-.07,1.56,3.18,.05)
      box(black,x,2.38,-.12,.68,.83,.06)
      for(const offset of [-.23,0,.23])box(iron,x+offset,2.38,-.17,.026,.83,.04)
      box(iron,x,1.15,-.17,1.33,.09,.17)
      box(iron,side*.16,1.48,-.21,.045,.5,.13)
      box(iron,x,.3,-.12,1.54,.46,.07)
      box(iron,x,1.15,.11,1.33,.09,.14)
      leaves.push({meshes:merge(),dx:side*1.84})
    }
    return leaves
  }
  function buildHall(){
    const existing=new Set(scene.meshes),cards=[],rand=random(1994)
    const ground=MeshBuilder.CreateGround('wet floor',{width:16,height:32},scene)
    ground.position.z=16;ground.material=slab;ground.receiveShadows=true
    weathering(scene,hallChunk)
    box(wall,0,6.64,16,16,.4,32)
    for(const z of [0,32])endWall(box,brick,hallChunk,z,true)
    box(base,-8,.62,16,.45,1.24,32)
    // Recess the holding-room threshold into the brick and painted dado.
    const {x:dx,z:dz,halfWidth:half,height:top}=hallDoor
    for(const [start,end] of [[0,dz-half],[dz+half,32]]){
      box(brick,8,3.8,(start+end)/2,.3,7.6,end-start)
      box(base,8,.62,(start+end)/2,.45,1.24,end-start)
    }
    box(brick,8,(7.6+top)/2,dz,.3,7.6-top,half*2)
    box(iron,dx,.032,dz,.61,.064,1.78)
    box(black,dx-.03,top+.07,dz,.39,.17,1.89)
    for(const side of [-1,1]){
      box(iron,dx-.03,top/2,dz+side*.826,.34,top,.12)
      box(black,dx-.17,top/2,dz+side*.74,.085,top,.047)
      for(const y of [.18,1.32,2.26])box(iron,dx-.213,y,dz+side*.82,.05,.063,.062)
    }
    box(black,dx-.15,2.74,dz,.24,.23,.71)
    box(bulb,dx-.28,2.74,dz,.056,.126,.55)
    for(let i=-2;i<=2;i++)box(iron,dx-.319,2.74,dz+i*.111,.026,.17,.018)
    const back=dx+cellDoor.z
    cellRoom({
      black,steel:iron,amber:tungsten,red:bulb,brick,cement:wall,paint:base,glow:cellWindow,
      box:(m,x,y,z,w,h,d)=>box(m,back-z,y,dz+x,d,h,w),
      rod:(m,x,y,z,r,h)=>rod(m,new V(back-z,y-h/2,dz+x),new V(back-z,y+h/2,dz+x),r)
    },true)
    box(wall,-8,6.95,16,.42,1.4,32)
    // The sky is behind the service poles, with returns above and below
    // so the background also covers steep views beside a windowsill.
    box(valley,-15,4,16,.05,15,108)
    for(const y of [-2,10])box(valley,-11.5,y,16,7,.05,108)
    serviceLine(utility,rod,box)
    box(brick,-8,3.5,1,.4,7,2)
    box(brick,-8,3.5,30,.4,7,4)
    for(let z=2.5;z<32;z+=5){
      box(wall,-8,3.5,z,.44,7,1.06)
      box(wall,0,6.19,z,16,.56,.58)
      box(black,0,5.88,z,16,.09,.6)
      for(const x of pillars){
        box(wall,x,3.3,z,.86,6.6,.91)
        box(base,x,.74,z,.9,1.48,.95)
        box(iron,x,.13,z,.88,.26,.96)
        box(wall,x,6.19,z,1.04,.55,1.05)
        for(const s of [-1,1])box(iron,x+s*.78,5.94,z,.18,1.74,.24).rotation.z=-s*.87
        box(iron,x+.44,3,z-.42,.06,6,.06)
      }
      if(z>27)continue
      const pane=group(MeshBuilder.CreatePlane('pane',{width:4,height:5},scene),glass,-8,3.75,z+2.5)
      pane.rotation.y=-Math.PI/2
      const uv=pane.getVerticesData('uv')
      for(let i=0;i<uv.length;i+=2)uv[i]=(uv[i]+(z-2.5)/5)/6
      pane.setVerticesData('uv',uv)
      for(let j=0;j<=4;j++)box(frame,-7.88,3.75,z+.5+j,.14,5,j===2?.115:.057)
      for(let j=0;j<=5;j++)box(frame,-7.88,1.25+j,z+2.5,.14,.063,4)
      box(wall,-7.79,1.22,z+2.5,.63,.16,4.12)
    }
    for(const x of [-5.8,-2.25,2.25,5.8,6.55]){
      rod(iron,new V(x,6.08,0),new V(x,6.08,32),x>5?.25:.105)
      for(let z=1;z<32;z+=2.5)box(black,x,6.29,z,.048,.85,.075)
    }
    // Sagging power lines and suspended strip fixtures
    for(let z=4;z<31;z+=5){
      for(let i=0;i<2;i++){
        const sag=rand()*2+.6
        const point=t=>new V(-7.51+10.96*t,6.35-4*sag*t*(1-t),z+i*.25)
        for(let j=0;j<12;j++)rod(black,point(j/12),point((j+1)/12),.019)
      }
      box(iron,0,4.84,z-1.5,1.68,.14,.43)
      for(const offset of [-.1,.1])rod(wall,new V(-.76,4.74,z-1.5+offset),new V(.76,4.74,z-1.5+offset),.037)
      for(const x of [-.62,.62])box(black,x,5.64,z-1.5,.025,1.6,.025)
    }
    // Abandoned looms with warp rollers
    for(const [x,z] of looms){
      box(base,x,.59,z,2.6,1.18,2.1)
      for(const s of [-1,1]){
        box(iron,x+1.23*s,.88,z,.15,1.76,2.26)
        rod(iron,new V(x-1.4,1.43,z+s*.76),new V(x+1.4,1.43,z+s*.76),.24)
      }
      for(let i=0;i<20;i++)box(black,x-1.1+i*.115,1.46,z,.033,.58,.46)
    }
    // Inspection station, trouble light, and its trailing power lead.
    box(iron,1.16,1.06,7.22,.026,.98,.026)
    box(black,1.16,1.52,7.22,.24,.18,.14)
    box(tungsten,1.16,1.52,7.143,.193,.132,.018)
    for(let j=0;j<4;j++)box(iron,1.08+.052*j,1.52,7.127,.009,.16,.01)
    const lead=t=>new V(.65+3.5*t+Math.sin(t*11)*.66,.024,7.05+Math.sin(t*8)*1.2)
    for(let j=0;j<56;j++)rod(black,lead(j/56),lead((j+1)/56),.022)
    for(const z of [7.5,17.5,27.5]){
      rod(iron,new V(-2.1,5.93,z),new V(-2.1,6.38,z),.033)
      for(let k=0;k<3;k++){
        const sag=t=>new V(-7.58+t*10.98,5.79-(1.35+.33*k)*Math.sin(Math.PI*t),z+.51+k*.095)
        for(let j=0;j<22;j++)rod(black,sag(j/22),sag((j+1)/22),.023)
      }
    }
    // Folded leaves in small windblown clusters with a few outliers.
    for(let i=0;i<38;i++){
      const cx=rand()*10-7.5,cz=rand()*31
      for(let j=0;j<8;j++){
        const x=cx+(rand()-.5)*2,z=cz+(rand()-.5)*2
        const s=.05+rand()*.096
        const p=group(new Mesh('leaf',scene),leaf,x,.008,z)
        p.setVerticesData('position',[0,0,-s,-.39*s,.03*s,0,0,.19*s,0,.49*s,0,.14*s,0,0,s])
        p.setVerticesData('normal',[0,1,0,0,1,0,0,1,0,0,1,0,0,1,0])
        p.setIndices([0,1,2,2,1,4,0,2,3,3,2,4])
        p.rotation.y=rand()*6.28
      }
    }
    for(let i=0;i<82;i++){
      const x=rand()*15-7.5,z=rand()*31
      const size=rand()**3*.1+.01
      box(i%11===0?paper:i%2?iron:wall,x,.009,z,size,i%11===0?.009:size*.33,size*.72).rotation.y=rand()*6
    }
    dressing.hallDetails()
    // Recessed steel doors under one caged emergency light.
    const span=partition.halfWidth
    box(wall,.6,5.15,25.75,7.1,3.3,1)
    for(const side of [-1,1]){
      box(wall,.6+side*(span+.875),1.75,25.75,1.75,3.5,1)
      box(black,.6+side*span,1.75,25.75,.09,3.5,1.06)
    }
    box(black,.6,4.12,25.53,1.12,.38,.45)
    box(bulb,.6,4.12,25.25,.85,.18,.19)
    for(const [m,parts] of groups){
      const mesh=Mesh.MergeMeshes(parts,true,true)
      mesh.name=m.name;mesh.freezeWorldMatrix()
      if(m instanceof PBRMaterial){casters.push(mesh);mesh.receiveShadows=true}
    }
    function card(name,w,h,color,paint){
      const map=texture(scene,name,128,128,paint);map.hasAlpha=true
      const m=lit(name,color,map);m.opacityTexture=map;m.backFaceCulling=false
      m.alphaMode=Engine.ALPHA_ADD;m.fogEnabled=false
      const mesh=MeshBuilder.CreatePlane(name,{width:w,height:h},scene)
      mesh.material=m
      return mesh
    }
    for(const [w,z,a,x=.6,y=4.12] of [[8,25.12,.32],[2.8,25,.77],[12,24,.13],[2.7,dz,.58,dx-.38,2.74]]){
      const halo=card('haze',w,w*.85,new C(1,.19,.036),c=>{
        const g=c.createRadialGradient(64,64,0,64,64,64)
        g.addColorStop(0,'white');g.addColorStop(.32,'#ffffff50');g.addColorStop(1,'#ffffff00')
        c.fillStyle=g;c.fillRect(0,0,128,128)
      })
      halo.material.alpha=a;halo.position.set(x,y,z)
      halo.billboardMode=Mesh.BILLBOARDMODE_ALL
    }
    const shaft=card('shafts',10.6,4,new C(.38,.64,.89),c=>{
      const g=c.createLinearGradient(0,0,128,0)
      g.addColorStop(0,'white');g.addColorStop(1,'#ffffff00')
      c.fillStyle=g
      for(let i=0;i<128;i++){c.globalAlpha=(.4+rand()*.6)*Math.min(1,i/8,(128-i)/8);c.fillRect(0,i,128,1)}
    })
    shaft.material.alpha=.049
    for(let z=5;z<=30;z+=5)for(let j=0;j<3;j++){
      const s=cards.length?shaft.clone('light'):shaft
      s.rotation.x=Math.PI/2; s.rotate(new V(0,0,1),-.48,1)
      s.position.set(-3.28,1.42+j*.93, z+1.9)
      cards.push(s)
    }
    const rays=Mesh.MergeMeshes(cards,true,true)
    rays.freezeWorldMatrix()
    groups.clear()
    return scene.meshes.filter(m=>!existing.has(m))
  }
  let detail=true
  const floors=new Set()
  function floor(r){
    const set={}
    for(const [key,t] of Object.entries(['break','offices','records'].includes(r.id)?maps.tile:maps.concrete)){
      const tile=set[key]=t.clone()
      tile.uScale=r.width/3;tile.vScale=r.length/3
    }
    set.normal.level=.3
    const m=pbr(r.id+' slab','#919fa6',1,set)
    floors.add(m)
    m.disableBumpMap=!detail
    m.reflectionTexture=detail?maps.night:null
    m.onDisposeObservable.add(()=>{
      floors.delete(m)
      for(const tile of Object.values(set))tile.dispose()
      m.emissiveTexture.dispose()
    })
    m.roughness=(['records','break','offices'].includes(r.id)?.79:.62)
    m.environmentIntensity=.06
    m.emissiveColor=new C(.87,.94,1)
    m.emissiveTexture=maps.spill(r)
    const mesh=MeshBuilder.CreateGround(r.id+' ground',{width:r.width,height:r.length},scene)
    mesh.position.z=r.length/2
    mesh.material=m
    return mesh
  }

  groups.clear()
  const mill=millGeometry(scene,{...dressing,groups,box,rod,glass:exterior(scene,true),lit,floor,wall,brick,base,black,iron,paper,bulb,casters,buildHall,hallPanels})
  function setDetail(enabled){
    detail=enabled
    mill.detail(enabled)
    for(const m of [wall,brick,iron,black,frame,base,paper,dressing.cloth,dressing.timber,dressing.enamel,slab,...floors])m.disableBumpMap=!enabled
    for(const m of [slab,...floors])m.reflectionTexture=enabled?maps.night:null

  }
  return {mill,casters,beam:maps.beam,setDetail}
}
