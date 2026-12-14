// Short synthesized strikes. Audio is only initialized by a player gesture.
export function millAudio(){
  let ctx,noise
  function enable(){
    if(!window.AudioContext)return
    if(!ctx){
      ctx=new AudioContext()
      noise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.2),ctx.sampleRate)
      const data=noise.getChannelData(0)
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
    }
    if(ctx.state==='suspended')ctx.resume()
  }
  function play(event,camera){
    if(!ctx||ctx.state!=='running')return
    const out=ctx.createStereoPanner()
    if(event.x!==undefined){
      const dx=event.x-camera.position.x,dz=event.z-camera.position.z
      out.pan.value=Math.sin(Math.atan2(dx,dz)-camera.rotation.y)*.82
    }
    out.connect(ctx.destination)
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
    if(event.type==='bell'){
      for(const [freq,level] of [[174,.13],[349,.08],[416,.044],[698,.035],[1058,.02]])
        hit(0,freq,level,4.5)
    }else if(event.type==='punch'){
      hit(0,2680,.44,.083,true);hit(.009,809,.065,.11)
      hit(.152,660,.7,.18,true);hit(.154,127,.21,.17)
      hit(.18,1760,.04,.35);hit(.24,1970,.18,.07,true)
    }else if(event.type==='clank'){
      hit(0,1900,.4,.15,true);hit(0,560,.093,.45)
    }else if(event.type==='step')hit(0,245,.16,.15,true)
  }
  return {enable,play}
}
