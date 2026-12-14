import {multiplayer} from './network'
import {controls} from './input'
import {millAudio} from './sound'
import {drawDebug,clockText} from './debug'
import {walter} from './walter'
import {createNight} from './sim/night.mjs'
import {fixedLoop} from './sim/fixed.mjs'
import {hallMap,spawn} from './sim/layout.mjs'
import {punchIn,clockSettings} from './sim/punch-in.mjs'

export function shift(canvas,cam,lamp,scene){
  const audio=millAudio(),model=walter(scene)
  const radar=document.querySelector('#radar'),caught=document.querySelector('#caught')
  const settings={...clockSettings}
  const scale=Number(new URLSearchParams(location.search).get('clock'))
  if(scale>=1&&scale<=40)settings.secondsPerSecond=scale
  let night,advance,started=false,stride=0,lastNoise='',noiseTime=0,debugTime=0
  const sounds=[]
  const player=()=>({x:cam.position.x,z:cam.position.z,yaw:cam.rotation.y,
    light:lamp.isEnabled(),crouched:cam.position.y<1})
  function tick(){
    const events=night.step({player:player(),sounds})
    sounds.length=0
    for(const event of events){
      if(event.type==='caught'){
        document.exitPointerLock?.()
        document.body.classList.add('lost')
        caught.querySelector('p').textContent='Caught by Walter Pruett · '+clockText(night.state.seconds)
      }else if(event.type==='punch'||event.type==='bell')audio.play(event,cam)
    }
  }
  function reset(){
    night=createNight(hallMap,[punchIn],settings)
    advance=fixedLoop(tick)
    stride=noiseTime=debugTime=0;sounds.length=0
    cam.position.set(spawn.x,1.64,spawn.z);cam.rotation.set(-.022,.015,0)
    document.body.classList.remove('lost')
  }
  reset()
  const actions={
    audio:audio.enable,
    begin(){
      if(!started){
        audio.enable();started=true
        document.querySelector('#status').hidden=true
      }
    },
    lost:()=>net.active?net.lost():night.state.caught,
    metrics:()=>net.toggle(),
    solo(){
      reset();actions.resetInput();started=false
      document.querySelector('#status').hidden=false;document.querySelector('#status').textContent='Click to enter'
      model(night.state.ghosts[0],0)
    },
    restart(){
      if(net.active){net.restart();return}
      reset();actions.resetInput();started=false;actions.begin()
      if(!document.pointerLockElement&&!matchMedia('(pointer:coarse)').matches){
        const status=document.querySelector('#status')
        status.textContent='Click to look';status.hidden=false
      }
    },
    debug(){radar.hidden=!radar.hidden;debugTime=0},
    noise(kind){
      const sound={kind,x:cam.position.x,z:cam.position.z}
      lastNoise=kind.toUpperCase();noiseTime=.85
      if(net.active){net.noise();return}
      sounds.push(sound)
      audio.play({type:kind},cam)
    }
  }
  caught.querySelector('button').onclick=actions.restart
  const input=controls(canvas,cam,lamp,actions)
  const net=multiplayer(scene,cam,actions,audio,model)
  return dt=>{
    if(net.active){
      const view=net.frame(dt)
      noiseTime-=dt;debugTime-=dt
      if(view&&!radar.hidden&&debugTime<=0){
        drawDebug(radar,hallMap,view,player(),noiseTime>0?lastNoise:'—')
        debugTime=.1
      }
      return
    }
    if(night.state.caught)return
    if(started){
      const {x,z}=cam.position
      input(Math.min(.05,dt))
      stride+=Math.hypot(cam.position.x-x,cam.position.z-z)
      if(stride>.95){stride=0;if(cam.position.y>1)actions.noise('step')}
      advance(dt)
    }
    model(night.state.ghosts[0],dt)
    noiseTime-=dt;debugTime-=dt
    if(!radar.hidden&&debugTime<=0){
      drawDebug(radar,hallMap,night.state,player(),noiseTime>0?lastNoise:'—')
      debugTime=.1
    }
  }
}
