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
  if(label==='Pick up Fuse'||label==='Office key'){
    await check('#useCan','Search')
    await press('e')
    await wait(350)
  }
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
  if(!await page.evaluate(()=>localStorage.getItem('greywater.settings.v1')))await page.click('#acknowledge')
  await page.waitForSelector('canvas[data-ready=true]')
  await press('n');await page.click('#freeze')
  await check('#freeze','Resume ghost')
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
  await warp('Office key');await press('e');await check('#pack','Office key')
  await warp('Open');await press('e');await check('#useCan','Close')
  await warp('Unlock office');await snap('archive')
  await press('e');await check('#useCan','Open')
  await press('e');await check('#useCan','Close')
  await warp('Take Shift Ledger')
  await snap('ledger')
  await press('e');await check('#pack','Ledger')
  await press('h');await check('#freeze','Stop ghost')
  await wait(5600)
  await snap('warning')
  await press('k');await check('#useCan','Open furnace')
  await wait(500);await snap('boiler')
  await press('e');await check('#useCan','Burn ledger')
  await page.keyboard.down('e')
  await wait(1100);await snap('fire')
  await page.keyboard.up('e')
  await wait(350);assert.ok(await page.isHidden('#work'))
  await press('h');await check('#freeze','Resume ghost')
  await measure('Boiler')
  await page.keyboard.down('e')
  await page.locator('#caught h2').filter({hasText:'Burn it'}).waitFor({timeout:11500})
  await page.keyboard.up('e')
  async function restart(){
    await wait(800)
    await press('r');await page.waitForSelector('#caught',{state:'hidden'})
    await check('#freeze','Stop ghost')
  }
  await wait(750);await snap('burn')
  for(const carry of [false,true]){
    await restart()
    await press('h');await check('#freeze','Resume ghost')
    if(carry){
      await press('j');await check('#pack','Ledger')
    }
    await press('u');await check('.location','Gatehouse')
    if(!carry)await measure('Yard')
    await snap('yard')
    await page.keyboard.down('w')
    await check('#caught h2',carry?'Take it out':'Leave it')
    await page.keyboard.up('w')
    await wait(800);await snap(carry?'take':'leave')
  }
  await check('#caught small','3 / 3')
  await restart()
  for(let i=0;i<8;i++)await press('y')
  await check('#caught','The wrecking crew arrived')
  await wait(800);await snap('dawn')
  assert.deepEqual(errors,[])
}finally{
  console.log((await page.innerText('body')).slice(0,640))
  await snap('objectives-end').catch(()=>{})
  await browser.close()
}
