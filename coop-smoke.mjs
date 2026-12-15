import {chromium} from 'playwright-core'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
await mkdir('test-results',{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
const errors=[]
const pages=[]
try{
  for(const name of ['host','guest']){
    const page=await browser.newPage({viewport:{width:1050,height:660}})
    page.setDefaultTimeout(12000)
    page.on('pageerror',e=>{errors.push(e);console.error(name,e.message)})
    page.on('console',m=>{if(m.type()==='error')console.error(name,m.text().slice(0,200),m.location().url)})
    page.on('response',r=>{if(r.status()>=400)console.warn('HTTP',r.status(),r.url())})
    await page.goto('http://127.0.0.1:3000')
    if(!await page.evaluate(()=>localStorage.getItem('greywater.settings.v1')))await page.click('#acknowledge')
    await page.click('#crew')
    pages.push(page)
  }
  const [a,b]=pages
  await a.click('#createRoom')
  await a.waitForSelector('#roomCode')
  const code=await a.innerText('#roomCode')
  console.log('created',code)
  await b.fill('#code',code)
  await b.click('#joinRoom button')
  await a.waitForSelector('#startRoom:enabled')
  await a.screenshot({path:'test-results/lobby.png'})
  await a.click('#startRoom')
  for(const p of pages){
    await p.waitForSelector('#team')
    await p.keyboard.press('m')
    await p.keyboard.press('p')
  }
  await b.keyboard.down('w')
  await b.waitForTimeout(1300)
  await b.keyboard.up('w')
  await b.keyboard.press('n')
  await a.waitForTimeout(1000)
  await a.screenshot({path:'test-results/crew.png'})
  console.log(await a.innerText('#network'),await a.innerText('#fps'))
  for(const id of ['delay','loss'])await b.locator('#'+id).press('PageUp')
  await b.keyboard.press('c')
  await b.keyboard.press('f')
  await b.keyboard.down('d')
  await b.waitForTimeout(680)
  await b.keyboard.up('d')
  await a.waitForTimeout(3500)
  await a.screenshot({path:'test-results/shift.png'})
  for(const p of pages){
    console.log(await p.innerText('#network'),await p.innerText('#fps'))
    assert.match(await p.innerText('#team'),/LIVE/i)
  }
  await b.locator('#loss').press('End')
  await b.keyboard.down('a')
  await b.waitForTimeout(1700)
  await b.keyboard.up('a')
  await b.waitForTimeout(1150)
  console.log('40% loss',await b.innerText('#network'))
  await b.locator('#loss').press('Home')
  await b.locator('#delay').press('Home')
  for(const tier of ['Low','Medium','High']){
    await a.keyboard.press('r')
    for(const page of pages)await page.click('[data-tier='+tier+']')
    await a.waitForTimeout(3500)
    const samples=[[],[]]
    for(let i=0;i<4;i++){
      await a.waitForTimeout(1020)
      for(const [j,p] of pages.entries())samples[j].push(parseInt(await p.innerText('#fps')))
    }
    console.log('FPS samples',samples)
    for(const page of pages){
      assert.equal(await page.locator('[data-tier='+tier+']').getAttribute('aria-pressed'),'true')
      console.log(tier,await page.innerText('#fps'),await page.innerText('#team'))
      assert.ok((await page.innerText('#team')).includes('10:01'))
    }
  }
  await a.keyboard.press('r')
  await a.waitForTimeout(700)
  await b.reload()
  await b.waitForSelector('#team')
  assert.ok((await b.innerText('#team')).includes(code))
  await b.click('#leave')
  await a.waitForFunction(()=>document.querySelector('#team').textContent.includes('Alone'))
  await a.click('#leave')
  assert.deepEqual(errors,[])
}finally{
  for(const [i,p] of pages.entries())await p.screenshot({path:'test-results/browser'+i+'.png'}).catch(()=>{})
  await browser.close()
}
