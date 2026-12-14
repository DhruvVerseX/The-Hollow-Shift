import {chromium} from 'playwright-core'
import {mkdir} from 'node:fs/promises'
await mkdir('test-results',{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
async function check(){
  const page=await browser.newPage({viewport:{width:1024,height:600}})
  page.on('pageerror',e=>{console.error(e);process.exitCode=1})
  page.on('console',m=>{if(m.type()!=='warning')console.log(m.text().slice(0,250))})
  await page.route('**/*',route=>{const p=new URL(route.request().url()).pathname;return route.fulfill({path:p==='/icon.svg'?'app/icon.svg':p==='/'?'.next/server/app/index.html':p.startsWith('/_next/')?p.replace('/_next/','.next/'):'public'+p})})
  await page.goto('http://127.0.0.1:3147/'+(process.argv.includes('patrol')?'':'?clock=1'))
  await page.waitForSelector('canvas[data-ready=true]',{timeout:20000})
  async function snap(name){
    await page.waitForTimeout(name==='first'?2500:1300)
    await page.screenshot({path:'test-results/'+name+'.jpg',quality:90})
  }
  if(process.argv.includes('patrol')){
    await page.keyboard.press('g')
    await page.keyboard.press('n')
    await page.keyboard.press('c')
    await page.waitForTimeout(300)
    await page.keyboard.press('c')
    await page.waitForTimeout(5200)
    await snap('contact')
    await snap('hunt')
    await page.waitForSelector('#caught',{timeout:9000})
    await snap('caught')
    await page.keyboard.press('r')
    await page.waitForSelector('#caught',{state:'hidden'})
    await page.keyboard.press('g')
    await snap('reset')
    return
  }
  await snap('first')
  if(process.argv.includes('quick'))await browser.close()
  else {
    await page.keyboard.press('f')
    await snap('off')
    await page.keyboard.press('f')
    await page.keyboard.down('w')
    await page.waitForTimeout(1200)
    await page.keyboard.up('w')
    for(const tier of ['Low','High','Medium','High','Low']){
      await page.click('[data-tier='+tier+']',{timeout:3000})
      await snap(tier)
      await page.locator('[data-tier='+tier+'][aria-pressed=true]').waitFor({timeout:2000})
    }
    await page.locator('aside input').press('Home')
    await page.locator('aside output').getByText('60%').waitFor({timeout:1500})
    const cdp=await page.context().newCDPSession(page)
    await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2})
    await page.setViewportSize({width:700,height:380})
    const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
    await touch('touchStart',[{x:81,y:303,id:1},{x:420,y:190,id:2}])
    await touch('touchMove',[{x:81,y:263,id:1},{x:560,y:230,id:2}])
    await page.waitForTimeout(700)
    await touch('touchEnd',[])
    await touch('touchStart',[{x:638,y:304,id:1}])
    await touch('touchEnd',[])
    await touch('touchStart',[{x:636,y:240,id:1}])
    await touch('touchEnd',[])
    await page.waitForSelector('#duck[aria-pressed=true]')
    await snap('small')
    if(await page.locator('#lamp').getAttribute('aria-pressed')!=='false'){
      throw Error('Lamp button failed')
    }
  }
}
try{await check()}finally{await browser.close()}
