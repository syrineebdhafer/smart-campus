// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it } from 'vitest'
import {
  render,
  screen,
  within,
  fireEvent,
  cleanup,
  act,
} from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AppRoutes } from '../App'
import { campusGraph, type Graph } from '../data/campusGraph'
import { shortestRoute, validateGraph } from '../engines/navigationEngine'
import { createCampusStore, useCampus } from '../context/contextManager'
import { initialScenario, presets } from '../simulation/contextSimulator'
const unrestricted = { stepFree: false, closed: [] }
const sample = {
  ...initialScenario,
  routeDestination: 'restaurant',
  time: '12:30',
}
beforeEach(() => localStorage.clear())
afterEach(() => {
  cleanup()
  useCampus.setState(useCampus.getInitialState(), true)
})
it('valide les références du graphe Horizon', () => {
  expect(validateGraph(campusGraph)).toBeNull()
  expect([campusGraph.vertices.length, campusGraph.edges.length]).toEqual([
    8, 10,
  ])
})
it.each([[-1], [0], [NaN], [Infinity]])(
  'refuse un poids invalide %s',
  (meters) => {
    const bad = { ...campusGraph, edges: [{ ...campusGraph.edges[0], meters }] }
    expect(shortestRoute(bad, 'west', 'center', unrestricted).status).toBe(
      'invalid',
    )
  },
)
it('refuse une référence inconnue ou dupliquée', () => {
  expect(
    shortestRoute(campusGraph, 'inconnu', 'west', unrestricted).status,
  ).toBe('invalid')
  expect(
    shortestRoute(campusGraph, 'west', 'inconnu', unrestricted).status,
  ).toBe('invalid')
  expect(
    validateGraph({
      ...campusGraph,
      edges: [{ ...campusGraph.edges[0], to: 'absent' }],
    }),
  ).toBeTruthy()
  expect(
    validateGraph({
      ...campusGraph,
      vertices: [...campusGraph.vertices, campusGraph.vertices[0]],
    }),
  ).toBeTruthy()
})
it.each([
  [false, [], 105, ['bibliotheque', 'restaurant'], ['ab']],
  [false, ['ab'], 144, ['bibliotheque', 'gate', 'restaurant'], ['ag', 'gb']],
  [
    true,
    [],
    200,
    ['bibliotheque', 'west', 'center', 'east', 'restaurant'],
    ['aw', 'wx', 'xe', 'eb'],
  ],
] as const)(
  'calcule le minimum, les étapes et la durée (%s / %j)',
  (stepFree, closed, meters, path, edges) => {
    const route = shortestRoute(campusGraph, 'bibliotheque', 'restaurant', {
      stepFree,
      closed: [...closed],
    })
    expect(route.path).toEqual(path)
    expect(route.edges.map((e) => e.id)).toEqual(edges)
    expect(route.meters).toBe(meters)
    expect(route.minutes).toBeCloseTo(meters / 75)
    expect(route.steps.length).toBe(edges.length)
  },
)
it('reconnaît une arrivée sur place et un départ inconnu', () => {
  expect(
    shortestRoute(campusGraph, 'west', 'west', unrestricted),
  ).toMatchObject({ path: ['west'], meters: 0, minutes: 0, edges: [] })
  expect(shortestRoute(campusGraph, null, 'west', unrestricted)).toMatchObject({
    status: 'unknown',
    meters: null,
  })
})
it('respecte la direction et les fermetures permanentes', () => {
  const graph: Graph = {
    ...campusGraph,
    edges: [{ ...campusGraph.edges[0], oneWay: true }],
  }
  expect(
    shortestRoute(graph, 'west', 'bibliotheque', unrestricted).status,
  ).toBe('unreachable')
  expect(
    shortestRoute(graph, 'bibliotheque', 'west', unrestricted).meters,
  ).toBe(60)
  expect(
    shortestRoute(
      { ...graph, edges: [{ ...graph.edges[0], open: false }] },
      'bibliotheque',
      'west',
      unrestricted,
    ).status,
  ).toBe('unreachable')
})
it('ne revient jamais aux escaliers faute de chemin accessible', () => {
  const route = shortestRoute(campusGraph, 'bibliotheque', 'restaurant', {
    stepFree: true,
    closed: ['eb'],
  })
  expect(route).toMatchObject({ status: 'unreachable', meters: null, path: [] })
  expect(route.reason).toMatch(/sans marches/)
})
it('préserve une destination choisie et journalise uniquement les détours effectifs', () => {
  const store = createCampusStore()
  for (const preset of presets.slice(-3))
    store.getState().setContext(preset.scenario)
  expect(store.getState().routeComparison?.before?.meters).toBe(144)
  expect(store.getState().routeComparison?.after?.meters).toBe(200)
  store.getState().setContext(presets.at(-1)!.scenario)
  expect(
    store.getState().journal.filter((e) => e.rule === 'NAV-ACCESSIBILITE'),
  ).toHaveLength(1)
  expect(
    store.getState().journal.filter((e) => e.rule === 'NAV-FERMETURE'),
  ).toHaveLength(1)
  store.getState().setContext({ ...sample, placeId: 'scolarite' })
  expect(store.getState().journal.some((e) => e.rule === 'NAV-DEPART')).toBe(
    true,
  )
  store.getState().setDestination('informatique')
  store.getState().setContext(sample)
  expect(store.getState().destination).toBe('informatique')
})
it('retire une destination isolée et ignore les minutes sans changement', () => {
  const store = createCampusStore()
  store
    .getState()
    .setContext({
      ...sample,
      routeDestination: 'informatique',
      closedPassages: ['wc'],
    })
  expect(store.getState().route?.status).toBe('unreachable')
  expect(
    store.getState().ranking.items.find((s) => s.id === 'informatique')
      ?.eligibility,
  ).toBe('inaccessible')
  expect(
    store.getState().journal.filter((e) => e.rule === 'NAV-IMPOSSIBLE'),
  ).toHaveLength(1)
  store.getState().clearJournal()
  store
    .getState()
    .setContext({ ...sample, closedPassages: ['wc'], time: '12:31' })
  expect(store.getState().journal).toHaveLength(0)
})
it('relie une recommandation au plan hors ligne et permet de changer le départ et effacer', () => {
  useCampus.getState().setContext({ ...initialScenario, online: false })
  render(
    <MemoryRouter initialEntries={['/recommandations']}>
      <AppRoutes />
    </MemoryRouter>,
  )
  const best = screen.getByText('Meilleur choix immédiat').closest('article')!
  fireEvent.click(within(best).getByRole('link', { name: 'Voir l’itinéraire' }))
  expect(
    screen.getByRole('heading', { name: 'Itinéraire calculé' }),
  ).toBeTruthy()
  expect(useCampus.getState().route?.meters).toBe(0)
  fireEvent.change(screen.getByLabelText('Point de départ'), {
    target: { value: 'gate' },
  })
  expect(useCampus.getState().route?.meters).toBe(72)
  expect(
    useCampus
      .getState()
      .ranking.items[0].criteria.find((c) => c.key === 'proximity')?.value,
  ).toBe(76)
  fireEvent.click(screen.getByRole('button', { name: 'Effacer l’itinéraire' }))
  expect(useCampus.getState().route).toBeNull()
  act(() => useCampus.getState().returnReal())
  expect(useCampus.getState().network.origin).toBeNull()
})
