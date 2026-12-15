import {MeshBuilder,Color3 as C} from './babylon'
import {TransformNode} from '@babylonjs/core/Meshes/transformNode'
import {random,texture} from './textures'
import {exterior} from './exterior'
import {millAir} from './air'

function dashboard({scene,mat,set,box,black,rod}){
  const rubber=mat('leather','#0c1013','concrete_floor_02')
  const trim=mat('trim','#343a42')
  const gauges=texture(scene,'instruments',1024,360,c=>{
    c.fillStyle='#050708';c.fillRect(0,0,1024,360)
    for(let j=0;j<3;j++){
      c.save();c.translate(182+330*j,180)
      c.lineWidth=5;c.strokeStyle='#423933';c.beginPath();c.arc(0,0,156,0,Math.PI*2);c.stroke()
      c.fillStyle='#e7ac60';c.font='18px monospace';c.textAlign='center'
      c.fillText(['RPM × 100','KM/H','FUEL'][j],0,94)
      for(let i=0;i<=40;i++){
        const a=-2.19+i*.11
        c.save();c.rotate(a);c.fillRect(-1,-139,i%5?2:5,i%5?8:16);c.restore()
        if(i%5===0)c.fillText(String(i*(j===1?4:2)),Math.sin(a)*105,-Math.cos(a)*105+6)
      }
      c.rotate([-1.85,-2.2,.66][j]);c.fillStyle='#ff4925';c.fillRect(-2,-125,5,146)
      c.beginPath();c.arc(0,0,11,0,Math.PI*2);c.fill();c.restore()
    }
  })
  const instruments=mat('gauges','#ffe9c2',gauges,1)
  const radio=mat('clock','#ffb965',texture(scene,'time',400,96,c=>{
    c.fillStyle='#140f09';c.fillRect(0,0,400,96);c.font='bold 53px monospace';c.fillStyle='#ffb763'
    c.fillText('FM   21:57',30,67)
  }),1)
  box(black,.37,.52,-.24,1.91,.8,3.71)
  box(trim,.37,.87,1.24,1.85,.12,1.12)
  box(rubber,.37,.79,.66,1.84,.41,.35)
  box(black,0,.943,.57,.55,.18,.22)
  box(instruments,0,.95,.454,.45,.155,.006)
  box(radio,.531,.904,.475,.238,.058,.011)
  for(let i=0;i<7;i++)box(trim,.53,.807+i*.009,.469,.27,.004,.02)
  for(const x of [.363,.696])rod(trim,x,.901,.462,.024,.03).rotation.x=Math.PI/2
  const wheel=new TransformNode('wheel',scene)
  wheel.position.set(0,.94,.344);wheel.rotation.x=-.28
  set(MeshBuilder.CreateTorus('rim',{diameter:.385,thickness:.037,tessellation:64},scene),rubber,0,0,0,wheel).rotation.x=Math.PI/2
  box(black,0,0,0,.168,.109,.068,wheel)
  box(black,0,0,0,.374,.046,.037,wheel)
  box(trim,0,0,-.038,.062,.016,.003,wheel)
  box(black,0,-.12,0,.049,.142,.04,wheel)
  const driverDoor=new TransformNode('driver door',scene)
  driverDoor.position.set(-.5,0,.58)
  for(const x of [-.5,1.24]){
    box(black,x,1.264,.482,.084,.81,.091).rotation.x=-.67
    if(x<0)box(black,0,.84,-.66,.09,.34,1.39,driverDoor)
    else box(black,x,.84,-.08,.09,.34,1.39)
    box(trim,x,1.16,-.62,.1,.68,.15)
    box(black,x,1.03,.42,.35,.092,.12)
  }
  box(black,.37,1.56,-.442,1.92,.1,1.58)
  box(black,.37,1.51,.31,1.88,.12,.1)
  box(black,.33,1.423,.455,.018,.15,.025)
  box(black,.33,1.364,.454,.286,.088,.033)
  box(trim,.33,1.364,.435,.258,.068,.004)
  const drops=texture(scene,'windscreen',1536,512,(c,w,h)=>{
    const rand=random(407)
    for(let i=0;i<3700;i++){
      const x=rand()*w,y=rand()*h,r=.6+rand()**4*4
      c.fillStyle='#07111a83';c.beginPath();c.ellipse(x,y,r,r*1.4,0,0,Math.PI*2);c.fill()
      c.fillStyle='#d4ecff73';c.fillRect(x-r*.63,y+r*.63,r*1.22,.7+r*.18)
      if(r>4)c.fillRect(x,y-26,.46,23)
    }
  })
  drops.hasAlpha=true
  const glass=mat('rain','#d5eafa',drops,1)
  glass.useAlphaFromDiffuseTexture=true
  const pane=set(MeshBuilder.CreatePlane('windshield',{width:1.78,height:.79},scene),glass,.37,1.265,.527)
  pane.rotation.x=-.67
  const wiper=new TransformNode('wiper',scene)
  wiper.parent=pane;wiper.position.set(-.41,-.34,-.018)
  box(black,.209,0,0,.425,.012,.012,wiper)
  box(black,.468,0,0,.39,.019,.011,wiper)
  for(const x of [-.49,1.23])rod(black,x,.32,1.03,.32,.19).rotation.z=Math.PI/2
  return {wiper,driverDoor}
}

const ease=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)}
export function arrival(kit,net,audio){
  const {scene,cam,box,rod,mat,light,black,steel,red,brick,cement}=kit
  const sky=exterior(scene,true)
  box(sky,0,10,32,98,56,.05)
  for(const x of [-24,24])box(sky,x,10,6,.05,56,64)
  box(sky,0,29,7,50,.05,52)
  box(cement,0,-.105,5,44,.21,36)
  const window=mat('cold panes','#4d6d84',null,.52)
  const warm=mat('night watch','#e08641',null,.85)
  const sign=mat('mill name','#dad4c6',texture(scene,'mill',1024,160,c=>{
    c.fillStyle='#0e181e';c.fillRect(0,0,1024,160)
    c.strokeStyle='#958d79';c.lineWidth=3;c.strokeRect(8,8,1008,144)
    c.fillStyle='#ddd5bb';c.font='bold 88px Georgia';c.textAlign='center'
    c.fillText('GREYWATER MILL',512,111)
  }),.84)
  for(const s of [-1,1]){
    box(brick,s*8.91,5,12.4,15.82,10,.8)
    for(let j=0;j<5;j++){
      const x=s*(3.3+3*j)
      box(steel,x,5,11.88,.23,10,.36)
      for(let k=0;k<3;k++){
        const y=1.84+3.09*k
        box(black,x+s*1.5,y,11.95,2.32,2.29,.16)
        box(k===1&&j===0&&s<0?warm:(j+k)%3?window:black,x+s*1.5,y,11.84,2.15,2.12,.04)
        for(const offset of [-.54,0,.54]){
          box(black,x+s*1.5+offset,y,11.79,.059,2.14,.066)
          box(black,x+s*1.5,y+offset,11.79,2.17,.055,.066)
        }
      }
    }
    box(steel,s*1.05,1.5,11.92,.16,3,.27)
    rod(brick,s*6,7,17,.78,14)
    for(const y of [11,12.8,13.87])rod(steel,s*6,y,17,.82,.15)
    rod(red,s*6,14.06,17,.12,.17)
    box(steel,s*2.84,1.28,11.68,.24,2.55,.28)
    for(let j=0;j<3;j++)box(warm,s*2.84,.58+j*.55,11.68,.25,.17,.3)
    box(steel,s*2.64,3.09,11.12,.093,.094,2.26)
  }
  box(brick,0,6.5,12.4,2.05,7,.8)
  box(sign,0,3.96,11.89,6.2,.97,.13)
  box(black,0,3.03,11.13,5.85,.14,2.25)
  box(red,0,2.91,10.72,.86,.11,.18)
  const hinge=new TransformNode('entrance',scene);hinge.position.set(-.97,0,12.06)
  box(steel,.97,1.45,0,1.94,2.9,.13,hinge)
  for(const x of [.57,1.37])box(black,x,2.02,-.074,.62,.69,.028,hinge)
  box(black,1.65,1.26,-.131,.048,.51,.104,hinge)
  box(black,0,1.53,15,3,3.09,.2)
  for(const s of [-1,1])box(black,s*1.12,1.53,13.6,.18,3.1,3.1)
  const {wiper,driverDoor}=dashboard(kit)
  light(-4,6,6,'#92c9ff',1.66,21)
  light(0,2.56,10.42,'#ff3d20',2.3,6)
  light(.41,1.06,3.17,'#ffdeac',1.04,10)
  light(.03,1.16,.16,'#b8d0df',.83,1.27)
  millAir(scene)({id:'yard',x:-2,z:1,width:12,length:12},true)
  const caption=document.getElementById('caption'),skip=document.getElementById('skip')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  let nextStep=6.3
  let elapsed=0,sent=false,ready=false
  skip.hidden=false
  function finish(){
    if(sent)return
    sent=true;skip.hidden=true;net.arrived()
    caption.textContent='Waiting for the crew…'
  }
  return {skip:finish,frame(view,dt){
    if(!ready)ready=scene.isReady()
    if(!sent&&ready)elapsed+=dt
    const t=elapsed
    audio.bed(t<3.67?'car':t<14.3?'yard':'hall')
    if(!sent&&ready){
      if(t>=3.67&&t-dt<3.67)audio.play({kind:'car'})
      if(t>=12.02&&t-dt<12.02)audio.play({kind:'open'})
      if(t>=nextStep&&t<14.7){
        audio.play({kind:t<12&&Math.random()<.34?'splash':'step'})
        nextStep+=.61
      }
    }
    if(t>=15.6)finish()
    if(!sent){
      const line=t<4.7?'10 PM. My first night on duty at Greywater Mill.':
        t<9.8?'The foreman left one message. “Get the power back on.”':
        t<14.8?'“Find the ledger before dawn. And if she calls your name, keep walking.”':''
      if(caption.textContent!==line)caption.textContent=line
    }
    driverDoor.rotation.y=1.28*ease((t-3.67)/1.25)
    wiper.rotation.z=reduced ? .09 : .09+2.54*Math.sin(Math.min(t/3.9,1)*Math.PI)**2
    const leave=ease((t-4.4)/1.8),walk=ease((t-6.1)/9.5)
    const bob=reduced?0:Math.sin(t*10.3)*.026*Math.sin(walk*Math.PI)
    const x=reduced?(t<5.5?0:-1.45):-1.48*leave*(1-ease((walk-.18)/.67))
    cam.position.set(x,1.19+.47*leave+bob,reduced?(t<5.5?0:t<10?4.4:8.3):-.19*leave+13.94*walk)
    cam.rotation.set(.093-.15*ease(t/4)+.087*leave,-.85*Math.sin(leave*Math.PI)*(reduced?0:1)+.17*leave*(1-ease(walk/.72)),0)
    hinge.rotation.y=-1.62*ease((t-12.02)/1.68)
    scene.getEngine().getRenderingCanvas().style.opacity=String((1-ease((t-14.4)/1.05))*(1-.98*Math.sin(leave*Math.PI)**4))
  }}
}
