import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
await mkdir('test-results',{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
const page=await browser.newPage({viewport:{width:1920,height:1080}})
page.setDefaultTimeout(8500)
const errors=[]
page.on('pageerror',e=>{errors.push(e);console.error(e)})
const press=k=>page.keyboard.press(k)
const wait=ms=>page.waitForTimeout(ms)
const check=(selector,text)=>page.locator(selector).filter({hasText:text}).waitFor()
const snap=name=>page.screenshot({path:'test-results/'+name+'.jpg'})
async function warp(label){
  await press('t')
  await check('#useCan',label)
  await wait(200)
}
async function measure(room){
  await press('g')
  for(const tier of ['Low','Medium']){
    await page.click('[data-tier='+tier+']')
    await wait(1800)
    const fps=[]
    for(let i=0;i<3;i++){await wait(1020);fps.push(await page.innerText('#fps'))}
    await press('b');await wait(1450)
    console.log(room,tier,fps,await page.innerText('#benchmark'),
      'JS heap MiB',await page.evaluate(()=>Math.round(performance.memory.usedJSHeapSize/1048576)))
    await press('b');await press('b')
  }
  await press('g')
}
try{
  await page.goto('http://127.0.0.1:3000/?seed=1994')
  await page.waitForSelector('canvas[data-ready=true]')
  await press('n');await page.click('#freeze')
  await check('#freeze','Resume ghosts')
  await press('p');await press('g')
  for(let i=1;i<=3;i++){
    await warp('Pick up Fuse')
    if(i===1)await snap('supply')
    await press('e')
    await check('#pack','Fuse')
    await warp('Insert fuse')
    if(i===1){
      await page.keyboard.down('e');await wait(900);await snap('repair')
      await page.keyboard.up('e');await wait(450)
      assert.ok(await page.isHidden('#work'))
      await check('#goal','0/3')
    }
    await page.keyboard.down('e')
    await check('#goal',i===3?'Find the Records':i+'/3')
    await page.keyboard.up('e')
    await wait(300)
  }
  await measure('Offices')
  await warp('Office key');await press('e');await check('#pack','Office key')
  await warp('Open');await press('e');await check('#useCan','Close')
  await warp('Unlock office');await snap('archive')
  await press('e');await check('#useCan','Open')
  await press('e');await check('#useCan','Close')
  await warp('Take Shift Ledger')
  await measure('Records')
  await snap('ledger')
  await press('e');await check('#caught','You hold the Shift Ledger')
  await wait(750);await snap('complete')
  await press('r');await page.waitForSelector('#caught',{state:'hidden'})
  await check('#freeze','Stop ghosts')
  for(let i=0;i<8;i++)await press('y')
  await check('#caught','The wrecking crew arrived')
  await wait(800);await snap('dawn')
  assert.deepEqual(errors,[])
}finally{
  console.log((await page.innerText('body')).slice(0,640))
  await snap('objectives-end').catch(()=>{})
  await browser.close()
}
