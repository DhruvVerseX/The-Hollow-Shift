import {chromium} from 'playwright-core'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
await mkdir('test-results',{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
const page=await browser.newPage({viewport:{width:1920,height:1080}})
page.setDefaultTimeout(14000)
const errors=[]
page.on('pageerror',e=>{errors.push(e);console.error(e)})
const key=k=>page.keyboard.press(k)
const wait=t=>page.waitForTimeout(t)
async function walk(k,duration){
  await page.keyboard.down(k)
  try{await (typeof duration==='number'?wait(duration):duration())}finally{await page.keyboard.up(k)}
}
const prompt=text=>page.locator('#useCan').filter({hasText:text}).waitFor()
const room=name=>page.locator('.location').filter({hasText:name}).waitFor()
const snap=name=>page.screenshot({path:'test-results/'+name+'.jpg'})
async function sample(name){
  await wait(400)
  await snap(name)
  for(const tier of ['Low','Medium']){
    await page.click('[data-tier='+tier+']')
    await wait(1700)
    const fps=[]
    for(let i=0;i<3;i++){await wait(1020);fps.push(await page.innerText('#fps'))}
    console.log(name,tier,fps)
  }
}
async function start(){
  await page.goto('http://127.0.0.1:3000/?seed=1994&ghosts=punch-in&clock=1')
  if(!await page.evaluate(()=>localStorage.getItem('greywater.settings.v1')))await page.click('#acknowledge')
  await page.waitForSelector('canvas[data-ready=true]')
  await key('p');await key('n')
  await page.waitForSelector('#team')
}
try{
  await start()
  await key('h')
  await page.locator('#freeze').filter({hasText:'Resume ghosts'}).waitFor()
  await walk('w',5100)
  // Face north for the long aisle. Spawn yaw otherwise drifts over a metre by Records.
  await page.click('#view',{position:{x:800,y:400}})
  await page.waitForFunction(()=>!!document.pointerLockElement)
  await page.evaluate(()=>{
    document.dispatchEvent(new MouseEvent('mousemove',{movementX:-6}))
    document.exitPointerLock()
  })
  await walk('a',850)
  await walk('w',()=>prompt('jammed'))
  await key('g');await snap('jammed');await key('g')
  await key('e');await prompt('Opening');await prompt('Close')
  await walk('w',()=>room('Offices'))
  await walk('w',950)
  await sample('offices')
  await walk('w',()=>prompt('Open'))
  await key('e');await prompt('Close')
  await walk('w',()=>room('Boiler Room'))
  await walk('w',1100)
  await sample('boiler-aisle')
  await walk('w',()=>prompt('Open'))
  await key('e');await prompt('Close')
  await walk('w',()=>room('Loading Dock'))
  await walk('w',820)
  await sample('dock')
  await walk('w',()=>prompt('Open'))
  await key('e');await prompt('Close')
  await walk('w',()=>room('Dye House'))
  await walk('w',900)
  await sample('dye-aisle')
  await walk('w',()=>prompt('Locked'))
  await key('e');await wait(250);await prompt('Locked')
  await snap('records')
  await page.click('#leave')
  await start()
  await walk('d',280)
  // Turn to face the south shutter before using it.
  await page.click('#view',{position:{x:800,y:400}})
  await page.waitForFunction(()=>!!document.pointerLockElement)
  await page.evaluate(()=>document.dispatchEvent(new MouseEvent('mousemove',{movementX:1309})))
  await walk('w',()=>prompt('Open'))
  await key('e');await prompt('Close')
  await walk('w',()=>room('Break Room'))
  await walk('w',2550)
  await page.evaluate(()=>document.exitPointerLock())
  await sample('lockers')
  assert.deepEqual(errors,[])
}finally{
  await snap('end-world').catch(()=>{})
  await browser.close()
}
