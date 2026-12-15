import {haunting} from './haunting'
import {clear} from './sim/navigation.mjs'
import {hallDoor} from './sim/cell.mjs'
import {story} from './story'
import {journal} from './journal'
import {water} from './water'
import {wetAt,roomAt} from './sim/world.mjs'
import {multiplayer} from './network'
import {controls} from './input'
import {millAudio} from './sound'
import {drawDebug,clockText} from './debug'
import {apparition} from './figures'
import {supplies} from './supplies'
import {spawn} from './sim/layout.mjs'


export function shift(canvas,cam,lamp,scene,mill,invalidate){
  const props=supplies(scene,mill,cam),audio=millAudio(),greta=apparition(scene,cam,mill,audio)
  const haunt=haunting(cam,audio,mill)
  const $=id=>document.getElementById(id)
  const radar=$('radar'),kit=$('kit'),can=props.build('can'),meter=kit.querySelector('meter')
  can.setEnabled(false)
  let sounds=[],debugTime=0
  const files=journal(scene,mill,audio,()=>actions.tool('read'))
  const runoff=water(scene,mill),radio=$('comms'),dial=$('dial')
  let transmissions=[]
  const write=(node,text)=>{if(node.textContent!==text)node.textContent=text}
  function signals(view,dt,now){
    const {player:p,players}=view
    files.draw(view)
    runoff.draw(view,dt)
    radio.hidden=p.out||view.phase!=='running'
    $('scan').hidden=!p.recorder
    $('recorder').setAttribute('aria-pressed',String(p.recorder))
    if(p.recorder){
      $('scan').querySelector('meter').value=p.signal
      const moving=actions.sample()
      write($('scan').querySelector('b'),moving.a||moving.b?'Hold still':p.impostor?'NO PULSE · EXTRA':p.static?'STATIC · COPY':'Listening')
    }
    if(!dial.hidden)write($('codes'),Object.values(players).map(o=>'Crew 0'+(o.slot+1)+' / '+o.code).join(' · '))
    transmissions=transmissions.filter(e=>now<e.until)
    const lines=transmissions.map(e=>{
      if(e.type==='reserve')return 'Supply · Battery on floor'
      const a=Math.atan2(e.x-p.x,e.z-p.z)-cam.rotation.y
      const arrow='↑↗→↘↓↙←↖'[(Math.round(a*4/Math.PI)+16)%8]
      const mismatch=e.code&&Object.values(players).find(o=>o.slot===e.slot)?.code!==e.code
      return 'Crew 0'+(e.slot+1)+' · '+e.message+(e.code?' / '+e.code:'')+(mismatch?' · INVALID':'')+'  '+arrow
    })
    if(wetAt(view.world,p))lines.push('Runoff · Seek dry ground')
    write($('transmission'),lines.join('\n'))
  }
  function hide(){
    haunt.reset()
    files.hide()
    radio.hidden=true;dial.hidden=true;runoff.hide();transmissions=[]
    props.hide();audio.bed();lamp.intensity=420
    can.setEnabled(false);kit.hidden=true
    greta.hide()
  }
  function render(view,dt){
    const now=performance.now()
    const captive=view.sequence==='cell'
    if(mill.show(view.world,captive?hallDoor:cam.position,view.stage,dt))invalidate()
    const moment=haunt.tick(view,dt)
    if(captive){
      audio.bed('cell')
      greta.draw(view,dt,now)
      return
    }
    signals(view,dt,now)
    const live=view.phase==='running'
    let threat=0,hunt=0
    if(live&&!view.paused&&!view.player.out){
      for(const g of view.ghosts){
        if(!g.active)continue
        const distance=Math.hypot(g.x-cam.position.x,g.z-cam.position.z)
        const audible=distance<19&&clear(view.world,cam.position,g,0,1.5,1.5)
        const near=Math.max(0,1-distance/19)*(audible?1:.23)
        const chasing=g.state==='Hunt'&&g.target===view.localId
        threat=Math.max(threat,chasing?.33+.67*near:near*.78)
        hunt=Math.max(hunt,chasing?.36+.64*near:g.state==='Hunt'?near*.46:0)
      }
    }
    audio.bed(live&&(roomAt(view.world,cam.position)?.id??'hall'),threat,view.stage>0,hunt,!!moment)
    greta.draw(view,dt,now,moment?.glimpse)
    const {can:item,player,localId}=view
    can.setEnabled(!item.holder&&mill.inView(item))
    can.position.set(item.x,item.y,item.z)
    can.rotation.x=item.airborne?now*.011:0
    kit.hidden=player.out
    meter.value=player.stamina
    meter.hidden=player.stamina>=100
    const held=item.holder===localId
    $('toss').hidden=!held
    props.draw(view,actions.slot)
    if(player.battery===0){lamp.setEnabled(false);$('lamp').setAttribute('aria-pressed','false')}
    lamp.intensity=view.ending==='burn'?0:player.battery<=20&&Math.sin(now*.022)+Math.sin(now*.041)>1.48?72:420
    if(moment)lamp.intensity*=moment.light
    debugTime-=dt
    if(!radar.hidden&&debugTime<=0){
      sounds=sounds.filter(s=>now-s.start<1800)
      drawDebug(radar,view.world,view,player,sounds)
      debugTime=.1
    }
  }
  const actions={
    fx:kind=>audio.play({kind}),slot:0,skip:key=>{if(!radar.hidden)net.debugKey(key)},
    audio:audio.enable,visible:mill.inView,
    begin(){audio.enable();net.solo()},
    solo(){
      hide();mill.reset();invalidate();actions.resetInput()
      cam.position.set(spawn.x,1.64,spawn.z);cam.rotation.set(-.022,.015,0)
      $('status').hidden=false;$('status').textContent='Click to enter'
      document.body.classList.remove('lost')
      radar.hidden=true
    },
    clear(){sounds=[];hide()},
    tool(action){
      audio.play({kind:action==='read'?'page':'click'})
      net.tool(action)
      if(typeof action==='number')dial.hidden=true
    },
    interact:haunt.interact,
    cue(event){
      if(event.type==='drip'){runoff.drip(event);return}
      if(event.kind==='radio'||event.type==='reserve'){
        transmissions.push({...event,until:performance.now()+5500})
        transmissions=transmissions.slice(-3)
        if(event.type==='reserve')return
      }
      if(event.type!=='tap'){
        sounds.push({...event,start:performance.now()})
        if(sounds.length>32)sounds.shift()
      }
    },
    lost:()=>net.lost(),
    restart(){audio.enable();net.restart()},
    metrics:()=>net.toggle(),
    debug(){radar.hidden=!radar.hidden;debugTime=0},
    noise:()=>net.noise(),
    drop:()=>net.drop(),
    use:()=>net.use(),
    throw:()=>net.throw()
  }
  $('retry').onclick=actions.restart
  $('radioButton').onclick=()=>{dial.hidden=!dial.hidden}
  $('recorder').onclick=()=>actions.tool('recorder')
  for(const button of dial.querySelectorAll('button'))button.onclick=()=>actions.tool(Number(button.dataset.radio))
  controls(canvas,cam,lamp,actions)
  const net=multiplayer(scene,cam,actions,audio,render)
  const sequence=story(scene,cam,net,audio)
  return dt=>sequence(net.frame(dt),dt)

}
