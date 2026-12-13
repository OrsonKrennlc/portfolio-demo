import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { preview } from 'vite'
import { previewUrl } from '../shared/preview.mjs'
import { track } from './src/tracking.js'
const mono = new Uint8Array(100 * 100)
for (let i = 0; i < mono.length; i++) mono[i] = Math.floor((Math.sin(i * 74.31) + 1) * 125)
const shifted = new Uint8Array(mono.length)
shifted.set(mono.subarray(0, -304), 304)
assert.deepEqual(
  track(
    mono,
    shifted,
    100,
    100,
    [
      [30, 31],
      [65, 64],
    ],
    [0, 0],
  ),
  [4, 3],
)
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--no-proxy-server', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
})
const p = await browser.newPage({ viewport: { width: 1320, height: 940 } })
const errors = []
p.on('pageerror', (e) => {
  console.log(e.message)
  errors.push(e.message)
})
p.setDefaultTimeout(5000)
const shot = async (n) => {
  await p.waitForTimeout(370)
  await p.locator('.device').screenshot({ path: '/private/tmp/lp-' + n + '.png', animations: 'disabled' })
}
const btn = async (name) => p.getByRole('button', { name, exact: true }).last().click()
const click = async (name) => p.getByText(name, { exact: true }).last().click()
const data = () => p.evaluate(() => JSON.parse(localStorage.getItem('lenspal-ar.demo.1')))
const seen = async (name) => p.getByText(name).last().waitFor()
const range = async (n) => {
  const el = p.getByRole('slider')
  await el.focus()
  await el.press('Home')
  for (let i = 0; i < n; i++) await el.press('ArrowRight')
}
async function checkTargets(selector, count) {
  const bounds = await p.locator(selector).evaluateAll((buttons) =>
    buttons.map((button) => {
      const { x, y, right, bottom } = button.getBoundingClientRect()
      return { x, y, right, bottom, w: button.offsetWidth, h: button.offsetHeight }
    }),
  )
  assert.equal(bounds.length, count)
  for (const [i, a] of bounds.entries()) {
    assert(a.w >= 48 && a.h >= 48)
    for (const b of bounds.slice(i + 1)) {
      assert(a.right <= b.x || b.right <= a.x || a.bottom <= b.y || b.bottom <= a.y)
    }
  }
}
try {
  await p.goto(await previewUrl(preview))
  await p.evaluate(() => document.fonts.ready)
  await p.waitForTimeout(380)
  await p.screenshot({ path: '/private/tmp/lp-preview.png' })
  assert(!/backpack|my kit|背包/i.test(await p.locator('body').innerText()))
  await checkTargets('.pin', 4)
  const hitPins = await p.locator('.pin').evaluateAll((pins) =>
    pins.every((pin) => {
      const rect = pin.firstElementChild.getBoundingClientRect()
      return pin.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2))
    }),
  )
  assert(hitPins)
  await btn('Identify camera')
  await btn('Scan demo')
  await shot('calibration')
  await checkTargets('.anchor', 5)
  assert(await p.getByRole('button', { name: 'Lock anchors' }).isDisabled())
  for (let a of ['Mode dial', 'Shutter', 'Command dial', 'Lens mount', 'Hot shoe']) await btn(a)
  assert.equal(await p.locator('.anchor[aria-pressed=true]').count(), 5)
  await btn('Lock anchors')
  assert((await data()).calibrated[0])
  await btn('Nikon Z8')
  await click('Canon EOS R6 II')
  await btn('Practice')
  await btn('M')
  await p.getByRole('alert').waitFor()
  await btn('A / Av')
  await btn('Next control')
  for (const answer of ['Half-press', '1/1000 s', 'Focus distance']) {
    await btn('Practice')
    await btn(answer)
    if (answer !== 'Focus distance') await btn('Next control')
  }
  assert.equal((await data()).learned.length, 4)
  await btn('Try a mission')
  await btn('Exposure')
  await range(3)
  await btn('Action')
  await click('Shutter')
  await range(6)
  await click('ISO')
  await range(4)
  await btn('Compare')
  await btn('Original')
  await btn('Apply settings')
  assert.deepEqual((await data()).exp, [3, 6, 4])
  await btn('Missions')
  for (const [name, n] of [
    ['A softer portrait', 2],
    ['After dark', 4],
    ['Freeze the stride', 6],
  ]) {
    await click(name)
    await btn('Take photo')
    await seen('Tap the focus box first.')
    await btn('Focus')
    await range(n)
    if (n === 2) {
      await p.reload()
      assert((await data()).active.focused)
    }
    await shot('target' + n)
    await btn('Take photo')
    await seen('Shot complete')
    await btn('All missions')
  }
  assert.equal((await data()).won.length, 3)
  await shot('completed')
  await btn('Care')
  for (const item of ['Lens cap off', 'Battery charged', 'Memory card in', 'Lens clean']) await click(item)
  await shot('ready')
  await btn('My progress')
  await shot('progress')
  await btn('Close')
  await p.reload()
  assert.equal((await data()).care.length, 4)
  await btn('Explore')
  await btn('Canon EOS R6 II')
  await btn('Live camera · manual pins')
  await p.locator('video').waitFor()
  await p.waitForFunction(() => document.querySelector('video')?.readyState >= 2)
  for (const [x, y] of [
    [119, 174],
    [190, 267],
    [124, 390],
    [291, 340],
  ])
    await p.locator('.placer').click({ position: { x, y } })
  await p.locator('.tracking').waitFor()
  await shot('fake')
  await btn('Exposure')
  assert.equal(await p.locator('video').count(), 0)
  await btn('Explore')
  await btn('中文')
  await p.setViewportSize({ width: 390, height: 844 })
  await shot('mobile')
  await btn('快门按钮')
  await btn('练习')
  await btn('半按快门')
  await btn('关闭')
  await btn('养护')
  await shot('zhcare')
  await p.setViewportSize({ width: 1280, height: 790 })
  await btn('重置演示')
  await btn('重置演示')
  assert.equal((await data()).won.length, 0)
  assert.deepEqual(errors, [])
  console.log(
    'Passed: tracking, calibration, quiz, three missions, exposure, recovery, camera care, mock camera, Chinese, reset',
  )
} catch (e) {
  await shot('failure')
  console.log((await p.locator('body').innerText()).slice(-420))
  throw e
} finally {
  await browser.close()
}
