export function controls(canvas,camera,light,blocks,actions){
  const duck=document.querySelector('#duck')
  let crouched=false
  function crouch(on){
    crouched=on
    duck.setAttribute('aria-pressed',String(on))
    camera.position.y=on?.86:1.64
  }
  duck.onclick=()=>{actions.begin();crouch(!crouched)}
  const keys=new Set(),stick=document.querySelector('#stick'),lamp=document.querySelector('#lamp')
  let dx=0,dz=0,moveId,lookId,x,y
  function toggle(){
    light.setEnabled(!light.isEnabled())
    lamp.setAttribute('aria-pressed',String(light.isEnabled()))
  }
  lamp.onclick=()=>{actions.audio();toggle()}
  const status=document.querySelector('#status')
  const touch=matchMedia('(pointer:coarse)').matches
  status.textContent=touch?'Swipe to look':'Click to enter'
  function lock(){
    actions.begin()
    if(!touch)canvas.requestPointerLock()?.catch(()=>{status.textContent='Drag to look'})
  }
  status.onclick=()=>{lock();if(touch)status.hidden=true}
  document.onpointerlockchange=()=>{
    document.body.classList.toggle('playing',document.pointerLockElement===canvas)
    keys.clear()
    status.hidden=!!document.pointerLockElement
    status.textContent='Click to resume'
  }
  window.onkeydown=e=>{
    if(!e.repeat&&e.code==='KeyR'){actions.restart();return}
    if(actions.lost())return
    if(['KeyW','KeyA','KeyS','KeyD','KeyC','KeyN'].includes(e.code))actions.begin()
    keys.add(e.code)
    if(!e.repeat&&e.code==='KeyG')actions.debug()
    if(!e.repeat&&e.code==='KeyN')actions.noise('clank')
    if(!e.repeat&&e.code==='KeyC')crouch(!crouched)
    if(!e.repeat&&e.code==='KeyF')toggle()
    if(!e.repeat&&e.code==='KeyP'){
      const fps=document.querySelector('#fps')
      fps.hidden=!fps.hidden
      document.body.classList.toggle('showfps',!fps.hidden)
    }
  }
  window.onkeyup=e=>keys.delete(e.code)
  window.onblur=()=>{keys.clear();reset()}
  function look(a,b){
    camera.rotation.y+=a*.0024
    camera.rotation.x=Math.max(-1.49,Math.min(1.49,camera.rotation.x+b*.0024))
  }
  document.onmousemove=e=>{if(document.pointerLockElement===canvas)look(e.movementX,e.movementY)}
  canvas.onpointerdown=e=>{
    actions.begin()
    if(e.pointerType==='mouse')lock()
    else status.hidden=true
    if(document.pointerLockElement)return
    lookId=e.pointerId;x=e.clientX;y=e.clientY
    canvas.setPointerCapture(lookId)
  }
  canvas.onpointermove=e=>{
    if(e.pointerId!==lookId||document.pointerLockElement)return
    look(e.clientX-x,e.clientY-y);x=e.clientX;y=e.clientY
  }
  canvas.onlostpointercapture=()=>{lookId=undefined}
  stick.onpointerdown=e=>{actions.begin();moveId=e.pointerId;stick.setPointerCapture(moveId);stick.onpointermove(e)}
  stick.onpointermove=e=>{
    if(e.pointerId!==moveId)return
    const r=stick.getBoundingClientRect()
    dx=(e.clientX-r.left-53)/40;dz=(r.top+53-e.clientY)/40
    const d=Math.max(1,Math.hypot(dx,dz));dx/=d;dz/=d
    stick.firstChild.style.transform='translate('+dx*40+'px,'+(-dz*40)+'px)'
  }
  function reset(){dx=dz=0;moveId=undefined;stick.firstChild.style.transform=''}
  stick.onlostpointercapture=reset
  function clear(x,z){
    return Math.abs(x)<7.43&&z>.46&&z<31.54&&!blocks.some(([a,b,c,d])=>x>a-.37&&x<b+.37&&z>c-.37&&z<d+.37)
  }
  actions.resetInput=()=>{
    keys.clear();reset();crouch(false)
    if(!light.isEnabled())toggle()
  }
  return dt=>{
    let a=dx+keys.has('KeyD')-keys.has('KeyA'),b=dz+keys.has('KeyW')-keys.has('KeyS')
    if(!(a||b))return
    const p=camera.position,t=camera.rotation.y,speed=dt*(crouched?1.45:3.15)/Math.max(1,Math.hypot(a,b))
    const nx=p.x+(a*Math.cos(t)+b*Math.sin(t))*speed,nz=p.z+(b*Math.cos(t)-a*Math.sin(t))*speed
    if(clear(nx,p.z))p.x=nx
    if(clear(p.x,nz))p.z=nz
  }
}
