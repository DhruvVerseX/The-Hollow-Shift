// Only request tracks present in the build index. One persistent voice per layer.
export function mixer(ctx,master,music){
  const limiter=ctx.createDynamicsCompressor()
  limiter.threshold.value=-8;limiter.ratio.value=20;limiter.knee.value=3
  limiter.attack.value=.003;limiter.release.value=.14
  master.connect(limiter).connect(ctx.destination)
  const clips=new Map(),loops=new Map()
  fetch('/audio/index.json').then(r=>r.json()).then(files=>{
    for(const [id,path] of Object.entries(files))
      fetch(path).then(r=>r.arrayBuffer()).then(data=>ctx.decodeAudioData(data))
        .then(buffer=>clips.set(id,buffer)).catch(()=>{})
  }).catch(()=>{})
  function sample(id,out,loop=false){
    if(!clips.has(id))return
    const voice=ctx.createBufferSource()
    voice.loop=loop;voice.buffer=clips.get(id)
    voice.connect(out);voice.start()
    return voice
  }
  function layer(id,gain,frequency){
    const current=loops.get(id)
    if(current&&current.custom===clips.has(id)){
      if(current.gain!==gain){
        current.node.gain.setTargetAtTime(gain,ctx.currentTime,.21)
        current.gain=gain
      }
      return
    }
    current?.voice.stop()
    const node=ctx.createGain()
    node.gain.value=0;node.connect(music)
    const custom=sample(id,node,true)
    const voice=custom||ctx.createOscillator()
    if(!custom){
      voice.frequency.value=frequency;voice.type='triangle';voice.connect(node);voice.start()
    }
    node.gain.setTargetAtTime(gain,ctx.currentTime,.28)
    loops.set(id,{node,voice,gain,custom:!!custom})
  }
  const tones={hall:53,break:65,dye:83,boiler:47,offices:96,records:77,yard:42,dock:58}
  function bed(room,hunt,power,chief){
    const active=new Set()
    function add(id,level,freq){active.add(id);layer(id,level,freq)}
    if(room)add('room-'+room,.018,tones[room])
    if(room==='break'&&!hunt)add('calm',.026,131)
    if(hunt)add('hunt',.052,38)
    if(power)add('generator',.028,59)
    if(chief)add('foreman',chief,44)
    for(const [id,{node,voice}] of loops)if(!active.has(id)){
      node.gain.setTargetAtTime(0,ctx.currentTime,.12)
      voice.stop(ctx.currentTime+.6);loops.delete(id)
    }
  }
  return {bed,sample,clips}
}
