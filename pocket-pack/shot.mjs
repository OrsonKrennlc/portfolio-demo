import { chromium } from 'playwright'
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--no-proxy-server'] })
const page = await b.newPage({
  viewport: { width: +process.argv[2] || 1340, height: +process.argv[3] || 940 },
  deviceScaleFactor: +process.argv[4] || 1,
})
page.on('pageerror', (e) => console.log(e))
page.on('console', (m) => {
  if (m.type() === 'error' || m.type() === 'warning') console.log(m.text().slice(0, 250))
})
await page.goto(process.env.DEMO || 'http://127.0.0.1:5173/')
await page.waitForTimeout(1500)
await page.screenshot({ path: '/private/tmp/pp-shot.png' })
await b.close()
