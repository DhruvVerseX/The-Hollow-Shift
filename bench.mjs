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
    await page.route('**/*',async route=>{
      const p=new URL(route.request().url()).pathname
      const path=p==='/icon.svg'?'app/icon.svg':p==='/'?'.next/server/app/index.html':p.startsWith('/_next/')?p.replace('/_next/','.next/'):
        p==='/hall.js'&&stage!=='current'?'test-results/'+stage+'.js':'public'+p
      if(p!=='/hall.js')return route.fulfill({path})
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
    await page.goto('http://127.0.0.1:3147/?clock=30')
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
      await page.waitForTimeout(stage==='current'?3300:900)
      const fps=await page.evaluate(async()=>{
        const results=[]
        for(let i=0;i<3;i++){
          const t=performance.now(),start=window.renderCount
          await new Promise(resolve=>setTimeout(resolve,750))
          results.push(+(1000*(window.renderCount-start)/(performance.now()-t)).toFixed(2))
        }
        return results
      })
      console.log(stage,tier,fps)
      await appendFile('test-results/display.jsonl',JSON.stringify({stage,tier,fps})+'\n')
    }
  }
}finally{await browser.close()}
