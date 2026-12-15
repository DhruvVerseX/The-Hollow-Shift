import {chromium} from 'playwright-core'
import {appendFile,mkdir,readFile} from 'node:fs/promises'
await mkdir('test-results',{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
try{
  const page=await browser.newPage({viewport:{width:1920,height:1080}})
  page.on('pageerror',e=>{console.error(e);process.exitCode=1})
  page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,250))})
  const stages=process.argv.slice(2)
  for(const stage of stages.length?stages:['current']){
    if(!/^[a-z]+$/.test(stage))throw Error('Invalid stage')
    await page.unrouteAll()
    await page.route('**/hall.js',async route=>{
      const path=stage==='current'?'public/hall.js':'test-results/'+stage+'.js'
      // Only instrument the in-memory test copy. Apply the same 60 Hz limit to old snapshots.
      let body=await readFile(path,'utf8')
      const offset=body.lastIndexOf('.runRenderLoop(()=>{')
      const render=body.indexOf('.render()',offset)
      if(offset<0||render<0)throw Error('Game loop missing')
      body=body.slice(0,render+9)+',window.renderCount=(window.renderCount||0)+1'+body.slice(render+9)
      if(stage!=='current'){
        const pos=offset+'.runRenderLoop(()=>{'.length
        body=body.slice(0,pos)+'const stamp=performance.now();if(stamp+.5<window.deadline)return;window.deadline=Math.max((window.deadline||0)+1000/60,stamp+1000/120);'+body.slice(pos)
      }
      return route.fulfill({body,contentType:'application/javascript'})
    })
    let rx=0,tx=0
    page.on('websocket',socket=>{
      if(!socket.url().includes(':2567/'))return
      socket.on('framereceived',e=>{rx+=e.payload.length})
      socket.on('framesent',e=>{tx+=e.payload.length})
    })
    const roster=process.env.BENCH_GHOSTS||'punch-in,listener'
    const pursue=process.env.BENCH_FOREMAN==='1'
    const ghosts=roster+(pursue?',foreman':'')
    await page.goto('http://127.0.0.1:3000/?seed=1994&clock=30&ghosts='+encodeURIComponent(roster))
    if(await page.locator('#acknowledge').count()&&!await page.evaluate(()=>localStorage.getItem('greywater.settings.v1')))await page.click('#acknowledge')
    await page.waitForFunction(()=>window.renderCount>10,null,{timeout:15000})
    if(stage==='current'||stage==='match')await page.waitForSelector('canvas[data-ready=true]')
    await page.waitForTimeout(2500)
    console.log(await page.evaluate(()=>{
      const gl=document.querySelector('canvas').getContext('webgl2')
      return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
    }))
    for(const tier of ['Low','Medium','High']){
      await page.click('[data-tier='+tier+']')
      if(stage==='current')await page.keyboard.press('r')
      if(stage==='current'&&pursue){
        await page.waitForSelector('#team')
        await page.waitForTimeout(300)
        await page.keyboard.press('g')
        await page.keyboard.press('j')
        await page.locator('#pack').filter({hasText:'Ledger'}).waitFor({timeout:4000})
        await page.keyboard.press('g')
      }
      await page.waitForTimeout(stage==='current'?3300:900)
      if(stage==='current')await page.waitForSelector('#team',{timeout:4000})
      rx=tx=0
      const start=performance.now()
      const fps=await page.evaluate(async()=>{
        const results=[]
        for(let i=0;i<3;i++){
          const t=performance.now(),start=window.renderCount
          await new Promise(resolve=>setTimeout(resolve,750))
          results.push(+(1000*(window.renderCount-start)/(performance.now()-t)).toFixed(2))
        }
        return results
      })
      const seconds=(performance.now()-start)/1000
      const traffic={inBps:Math.round(rx/seconds),outBps:Math.round(tx/seconds)}
      console.log(ghosts,tier,fps,traffic)
      await appendFile('test-results/display.jsonl',JSON.stringify({stage,tier,fps,ghosts,traffic})+'\n')
    }
  }
}finally{await browser.close()}
