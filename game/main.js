import {Engine,Scene,FreeCamera,Vector3 as V,Color3 as C,Color4,SpotLight,DefaultRenderingPipeline,ImageProcessingConfiguration,ShadowGenerator,SSAO2RenderingPipeline,SSRRenderingPipeline} from './babylon'
import {benchmark} from './benchmark'
import {hall} from './hall'
import {shift} from './shift'

function start(){
  const canvas=document.querySelector('#view')
  const engine=new Engine(canvas,false,{stencil:true})
  const scene=new Scene(engine)
  scene.skipPointerMovePicking=true
  scene.clearColor=new Color4(.035,.065,.1,1)
  scene.fogMode=Scene.FOGMODE_EXP2
  scene.fogDensity=.062
  scene.fogColor=new C(.137,.223,.292)
  const cam=new FreeCamera('crew',new V(-2.46,1.64,3.62),scene)
  cam.minZ=.065;cam.maxZ=55;cam.fov=1.12;cam.rotation.set(-.022,.015,0)
  const room=hall(scene)
  const lamp=new SpotLight('torch',V.Zero(),new V(0,-.21,1).normalize(),.86,3,scene)
  lamp.parent=cam;lamp.position.set(.14,-.14,.03)
  lamp.diffuse=new C(1,.94,.81);lamp.intensity=420;lamp.range=17
  lamp.projectionTexture=room.beam
  lamp.shadowMinZ=.1;lamp.shadowMaxZ=17
  canvas.style.opacity='0'
  let step=()=>{}
  const post=new DefaultRenderingPipeline('film',true,scene,[cam])
  const film=scene.imageProcessingConfiguration
  film.toneMappingEnabled=true;film.toneMappingType=ImageProcessingConfiguration.TONEMAPPING_ACES
  film.exposure=.94;film.contrast=1.055;film.vignetteEnabled=true;film.vignetteWeight=4.45
  film.vignetteColor=new Color4(0,.003,.01,1)
  post.bloomThreshold=.54;post.bloomWeight=.32;post.bloomKernel=38
  const bench=benchmark(scene)
  let shadow,ao,ssr,currentTier
  // Only the static hall casts flashlight shadows. Reuse the depth map while
  // the light pose is unchanged, including while other actors are moving.
  const shadowPosition=V.Zero(),shadowRotation=V.Zero()
  let shadowDirty=true
  function updateShadow(){
    if(!shadow||!lamp.isEnabled()){shadowDirty=true;return}
    if(!shadowDirty&&shadowPosition.equals(cam.position)&&shadowRotation.equals(cam.rotation))return
    shadowPosition.copyFrom(cam.position);shadowRotation.copyFrom(cam.rotation)
    shadow.getShadowMap().resetRefreshCounter()
    shadowDirty=false
  }
  function quality(tier){
    currentTier=tier
    const fx=tier!=='Low'
    room.setDetail(fx)
    post.bloomEnabled=fx;post.grainEnabled=fx;post.chromaticAberrationEnabled=fx
    if(fx){
      post.grain.intensity=10;post.grain.animated=true
      post.chromaticAberration.aberrationAmount=4
    }
    if(tier==='High'&&!shadow){
      shadow=new ShadowGenerator(1024,lamp)
      shadow.getShadowMap().refreshRate=0
      shadowDirty=true
      for(const mesh of room.casters)shadow.addShadowCaster(mesh)
      shadow.usePercentageCloserFiltering=true
      shadow.filteringQuality=ShadowGenerator.QUALITY_MEDIUM
      shadow.bias=.0002;shadow.normalBias=.025
      if(engine.webGLVersion>1&&engine.getCaps().drawBuffersExtension){
        ao=new SSAO2RenderingPipeline('ao',scene,{ssaoRatio:.5,blurRatio:.5},[cam])
        ao.samples=6;ao.radius=.55;ao.totalStrength=.85
        ssr=new SSRRenderingPipeline('reflections',scene,[cam])
        ssr.ssrDownsample=1;ssr.blurDownsample=1;ssr.maxSteps=24
      }
    }else if(tier!=='High'&&shadow){
      ssr?.dispose();ao?.dispose();shadow.dispose()
      if(scene.prePassRenderer)scene.disablePrePassRenderer()
      ssr=ao=shadow=null
    }
    for(const b of document.querySelectorAll('[data-tier]'))b.setAttribute('aria-pressed',String(tier===b.dataset.tier))
  }
  for(const b of document.querySelectorAll('[data-tier]'))b.onclick=()=>quality(b.dataset.tier)
  quality('Medium')
  const scale=document.querySelector('input')
  scale.oninput=()=>{
    engine.setHardwareScalingLevel(100/Number(scale.value))
    document.querySelector('output').value=scale.value+'%'
  }
  scale.oninput()
  window.onresize=()=>engine.resize()
  const fps=document.querySelector('#fps')
  scene.executeWhenReady(()=>{
    step=shift(canvas,cam,lamp,scene)
    canvas.dataset.ready='true'
    canvas.style.opacity='1'
  })
  // Use a fractional deadline so 144/170 Hz monitors still average 60 renders/s.
  const interval=1000/60
  let last=performance.now(),next=last,sample=last,frames=0
  engine.runRenderLoop(()=>{
    const now=performance.now()
    if(document.hidden||(!bench.active&&now+.5<next))return
    next=bench.active?now:Math.max(next+interval,now+interval*.5)
    step(Math.min(.25,(now-last)/1000))
    last=now
    updateShadow()
    scene.render()
    bench.record(now,currentTier,scale.value)
    frames++
    if(now-sample>=1000){
      fps.textContent=Math.round(frames*1000/(now-sample))+' FPS'
      frames=0;sample=now
    }
  })
}
try{start()}catch(error){
  document.querySelector('#status').textContent='Unable to start. Check WebGL support.'
  throw error
}
