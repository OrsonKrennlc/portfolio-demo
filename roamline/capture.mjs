import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { preview } from 'vite'
import { previewUrl } from '../shared/preview.mjs'
import assert from 'node:assert/strict'

const output = resolve(process.argv[2] || 'dist/screens')
await mkdir(output, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--no-proxy-server'] })
try {
  const page = await browser.newPage({
    viewport: { width: 960, height: 980 },
    deviceScaleFactor: 3,
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(4500)
  await page.goto(await previewUrl(preview))
  const click = (label) => page.getByRole('button', { name: label, exact: true }).click()
  const screen = page.locator('.screen')
  const capture = async (name) => {
    await page.evaluate(async () => {
      await document.fonts.ready
      await Promise.all([...document.querySelectorAll('.active img')].map((im) => im.decode()))
    })
    await page.mouse.move(0, 0)
    await page.waitForTimeout(150)
    const box = await screen.boundingBox()
    assert.equal(box.width, 402)
    assert.equal(box.height, 874)
    // Figma retains its own hardware surround and corner mask.
    await screen.screenshot({
      path: join(output, name + '.png'),
      scale: 'device',
      animations: 'disabled',
      style: '.screen {border-radius:0 !important}',
    })
    console.log(name)
  }
  await capture('home')
  await click('Full itinerary')
  await capture('itinerary')
  await click('Close')
  await click('Create trip')
  await click('Shanghai')
  await click('2025-11-13')
  await click('2025-11-16')
  await capture('create')
  await click('Cancel')
  await click('Discard changes')
  await click('Profile')
  await click('Photo map')
  await capture('map')
  await click('Back')
  await click('Set up preferences')
  await capture('privacy')
  await click('Use sample photos')
  await click('4 stars')
  await capture('photo')
  await click('Continue')
  await click('5 stars')
  await click('Continue')
  await click('5 stars')
  await capture('recommendation')
  await click('Continue')
  await click('4 stars')
  await click('Continue')
  await capture('done')
} finally {
  await browser.close()
}
