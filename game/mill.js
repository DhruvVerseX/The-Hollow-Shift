import {millAir} from './air'
import {weathering} from './weathering'
import {practicals} from './lighting'
import {works} from './works'
import {dyeHouse,boilerRoom,gatehouse} from './foundry'
import {isLit,lights} from './sim/objectives.mjs'
import {Mesh,Color3,PBRMaterial} from './babylon'
import {wings,records,boiler,yard,hall,dye} from './sim/chunks.mjs'
import {texture} from './textures'
import {buildWorld,roomAt,halfDoor,OPEN,JAMMED,slideTicks,sliding} from './sim/world.mjs'

const lintel=2.7
export function endWall(box,m,r,z,linked){
  const h=r.height,w=r.width/2,c=r.ports[z?'north':'south']
  const face=z+(z?-.06:.06)
  if(!linked)return box(m,0,h/2,face,r.width,h,.12)
  const a=c-halfDoor,b=c+halfDoor
  box(m,(a-w)/2,h/2,face,a+w,h,.12)
  box(m,(w+b)/2,h/2,face,w-b,h,.12)
  box(m,c,(h+lintel)/2,face,halfDoor*2,h-lintel,.12)
}

function dock(r,{box,iron,black,base,paper,cold,timber,glass}){
  for(const [a,b,s,t,h] of r.collision){
    const x=(a+b)/2,z=(s+t)/2,w=b-a,l=t-s
    for(let i=0;i<5;i++)box(iron,x,.09,s+l*(i+.5)/5,w,.18,l*.14)
    for(let j=0;j<2;j++)for(let k=0;k<2;k++){
      const u=x+w*(j-.5)/2,v=z+l*(k-.5)/2
      box(timber,u,(h+.18)/2,v,w*.48,h-.18,l*.48)
      for(const y of [.263,h-.08]){
        box(timber,u,y,v-l*.244,w*.48,.138,.064)
        box(timber,u-Math.sign(x)*w*.244,y,v,.063,.138,l*.48)
      }
      box(timber,u,h*.5+.09,v-l*.244,.127,Math.hypot(w*.44,h-.54),.054).rotation.z=Math.atan2(w*.44,h-.54)
      box(timber,u-Math.sign(x)*w*.244,h*.5+.09,v,.058,Math.hypot(l*.44,h-.54),.139).rotation.x=Math.atan2(l*.44,h-.54)
      for(const sign of [-1,1])box(black,u+w*.14*sign,(h+.18)/2,v,.058,h-.16,l*.49)
      box(paper,u+.31,h*.63,v-l*.244,.32,.2,.014)
      box(paper,u-Math.sign(x)*w*.244,h*.63,v-.28,.014,.2,.32)
    }
  }
  for(let i=0;i<3;i++){
    const z=3+5*i
    box(glass,-6.83,2.3,z,.04,4.6,4.6)
    for(let j=-8;j<=8;j++)box(black,-6.79,2.25,z+j*.245,.044,4.5,.041)
    for(const y of [.18,1.25,2.75,4.15])box(iron,-6.79,y,z,.06,.065,4.35)
    box(cold,-6.7,4.23,z,.06,.09,4.2)
    for(const side of [-1,1])box(base,-6.68,1.8,z+side*2.18,.27,3.6,.2)
  }
  for(const x of [-1.5,1.5])box(iron,x,4.88,8,.17,.29,16)
  box(black,0,4.55,6,3.35,.4,.48)
  for(const x of [-.48,.48])box(iron,x,3.72,6,.045,1.52,.045)
  box(iron,0,2.97,6,1.25,.12,.23)
}
function breakRoom(r,{box,iron,base,black,paper}){
  for(const [a,b,s,t,h] of r.collision){
    const x=(a+b)/2,z=(s+t)/2
    if(h>2){
      const face=Math.abs(x)-.45,sign=Math.sign(x)
      box(black,x,h/2,z,b-a,h,t-s)
      for(let i=0;i<16;i++){
        const v=s+.3125+i*.625
        box(i%5?base:iron,sign*(face-.02),1.15,v,.05,2.12,.598)
        for(let j=0;j<4;j++)box(black,sign*(face-.051),1.78+j*.063,v,.02,.031,.38)
        box(paper,sign*(face-.052),1.63,v,.014,.08,.17)
        box(iron,sign*(face-.082),1.03,v-.19,.1,.21,.055)
      }
    }else{
      box(base,x,h-.06,z,b-a,.12,t-s)
      for(const side of [-1,1]){
        for(const end of [-1,1])box(iron,x+side*.48,.42,z+end*1.29,.075,.84,.075)
        box(iron,x+side*.75,.48,z,.23,.08,2.76)
        box(paper,x+side*.32,h+.009,z+.4*side,.26,.015,.36).rotation.y=side*.37
        box(black,x-side*.5,h+.087,z+.64*side,.13,.17,.13)
      }
    }
  }
}
function offices(r,{box,base,black,iron,paper,cold}){
  for(const [a,b,s,t,h] of r.collision){
    const x=(a+b)/2,f=Math.sign(x)*1.9
    box(black,x,h/2,(s+t)/2,b-a,h,t-s)
    for(let i=0;i<4;i++)for(let j=0;j<2;j++){
      const v=s+.5+j,y=.21+i*.36
      box(base,f,y,v,.09,.335,.96)
      box(iron,f*.96,y+.045,v,.08,.04,.26)
      box(paper,f*.968,y-.068,v,.04,.075,.17)
    }
  }
  for(const sign of [-1,1])for(let i=0;i<4;i++){
    const z=2.5+i*4.3
    box(black,sign*2.84,1.99,z,.08,1.48,3.61)
    for(let j=0;j<4;j++)box(cold,sign*2.78,2,z-1.32+j*.88,.05,1.26,.82)
    for(let j=0;j<11;j++)box(iron,sign*2.73,2.57-j*.107,z,.055,.077,3.5).rotation.x=i===1?.038:0
    box(base,sign*2.74,1.27,z,.28,.085,3.6)
  }
  for(let i=0;i<36;i++)box(paper,Math.sin(i*7)*1.64,.009+i*.0002,1+i*.43,.21,.01,.3).rotation.y=i
}
function archive(r,{box,iron,black,base,paper,wall}){
  for(const side of [-1,1]){
    box(wall,side*2.625,1.8,6,2.75,3.6,.24)
    box(black,side*3.45,1.1,3,.9,2.2,4)
    for(let row=0;row<5;row++)for(let i=0;i<4;i++){
      const z=1.5+i,y=.24+row*.43
      box(base,side*3,y,z,.09,.4,.96)
      box(paper,side*2.94,y+.08,z,.04,.09,.26)
      box(iron,side*2.9,y-.04,z,.12,.05,.29)
    }
    box(base,side*1.15,.44,10.12,.66,.88,.96)
    for(let j=0;j<5;j++)box(paper,side*.68,.93+j*.02,9.91,.34,.02,.36).rotation.y=.07*j
    for(let i=0;i<6;i++){
      const z=7.6+i*.6
      box(iron,side*3.48,1.19,z,.76,2.38,.13)
      for(let j=0;j<4;j++)box(base,side*3.48,.18+j*.62,z,.78,.08,.6)
    }
  }
  box(wall,0,3.15,6,2.5,.9,.24)
  box(iron,0,.88,10.12,3,.08,1.05)
  box(black,0,.56,10.48,2.45,.55,.08)
}
const builders={dye:dyeHouse,boiler:boilerRoom,yard:gatehouse,dock,break:breakRoom,offices,records:archive}

export function millGeometry(scene,kit){
  const {groups,box,lit,wall,base,black,iron,bulb,casters,buildHall}=kit
  const cold=lit('frosted glass',new Color3(.14,.32,.49))
  const lamp=lit('dying strips',new Color3(.44,.79,1.1))
  const ink=lit('safety amber',new Color3(.44,.25,.065))
  const parts={},gates=[]
  const location=document.querySelector('.location')
  function merge(){
    const out=[]
    for(const [m,pieces] of groups){
      const mesh=Mesh.MergeMeshes(pieces,true,true)
      mesh.name=m.name
      if(m instanceof PBRMaterial){mesh.receiveShadows=true;casters.push(mesh)}
      out.push(mesh)
    }
    groups.clear()
    return out
  }
  const fittings=works(scene),air=millAir(scene)
  const preview=buildWorld(0)
  function load(id){
    if(id==='hall')return buildHall()
    const r=[...wings,records,boiler,yard,dye].find(r=>r.id===id)
    const {height:h,width:w,length:l}=r
    const marks=weathering(scene,r)
    groups.set(marks.material,[marks])
    const ground=kit.floor(r)
    groups.set(ground.material,[ground])
    if(r!==yard)box(wall,0,h+.1,l/2,w,.2,l)
    for(const side of [-1,1]){
      box(kit.brick,side*(w/2-.06),h/2,l/2,.12,h,l)
      box(base,side*(w/2-.13),.58,l/2,.06,1.16,l)
      if(r!==yard)box(iron,side*(w/2-.19),1.17,l/2,.08,.065,l)
    }
    for(const z of [0,l])endWall(box,kit.brick,r,z,!z||r.ports.north!==undefined)
    for(let z=2;r!==yard&&z<l;z+=4){
      box(wall,0,h-.12,z,w,.24,.32)
      box(black,0,h-.29,z,1.8,.15,.4)
      for(const offset of [-.1,.1])box(z===6&&r.id==='offices'?lamp:iron,0,h-.38,z+offset,1.58,.05,.054)
    }
    builders[r.id](r,{...kit,cold,ink})
    kit.decorate(r,cold)
    return merge()
  }
  function unload(id){
    for(const mesh of parts[id]){
      const index=casters.indexOf(mesh)
      if(index>=0)casters.splice(index,1)
      const material=mesh.material
      mesh.dispose()
      if(material.name===id+' slab')material.dispose()
      if(['haze','shafts','floor wear'].includes(material.name))material.dispose(false,true)
    }
    delete parts[id]
  }
  // Label both approaches with the destination. Shared material per room.
  const labels={}
  for(const r of [...wings,records,boiler,yard,dye,hall,{id:'office',name:'Records Office'}]){
    const map=texture(scene,r.id,512,64,c=>{
      c.fillStyle='#112533';c.fillRect(0,0,512,64)
      c.strokeStyle='#789096';c.strokeRect(3,3,506,58)
      c.fillStyle='#cdd9cf';c.font='bold 34px monospace';c.textAlign='center'
      c.fillText(r.name.toUpperCase(),256,44,475)
    })
    labels[r.id]=lit(r.name,new Color3(.76,.86,.89),map)
  }
  for(const d of preview.doors){
    if(d.bay){
      for(let j=0;j<18;j++)box(iron,0,.12+j*.245,0,.05,.217,4.26)
      gates.push({panels:[{meshes:merge(),dy:4.46}]})
      continue
    }
    if(d.id==='exit'){
      const panels=[]
      for(const s of [-1,1]){
        for(let j=0;j<10;j++)box(black,s*(.12+j*.22),1.67,0,.055,3.34,.12)
        for(const y of [.19,1,2.84,3.19])box(iron,s*1.17,y,0,2.3,.096,.12)
        box(iron,s*1.17,1.9,.04,.085,2.86,.083).rotation.z=s*.81
        panels.push({meshes:merge(),dx:s*2.35})
      }
      gates.push({panels})
      continue
    }
    if(d.internal){gates.push({panels:kit.hallPanels(d.id,merge)});continue}
    for(const s of [-1,1]){
      box(iron,s*1.31,1.38,0,.12,2.76,.39)
      for(let j=0;j<5;j++)box(ink,s*1.31,.19+j*.27,0,.13,.12,.4)
    }
    box(black,0,2.96,0,2.8,.52,.39)
    box(bulb,0,3.15,0,.48,.047,.42)
    const frame=merge()
    const signs=[-1,1].map(side=>{
      const sign=box(labels.hall,0,2.89,side*.21,2.28,.285,.014)
      groups.clear()
      return sign
    })
    box(black,0,1.35,0,2.5,2.7,.11)
    for(let i=0;i<18;i++)box(iron,0,.075+i*.15,0,2.48,.129,.158)
    for(const s of [-1,1])box(black,s*.43,1.12,0,.08,.34,.2)
    box(iron,0,1.12,0,.91,.079,.24)
    gates.push({frame,signs,panels:[{meshes:merge(),dy:lintel}]})
  }
  let last,detail=true,visible=new Set(),signature=''
  const illuminate=practicals(scene)
  function moveGates(world,dt){
    let moved=false
    for(const [i,d] of world.doors.entries()){
      const gate=gates[i]
      if(!gate.visible)continue
      const target=sliding(d)?1-(d.value-JAMMED)/slideTicks:d.value===OPEN?1:0
      if(gate.amount===target)continue
      const a=gate.amount??target
      const step=dt*(d.bay?1.4:3.8)
      gate.amount=sliding(d)?target:a+Math.max(-step,Math.min(step,target-a))
      const t=gate.amount
      for(const {meshes,dx=0,dy=0,dz=0} of gate.panels)for(const mesh of meshes){
        mesh.position.set(d.x+dx*t,dy*t,d.z+dz*t)
        mesh.setEnabled(t<1)
      }
      moved=true
    }
    return moved
  }
  function show(world,p,stage=0,dt=1/60){
    const here=roomAt(world,p)
    if(!here)return false
    air(here,detail)
    const litHere=isLit(world,p,stage)
    const blend=last===world?1-Math.exp(-dt*6):1
    const film=scene.imageProcessingConfiguration
    scene.fogDensity+=(here.fog*.79-scene.fogDensity)*blend
    film.exposure+=(here.light*(litHere?1.25:1)-film.exposure)*blend
    illuminate(here,litHere,world.dark&(1<<lights.indexOf(here.id)),blend,p)
    const key=here.id+' '+world.dark+' '+world.doors.map(d=>d.value).join(',')
    if(world===last&&key===signature)return moveGates(world,dt)
    signature=key
    const first=world.rooms[0]
    cap.position.set(first.x+first.ports.south,lintel/2,first.z)
    last=world
    location.textContent=here.name
    visible=new Set([here.id])
    for(const d of here.links)if(d.value===OPEN||sliding(d))
      visible.add(d.from===here.id?d.to:d.from)
    // Keep only direct neighbours warm for a return trip. Dispose distant
    // geometry and unique floor textures, retaining the shared PBR maps.
    fittings(world,visible)
    const nearby=new Set([here.id,...here.links.flatMap(d=>[d.from,d.to])])
    for(const id of Object.keys(parts))if(!nearby.has(id))unload(id)
    for(const id of visible)parts[id]??=load(id)
    for(const r of world.rooms)for(const m of parts[r.id]??[]){
      if(r.id!=='hall')m.position.set(r.x,0,r.z)
      m.setEnabled(visible.has(r.id)&&(m.material.name!=='shafts'||detail))
    }
    cap.setEnabled(visible.has(world.rooms[0].id))
    for(const [i,d] of world.doors.entries()){
      const gate=gates[i],on=visible.has(d.from)||visible.has(d.to)
      if(!on||!gate.visible||gate.world!==world){
        gate.amount=undefined
        gate.world=world
        for(const panel of gate.panels)for(const mesh of panel.meshes)mesh.setEnabled(false)
      }
      gate.visible=on
      if(d.internal)continue
      const {frame,signs}=gate
      // A second open portal must end in fog rather than a view into the void.
      const edge=on&&(!visible.has(d.from)||!visible.has(d.to))
      screens[i].position.set(d.x,lintel/2,d.z)
      screens[i].setEnabled(edge&&(d.value===OPEN||sliding(d)))
      for(const m of frame){m.position.set(d.x,0,d.z);m.setEnabled(on)}
      for(const [j,m] of signs.entries()){
        m.position.set(d.x,2.89,d.z+(j?.21:-.21));m.material=labels[j?d.from:d.name?d.id:d.to];m.setEnabled(on)
      }
    }
    moveGates(world,dt)
    return true
  }
  const cap=box(wall,0,0,0,halfDoor*2,lintel,.24)
  const veil=lit('portal fog',scene.fogColor)
  const screens=gates.map(g=>g.frame&&box(veil,0,0,0,halfDoor*2,lintel,.04))
  groups.clear();casters.push(cap)
  show(preview,{x:0,z:2})
  return {show,reset:()=>show(preview,{x:0,z:2}),detail:on=>{
      detail=on
      for(const mesh of parts.hall??[])if(mesh.material.name==='shafts')mesh.setEnabled(on&&visible.has('hall'))
    },
    hallVisible:()=>visible.has('hall'),inView:p=>visible.has(roomAt(last,p)?.id)}
}
