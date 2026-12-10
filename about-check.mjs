import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'

const outDir = process.env.TEMP + '/aboutcheck'
fs.mkdirSync(outDir, { recursive: true })

const browser = await chromium.launch({
  executablePath: process.env.LOCALAPPDATA + '/ms-playwright/chromium-1187/chrome-win/chrome.exe',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })

const errors = []
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(msg.text())
})
page.on('pageerror', (err) => errors.push(err.message))

await page.goto('http://127.0.0.1:5174/', { waitUntil: 'networkidle' })
await page.waitForSelector('body.js', { timeout: 8000 }).catch(() => {})

await page.evaluate(() =>
  new Promise((resolve) => {
    window.__aboutCheckTimeline = []

    const samples = 18
    const interval = 780
    let idx = 0

    const tick = () => {
      if (idx >= samples) {
        resolve()
        return
      }
      const about = document.getElementById('about')
      const dots = about?.querySelector('[data-dots-state]')
      const caret = about?.querySelector('[data-caret-state]')
      const p = about?.querySelector('p')
      const live = p?.querySelector('.ab-type-live')
      const words = p?.querySelectorAll('.w')

      window.__aboutCheckTimeline.push({
        idx,
        state: about?.getAttribute('data-about-state'),
        dots: dots ? dots.getAttribute('data-dots-state') : null,
        caret: caret ? caret.getAttribute('data-caret-state') : null,
        live: live ? live.textContent : null,
        dotSeq: dots
          ? Array.from(dots.children).map((c) => c.getAttribute('data-dot-seq'))
          : null,
        firstP: words?.[0]?.style?.getPropertyValue('--p') ?? '0.000',
        lastP: words?.[words.length - 1]?.style?.getPropertyValue('--p') ?? '0.000',
        wordCount: words?.length ?? 0,
      })

      idx += 1
      setTimeout(tick, interval)
    }

    tick()
  })
)

await page.waitForTimeout(16000)

const timeline = await page.evaluate(() => window.__aboutCheckTimeline ?? [])

await page.setViewportSize({ width: 1440, height: 900 })
await page.screenshot({ path: path.join(outDir, 'about-desktop.jpg'), fullPage: false })

await page.setViewportSize({ width: 390, height: 844 })
await page.screenshot({ path: path.join(outDir, 'about-mobile.jpg'), fullPage: false })

await page.addInitScript(() => {
  const orig = window.matchMedia.bind(window)
  window.matchMedia = (query) => {
    const mql = orig(query)
    if (query.includes('prefers-reduced-motion')) {
      mql.matches = true
      const add = mql.addEventListener.bind(mql)
      const rem = mql.removeEventListener.bind(mql)
      mql.addEventListener = () => {}
      mql.removeEventListener = () => {}
      mql.addEventListener = add
      mql.removeEventListener = rem
    }
    return mql
  }
})
await page.reload({ waitUntil: 'networkidle' })
await page.waitForSelector('body.js', { timeout: 8000 }).catch(() => {})
await page.waitForTimeout(2500)
await page.setViewportSize({ width: 1440, height: 900 })
await page.screenshot({ path: path.join(outDir, 'about-reduced.jpg'), fullPage: false })

await browser.close()

fs.writeFileSync(
  path.join(outDir, 'result.json'),
  JSON.stringify(
    {
      timeline,
      consoleErrors: errors.filter((e) => !e.includes('/favicon.ico')),
      screenshots: ['about-desktop.jpg', 'about-mobile.jpg', 'about-reduced.jpg'],
    },
    null,
    2
  )
)

console.log('DONE')
