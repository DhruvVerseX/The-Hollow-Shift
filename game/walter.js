import {TransformNode} from '@babylonjs/core/Meshes/transformNode'
import {MeshBuilder,Mesh,Color3,PBRMaterial} from './babylon'

// Local +Z is forward. Bake vertex colours into one mesh for each moving joint.
export function walter(scene,inspector=false,chief=false,dyer=false){
  const root=new TransformNode(dyer?'Tomas Brandt':chief?'Edmund Harlow':inspector?'Greta Voss':'Walter Pruett',scene)
  const cloth=new PBRMaterial('night shift',scene)
  cloth.metallic=0;cloth.roughness=.95
  cloth.albedoColor=new Color3(.36,.4,.41)
  cloth.emissiveColor=new Color3(.006,.012,.017)
  const navy=dyer?'#12454d':chief?'#402a21':inspector?'#59685b':'#27343a',coal='#111920',leather='#251f1c',skin=chief?'#514d43':'#969084',brass='#c09b58'
  function joint(parent,x,y,z){
    const node=new TransformNode('joint',scene)
    node.parent=parent;node.position.set(x,y,z)
    return node
  }
  function bake(parent,parts){
    const meshes=parts.map(([shape,color,x,y,z,w,h,d,tilt=0])=>{
      const mesh=shape==='box'?MeshBuilder.CreateBox(shape,{width:w,height:h,depth:d},scene):
        shape==='round'?MeshBuilder.CreateSphere(shape,{segments:6,diameterX:w,diameterY:h,diameterZ:d},scene):
        MeshBuilder.CreateCylinder(shape,{tessellation:12,diameterTop:w,diameterBottom:d,height:h},scene)
      mesh.position.set(x,y,z);mesh.rotation.z=tilt
      const rgb=Color3.FromHexString(color),colors=[]
      for(let i=0;i<mesh.getTotalVertices();i++)colors.push(rgb.r,rgb.g,rgb.b,1)
      mesh.setVerticesData('color',colors)
      return mesh
    })
    const mesh=Mesh.MergeMeshes(meshes,true,true)
    mesh.parent=parent;mesh.material=cloth;mesh.isPickable=false
  }
  const chest=joint(root,0,.95,0)
  const torso=[
    ['taper',navy,0,.32,0,.49,.57,.36],
    ['taper',coal,0,.01,0,.36,.24,.48],
    ['taper',leather,0,.14,0,.394,.064,.4],
    ['box',brass,0,.14,.202,.066,.04,.012],
    ['round',navy,0,.574,0,.55,.18,.34],
    ['taper',coal,0,.66,.03,.27,.13,.25],
    ['box',coal,0,.41,.218,.047,.43,.021],
    ['box','#b5ae91',-.13,.474,.195,.09,.118,.015,-.07],
    ['box',brass,-.13,.525,.204,.068,.014,.01]
  ]
  for(let i=0;i<5;i++)torso.push(['round',brass,0,.24+i*.073,.235,.015,.015,.014])
  if(inspector){
    root.scaling.set(.92,.94,.92)
    torso.push(['taper','#43514a',0,-.145,0,.39,.61,.59],
      ['box','#b2ae95',0,.32,.243,.238,.55,.02])
  }
  if(chief){
    root.scaling.set(1.29,1.17,1.24)
    cloth.emissiveColor=new Color3(.082,.036,.017)
    torso.push(['taper',navy,0,-.19,0,.37,.7,.61],
      ['box',leather,0,.54,0,.66,.14,.38],
      ['box',brass,0,.35,.247,.085,.09,.04])
  }
  if(dyer){
    cloth.emissiveColor=new Color3(.015,.095,.092)
    torso.push(['taper','#16433d',0,-.16,0,.44,.68,.65],
      ['box','#247571',0,.28,.244,.34,.58,.036])
  }
  bake(chest,torso)
  const head=joint(chest,0,.79,.077)
  const hair=inspector?[
    ['round','#666054',0,.092,-.015,.244,.18,.26],
    ['round','#544f47',0,.051,-.152,.139,.144,.16],
    ['box','#bcb49c',0,.075,.093,.205,.054,.071]
  ]:[
    ['taper',coal,0,.114,0,.287,.094,.24],
    ['taper',navy,0,.16,-.008,.26,.048,.29],
    ['round',leather,0,.068,.086,.27,.029,.21],
    ['box',brass,0,.124,.138,.047,.038,.012]
  ]
  if(chief)hair.push(['taper',leather,0,.15,0,.28,.17,.36],
    ['round',brass,0,.066,.018,.45,.039,.42],
    ['box','#ff831e',0,.013,.129,.146,.019,.017])
  if(dyer)hair.splice(0,hair.length,
    ['round','#113334',0,.075,-.044,.295,.33,.28],
    ['round','#152020',0,-.064,.128,.17,.14,.14],
    ...[-1,1].map(s=>['round','#58ad97',s*.061,.025,.117,.074,.055,.036]))
  bake(head,[
    ['round',skin,0,0,0,.218,.31,.238],
    ['box',coal,0,.009,.107,.171,.055,.024],
    ['round',skin,0,-.022,.117,.036,.069,.052],
    ['box',coal,0,-.079,.099,.072,.009,.012],...hair
  ])
  const limbs=[-1,1].map(sign=>{
    const arm=joint(chest,sign*.249,.56,0)
    bake(arm,[['taper',navy,0,-.296,0,.156,.66,.091],
      ['taper',coal,0,-.599,0,.105,.065,.108],
      ['round',skin,0,-.7,.014,.085,.17,.104]])
    const thigh=joint(root,sign*.105,.91,0)
    bake(thigh,[['taper',coal,0,-.206,0,.192,.495,.145]])
    const shin=joint(thigh,0,-.433,0)
    bake(shin,[['taper',coal,0,-.168,0,.145,.394,.116],
      ['round',leather,0,-.398,.055,.152,.145,.307]])
    return {sign,arm,thigh,shin}
  })
  const stick=inspector?joint(root,.335,0,.285):null
  if(stick)bake(stick,[
    ['taper','#93643b',0,.494,0,.036,.95,.029],
    ['taper',brass,0,.04,0,.042,.08,.043],
    ['round',leather,0,.99,0,.067,.071,.067]
  ])
  root.setEnabled(false)
  let stride=0
  return (g,dt,tapAge=1)=>{
    root.setEnabled(g.active)
    if(!g.active)return
    const moving=g.travel!==stride
    stride=g.travel
    const hunt=g.state==='Hunt',phase=stride*4.35
    const smooth=1-Math.exp(-dt*17)
    const snap=Math.hypot(root.position.x-g.x,root.position.z-g.z)>1
    root.position.x+=(g.x-root.position.x)*(snap?1:smooth)
    root.position.z+=(g.z-root.position.z)*(snap?1:smooth)
    const turn=g.yaw-root.rotation.y
    root.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(snap?1:smooth)
    if(moving||g.state==='Patrol'||hunt){
      root.position.y=.036*Math.abs(Math.sin(phase))
    }
    if(dyer&&g.state==='Surfacing')root.position.y=-1.45*Math.max(0,1-g.alert/100)
    chest.rotation.x=hunt?.31:.09
    head.rotation.x=g.state==='Suspicious'?-.21:-.04
    head.rotation.z=inspector?-.22:g.state==='Suspicious'?.23:0
    if(stick){
      stick.position.y=.065*Math.min(1,tapAge*9)-root.position.y
      stick.rotation.x=.055
    }
    for(const {sign,arm,thigh,shin} of limbs){
      const swing=sign*Math.sin(phase)
      thigh.rotation.x=swing*(hunt?.68:.39)
      shin.rotation.x=Math.max(0,sign*Math.cos(phase))*(hunt?.97:.56)
      arm.rotation.x=-swing*.36-(hunt?.88:.1)
      arm.rotation.z=sign*.084
      if(inspector&&sign===1){arm.rotation.x=-.46;arm.position.y=.62+stick.position.y}
    }
  }
}
