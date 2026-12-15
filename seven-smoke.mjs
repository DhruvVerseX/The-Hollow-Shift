import {chromium} from 'playwright-core'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'

await mkdir('test-results',{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
try{
  const page=await browser.newPage({viewport:{width:1920,height:1080}})
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  let rx=0,tx=0
  page.on('websocket',ws=>{
    ws.on('framereceived',e=>{rx+=e.payload.length})
    ws.on('framesent',e=>{tx+=e.payload.length})
  })
  page.setDefaultTimeout(11000)
  const key=k=>page.keyboard.press(k),wait=t=>page.waitForTimeout(t)
  const hold=async(k,t)=>{await page.keyboard.down(k);await wait(t);await page.keyboard.up(k)}
  const check=(id,text)=>page.locator('#'+id).filter({hasText:text}).waitFor()
  const snap=name=>page.screenshot({path:'test-results/'+name+'.jpg'})
  await page.goto('http://127.0.0.1:3000/?seed=1994&ghosts=echo,dyer')
  await page.click('#acknowledge')
  await page.waitForSelector('canvas[data-ready=true]')
  await key('v');await key('n');await check('briefing','Intercom')
  await key('q');await check('scan','Listening')
  rx=tx=0
  const start=performance.now()
  await key('7');await check('transmission','Check in')
  await check('transmission','INVALID')
  await check('scan','STATIC')
  console.log('Recorder and copied check-in B/s',rx*1000/(performance.now()-start),tx*1000/(performance.now()-start))
  await snap('radio')
  await key('q');await key('p');await key('g');await key('i')
  await page.locator('.location').filter({hasText:'Dye House'}).waitFor()
  await key('g')
  for(const tier of ['Low','Medium']){
    await page.click('[data-tier='+tier+']')
    await wait(1600)
    const samples=[]
    for(let i=0;i<3;i++){await wait(1040);samples.push(await page.innerText('#fps'))}
    console.log('Dye House',tier,samples)
  }
  await snap('vat')
  await hold('w',880);await hold('a',460)
  await check('transmission','Runoff')
  await page.waitForFunction(()=>Number(document.querySelector('#chemistry').style.opacity)>.1)
  rx=tx=0
  const wetStart=performance.now()
  await wait(1720)
  console.log('Active Dyer',await page.innerText('#fps'),'B/s',rx*1000/(performance.now()-wetStart),tx*1000/(performance.now()-wetStart))
  await key('h');await check('freeze','Resume ghosts')
  await snap('dyer')
  await key('g');await key('i');await wait(400)
  await hold('a',155)
  await check('useCan','Close valve')
  await hold('e',2300)
  await wait(200)
  await hold('w',870);await hold('a',340);await wait(250)
  assert.ok(!(await page.textContent('#transmission')).includes('Runoff'))
  await snap('drained')
  assert.deepEqual(errors,[])
}finally{await browser.close()}
