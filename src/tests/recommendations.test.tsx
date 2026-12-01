// @vitest-environment jsdom
import { afterEach, beforeEach, it, expect, vi } from 'vitest'
import { cleanup, render, screen, act } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AppRoutes } from '../App'
import { createCampusStore, useCampus } from '../context/contextManager'
import { initialScenario } from '../simulation/contextSimulator'
import {
  recommend,
  alternativesFor,
  scoreEvidence,
} from '../engines/recommendationEngine'
import type { Scenario } from '../types/campus'

beforeEach(() => localStorage.clear())
afterEach(() => {
  cleanup()
  useCampus.setState(useCampus.getInitialState(), true)
  vi.useRealTimers()
})
function setup(patch: Partial<Scenario> = {}) {
  const store = createCampusStore()
  store.getState().setContext({ ...initialScenario, ...patch })
  return store
}
it('reproduit les scores sur cinq critères et le favori déclaré', () => {
  const store = setup(),
    p = store.getState().preferences
  store.getState().setPreferences({ ...p, favoriteId: 'bibliotheque' })
  const { best, alternatives } = store.getState().ranking
  expect(best?.score).toBeCloseTo(97)
  expect(best?.partial).toBe(false)
  expect(best?.criteria.map((c) => c.weight)).toEqual([35, 25, 20, 15, 5])
  expect(alternatives[0].score).toBeCloseTo(85 + 1 / 3)
  expect(createCampusStore().getState().ranking.best?.score).toBeCloseTo(97)
})
it('renormalise les poids connus et exclut les informations absentes', () => {
  const { ranking } = setup().getState()
  expect(ranking.best?.score).toBeCloseTo(9200 / 95)
  expect(ranking.alternatives[0].score).toBeCloseTo(((85 + 1 / 3) * 100) / 95)
  expect(ranking.best?.partial).toBe(true)
  expect(ranking.best?.criteria.at(-1)).toMatchObject({
    value: null,
    weight: 0,
  })
  expect(
    ranking.best?.criteria.reduce((sum, c) => sum + c.weight, 0),
  ).toBeCloseTo(100)
  expect(
    scoreEvidence([{ key: 'hours', value: null, data: 'Inconnu' }]).score,
  ).toBeNull()
})
it('garde les bornes des critères et pénalise une forte affluence', () => {
  const store = setup()
  for (const percent of [0, 75, 76, 100]) {
    store.getState().setContext({
      ...initialScenario,
      services: {
        ...initialScenario.services,
        bibliotheque: {
          available: true,
          crowd: 'Modérée',
          crowdPercent: percent,
        },
      },
    })
    const r = store.getState().ranking,
      library = r.items.find((i) => i.id === 'bibliotheque')!
    expect(library.criteria.find((c) => c.key === 'crowd')?.value).toBe(
      100 - percent,
    )
    expect(
      r.items.every((i) =>
        i.criteria.every(
          (c) => c.value === null || (c.value >= 0 && c.value <= 100),
        ),
      ),
    ).toBe(true)
    if (percent > 75) {
      expect(r.best?.id).toBe('informatique')
      expect(alternativesFor(library, r)[0].id).toBe('informatique')
    }
  }
})
it('modifie la priorité en fonction du besoin malgré un bâtiment proche', () => {
  const store = setup({ need: 'Obtenir un document' })
  expect(store.getState().ranking.best?.id).toBe('scolarite')
  expect(
    store.getState().ranking.items.find((s) => s.id === 'bibliotheque')
      ?.eligibility,
  ).toBe('unrelated')
  store.getState().setContext({ ...initialScenario, need: 'Se reposer' })
  expect(store.getState().ranking.immediate).toHaveLength(0)
})
it('reclasse par bâtiment sur changement de localisation', () => {
  const store = setup()
  expect(store.getState().ranking.best?.id).toBe('bibliotheque')
  store.getState().setContext({ ...initialScenario, placeId: 'informatique' })
  expect(store.getState().ranking.best?.id).toBe('informatique')
  expect(store.getState().rankingComparison?.before.best?.name).toBe(
    'Bibliothèque centrale',
  )
})
it('une fermeture horaire retire seulement le service concerné', () => {
  const store = setup({ placeId: 'informatique' })
  store
    .getState()
    .setContext({ ...initialScenario, placeId: 'informatique', time: '18:00' })
  const r = store.getState().ranking,
    item = r.items.find((s) => s.id === 'informatique')!
  expect(r.best?.id).toBe('bibliotheque')
  expect(item.eligibility).toBe('later')
  expect(item.next).toContain('08:00')
  expect(store.getState().journal.some((e) => e.rule === 'REC-RETRAIT')).toBe(
    true,
  )
  expect(store.getState().view.services.informatique.visitAllowed).toBe(false)
})
it('n’invente aucune alternative pour un repas indisponible', () => {
  const store = setup({
    need: 'Se restaurer',
    time: '12:30',
    services: {
      ...initialScenario.services,
      restaurant: { crowd: 'Faible', available: false },
    },
  })
  const r = store.getState().ranking,
    item = r.items.find((s) => s.id === 'restaurant')!
  expect(r.best).toBeNull()
  expect(item.eligibility).toBe('unavailable')
  expect(item.next).toBeNull()
  expect(alternativesFor(item, r)).toEqual([])
})
it('conserve les inconnues en mode réel dans une plage ouverte', () => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 10, 30, 10))
  const store = setup()
  store
    .getState()
    .setPreferences({ ...store.getState().preferences, need: 'Étudier' })
  store.getState().returnReal()
  const item = store.getState().ranking.items[0]
  expect(item.eligibility).toBe('unknown')
  expect(item.proximity).toBeNull()
  expect(item.crowd).toBeNull()
  expect(item.criteria.filter((c) => c.weight).map((c) => c.key)).toEqual([
    'relevance',
    'hours',
  ])
  expect(store.getState().ranking.best).toBeNull()
})
it('départage des scores identiques indépendamment de l’ordre du catalogue', () => {
  const { facts: observed, preferences } = setup({
    placeId: 'restaurant',
  }).getState()
  // Sans départ, les deux services d’études ont la même proximité inconnue.
  const facts = { ...observed, origin: null }
  expect(recommend(facts, preferences).best?.id).toBe('bibliotheque')
  const rank = recommend(
    { ...facts, services: [...facts.services].reverse() },
    preferences,
  )
  expect(rank.best?.score).toBe(rank.alternatives[0].score)
  expect(rank.best?.id).toBe('bibliotheque')
})
it('une exigence physique explicite filtre un accès inconnu ou incompatible', () => {
  const { facts, preferences } = setup({ placeId: 'informatique' }).getState()
  const p = { ...preferences, stepFreeRequired: true }
  const r = recommend(facts, p)
  expect(r.best?.id).toBe('bibliotheque')
  expect(r.items.find((i) => i.id === 'informatique')?.eligibility).toBe(
    'unknown',
  )
  const altered = {
    ...facts,
    services: facts.services.map((s) => ({ ...s, stepFree: false })),
  }
  expect(recommend(altered, p).items[0].eligibility).toBe('inaccessible')
})
it('ignore les petits changements de score dans le journal et les alertes', () => {
  const store = setup()
  store.getState().clearJournal()
  const n = store.getState().notices.length
  const patch = {
    ...initialScenario,
    services: {
      ...initialScenario.services,
      bibliotheque: {
        available: true,
        crowd: 'Faible' as const,
        crowdPercent: 21,
      },
    },
  }
  store.getState().setContext(patch)
  store.getState().setContext(patch)
  expect(store.getState().journal).toEqual([])
  expect(store.getState().notices.length).toBe(n)
  const next = { ...initialScenario, need: 'Obtenir un document' as const }
  store.getState().setContext(next)
  store.getState().setContext(next)
  expect(
    store.getState().journal.filter((e) => e.rule === 'REC-CHOIX'),
  ).toHaveLength(1)
  expect(
    store.getState().journal.filter((e) => e.rule === 'REC-BESOIN'),
  ).toHaveLength(1)
})
it('met à jour la page montée hors ligne et explique le classement', () => {
  render(
    <MemoryRouter initialEntries={['/recommandations']}>
      <AppRoutes />
    </MemoryRouter>,
  )
  act(() =>
    useCampus.getState().setContext({ ...initialScenario, online: false }),
  )
  expect(
    screen.getByText('Meilleur choix immédiat').parentElement?.textContent,
  ).toContain('Bibliothèque centrale')
  expect(screen.getAllByText(/Détail du score/)).toHaveLength(4)
  act(() =>
    useCampus
      .getState()
      .setContext({ ...initialScenario, time: '21:00', online: false }),
  )
  expect(
    screen.getByRole('heading', {
      name: 'Aucune visite immédiate recommandée',
    }),
  ).toBeTruthy()
  expect(
    screen.getByRole('link', { name: 'Consulter tout l’annuaire' }),
  ).toBeTruthy()
})
