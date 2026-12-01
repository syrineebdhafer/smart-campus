// @vitest-environment jsdom
import { beforeEach, afterEach, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AppRoutes } from '../App'
import { createCampusStore, useCampus } from '../context/contextManager'
import { initialScenario, presets } from '../simulation/contextSimulator'
import { thresholds } from '../data/adaptationConfig'
import { adapt, rules } from '../engines/adaptationEngine'
import type { Scenario } from '../types/campus'
function setup(patch: Partial<Scenario> = {}) {
  const store = createCampusStore()
  store.getState().setContext({ ...initialScenario, ...patch })
  return store
}
beforeEach(() => {
  localStorage.clear()
  useCampus.setState(useCampus.getInitialState(), true)
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

it('R01 et R02 maintiennent la mémoire automatique aux bornes incluses', () => {
  const store = setup({ lightPercent: 80 })
  for (const [lightPercent, theme] of [
    [29, 'dark'],
    [30, 'dark'],
    [35, 'dark'],
    [40, 'dark'],
    [41, 'light'],
    [35, 'light'],
  ] as const) {
    store.getState().setContext({ ...initialScenario, lightPercent })
    expect(store.getState().theme).toBe(theme)
  }
  const dark = store
    .getState()
    .journal.find((e) => e.rule === 'R01' && e.result === 'Thème sombre')!
  expect([dark.before, dark.input, dark.mode]).toEqual([
    '80 %',
    '29 %',
    'simulation',
  ])
})
it('le choix manuel prime et le thème système prend le relais sans luminosité', () => {
  const store = setup({ lightPercent: 10 })
  store.getState().setTheme('light')
  expect(store.getState().theme).toBe('light')
  store.getState().setTheme(null)
  expect(store.getState().theme).toBe('dark')
  expect(
    adapt({
      ...store.getState().facts,
      light: null,
      lighting: null,
      systemTheme: 'light',
    }).theme,
  ).toBe('light')
})
it.each([
  ['2026-12-04', '15:59', 'Ouvert', null],
  ['2026-12-04', '16:00', 'Fermé', 'lundi 7 décembre à 09:00'],
  ['2026-12-06', '12:00', 'Fermé', 'lundi 7 décembre à 09:00'],
  ['2026-12-07', '08:59', 'Fermé', 'lundi 7 décembre à 09:00'],
  ['2026-12-07', '09:00', 'Ouvert', null],
])('R05 applique le calendrier %s %s', (date, time, state, next) => {
  const store = setup({ date: date!, time: time! })
  const service = store.getState().view.services.scolarite
  expect(service.status).toBe(state)
  expect(service.next).toBe(next)
})
it('R06 interdit une visite et conserve les consultations locales', () => {
  const store = setup()
  store.getState().selectVisit('bibliotheque')
  expect(store.getState().visit).toBe('bibliotheque')
  store
    .getState()
    .setContext({
      ...initialScenario,
      services: {
        ...initialScenario.services,
        bibliotheque: { available: false, crowd: 'Faible' },
      },
    })
  expect(store.getState().view.effects['service-bibliotheque'].rule).toBe('R06')
  store.getState().selectVisit('bibliotheque')
  expect(store.getState().visit).toBeNull()
})
it('R07 distingue 75 et 76 %, puis cède devant une fermeture', () => {
  const store = setup()
  for (const [time, crowdPercent, warn] of [
    ['12:30', 75, false],
    ['12:30', 76, true],
    ['22:00', 96, false],
  ] as const) {
    store
      .getState()
      .setContext({
        ...initialScenario,
        time,
        services: {
          ...initialScenario.services,
          restaurant: { available: true, crowd: 'Saturée', crowdPercent },
        },
      })
    expect(
      Boolean(store.getState().view.services.restaurant.crowdWarning),
    ).toBe(warn)
  }
  expect(store.getState().view.effects.campus.rule).toBe('R13')
  expect(store.getState().view.services.restaurant.visitAllowed).toBe(false)
})
it('R08 compare les zones fictives et retire la proximité en mode réel', () => {
  const store = setup()
  expect(store.getState().view.services.informatique.proximity).toBe(
    'Même zone',
  )
  store.getState().setContext({ ...initialScenario, placeId: 'restaurant' })
  expect(store.getState().view.services.restaurant.proximity).toBe('Sur place')
  store.getState().returnReal()
  expect(store.getState().view.services.restaurant.proximity).toBeNull()
  expect(store.getState().view.fallback).toBe(true)
})
it('R09 devance R10 et compose les changements simultanés', () => {
  const store = setup()
  expect(store.getState().view.effects.priority.rule).toBe('R10')
  store
    .getState()
    .setContext({
      ...initialScenario,
      need: 'Obtenir un document',
      online: false,
      accessibility: 'Texte agrandi',
      lightPercent: 10,
      device: 'Mobile',
    })
  const state = store.getState()
  expect(state.view.featured).toBe('Administration')
  expect(state.view).toMatchObject({
    theme: 'dark',
    accessible: true,
    offline: true,
    compact: true,
  })
  expect(state.comparison!.map((e) => e.rule)).toEqual(
    expect.arrayContaining(['R01', 'R03', 'R09', 'R11', 'R12']),
  )
  store.getState().setTheme('light')
  expect(store.getState().view.accessible).toBe(true)
})
it('R03 et R04 notifient une seule fois par transition', () => {
  const store = setup()
  const apply = (online: boolean) =>
    store.getState().setContext({ ...initialScenario, online })
  apply(false)
  apply(false)
  apply(true)
  apply(true)
  expect(store.getState().notices.filter((n) => n.rule === 'R03')).toHaveLength(
    1,
  )
  expect(store.getState().notices.filter((n) => n.rule === 'R04')).toHaveLength(
    1,
  )
})
it('R14 conserve un état inconnu pendant une plage théorique ouverte', () => {
  vi.useFakeTimers()
  try {
    vi.setSystemTime(new Date(2026, 10, 30, 10))
    const state = createCampusStore().getState()
    expect(state.view.services.scolarite).toMatchObject({
      status: 'Inconnu',
      visitAllowed: false,
      proximity: null,
    })
    expect(state.facts.light).toBeNull()
    expect(state.facts.services[0].level).toBeNull()
  } finally {
    vi.useRealTimers()
  }
})
it('R15 borne les événements et ignore les minutes sans décision nouvelle', () => {
  const store = setup()
  const apply = (patch: Partial<Scenario>) =>
    store.getState().setContext({ ...initialScenario, ...patch })
  store.getState().clearJournal()
  apply({ time: '09:31' })
  expect(store.getState().journal).toEqual([])
  for (let i = 0; i < thresholds.logLimit + 4; i++)
    apply({ online: i % 2 === 0 })
  const entries = store.getState().journal
  expect(entries).toHaveLength(thresholds.logLimit)
  expect(new Set(entries.map((e) => e.id)).size).toBe(entries.length)
  expect(JSON.stringify(entries)).not.toMatch(/latitude|longitude/)
})
it.each(presets)('applique réellement le préréglage $name', ({ scenario }) => {
  const store = setup()
  store.getState().setContext(scenario)
  const state = store.getState()
  expect(state.context.mode).toBe('simulation')
  expect(state.comparison).not.toBeNull()
  expect(
    state.comparison!.every((e) => rules[e.rule] && e.reason && e.result),
  ).toBe(true)
  const facts = state.facts
  const service = state.view.services[scenario.placeId]
  switch (presets.findIndex((p) => p.scenario === scenario)) {
    case 0:
      expect([state.view.compact, service.proximity]).toEqual([
        true,
        'Sur place',
      ])
      break
    case 1:
      expect(state.view.featured).toBe('Administration')
      break
    case 2:
      expect(service.crowdWarning).toContain('90 %')
      break
    case 3:
      expect(facts.campusOpen).toBe(false)
      expect(state.view.services.scolarite.next).toContain('mardi')
      break
    case 4:
      expect(state.view.offline).toBe(true)
      break
    case 5:
      expect(state.theme).toBe('dark')
      break
    case 6:
      expect(state.view.accessible).toBe(true)
      break
  }
  expect(state.view.offline).toBe(!scenario.online)
})
it('actualise la fiche, son action et le thème sans remonter la route', () => {
  render(
    <MemoryRouter initialEntries={['/services/bibliotheque']}>
      <AppRoutes />
    </MemoryRouter>,
  )
  act(() =>
    useCampus
      .getState()
      .setContext({
        ...initialScenario,
        lightPercent: 10,
        accessibility: 'Contraste renforcé',
      }),
  )
  const button = screen.getByRole('button', {
    name: 'Choisir pour ma visite en cours',
  }) as HTMLButtonElement
  expect(button.disabled).toBe(false)
  expect(document.documentElement.dataset.theme).toBe('dark')
  expect(document.documentElement.dataset.accessible).toBe('true')
  act(() =>
    useCampus
      .getState()
      .setContext({ ...initialScenario, time: '21:00', online: false }),
  )
  expect(button.disabled).toBe(true)
  expect(
    screen.getByRole('link', { name: 'Localiser sur la carte' }),
  ).toBeTruthy()
  expect(screen.getByText(/Mode dégradé · Connexion/)).toBeTruthy()
})
it('filtre le journal et le réinitialise', () => {
  useCampus.getState().setContext({ ...initialScenario, online: false })
  render(
    <MemoryRouter initialEntries={['/journal']}>
      <AppRoutes />
    </MemoryRouter>,
  )
  fireEvent.change(screen.getByLabelText('Règle'), { target: { value: 'R03' } })
  expect(screen.getAllByRole('listitem')).toHaveLength(1)
  fireEvent.change(screen.getByLabelText('Mode'), { target: { value: 'real' } })
  expect(screen.getByText('Aucune adaptation à afficher')).toBeTruthy()
  fireEvent.click(
    screen.getByRole('button', { name: 'Réinitialiser le journal' }),
  )
  expect(useCampus.getState().journal).toHaveLength(0)
})

it('notifie la saturation, l’indisponibilité et la fermeture une seule fois par service', () => {
  const store = setup({ time: '12:30' })
  const apply = (available: boolean, time: string) =>
    store
      .getState()
      .setContext({
        ...initialScenario,
        time,
        services: {
          ...initialScenario.services,
          restaurant: { available, crowd: 'Saturée' },
        },
      })
  for (const [available, time] of [
    [true, '12:30'],
    [false, '12:30'],
    [false, '21:00'],
  ] as const) {
    apply(available, time)
    apply(available, time)
  }
  for (const rule of ['R05', 'R06', 'R07']) {
    const alerts = store
      .getState()
      .notices.filter(
        (e) => e.rule === rule && e.attribute.includes('Restaurant'),
      )
    // Une fermeture initiale peut avoir été observée avant le début de la simulation.
    expect(alerts.filter((e) => e.mode === 'simulation')).toHaveLength(1)
  }
  const alert = store.getState().notices[0]
  store.getState().markRead([alert.id])
  expect(store.getState().read).toContain(alert.id)
})
