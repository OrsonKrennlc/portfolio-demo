import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { preview } from 'vite'
import { previewUrl } from '../shared/preview.mjs'
const b = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--no-proxy-server', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
})
const p = await b.newPage({ viewport: { width: 1320, height: 952 }, reducedMotion: 'reduce' })
const errors = []
p.on('pageerror', (e) => {
  console.error(e.message.slice(0, 160))
  errors.push(e.message)
})
p.setDefaultTimeout(4500)
p.setDefaultNavigationTimeout(90000)
const wait = (ms = 240) => p.waitForTimeout(ms),
  btn = (name) => p.getByRole('button', { name, exact: true }).last().click(),
  txt = (name) => p.getByText(name, { exact: true }).last().click(),
  has = async (name) => p.getByText(name, { exact: true }).last().waitFor()
const check = async (n) => {
  await wait(130)
  const result = await p.evaluate(() =>
    [...document.querySelectorAll('.mi')].filter((i) => i.offsetWidth > 40).map((i) => i.innerText),
  )
  if (result.length) console.log(n, result)
  const bad = await p
    .locator('.body,.screen,.scroll')
    .evaluateAll((a) => a.filter((x) => x.scrollWidth > x.clientWidth + 2).map((x) => x.className))
  if (bad.length) console.log(n, 'overflow', bad)
}
const shot = async (n) => {
  await p.mouse.move(0, 0)
  await check(n)
  await p.locator('.device').screenshot({ path: '/private/tmp/sh-' + n + '.png' })
}
try {
  await p.goto(await previewUrl(preview))
  await p.locator('.hero').waitFor()
  await p.evaluate(() => document.fonts.ready)
  await wait(320)
  await p.screenshot({ path: '/private/tmp/sh-preview.png' })
  await shot('home')
  await has('Summer Palace')
  await btn('Community')
  assert.deepEqual(await p.locator('.postInfo h3').allTextContents(), [
    'Summer Palace',
    'Forbidden City',
    'Great Wall',
    'The Bund',
    'Mount Fuji',
    'River Seine',
    'Salk Institute',
    'Golden Gate',
    'Soft tide',
  ])
  await btn('Today')
  const choose = async (label, v) => p.getByLabel(label, { exact: true }).last().selectOption(String(v))
  const fill = async (what, text) => p.getByLabel(what, { exact: true }).fill(text)
  await btn('Check conditions')
  await choose('Weather', 2)
  await choose('Support', 1)
  await choose('Light', 2)
  await shot('conditions')
  await btn('Get exposure advice')
  await btn('Motion')
  await btn('Adjust')
  await choose('ISO', 4)
  await shot('advice')
  await btn('Open viewfinder')
  await btn('Center')
  await shot('finder')
  await btn('Take photo')
  await fillText('Test framing at dusk')
  async function fillText(text) {
    await p.locator('textarea').fill(text)
  }
  await shot('review')
  await btn('Save note')
  await has('Field note saved on this device')
  await p.locator('.notes .spot').first().click()
  await has('Test framing at dusk')
  await has('1600')
  await btn('Share')
  await fill('Title', 'Two towers')
  await btn('Post to community')
  await has('Posted to your local feed')
  await has('Two towers')
  await p.reload()
  await btn('Community')
  await btn('My posts')
  await has('Two towers')
  await btn('Like')
  await btn('Save guide')
  await txt('Two towers')
  await btn('Center')
  await shot('detail')
  const download = p.waitForEvent('download')
  await btn('Guide file')
  const saved = await download
  const savedPath = await saved.path()
  await btn('On map')
  await shot('spot')
  assert((await p.getByLabel('Navigate').getAttribute('href')).includes('destination=39.989949,116.269241'))
  await btn('Back')
  await btn('Back')
  await btn('Explore')
  await shot('community')
  await btn('Notes')
  await btn('Saved')
  await has('Two towers')
  await btn('Today')
  await txt('Kunming Lake walk')
  await shot('route')
  await btn('Open map')
  await shot('map')
  await btn('Preview')
  await shot('turn')
  await btn('Next turn')
  await btn('Next turn')
  await btn('Next turn')
  await has('Turn right Seventeen-Arch Bridge')
  await btn('End preview')
  await btn('Zoom out')
  await p.locator('.searchline input').fill('索尔克')
  await btn('La Jolla, San Diego')
  assert((await p.getByLabel('Navigate').getAttribute('href')).includes('destination=32.88705,-117.24585'))
  await shot('salk')
  await btn('Shoot')
  await has('La Jolla, San Diego')
  await btn('Back')
  await btn('Open viewfinder')
  await btn('Live camera')
  await p.waitForFunction(() => document.querySelector('video')?.videoWidth > 0)
  await wait()
  await btn('Take photo')
  await btn('Retake')
  await btn('Close')
  await btn('Import guide')
  await p.locator('[type=file]').setInputFiles({
    name: 'shared.json',
    mimeType: 'application/json',
    buffer: await (await import('node:fs/promises')).readFile(savedPath),
  })
  await has('Guide loaded. Check the details.')
  await btn('Use this guide')
  await has('Two towers')
  await btn('Import guide')
  const xml =
    '<gpx version="1.1"><trk><trkseg><trkpt lat="37.80" lon="-122.47"/><trkpt lat="37.78" lon="-122.45"/></trkseg></trk></gpx>'
  await p
    .locator('[type=file]')
    .setInputFiles({ name: 'Trip.gpx', mimeType: 'application/gpx+xml', buffer: Buffer.from(xml) })
  await has('2 stops detected. Verify the route.')
  await btn('Use this guide')
  await btn('Map')
  await has('2 · Stop 2')
  await btn('Today')
  await btn('Import guide')
  await p.locator('[type=file]').setInputFiles('/private/tmp/sh-conditions.png')
  await btn('Read English text')
  await p.getByText('Text extracted.', { exact: false }).waitFor({ timeout: 16000 })
  console.log('OCR:', (await p.locator('textarea').inputValue()).slice(0, 70))
  await btn('Back')
  await btn('Reset demo')
  await btn('Delete and reset')
  await btn('中文')
  await p.setViewportSize({ width: 390, height: 844 })
  await shot('mobile')
  await btn('确认现场条件')
  await btn('获取曝光建议')
  await shot('zh')
  await btn('打开取景器')
  await btn('拍照')
  await btn('保存手记')
  await has('手记已保存在本机')
  await p.reload()

  await btn('手记')
  assert.equal(await p.locator('.notes .spot').count(), 1)
  await btn('社区')
  await has('颐和园')
  await shot('cn-community')
  await btn('地图')
  await shot('cn-map')
  console.log(
    'Passed: manual exposure, field notes, sharing, guide and GPX import, OCR, map, navigation, mock camera, persistence, Chinese, reset',
  )
  assert.equal(errors.length, 0)
  console.log('OK')
} catch (e) {
  console.error(String(e).slice(0, 500))
  await p.screenshot({ path: '/private/tmp/sh-error.png' })
  process.exitCode = 1
} finally {
  await b.close()
}
