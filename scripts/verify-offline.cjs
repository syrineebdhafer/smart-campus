// Vérification facultative avec une installation externe de Playwright et Chromium.
// Le profil éphémère est distinct de celui de l'utilisateur.
const assert = require('node:assert/strict')
const { chromium } = require(process.env.CAMPUS_PLAYWRIGHT || 'playwright')
async function verify() {
  const origin = process.argv[2] || 'http://127.0.0.1:4186'
  if (!['127.0.0.1', 'localhost'].includes(new URL(origin).hostname))
    throw Error('Un aperçu local est requis.')
  const context = await chromium.launchPersistentContext('', {
    executablePath: process.env.CAMPUS_BROWSER,
    headless: true,
    locale: 'fr-FR',
  })
  try {
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto(origin + '/')
    await page.waitForFunction(
      () => navigator.serviceWorker.controller?.state === 'activated',
    )
    const inventory = await page.evaluate(async () => {
      const names = await caches.keys()
      const urls = await Promise.all(
        names.map(async (key) =>
          (await (await caches.open(key)).keys()).map(
            (r) => new URL(r.url).pathname,
          ),
        ),
      )
      return urls.flat().sort()
    })
    for (const required of [
      '/index.html',
      '/manifest.webmanifest',
      '/icons/campus-maskable.png',
    ])
      assert(inventory.includes(required))
    assert(
      inventory.some((p) => p.endsWith('.css')) &&
        inventory.some((p) => p.endsWith('.js')),
    )
    console.log(
      'Chromium',
      context.browser()?.version(),
      'Cache Storage',
      inventory,
    )
    const cdp = await context.newCDPSession(page)
    console.log(
      'Installabilité',
      await cdp.send('Page.getInstallabilityErrors'),
    )
    await page.goto(origin + '/profil')
    await page.getByLabel('Service favori').selectOption('bibliotheque')
    await context.setOffline(true)
    await cdp.send('Network.overrideNetworkState', {
      offline: true,
      latency: 0,
      downloadThroughput: 0,
      uploadThroughput: 0,
    })
    const reloadResponse = await page.reload()
    console.log(
      'Rechargement',
      reloadResponse?.status(),
      reloadResponse?.fromServiceWorker(),
      await page.evaluate(() => ({
        online: navigator.onLine,
        body: document.body.innerText.slice(0, 500),
      })),
    )
    await page.getByText('Réseau réel · hors ligne', { exact: true }).waitFor()
    assert.equal(
      await page.getByLabel('Service favori').inputValue(),
      'bibliotheque',
    )
    const pages = [
      '/',
      '/services',
      '/services/bibliotheque',
      '/carte',
      '/recommandations',
      '/notifications',
      '/profil',
      '/simulateur',
      '/journal',
    ]
    for (const path of pages) {
      await page.goto(origin + path)
      const response = await page.reload()
      assert(
        response?.fromServiceWorker(),
        path + ' servi par le Service Worker',
      )
      console.log(
        'Hors ligne',
        path,
        await page.getByRole('heading', { level: 1 }).innerText(),
      )
    }
    await page.goto(origin + '/simulateur')
    await page
      .getByLabel('Scénario prédéfini')
      .selectOption('Étudiant nécessitant un itinéraire sans marches')
    await page.getByRole('button', { name: 'Appliquer le scénario' }).click()
    await page
      .getByText('Scénario appliqué. Le tableau de bord est à jour.')
      .waitFor()
    await page.goto(origin + '/carte?trajet=restaurant')
    await page.getByText(/200 m fictifs ·/).waitFor()
    await page.goto(origin + '/recommandations')
    await page.getByText('Meilleur choix immédiat', { exact: true }).waitFor()
    console.log(
      'Recommandation',
      await page
        .getByText('Meilleur choix immédiat', { exact: true })
        .locator('..')
        .getByRole('heading')
        .innerText(),
    )
    await context.setOffline(false)
    await cdp.send('Network.overrideNetworkState', {
      offline: false,
      latency: 0,
      downloadThroughput: -1,
      uploadThroughput: -1,
    })
    await page.getByText('Réseau réel · en ligne', { exact: true }).waitFor()
    assert.deepEqual(errors, [])
    console.log(
      'Retour en ligne confirmé ; trajet sans marches de 200 m ; aucune erreur de page.',
    )
  } finally {
    await context.close()
  }
}
verify().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
