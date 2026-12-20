import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

let server, browser, base
before(async () => {
  server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false } })
  base = 'http://127.0.0.1:' + server.httpServer.address().port + '/'
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
})
after(async () => {
  await browser?.close()
  await server?.close()
})

for (const [width, height] of [
  [390, 844],
  [800, 700],
  [1440, 960],
]) {
  test('Portfolio navigation at ' + width + '×' + height, async (t) => {
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: true,
      reducedMotion: 'reduce',
    })
    t.after(() => page.close())
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('response', (res) => {
      if (res.status() >= 400) errors.push(res.url())
    })
    page.setDefaultTimeout(5000)
    await page.goto(base)
    await page.evaluate(async () => {
      await document.fonts.ready
      await Promise.all([...document.images].map((image) => image.decode()))
    })
    assert.equal(await page.locator('h1').innerText(), 'Taekyung Oh')
    assert.equal(await page.locator('.work').evaluate((el) => getComputedStyle(el).opacity), '0')
    await page.locator('.enter').tap()
    await page.waitForSelector('.stage.ready')
    const tabs = page.locator('.tabs button')
    assert.deepEqual(await tabs.allTextContents().then((values) => values.map((s) => s.trim())), [
      'Projects',
      'Open Source',
      'Security',
      'Education',
      'About',
    ])
    for (let n = 0; n < (await tabs.count()); n++) {
      const tab = tabs.nth(n)
      await tab.tap()
      const panel = page.locator('#' + (await tab.getAttribute('aria-controls')))
      await page.waitForFunction(
        (id) => {
          const el = document.getElementById(id)
          return !el.inert && getComputedStyle(el).opacity > 0.99
        },
        await tab.getAttribute('aria-controls'),
      )
      assert.equal(await tab.getAttribute('aria-pressed'), 'true')
      const inside = await panel.evaluate((el) =>
        [
          ...el.querySelectorAll('.line,h2,.dates,p'),
          ...document.querySelectorAll('button strong'),
        ].every((node) => {
          const r = node.getBoundingClientRect()
          return (
            r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1
          )
        }),
      )
      assert.ok(inside, 'Keep all content on screen')
    }
    await page.keyboard.press('End')
    await page.waitForSelector('#contact:not([inert])')
    assert.deepEqual(
      await page.locator('#contact a').evaluateAll((links) => links.map((link) => link.protocol)),
      ['mailto:', 'tel:', 'https:', 'https:'],
    )
    assert.equal(
      await page.locator('#contact i').evaluate((el) => getComputedStyle(el).fontStyle),
      'italic',
    )
    await page.keyboard.press('Home')
    await page.waitForSelector('.enter')
    await page.evaluate(() => {
      location.hash = 'education'
    })
    await page.waitForSelector('.panel.live[aria-label="Education"]')
    assert.equal(await page.locator('.panel.live .school').count(), 2)
    assert.deepEqual(errors, [])
  })
}
