import {preferences} from './settings'
// Short synthesized strikes. Audio is only initialized by a player gesture.
export function millAudio(){
  let ctx,noise,motor,master,music,effects
  function mix(){
    if(!ctx)return
    for(const [name,node] of Object.entries({master,music,effects}))
      node.gain.setTargetAtTime(preferences[name]/100,ctx.currentTime,.015)
  }
  window.addEventListener('volume-change',mix)
  function hum(on){
    if(!ctx)return
    if(!on&&motor){motor.stop();motor.disconnect();motor=null}
    if(on&&!motor){
      motor=ctx.createOscillator()
      motor.type='triangle';motor.frequency.value=59
      const gain=ctx.createGain();gain.gain.value=.028
      motor.connect(gain).connect(music);motor.start()
    }
  }
  let bass,level
  function drone(g,camera){
    if(!ctx)return
    if(!g){
      if(bass){bass.stop();bass.disconnect();bass=null}
      return
    }
    if(!bass){
      bass=ctx.createOscillator();bass.type='triangle';bass.frequency.value=44
      level=ctx.createGain();level.gain.value=0
      bass.connect(level).connect(music);bass.start()
    }
    const d=Math.hypot(g.x-camera.position.x,g.z-camera.position.z)
    level.gain.setTargetAtTime(.105/(1+(d/9)**2),ctx.currentTime,.14)
  }
  function enable(){
    if(!window.AudioContext)return
    if(!ctx){
      ctx=new AudioContext()
      master=ctx.createGain();music=ctx.createGain();effects=ctx.createGain()
      master.connect(ctx.destination);music.connect(master);effects.connect(master)
      mix()
      noise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.2),ctx.sampleRate)
      const data=noise.getChannelData(0)
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
    }
    if(ctx.state==='suspended')ctx.resume()
  }
  function play(event,camera,gain=1){
    if(!ctx||ctx.state!=='running')return
    const out=ctx.createStereoPanner()
    if(event.x!==undefined){
      const dx=event.x-camera.position.x,dz=event.z-camera.position.z
      out.pan.value=Math.sin(Math.atan2(dx,dz)-camera.rotation.y)*.82
    }
    const spatial=ctx.createGain()
    const d=event.x===undefined?0:Math.hypot(event.x-camera.position.x,event.z-camera.position.z)
    spatial.gain.value=event.kind==='radio'?1:gain/(1+(d/(event.type==='tap'?5.5:10))**2)
    out.connect(spatial).connect(effects)
    function hit(delay,freq,volume,length,rough=false){
      const start=ctx.currentTime+delay,gain=ctx.createGain()
      const source=rough?ctx.createBufferSource():ctx.createOscillator()
      if(rough){
        source.buffer=noise
        const filter=ctx.createBiquadFilter()
        filter.type='bandpass';filter.frequency.value=freq;filter.Q.value=1.4
        source.connect(filter).connect(gain)
      }else{
        source.frequency.value=freq
        source.connect(gain)
      }
      gain.connect(out)
      gain.gain.setValueAtTime(0,start)
      gain.gain.linearRampToValueAtTime(volume,start+.003)
      gain.gain.exponentialRampToValueAtTime(.0001,start+length)
      source.start(start);source.stop(start+length)
    }
    const kind=event.kind??event.type
    if(event.copy)hit(.035,2750,.155,.18,true)
    if(kind==='radio'){
      hit(0,1420,.06,.081);hit(.065,975,.042,.15);hit(.02,1540,.09,.15,true)
    }else if(kind==='drip'||kind==='splash'){
      hit(0,720,kind==='drip'?.24:.52,.18,true);hit(.04,572,.06,.12);hit(.12,392,.034,.1)
    }else if(kind==='crackle'||kind==='hiss'){
      for(let i=0;i<3;i++)hit(i*.09,2200+i*260,kind==='hiss'?.023:.4,.17,true)
    }else if(kind==='valve'||kind==='rattle'){
      for(let i=0;i<6;i++)hit(i*.096,325+i*95,.38,.19,true)
    }else if(kind==='reserve')hit(0,760,.07,.25)
    else if(kind==='heavy'){
      hit(0,137,.66,.19,true);hit(.018,62,.14,.4);hit(.16,447,.24,.13,true)
    }else if(kind==='trip'){
      hit(0,860,.55,.09,true);hit(.056,190,.34,.15,true)
    }else if(kind==='burn'){
      for(let i=0;i<6;i++)hit(i*.15,310+i*120,.38,.2,true)
    }else if(kind==='swap'||kind==='insert'){
      hit(0,760,.18,.16,true);hit(.095,kind==='insert'?182:397,.08,.2)
      if(kind==='insert')for(const t of [.24,.44,.65])hit(t,980,.28,.12,true)
    }else if(kind==='open'||kind==='close'){
      const count=event.jammed?15:3
      for(let i=0;i<count;i++){
        const t=i*(event.jammed?.13:.06)
        hit(t,380+i%3*190,event.jammed?.68:.42,.16,true)
        hit(t,137+i%2*34,.07,.13)
      }
      hit(event.jammed?1.98:.18,kind==='close'?63:91,.22,.44)
    }else if(kind==='tap'){
      hit(0,1160,.33,.092,true);hit(.004,451,.056,.122);hit(.012,914,.026,.058)
    }else if(kind==='impact'||kind==='drop'){
      for(const t of [0,.112,.19]){
        hit(t,2450,.41/(1+t*18),.1,true);hit(t,1267,.137/(1+t*15),.26)
      }
    }else if(kind==='pickup'){
      hit(0,1700,.21,.12,true);hit(.035,923,.04,.12)
    }else if(kind==='sprint'){
      hit(0,215,.52,.18,true);hit(.015,85,.09,.12)
    }else if(kind==='crouch')hit(0,420,.015,.07,true)
    else if(kind==='bell'){
      for(const [freq,level] of [[174,.13],[349,.08],[416,.044],[698,.035],[1058,.02]])
        hit(0,freq,level,4.5)
    }else if(event.type==='punch'){
      hit(0,2680,.44,.083,true);hit(.009,809,.065,.11)
      hit(.152,660,.7,.18,true);hit(.154,127,.21,.17)
      hit(.18,1760,.04,.35);hit(.24,1970,.18,.07,true)
    }else if(kind==='clank'){
      hit(0,1900,.4,.15,true);hit(0,560,.093,.45)
    }else if(kind==='step')hit(0,245,.16,.15,true)
  }
  let tape,request=0
  function eject(){
    request++
    tape?.stop();tape=null
  }
  async function cassette(night){
    enable();eject()
    if(!ctx)return false
    const id=request
    try{
      const data=await fetch('/tapes/'+night+'.wav')
      const buffer=await ctx.decodeAudioData(await data.arrayBuffer())
      if(id!==request)return true
      tape=ctx.createBufferSource()
      tape.buffer=buffer;tape.playbackRate.value=.96
      const filter=ctx.createBiquadFilter()
      filter.type='bandpass';filter.frequency.value=1350;filter.Q.value=.62
      tape.connect(filter).connect(effects)
      play({type:'crackle'})
      tape.start(ctx.currentTime+.22)
      return true
    }catch{return false}
  }
  return {enable,play,hum,drone,cassette,eject}
}
