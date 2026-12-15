import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
  const page=await browser.newPage({viewport:{width:1440,height:900}})
  const errors=[]
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  page.setDefaultTimeout(14000)
  let rx=0,tx=0
  page.on('websocket',ws=>{
    ws.on('framereceived',m=>rx+=m.payload.length)
    ws.on('framesent',m=>tx+=m.payload.length)
  })
  const key=k=>page.keyboard.press(k),wait=t=>page.waitForTimeout(t)
  await page.goto('http://127.0.0.1:3000/?seed=1994&ghosts=absent,echo,listener')
  await page.click('#acknowledge');await page.waitForSelector('canvas[data-ready=true]')
  await key('n');await page.waitForSelector('#team')
  await key('p');await key('h')
  await page.keyboard.down('d');await wait(390);await page.keyboard.up('d')
  await page.keyboard.down('w');await wait(630);await page.keyboard.up('w')
  await page.waitForSelector('#read')
  await key('8')
  await page.locator('#journalButton').filter({hasText:'Filed'}).waitFor()
  await key('Tab');await page.waitForSelector('#journal')
  assert.match(await page.innerText('#fileText'),/dye line/)
  await page.screenshot({path:'test-results/journal.jpg'})
  await page.click('#fileClose')
  await page.reload()
  await page.waitForSelector('#team')
  await page.click('#journalButton')
  await page.waitForSelector('#journal')
  assert.equal(await page.locator('#fileList button').count(),1)
  await page.click('#fileClose')
  await key('h');await key('p')
  for(const tier of ['Low','Medium']){
    await page.click('[data-tier='+tier+']')
    await wait(1300)
    const start=performance.now()
    rx=tx=0
    const fps=[]
    for(let i=0;i<3;i++){await wait(1020);fps.push(await page.innerText('#fps'))}
    const sec=(performance.now()-start)/1000
    console.log(tier,fps,Math.round(rx/sec),Math.round(tx/sec),'B/s')
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
