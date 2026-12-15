import {SceneInstrumentation} from '@babylonjs/core/Instrumentation/sceneInstrumentation'

// Estimate resident texture storage, excluding driver overhead, MSAA and compression.
function memory(engine){
  let bytes=0
  for(const t of engine.getLoadedTexturesCache()){
    const channels=({0:1,1:1,2:2,4:3,6:1,7:2})[t.format]??4
    const size=t.type===1?4:t.type===2?2:1
    bytes+=t.width*t.height*(t.isCube?6:Math.max(1,t.depth||1))*channels*size*(t.generateMipMaps?4/3:1)
  }
  return (bytes/1048576).toFixed(1)
}

export function benchmark(scene){
  const panel=document.createElement('pre')
  panel.id='benchmark'
  panel.style.cssText='position:fixed;bottom:13%;left:3%;z-index:5;background:#050e16ee;color:white;padding:12px;font:12px monospace;letter-spacing:0;pointer-events:none'
  document.body.append(panel)
  const rows=new Map()
  let stats,until=0,last=0,key='',frames=0,draws=0,triangles=0
  function stop(){
    stats?.dispose();stats=null
    panel.textContent='BENCHMARK COMPLETE · 60 FPS LIMIT RESTORED\n'+[...rows.values()].join('\n')
  }
  panel.hidden=true
  window.addEventListener('keydown',e=>{
    if(document.querySelector('dialog[open]')||e.repeat||e.code!=='KeyB'||e.target.matches('input,textarea'))return
    if(stats){stop();return}
    if(!panel.hidden){panel.hidden=true;return}
    stats=new SceneInstrumentation(scene)
    until=performance.now()+10000;key=''
    panel.hidden=false;panel.textContent='BENCHMARK · APPLICATION CAP OFF'
  })
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&stats)stop()})
  return {
    get active(){return !!stats},
    record(now,tier,scale){
      if(!stats)return
      const name=tier+' '+scale+'%'
      if(name!==key){key=name;last=now;frames=draws=triangles=0;return}
      frames++;draws+=stats.drawCallsCounter.current;triangles+=scene.getActiveIndices()/3
      if(now-last>=500||now>=until){
        rows.set(key,key+'  '+((now-last)/frames).toFixed(2)+' ms  '+Math.round(draws/frames)+' draws  '+
          Math.round(triangles/frames)+' tris  ~'+memory(scene.getEngine())+' MiB textures')
        panel.textContent='CAP OFF · '+Math.ceil((until-now)/1000)+'s · B STOP\n'+[...rows.values()].join('\n')
        last=now;frames=draws=triangles=0
      }
      if(now>=until)stop()
    }
  }
}
