import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

const browser=await chromium.launch({channel:'chrome'})
try{
  const page=await browser.newPage({viewport:{width:1920,height:1080}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(18000)
  const key=k=>page.keyboard.press(k)
  await page.goto('http://127.0.0.1:3000/?seed=1994')
  await page.click('#acknowledge')
  await page.waitForSelector('canvas[data-ready=true]')
  assert.ok(await page.isHidden('#recording'))
  await key('o')
  await page.selectOption('#quality','Low')
  await page.selectOption('#difficulty','Relaxed')
  for(const [id,value] of Object.entries({resolution:50,sensitivity:120,music:40,master:70,effects:60})){
    await page.locator('#'+id).fill(String(value))
  }
  await page.click('#closeSettings')
  await page.reload()
  await page.waitForSelector('canvas[data-ready=true]')
  assert.ok(await page.isHidden('#warning'))
  assert.equal(await page.inputValue('#scale'),'50')
  assert.equal(await page.inputValue('#music'),'40')
  await key('v')
  await key('n')
  await page.locator('#goal').filter({hasText:'0/2'}).waitFor()
  await page.waitForTimeout(2000)
  await key('b')
  const times=[]
  for(let i=0;i<10;i++){
    await page.waitForTimeout(850)
    const row=await page.textContent('#benchmark')
    times.push(Number(row.match(/Low 50%\s+([\d.]+) ms/i)[1]))
  }
  console.log('Low 50%',times,'mean',times.reduce((a,b)=>a+b)/times.length,await page.textContent('#benchmark'))
  await key('b')
  await key('g')
  await key('j')
  await page.locator('#pack').filter({hasText:'Ledger'}).waitFor()
  await key('h')
  for(let i=0;i<3;i++){
    await key('k')
    await page.locator('.location').filter({hasText:'Boiler'}).waitFor()
    await key('u')
    await page.locator('.location').filter({hasText:'Gatehouse'}).waitFor()
  }
  await page.keyboard.down('w')
  await page.locator('#caught h2').filter({hasText:'Take it out'}).waitFor()
  await page.keyboard.up('w')
  await key('o')
  const download=page.waitForEvent('download')
  await page.click('#downloadLog')
  const {runs}=JSON.parse(await readFile(await (await download).path(),'utf8'))
  console.log(runs[0])
  assert.equal(runs[0].events.at(-1).ending,'take')
  assert.ok(runs[0].events.some(e=>e.type==='foreman_spawn'))
  assert.deepEqual(errors,[])
}finally{await browser.close()}
