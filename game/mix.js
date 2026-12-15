// Short sounds share one decoded buffer. Loop gains follow the player between rooms.
const levels={
  step:.42,sprint:.66,crouch:.15,splash:.42,drip:.17,click:.29,switch:.35,
  tap:.45,rattle:.38,pickup:.38,paper:.24,page:.35,drawer:.49,swap:.35,
  bell:.52,creak:.24,thunder:.36,scream:1.15,hiss:.13,slam:.78
}
export function mixer(ctx,master,music,ambience,ghost){
  const limiter=ctx.createDynamicsCompressor()
  limiter.threshold.value=-9;limiter.ratio.value=14;limiter.knee.value=4
  limiter.attack.value=.003;limiter.release.value=.2
  master.connect(limiter).connect(ctx.destination)
  const clips=new Map(),loops=new Map(),last=new Map()
  let cues={}
  const duck=ctx.createGain()
  duck.connect(master)
  music.connect(duck);ambience.connect(duck);ghost.connect(master)
  const rain=ctx.createBiquadFilter()
  rain.frequency.value=900;rain.Q.value=-3;rain.connect(ambience)
  // A shared pair of early reflections gives interior sounds a sense of scale.
  const reflections=ctx.createGain(),walls=ctx.createBiquadFilter()
  reflections.gain.value=0
  walls.frequency.value=2400
  reflections.connect(walls)
  for(const [seconds,pan] of [[.047,-.62],[.081,.56]]){
    const delay=ctx.createDelay(.1),side=ctx.createStereoPanner()
    delay.delayTime.value=seconds;side.pan.value=pan
    walls.connect(delay).connect(side).connect(master)
  }
  ghost.connect(reflections)
  async function load(){
    const files=await (await fetch('/audio/index.json')).json()
    cues=await (await fetch('/audio/cues.json')).json()
    await Promise.all(Object.entries(files).map(async ([id,path])=>{
      const data=await (await fetch(path)).arrayBuffer()
      clips.set(id,await ctx.decodeAudioData(data))
    }))
  }
  load().catch(error=>console.warn('Mill audio unavailable',error))
  function sample(kind,out,scale=1,pitch=1){
    const id=kind==='sprint'||kind==='crouch'?'step':kind
    const takes=cues[id],buffer=clips.get('foley')
    if(!buffer||!takes)return false
    let index=Math.floor(Math.random()*takes.length)
    if(index===last.get(id))index=(index+1)%takes.length
    last.set(id,index)
    const [start,length]=takes[index]
    const voice=ctx.createBufferSource(),volume=ctx.createGain()
    voice.buffer=buffer
    voice.playbackRate.value=pitch*(kind==='sprint'?.87:kind==='crouch'?.94:1)*(.955+.09*Math.random())
    volume.gain.value=scale*(levels[kind]??.54)
    voice.connect(volume).connect(out)
    voice.start(ctx.currentTime,start,length)
    return true
  }
  function layer(id,out,value,fade){
    if(!clips.has(id))return
    let track=loops.get(id)
    if(!track){
      if(!value)return
      const voice=ctx.createBufferSource(),node=ctx.createGain()
      voice.loop=true;voice.buffer=clips.get(id)
      node.gain.value=0;voice.connect(node).connect(out);voice.start()
      track={voice,node};loops.set(id,track)
    }
    const target=Math.round(value*100)/100
    if(track.target!==target){
      track.node.gain.setTargetAtTime(target,ctx.currentTime,fade)
      track.target=target
    }
  }
  // Keep the pursuit under the footsteps until the hunter is close.
  const pursuit=ctx.createBiquadFilter()
  pursuit.frequency.value=380
  pursuit.Q.value=-4
  pursuit.connect(music)
  let pressure=0
  function chase(hunt){
    const intensity=Math.round(hunt*50)/50
    layer('chase',pursuit,intensity*(.32+.36*intensity),intensity>pressure ? .28 : .92)
    if(!loops.has('chase')||intensity===pressure)return
    const fade=intensity>pressure ? .24 : .73
    pressure=intensity
    pursuit.frequency.setTargetAtTime(340+2950*pressure**3,ctx.currentTime,fade)
    loops.get('chase').voice.playbackRate.setTargetAtTime(.78+.38*pressure,ctx.currentTime,fade)
  }
  function pulse(t,level){
    const beat=ctx.createOscillator(),amp=ctx.createGain()
    beat.frequency.setValueAtTime(89,t)
    beat.frequency.exponentialRampToValueAtTime(43,t+.13)
    amp.gain.setValueAtTime(0,t)
    amp.gain.linearRampToValueAtTime(level,t+.013)
    amp.gain.exponentialRampToValueAtTime(.0001,t+.18)
    beat.connect(amp).connect(ghost);beat.start(t);beat.stop(t+.2)
  }
  let nextBeat=0,thunder=0,creak=0,previousRoom,quietUntil=0
  function scare(caught){
    const t=ctx.currentTime
    if(!caught&&t<quietUntil)return
    quietUntil=t+(caught?2.1:.55)
    duck.gain.cancelScheduledValues(t)
    duck.gain.setTargetAtTime(.09,t,.018)
    duck.gain.setTargetAtTime(1,quietUntil,.58)
    sample(caught?'slam':'rattle',ghost,1,.73)
    pulse(t,.39)
    if(caught)sample('scream',ghost,1,.93)
  }
  function bed(room,threat=0,power=false,hunt=0,hushed=false){
    const t=ctx.currentTime
    if(!room){
      for(const {voice,node} of loops.values()){
        node.gain.setTargetAtTime(0,t,.05);voice.stop(t+.32)
      }
      loops.clear();pressure=0;previousRoom=null;thunder=creak=0
      return
    }
    const outside=room==='yard',cell=room==='cell',car=room==='car'
    const factory=({hall:.34,dock:.29,boiler:.55,dye:.39,break:.09,records:.12,offices:.14,cell:.1,car:0,yard:.07})[room]??.2
    if(room!==previousRoom){
      reflections.gain.setTargetAtTime(outside||car?0:cell?.05:room==='hall'?.15:.09,t,.18)
      rain.frequency.setTargetAtTime(outside?13000:cell?480:car?1100:room==='dock'?4200:1650,t,.36)
      previousRoom=room
    }
    // Leave player and teammate cues intact while the factory falls quiet.
    const air=hushed?.19:1
    layer('storm',rain,air*(outside?.64:car?.49:cell?.07:room==='dock'?.4:.22),.42)
    layer('machine',ambience,air*factory*(power?1.22:.8),.55)
    layer('score',music,hushed?0:(room==='break'?.13:.29)*(1-threat),.72)
    layer('tension',music,hushed?0:cell?.41:(.05+.48*threat)*(1-.59*hunt),.45)
    chase(hunt)
    if(!thunder)thunder=t+6+Math.random()*12
    if(!hushed&&t>thunder){
      sample('thunder',rain,outside?1:cell?.18:.52)
      thunder=t+30+Math.random()*43
    }
    if(!creak)creak=t+13
    if(!hushed&&t>creak){
      if(!outside&&!car&&threat<.5){
        const pan=ctx.createStereoPanner()
        pan.pan.value=Math.random()*1.8-.9;pan.connect(ambience)
        sample('creak',pan,.85,.71)
      }
      creak=t+12+Math.random()*25
    }
    if(threat>.22&&t>nextBeat&&t>quietUntil){
      pulse(t,.17*threat);pulse(t+.135,.093*threat)
      if(hunt>.42)sample('heavy',pursuit,.28*hunt,.62+.24*hunt)
      nextBeat=t+.95-.56*threat
    }
  }
  return {bed,sample,clips,scare,reflections}
}
