// Provide two compiled releases, oldest first. Both are served on loopback only.
const fs = require('node:fs/promises')
const path = require('node:path')
const http = require('node:http')
const assert = require('node:assert/strict')
const { chromium } = require(process.env.CAMPUS_PLAYWRIGHT || 'playwright')
async function run() {
  const [previous, current] = process.argv.slice(2)
  assert(previous && current, 'Deux dossiers de compilation sont requis.')
  assert.notEqual(
    await fs.readFile(path.join(previous, 'sw.js'), 'utf8'),
    await fs.readFile(path.join(current, 'sw.js'), 'utf8'),
  )
  let root = path.resolve(previous)
  const types = {
    '.js': 'text/javascript',
    '.html': 'text/html',
    '.css': 'text/css',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.webmanifest': 'application/manifest+json',
  }
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost')
    const asset = path.resolve(root, '.' + url.pathname)
    try {
      const file = path.extname(asset) ? asset : path.join(root, 'index.html')
      if (!file.startsWith(root + path.sep)) throw Error()
      const data = await fs.readFile(file)
      res.writeHead(200, {
        'Content-Type': types[path.extname(file)],
        'Cache-Control': 'no-store',
      })
      res.end(data)
    } catch {
      res.writeHead(404)
      res.end()
    }
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  let context
  try {
    context = await chromium.launchPersistentContext('', {
      executablePath: process.env.CAMPUS_BROWSER,
      locale: 'fr-FR',
    })
    const page = await context.newPage()
    const origin = 'http://127.0.0.1:' + server.address().port
    await page.goto(origin + '/profil')
    await page.waitForFunction(
      () => navigator.serviceWorker.controller?.state === 'activated',
    )
    await page.getByLabel('Service favori').selectOption('bibliotheque')
    await page.goto(origin + '/simulateur')
    await page.getByLabel('Heure du scénario').fill('14:17')
    const before = await page.evaluate(() => performance.timeOrigin)
    root = path.resolve(current)
    await page.evaluate(async () => {
      await (await navigator.serviceWorker.ready).update()
    })
    const update = page.getByRole('button', {
      name: 'Mettre à jour maintenant',
    })
    await update.waitFor()
    assert.equal(await page.evaluate(() => performance.timeOrigin), before)
    assert.equal(
      await page.getByLabel('Heure du scénario').inputValue(),
      '14:17',
    )
    let navigations = 0
    page.on('framenavigated', (f) => {
      if (f === page.mainFrame()) navigations++
    })
    await Promise.all([page.waitForNavigation(), update.click()])
    await page.getByLabel('Heure du scénario').waitFor()
    assert.notEqual(await page.evaluate(() => performance.timeOrigin), before)
    assert.equal(navigations, 1)
    assert.equal(await update.count(), 0)
    await page.goto(origin + '/profil')
    assert.equal(
      await page.getByLabel('Service favori').inputValue(),
      'bibliotheque',
    )
    console.log(
      'Mise à jour de deux compilations : brouillon intact avant confirmation, un rechargement, favori conservé.',
    )
  } finally {
    await context?.close()
    server.close()
  }
}
run().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
