// Optional offline regeneration. Requires Chromium and ImageMagick 7.
import { execFileSync } from 'node:child_process'
import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
try {
  const page = await browser.newPage()
  await page.addScriptTag({ path: fileURLToPath(new URL('landscape.js', import.meta.url)) })
  const encode = (image, quality) =>
    execFileSync('magick', ['png:-', '-quality', String(quality), 'webp:-'], {
      input: Buffer.from(image.split(',')[1], 'base64'),
      maxBuffer: 32 * 1024 * 1024,
    })
  const base = await page.evaluate(() => {
    const scene = document.createElement('canvas')
    scene.width = 5400
    scene.height = 1350
    panorama(scene.getContext('2d'), scene.width, scene.height)
    window.scene = scene
    return scene.toDataURL()
  })
  const sky = await page.evaluate(() => {
    const image = document.createElement('canvas')
    image.width = 5400
    image.height = 2114
    longsky(image.getContext('2d'), image.width, image.height, window.scene)
    return image.toDataURL()
  })
  const water = await page.evaluate(async (webp) => {
    const land = new Image()
    land.src = 'data:image/webp;base64,' + webp
    await land.decode()
    const image = document.createElement('canvas')
    image.width = 2400
    image.height = 1800
    reflection(image.getContext('2d'), image.width, image.height, land)
    return image.toDataURL()
  }, encode(base, 80).toString('base64'))
  await writeFile('src/assets/panorama.webp', encode(sky, 79))
  await writeFile('src/assets/reflection.webp', encode(water, 77))
} finally {
  await browser.close()
}
