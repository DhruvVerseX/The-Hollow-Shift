import {preferences} from './settings'
export function controls(canvas,camera,light,actions){
  const sprint=document.querySelector('#run')
  let held=false
  sprint.onpointerdown=e=>{sprint.setPointerCapture(e.pointerId);held=true;actions.begin()}
  sprint.onlostpointercapture=()=>{held=false}
  let using=false,swapping=false
  const use=document.querySelector('#useCan'),swap=document.querySelector('#swap')
  document.getElementById('drop').onclick=()=>actions.drop()
  use.onpointerdown=e=>{use.setPointerCapture(e.pointerId);using=true;actions.begin();actions.use()}
  use.onlostpointercapture=()=>{using=false}
  swap.onpointerdown=e=>{swap.setPointerCapture(e.pointerId);swapping=true}
  swap.onlostpointercapture=()=>{swapping=false}
  function slot(i){
    if(i!==actions.slot)actions.fx('swap')
    actions.slot=i
  }
  for(const i of [0,1])document.getElementById('slot'+i).onclick=()=>slot(i)
  document.querySelector('#toss').onclick=()=>actions.throw()
  const duck=document.querySelector('#duck')
  let crouched=false
  function crouch(on){
    if(crouched!==on)actions.fx('paper')
    crouched=on
    duck.setAttribute('aria-pressed',String(on))
    camera.position.y=on?.86:1.64
  }
  duck.onclick=()=>{actions.begin();crouch(!crouched)}
  const keys=new Set(),stick=document.querySelector('#stick'),lamp=document.querySelector('#lamp')
  let dx=0,dz=0,moveId,lookId,x,y
  function toggle(){
    actions.fx('click')
    light.setEnabled(!light.isEnabled())
    lamp.setAttribute('aria-pressed',String(light.isEnabled()))
  }
  lamp.onclick=()=>{actions.audio();toggle()}
  const status=document.querySelector('#status')
  const touch=matchMedia('(pointer:coarse)').matches
  status.textContent=touch?'Swipe to look':'Click to enter'
  const details=document.getElementById('hudMenu')
  const showDetails=open=>details.setAttribute('aria-expanded',String(open))
  details.onclick=()=>showDetails(details.getAttribute('aria-expanded')!=='true')
  function lock(){
    actions.begin()
    if(!touch)canvas.requestPointerLock()?.catch(()=>{status.textContent='Drag to look'})
  }
  status.onclick=()=>{lock();if(touch)status.hidden=true}
  document.onpointerlockchange=()=>{
    showDetails(!document.pointerLockElement)
    document.body.classList.toggle('playing',document.pointerLockElement===canvas)
    keys.clear()
    status.hidden=!!document.pointerLockElement
    status.textContent='Click to resume'
  }
  window.onkeydown=e=>{
    if(e.defaultPrevented||document.querySelector('dialog[open],#welcome:not([hidden]),#loading:not([hidden])')||e.target.id==='code')return
    if(!document.getElementById('arrival').hidden){
      if(e.code==='Space'||e.code==='Escape'){e.preventDefault();document.getElementById('skip').click()}
      return
    }
    if(!document.getElementById('cell').hidden&&!['KeyW','KeyA','KeyS','KeyD','KeyE'].includes(e.code))return
    if(!e.repeat&&e.code==='KeyH'){document.getElementById('freeze').click();return}
    if(!e.repeat&&e.code==='KeyM'){actions.metrics();return}
    if(!e.repeat&&e.code==='KeyR'){actions.restart();return}
    if(actions.lost())return
    if(!e.repeat&&e.code==='KeyQ')actions.tool('recorder')
    if(!e.repeat&&e.code==='KeyZ')document.getElementById('radioButton').click()
    if(!e.repeat&&/^Digit[3-7]$/.test(e.code))actions.tool(Number(e.code.at(-1))-3)
    if(['KeyW','KeyA','KeyS','KeyD','KeyC','KeyN','KeyE'].includes(e.code))actions.begin()
    keys.add(e.code)
    if(!e.repeat&&e.code==='KeyG')actions.debug()
    if(!e.repeat&&e.code==='Delete')actions.drop()
    if(!e.repeat&&e.code==='KeyE')actions.use()
    if(e.code==='Digit1'||e.code==='Digit2')slot(e.code==='Digit1'?0:1)
    if(!e.repeat){
      const debug={KeyI:'dye',KeyT:'next',KeyY:'hour',KeyJ:'spawn',KeyL:'book',KeyK:'boiler',KeyU:'gate'}
      if(debug[e.code])actions.skip(debug[e.code])
    }
    if(!e.repeat&&e.code==='KeyN')actions.noise('clank')
    if(!e.repeat&&e.code==='KeyC')crouch(!crouched)
    if(!e.repeat&&e.code==='KeyF')toggle()
    if(!e.repeat&&e.code==='KeyP'){
      const fps=document.querySelector('#fps')
      fps.hidden=!fps.hidden
      document.body.classList.toggle('showfps',!fps.hidden)
    }
  }
  window.addEventListener('settings-open',()=>{keys.clear();reset()})
  window.onkeyup=e=>keys.delete(e.code)
  window.onblur=()=>{keys.clear();reset()}
  function look(a,b){
    a*=preferences.sensitivity/100;b*=preferences.sensitivity/100
    camera.rotation.y+=a*.0024
    camera.rotation.x=Math.max(-1.49,Math.min(1.49,camera.rotation.x+b*.0024))
  }
  document.onmousemove=e=>{if(document.pointerLockElement===canvas)look(e.movementX,e.movementY)}
  canvas.onpointerdown=e=>{
    if(!document.getElementById('arrival').hidden)return
    showDetails(false)
    actions.begin()
    if(e.pointerType==='mouse'&&e.button===0)actions.throw()
    if(e.pointerType==='mouse')lock()
    else status.hidden=true
    if(document.pointerLockElement)return
    lookId=e.pointerId;x=e.clientX;y=e.clientY
    if(e.pointerType!=='mouse')canvas.setPointerCapture(lookId)
  }
  canvas.onpointermove=e=>{
    if(e.pointerId!==lookId||document.pointerLockElement)return
    look(e.clientX-x,e.clientY-y);x=e.clientX;y=e.clientY
  }
  canvas.onlostpointercapture=()=>{lookId=undefined}
  window.addEventListener('pointerup',e=>{if(e.pointerId===lookId)lookId=undefined})
  stick.onpointerdown=e=>{actions.begin();moveId=e.pointerId;stick.setPointerCapture(moveId);stick.onpointermove(e)}
  stick.onpointermove=e=>{
    if(e.pointerId!==moveId)return
    const r=stick.getBoundingClientRect()
    dx=(e.clientX-r.left-53)/40;dz=(r.top+53-e.clientY)/40
    const d=Math.max(1,Math.hypot(dx,dz));dx/=d;dz/=d
    stick.firstChild.style.transform='translate('+dx*40+'px,'+(-dz*40)+'px)'
  }
  function reset(){using=swapping=held=false;dx=dz=0;moveId=undefined;stick.firstChild.style.transform=''}
  stick.onlostpointercapture=reset
  actions.setPose=p=>{
    crouch(p.crouched)
    if(light.isEnabled()!==p.light)toggle()
    camera.rotation.set(p.pitch,p.yaw,0)
  }
  actions.resetInput=()=>{
    keys.clear();reset();crouch(false)
    if(!light.isEnabled())toggle()
  }
  actions.sample=()=>({
    a:Math.max(-1,Math.min(1,dx+keys.has('KeyD')-keys.has('KeyA'))),
    b:Math.max(-1,Math.min(1,dz+keys.has('KeyW')-keys.has('KeyS'))),
    yaw:Math.atan2(Math.sin(camera.rotation.y),Math.cos(camera.rotation.y)),
    hold:using||keys.has('KeyE'),swap:swapping||keys.has('KeyX'),slot:actions.slot,
    sprint:held||keys.has('ShiftLeft')||keys.has('ShiftRight'),
    pitch:camera.rotation.x,crouched,light:light.isEnabled()
  })

}
