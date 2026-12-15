import {hands} from './hands'
import {MeshBuilder,StandardMaterial,Color3} from './babylon'
import {inventory,interact,names,placeItems} from './sim/objectives.mjs'
import {roomAt} from './sim/world.mjs'
import {texture} from './textures'

const $=id=>document.getElementById(id)
function text(id,value){
  if($(id).textContent!==value)$(id).textContent=value
}
export function supplies(scene,mill,cam){
  const material=(name,r,g,b)=>{
    const m=new StandardMaterial(name,scene)
    m.disableLighting=true;m.emissiveColor=new Color3(r,g,b)
    return m
  }
  const bronze=material('aged brass',1.32,.73,.17),steel=material('steel',.24,.32,.34)
  const glass=material('fuse glass',.26,1.8,1.47),red=material('flat cell',1.27,.18,.08)
  const dark=material('enamel',.038,.071,.082),page=material('vellum',.94,.75,.5)
  const cover=material('oxblood',.49,.057,.028)
  function part(m,w,h,d,parent,x=0,y=0,z=0){
    const mesh=MeshBuilder.CreateBox(m.name,{width:w,height:h,depth:d},scene)
    mesh.material=m;mesh.parent=parent;mesh.position.set(x,y,z)
    return mesh
  }
  function label(title,w,h,parent,x,y,z){
    const m=material(title,.96,.89,.76)
    m.diffuseTexture=texture(scene,title,512,128,c=>{
      c.fillStyle='#241d1a';c.fillRect(0,0,512,128)
      c.strokeStyle='#cb9861';c.lineWidth=5;c.strokeRect(9,9,494,110)
      c.fillStyle='#fff4ca';c.font='bold 54px Georgia';c.textAlign='center'
      c.fillText(title,256,84,460)
    })
    const sign=MeshBuilder.CreatePlane(title,{width:w,height:h},scene)
    sign.parent=parent;sign.position.set(x,y,z);sign.material=m
    return sign
  }
  const panel=part(dark,1.13,1.32,.21)
  panel.rotation.y=Math.PI/2
  label('MILL POWER',.98,.245,panel,0,.46,-.111)
  const sockets=[]
  for(const x of [-.33,0,.33]){
    part(steel,.25,.65,.07,panel,x,-.08,-.117)
    sockets.push(part(red,.11,.38,.09,panel,x,-.08,-.17))
    for(const side of [-1,1])part(dark,.17,.09,.09,panel,x,-.08+side*.22,-.183)
  }
  const book=part(cover,.66,.124,.77)
  part(page,.646,.071,.75,book,0,0,-.018)
  part(bronze,.047,.136,.78,book,-.27,0,0)
  label('SHIFT LEDGER',.54,.145,book,.035,.065,.065).rotation.x=Math.PI/2
  const hatch=part(dark,.15,1.6,2.04)
  for(const z of [-.77,.77])part(steel,.09,1.42,.077,hatch,.081,0,z)
  for(const y of [-.42,-.21,0,.21,.42])part(bronze,.04,.037,.8,hatch,.084,y,0)
  label('FURNACE',1.48,.35,hatch,.114,.05,0).rotation.y=-Math.PI/2
  const gate=label('EXIT',3.2,.8,null,0,0,0)
  gate.rotation.y=Math.PI
  const meshes=new Map()
  function build(kind){
    if(kind==='ledger'){
      const m=part(cover,.36,.46,.11)
      part(bronze,.037,.47,.13,m,-.134)
      part(page,.25,.38,.13,m,.03)
      return m
    }
    if(kind==='key'){
      const k=part(bronze,.31,.056,.058)
      part(bronze,.135,.066,.15,k,-.15,0)
      part(bronze,.05,.057,.102,k,.13,0,.045)
      return k
    }
    if(kind==='can'||kind==='fuse'){
      const can=kind==='can'
      const f=MeshBuilder.CreateCylinder(kind,{diameter:can?.146:.096,height:.24},scene)
      f.material=can?cover:glass
      if(!can){
        for(const y of [-.083,.083]){
          const ring=MeshBuilder.CreateCylinder('contact',{diameter:.108,height:.012},scene)
          ring.parent=f;ring.position.y=y;ring.material=bronze
        }
        label('250 V',.084,.03,f,0,0,-.049)
        label('250 V',.084,.03,f,0,0,.049).rotation.y=Math.PI
      }
      for(const side of [-1,1]){
        const cap=MeshBuilder.CreateCylinder('rim',{diameter:can?.155:.11,height:can?.018:.057},scene)
        cap.parent=f;cap.position.y=side*.116;cap.material=steel
      }
      return f
    }
    const b=part(red,.19,.21,.143)
    part(dark,.2,.064,.15,b,0,.11)
    for(const x of [-.05,.05])part(steel,.043,.039,.05,b,x,.155)
    return b
  }
  const rig=hands(scene,cam,build)
  const drawers=new Map()
  let run
  function storage(view){
    if(run!==view.run){
      run=view.run
      for(const d of drawers.values())d.front.dispose()
      drawers.clear()
      for(const i of placeItems(view.world)){
        const r=roomAt(view.world,i),side=Math.sign(i.x-r.x)
        const front=part(steel,.065,.153,.56)
        front.position.set(i.x+side*.43,.893,i.z)
        part(steel,.49,.028,.522,front,side*.238,-.06)
        for(const s of [-1,1])part(dark,.49,.11,.023,front,side*.238,-.01,s*.254)
        part(bronze,.05,.029,.233,front,-side*.078,.033)
        for(const s of [-1,1])part(steel,.073,.031,.03,front,-side*.05,.033,s*.1)
        part(page,.008,.059,.164,front,-side*.035,-.03)
        for(let j=0;j<3;j++)part(cover,.009,.039,.018,front,-side*.04,-.03,.04*(j-1)).rotation.x=.25
        drawers.set(i.id,{front,side,x:front.position.x,open:0})
      }
    }
    for(const [id,d] of drawers){
      const i=view.items.find(item=>item.id===id)
      d.front.setEnabled(mill.inView(d.front.position))
      if(i?.storage!==1)d.open=Math.min(1,d.open+scene.getEngine().getDeltaTime()*.0036)
      d.front.position.x=d.x-d.side*.52*(1-(1-d.open)**3)
    }
  }
  function hide(){
    rig.hide()
    for(const d of drawers.values())d.front.setEnabled(false)
    gate.setEnabled(false);hatch.setEnabled(false);panel.setEnabled(false);book.setEnabled(false)
    for(const m of meshes.values())m.setEnabled(false)
    $('mission').hidden=true
  }
  hide()
  return {hide,draw(view,slot){
    const {world,player,players,localId,items,can,fuses,dawn,seconds}=view
    storage(view)
    panel.position.set(world.panel.x,1.49,world.panel.z)
    panel.setEnabled(mill.inView(world.panel))
    sockets.forEach((m,i)=>m.material=i>=world.required?dark:i<fuses?glass:red)
    book.position.set(world.ledger.x,.99,world.ledger.z+.44)
    const ledger=items.find(i=>i.kind==='ledger')
    book.setEnabled(!ledger&&!view.ending&&mill.inView(world.ledger))
    hatch.position.set(world.furnace.x,1.28,world.furnace.z)
    hatch.setEnabled(!world.furnaceOpen&&mill.inView(world.furnace))
    gate.position.set(world.exit.x,3.57,world.exit.z-.28)
    gate.setEnabled(mill.inView(world.exit))
    for(const [id,m] of meshes)if(!items.some(i=>i.id===id))m.setEnabled(false)
    for(const i of items){
      const carrier=i.holder&&players[i.holder]
      const show=(!i.holder||(i.kind==='fuse'||i.kind==='ledger')&&i.holder!==localId&&carrier)&&mill.inView(carrier||i)
      const drawer=i.storage?drawers.get(i.id):null
      if(!show||drawer?.open<.42){meshes.get(i.id)?.setEnabled(false);continue}
      if(!meshes.has(i.id))meshes.set(i.id,build(i.kind))
      const m=meshes.get(i.id)
      m.setEnabled(true)
      m.rotation.set(0,0,0)
      if(drawer){
        m.position.set(drawer.front.position.x+drawer.side*.265,i.kind==='key'?.875:i.kind==='fuse'?.903:.92,i.z)
        m.rotation.y=i.kind==='key'?Math.PI/2:0
        m.rotation.x=i.kind==='fuse'?Math.PI/2:0
      }else if(carrier){
        const a=carrier.yaw
        m.position.set(carrier.x-.27*Math.cos(a)-.14*Math.sin(a),carrier.crouched?.58:1.24,
          carrier.z+.27*Math.sin(a)-.14*Math.cos(a))
      }else m.position.set(i.x,i.kind==='ledger'?.24:i.kind==='key'?.05:.16,i.z)
    }
    $('mission').hidden=false
    const inWing=roomAt(world,player)?.id==='records'
    const goal=ledger?(ledger.holder===localId?'Burn at furnace or carry out':ledger.holder?'Escort the carrier':'Recover the dropped ledger'):fuses<world.required?'Restore power · '+fuses+'/'+world.required+' fuses':inWing?'Take the ledger':'Find the Records Wing'
    text('goal',goal)
    const minutes=Math.max(0,Math.ceil((dawn-seconds)/60))
    text('remaining',Math.floor(minutes/60)+'h '+String(minutes%60).padStart(2,'0')+'m until dawn'+(view.paused?' · Ghost stopped':''))
    const bag=inventory(items,can,localId)
    rig.draw(player,bag[slot]??bag[0])
    for(let i=0;i<2;i++){
      text('slot'+i,(i+1)+' · '+(names[bag[i]?.kind]??'Empty'))
      $('slot'+i).setAttribute('aria-pressed',String(i===(bag[slot]?slot:0)))
    }
    text('charge','F · '+player.battery+'%')
    $('charge').classList.toggle('low',player.battery<=20)
    $('swap').hidden=!bag.some(i=>i.kind==='battery')
    $('work').hidden=!player.work
    if(player.work)$('work').value=100*player.progress/world.tuning[player.work+'Ticks']
    const action=interact(world,player,items,can,localId,fuses,slot)
    $('useCan').hidden=!action
    if(action)text('useCan',action.label)
  }}
}
