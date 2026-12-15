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
  function hide(){
    props.hide();audio.hum(false);audio.drone();lamp.intensity=420
    can.setEnabled(false);kit.hidden=true
    for(const draw of Object.values(models))draw({active:false},0)
  }
  function render(view,dt){
    const now=performance.now()
    if(mill.show(view.world,cam.position,view.stage,dt))invalidate()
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
    cue(event){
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
  controls(canvas,cam,lamp,actions)
  const net=multiplayer(scene,cam,actions,audio,render)
  return dt=>net.frame(dt)

}
