// 기획서를 PDF 와 쪽별 PNG 로 뽑는다: pnpm plan
// 글자(웹 글꼴)를 받아 오므로 인터넷과 크롬이 있어야 한다.
import { readdir, rm } from "node:fs/promises"
import { fileURLToPath } from "node:url"

import { chromium } from "playwright-core"

const here = new URL("./", import.meta.url)
const at = (name) => fileURLToPath(new URL(name, here))

const browser = await chromium.launch({ channel: "chrome", headless: true })
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: 1.5,
  })
  await page.goto(new URL("plan.html", here).href, { waitUntil: "networkidle" })
  await page.evaluate(() => document.fonts.ready)

  const fontsReady = await page.evaluate(
    () =>
      document.fonts.check("700 20px 'IBM Plex Sans KR'", "밋챠") &&
      document.fonts.check("400 20px Jua", "밋챠"),
  )
  const brokenImages = await page.evaluate(
    () => [...document.images].filter((image) => !image.naturalWidth).length,
  )
  if (!fontsReady || brokenImages > 0)
    throw new Error(
      `뽑지 않았다 — 글꼴 받음: ${fontsReady}, 깨진 그림: ${brokenImages}장`,
    )

  // 쪽을 줄였을 때 옛 그림이 남지 않게 한다.
  for (const name of await readdir(here))
    if (/^\d{2}\.png$/.test(name)) await rm(at(name))

  await page.pdf({
    path: at("meet-cha-plan.pdf"),
    width: "1280px",
    height: "720px",
    printBackground: true,
  })
  const pages = await page.locator("section").all()
  for (const [index, section] of pages.entries())
    await section.screenshot({
      path: at(`${String(index + 1).padStart(2, "0")}.png`),
    })

  console.log(`기획서 ${pages.length}쪽을 docs/plan/ 에 뽑았다`)
} finally {
  await browser.close()
}
