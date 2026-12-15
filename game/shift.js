import {journal} from './journal'
import {water} from './water'
import {wetAt} from './sim/world.mjs'
import {multiplayer} from './network'
import {controls} from './input'
import {millAudio} from './sound'
import {drawDebug,clockText} from './debug'
import {walter} from './walter'
import {MeshBuilder,StandardMaterial,Color3} from './babylon'
import {supplies} from './supplies'
import {spawn} from './sim/layout.mjs'


function canModel(scene){
  const body=MeshBuilder.CreateCylinder('tin',{height:.24,diameter:.15,tessellation:14},scene)
  body.material=new StandardMaterial('oxide paint',scene)
  body.material.disableLighting=true
  body.material.diffuseColor=new Color3(.44,.18,.06)
  body.material.emissiveColor=new Color3(.38,.19,.064)
  const steel=new StandardMaterial('tin rim',scene)
  steel.disableLighting=true
  steel.emissiveColor=new Color3(.54,.6,.62)
  for(const y of [-.114,.114]){
    const rim=MeshBuilder.CreateCylinder('lid',{height:.018,diameter:.158,tessellation:14},scene)
    rim.material=steel;rim.parent=body;rim.position.y=y
  }
  body.setEnabled(false)
  return body
}

export function shift(canvas,cam,lamp,scene,mill,invalidate){
  const props=supplies(scene,mill),audio=millAudio(),models={'punch-in':walter(scene),listener:walter(scene,true)}
  const $=id=>document.getElementById(id)
  const radar=$('radar'),kit=$('kit'),can=canModel(scene),meter=kit.querySelector('meter')
  let sounds=[],lastTap=-Infinity,debugTime=0
  const files=journal(scene,mill,audio,()=>actions.tool('read'))
  const runoff=water(scene,mill),radio=$('comms'),dial=$('dial')
  const warnings={'punch-in':'Clock punches after closing.',listener:'Keep the aisles quiet.',echo:'Intercom repeats calls. Verify codes.',dyer:'Green runoff moves. Stay on grating.'}
  let briefUntil=0,transmissions=[]
  const write=(node,text)=>{if(node.textContent!==text)node.textContent=text}
  function signals(view,dt,now){
    const {player:p,players}=view
    files.draw(view)
    runoff.draw(view,dt)
    radio.hidden=p.out||view.phase!=='running'
    if(now>briefUntil)write($('briefing'),'')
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
    files.hide()
    radio.hidden=true;dial.hidden=true;runoff.hide();transmissions=[]
    props.hide();audio.hum(false);audio.drone();lamp.intensity=420
    can.setEnabled(false);kit.hidden=true
    for(const draw of Object.values(models))draw({active:false},0)
  }
  function render(view,dt){
    const now=performance.now()
    if(mill.show(view.world,cam.position,view.stage,dt))invalidate()
    signals(view,dt,now)
    if(!models.dyer&&view.ghosts.some(g=>g.config.id==='dyer'&&g.active))models.dyer=walter(scene,false,false,true)
    const foreman=view.ghosts.find(g=>g.config.id==='foreman')
    if(foreman&&!models.foreman)models.foreman=walter(scene,false,true)
    audio.drone(view.paused||view.phase!=='running'?null:foreman,cam)
    for(const g of view.ghosts)models[g.config.id]?.(mill.inView(g)?g:{active:false},dt,(now-lastTap)/1000)
    const {can:item,player,localId}=view
    can.setEnabled(!item.holder&&mill.inView(item))
    can.position.set(item.x,item.y,item.z)
    can.rotation.x=item.airborne?now*.011:0
    kit.hidden=player.out
    meter.value=player.stamina
    const pace=player.exhausted?'Recover':player.sprinting?'Sprint':player.crouched?'Crouch':'Stamina'
    if($('pace').textContent!==pace)$('pace').textContent=pace
    const held=item.holder===localId
    $('toss').hidden=!held
    props.draw(view,actions.slot)
    audio.hum(view.stage>0&&view.phase==='running')
    if(player.battery===0){lamp.setEnabled(false);$('lamp').setAttribute('aria-pressed','false')}
    lamp.intensity=view.ending==='burn'?0:player.battery<=20&&Math.sin(now*.022)+Math.sin(now*.041)>1.48?72:420
    debugTime-=dt
    if(!radar.hidden&&debugTime<=0){
      sounds=sounds.filter(s=>now-s.start<1800)
      drawDebug(radar,view.world,view,player,sounds)
      debugTime=.1
    }
  }
  const actions={
    slot:0,skip:key=>{if(!radar.hidden)net.debugKey(key)},
    audio:audio.enable,visible:mill.inView,
    begin(){audio.enable();net.solo()},
    solo(){
      hide();mill.reset();invalidate();actions.resetInput()
      cam.position.set(spawn.x,1.64,spawn.z);cam.rotation.set(-.022,.015,0)
      $('status').hidden=false;$('status').textContent='Click to enter'
      document.body.classList.remove('lost')
      radar.hidden=true
    },
    clear(){sounds=[];lastTap=-Infinity;hide()},
    brief(roster){
      briefUntil=performance.now()+12000
      write($('briefing'),['Shift notice',...roster.split(',').map(id=>warnings[id]).filter(Boolean)].join('\n'))
    },
    tool(action){
      net.tool(action)
      if(typeof action==='number')dial.hidden=true
    },
    cue(event){
      if(event.type==='drip'){runoff.drip(event);return}
      if(event.kind==='radio'||event.type==='reserve'){
        transmissions.push({...event,until:performance.now()+5500})
        transmissions=transmissions.slice(-3)
        if(event.type==='reserve')return
      }
      if(event.type==='tap')lastTap=performance.now()
      else{
        sounds.push({...event,start:performance.now()})
        if(sounds.length>32)sounds.shift()
      }
    },
    lost:()=>net.lost(),
    restart(){audio.enable();net.restart()},
    metrics:()=>net.toggle(),
    debug(){radar.hidden=!radar.hidden;debugTime=0},
    noise:()=>net.noise(),
    use:()=>net.use(),
    throw:()=>net.throw()
  }
  $('caught').querySelector('button').onclick=actions.restart
  $('radioButton').onclick=()=>{dial.hidden=!dial.hidden}
  $('recorder').onclick=()=>actions.tool('recorder')
  for(const button of dial.querySelectorAll('button'))button.onclick=()=>actions.tool(Number(button.dataset.radio))
  controls(canvas,cam,lamp,actions)
  const net=multiplayer(scene,cam,actions,audio,render)
  return dt=>net.frame(dt)

}
