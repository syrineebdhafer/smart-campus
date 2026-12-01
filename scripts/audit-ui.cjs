// Run against the local production preview with an external Playwright installation.
const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const path = require('node:path')
const { chromium } = require(process.env.CAMPUS_PLAYWRIGHT || 'playwright')
const origin = 'http://127.0.0.1:4186'
const routes = [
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
const sizes = [
  [360, 800],
  [390, 844],
  [768, 1024],
  [1280, 800],
  [1920, 1080],
]
const output = path.resolve(__dirname, '../docs/screenshots')
async function run() {
  const context = await chromium.launchPersistentContext('', {
    executablePath: process.env.CAMPUS_BROWSER,
    locale: 'fr-FR',
    colorScheme: 'light',
  })
  try {
    const page = await context.newPage()
    page.setDefaultTimeout(6000)
    const errors = []
    page.on('pageerror', (err) => errors.push(err.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    const get = async (route) => {
      await page.goto(origin + route)
      await page.locator('main h1').waitFor()
    }
    const sim = async (name) => {
      await page.getByLabel('Scénario prédéfini').selectOption(name)
      await page.getByRole('button', { name: 'Appliquer le scénario' }).click()
      await page
        .getByText('Scénario appliqué. Le tableau de bord est à jour.')
        .waitFor()
    }
    const overflow = []
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height })
      for (const route of routes) {
        await get(route)
        const excess = await page.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        )
        if (excess > 1)
          overflow.push([
            width,
            route,
            excess,
            await page.locator('main *').evaluateAll((els) =>
              els
                .filter(
                  (el) => el.getBoundingClientRect().right > innerWidth + 1,
                )
                .slice(0, 8)
                .map((el) => el.tagName + '.' + el.className),
            ),
          ])
      }
    }
    console.log(
      '45 vues, débordements',
      JSON.stringify(overflow),
      'console',
      errors,
    )
    if (process.argv.includes('--baseline')) return
    assert.deepEqual(overflow, [])
    await fs.mkdir(output, { recursive: true })
    const shot = async (name, selector) => {
      if (selector)
        await selector.evaluate((el) => el.scrollIntoView({ block: 'start' }))
      else await page.evaluate(() => scrollTo(0, 0))
      await page.screenshot({
        path: path.join(output, name + '.png'),
        animations: 'disabled',
      })
    }
    await page.setViewportSize({ width: 1280, height: 900 })
    await get('/simulateur')
    const presets = await page
      .getByLabel('Scénario prédéfini')
      .locator('option')
      .evaluateAll((opts) => opts.map((o) => o.value).filter(Boolean))
    assert.equal(presets.length, 10)
    for (const preset of presets) await sim(preset)
    await sim('Déplacement normal vers un service')
    await get('/')
    await shot('01-dashboard-light')
    await get('/simulateur')
    await sim('Faible luminosité')
    await get('/')
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark')
    await shot('02-dashboard-dark')
    await get('/simulateur')
    await sim('Déplacement normal vers un service')
    await get('/services')
    await shot('03-services')
    await get('/services/bibliotheque')
    await shot('04-service-details')
    await get('/recommandations')
    await shot('05-recommendations')
    const score = page.locator('.score-details').first()
    await score.locator('summary').click()
    await shot('06-recommendation-score', score)
    await get('/carte')
    const clear = page.getByRole('button', { name: /Effacer/ })
    if (await clear.isEnabled()) await clear.click()
    await shot('07-campus-map')
    await get('/carte?trajet=restaurant')
    await page.getByText(/105 m fictifs ·/).waitFor()
    await shot('08-normal-route', page.locator('.map-stage'))
    await get('/simulateur')
    await sim('Étudiant nécessitant un itinéraire sans marches')
    await get('/carte?trajet=restaurant')
    await page.getByText(/200 m fictifs ·/).waitFor()
    await shot('09-accessible-route', page.locator('.map-stage'))
    await get('/simulateur')
    await shot('10-context-simulator')
    await sim('Faible luminosité')
    await shot(
      '11-before-after-adaptation',
      page.getByRole('heading', { name: 'Avant et après l’application' }),
    )
    // Client-side navigation preserves this session's event history.
    await page.locator('nav a[href="/journal"]').click()
    await page.locator('.change-list li').first().waitFor()
    await shot('12-adaptation-log')
    await page.locator('nav a[href="/notifications"]').click()
    await shot('13-notifications')
    await get('/simulateur')
    await sim('Déplacement normal vers un service')
    await get('/profil')
    await shot('14-profile')
    await page.setViewportSize({ width: 390, height: 844 })
    await get('/')
    await shot('15-mobile-dashboard')
    const menu = page.getByRole('button', { name: 'Ouvrir le menu' })
    await menu.focus()
    await page.keyboard.press('Enter')
    assert(
      await page
        .locator('aside')
        .evaluate((el) => el.contains(document.activeElement)),
    )
    await page.keyboard.press('Escape')
    assert(await menu.evaluate((el) => el === document.activeElement))
    await page.setViewportSize({ width: 1280, height: 900 })
    const cdp = await context.newCDPSession(page)
    await context.setOffline(true)
    await cdp.send('Network.overrideNetworkState', {
      offline: true,
      latency: 0,
      downloadThroughput: 0,
      uploadThroughput: 0,
    })
    assert((await page.reload()).fromServiceWorker())
    await page.getByText('Réseau réel · hors ligne', { exact: true }).waitFor()
    await shot('16-offline-mode')
    await context.setOffline(false)
    await cdp.send('Network.overrideNetworkState', {
      offline: false,
      latency: 0,
      downloadThroughput: -1,
      uploadThroughput: -1,
    })
    await get('/simulateur')
    await sim('Utilisateur ayant besoin d’une interface accessible')
    await get('/')
    assert.equal(
      await page.locator('html').getAttribute('data-accessible'),
      'true',
    )
    await shot('17-accessibility-mode')
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height })
      for (const route of routes) {
        await get(route)
        assert(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
          route + ' en accessibilité renforcée à ' + width,
        )
        assert.equal(await page.locator('main h1').count(), 1)
        const missing = await page
          .locator('main input,main select')
          .evaluateAll(
            (controls) =>
              controls.filter(
                (c) => !c.labels?.length && !c.getAttribute('aria-label'),
              ).length,
          )
        assert.equal(missing, 0, route + ' : libellé de formulaire')
      }
    }
    await get('/services')
    await page.getByRole('textbox').fill('service-inexistant')
    await page.getByText('Aucun service trouvé').waitFor()
    await get('/simulateur')
    await sim('Campus fermé en soirée')
    await get('/recommandations')
    await page.getByText('Aucune visite immédiate recommandée').waitFor()
    await get('/services/bibliotheque')
    assert(
      await page
        .getByRole('button', { name: /Choisir pour ma visite/ })
        .isDisabled(),
    )
    await get('/simulateur')
    await sim('Déplacement normal vers un service')
    await page
      .getByLabel(/Disponible ·/)
      .first()
      .uncheck()
    await page.getByRole('button', { name: 'Appliquer le scénario' }).click()
    await get('/services/bibliotheque')
    assert(
      await page
        .getByRole('button', { name: /Choisir pour ma visite/ })
        .isDisabled(),
    )
    await page
      .getByText(/Autre visite compatible/)
      .first()
      .waitFor()
    await get('/journal')
    const reset = page.getByRole('button', { name: 'Réinitialiser le journal' })
    if (await reset.isEnabled()) await reset.click()
    await page.getByText('Aucune adaptation à afficher').waitFor()
    assert(
      await page
        .getByRole('button', { name: /Exporter la sélection/ })
        .isDisabled(),
    )
    await get('/carte')
    const diagram = page.locator('.map-stage svg').first()
    const initialBox = await diagram.getAttribute('viewBox')
    await page.getByRole('button', { name: 'Agrandir' }).click()
    assert.notEqual(await diagram.getAttribute('viewBox'), initialBox)
    await page.getByRole('button', { name: 'Recentrer' }).click()
    assert.equal(await diagram.getAttribute('viewBox'), initialBox)
    console.log(
      '45 vues renforcées, champs étiquetés, recherche vide, fermeture, indisponibilité, alternative, journal vide et zoom vérifiés.',
    )
    assert.deepEqual(errors, [])
    console.log(
      '10 scénarios appliqués, clavier mobile vérifié, 17 captures, aucune erreur console.',
    )
  } finally {
    await context.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
