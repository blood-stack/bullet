// Same optional Chrome setup as scripts/chrome.cjs. No replacement scripts or assets.
const {chromium} = require('playwright-core')
const assert = require('node:assert/strict')
const url = new URL(process.argv[2] || 'https://bloodstack.dev/bullet/')

async function verify(browser) {
  const page = await browser.newPage({viewport:{width:800,height:500},hasTouch:true})
  page.on('pageerror',error=>console.error(error))
  const dialog = page.locator('#victory')
  const restart = page.locator('#restart')
  const stats = () => dialog.locator('dd').allTextContents()
  url.searchParams.set('bench','')
  await page.goto(url.href)
  await page.waitForFunction(()=>window.bullet?.ready && bullet.view[7]===0)
  await page.mouse.click(400,250)
  await page.waitForFunction(()=>document.pointerLockElement)
  console.log('🎯 Clearing five targets in Chrome')
  await page.evaluate(()=>{
    bullet.control = input=>{
      const {view:v,actors:a} = bullet
      if (v[7]===2 && v[11]>0) input[7] = 1
      if (v[7]!==0 || v[13] || v[14] || !v[10]) return
      let i = 0
      while (i<a.length && !a[i+4]) i+=5
      if (i===a.length) return
      const x = a[i], z = -a[i+1]
      input[2] = Math.atan2(x,z)-Math.atan2(v[3],-v[5])
      input[3] = Math.atan2(-4,Math.hypot(x,z))-Math.atan2(v[4]-9,Math.hypot(v[3],v[5]))
      input[4] = 1
    }
  })
  await dialog.waitFor({timeout:60000})
  assert.equal(await page.evaluate(()=>{bullet.control=null; return bullet.view[7]}),4)
  assert.deepEqual((await stats()).slice(0,4),['5','100.0%','5','0'])
  assert.equal(await page.evaluate(()=>document.pointerLockElement),null)
  await page.keyboard.press('Escape')
  assert.ok(await dialog.isVisible())
  await restart.tap()
  await page.waitForFunction(()=>bullet.view[7]===0 && bullet.view[11]===5)
  console.log('✅ Real victory, pointer unlock and touch restart passed')

  url.searchParams.delete('bench')
  await page.goto(url.href)
  await page.waitForSelector('body.play')
  await page.keyboard.type('wixn')
  assert.ok(!await dialog.isVisible())
  await page.keyboard.type('win')
  await dialog.waitFor({timeout:3000})
  assert.match(await dialog.innerText(),/mock/i)
  assert.deepEqual((await stats()).slice(0,4),['7','71.4%','4','2'])
  await page.keyboard.press('Enter')
  await dialog.waitFor({state:'hidden'})
  await page.waitForSelector('body.play')
  assert.equal(await page.textContent('#remaining b'),'5')
  console.log('✅ Mock victory and keyboard restart passed')
}

;(async()=>{
  const browser = await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=gl','--disable-dev-shm-usage']})
  try { await verify(browser) } finally { await browser.close() }
})()
