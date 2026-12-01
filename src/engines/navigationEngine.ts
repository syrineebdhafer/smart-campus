import {
  campusGraph,
  navigationConfig,
  type Graph,
  type Passage,
} from '../data/campusGraph'
export interface Constraints {
  stepFree: boolean
  closed: string[]
}
export interface Route {
  status: 'ok' | 'unreachable' | 'invalid' | 'unknown'
  start: string | null
  destination: string
  path: string[]
  edges: Passage[]
  meters: number | null
  minutes: number | null
  steps: string[]
  constraints: Constraints
  reason: string
}
export function validateGraph(graph: Graph) {
  const ids = new Set<string>(),
    edges = new Set<string>()
  for (const v of graph.vertices) {
    if (
      !v.id ||
      ids.has(v.id) ||
      !v.name ||
      !['building', 'entrance', 'intersection'].includes(v.type) ||
      !Number.isFinite(v.x) ||
      !Number.isFinite(v.y)
    )
      return 'Sommet invalide ou dupliqué.'
    ids.add(v.id)
  }
  for (const e of graph.edges) {
    if (
      !e.id ||
      edges.has(e.id) ||
      !ids.has(e.from) ||
      !ids.has(e.to) ||
      !Number.isFinite(e.meters) ||
      e.meters <= 0 ||
      [e.open, e.stepFree, e.oneWay].some((flag) => typeof flag !== 'boolean')
    )
      return 'Passage invalide : vérifier les références, le sens et la longueur positive.'
    edges.add(e.id)
  }
  return null
}
export function shortestRoute(
  graph: Graph,
  start: string | null,
  destination: string,
  constraints: Constraints,
  speed = navigationConfig.metersPerMinute,
): Route {
  const base: Route = {
    status: 'invalid',
    start,
    destination,
    constraints,
    path: [],
    edges: [],
    steps: [],
    meters: null,
    minutes: null,
    reason: '',
  }
  const error = validateGraph(graph)
  if (error) return { ...base, reason: error }
  const nodes = new Map(graph.vertices.map((v) => [v.id, v]))
  const closed = new Set(constraints.closed),
    edgeIds = new Set(graph.edges.map((e) => e.id))
  if (
    !nodes.has(destination) ||
    (start !== null && !nodes.has(start)) ||
    !Number.isFinite(speed) ||
    speed <= 0 ||
    [...closed].some((id) => !edgeIds.has(id))
  )
    return { ...base, reason: 'Point, passage ou vitesse de marche invalide.' }
  if (start === null)
    return {
      ...base,
      status: 'unknown',
      reason: 'Sélectionnez un départ sur le plan du campus.',
    }
  const adjacency = new Map(
    graph.vertices.map((v) => [v.id, [] as { to: string; edge: Passage }[]]),
  )
  for (const edge of graph.edges) {
    if (
      !edge.open ||
      closed.has(edge.id) ||
      (constraints.stepFree && !edge.stepFree)
    )
      continue
    adjacency.get(edge.from)!.push({ to: edge.to, edge })
    if (!edge.oneWay) adjacency.get(edge.to)!.push({ to: edge.from, edge })
  }
  const distances = new Map(graph.vertices.map((v) => [v.id, Infinity]))
  const previous = new Map<string, { from: string; edge: Passage }>()
  const unvisited = new Set(nodes.keys())
  distances.set(start, 0)
  while (unvisited.size) {
    let current: string | undefined,
      minimum = Infinity
    for (const id of unvisited) {
      const d = distances.get(id)!
      if (d < minimum) {
        minimum = d
        current = id
      }
    }
    if (current === undefined || current === destination) break
    unvisited.delete(current)
    for (const { to, edge } of adjacency.get(current)!) {
      const candidate = minimum + edge.meters
      if (unvisited.has(to) && candidate < distances.get(to)!) {
        distances.set(to, candidate)
        previous.set(to, { from: current, edge })
      }
    }
  }
  const meters = distances.get(destination)!
  if (!Number.isFinite(meters))
    return {
      ...base,
      status: 'unreachable',
      reason: constraints.stepFree
        ? 'Aucun itinéraire sans marches avec les passages ouverts.'
        : 'Aucun itinéraire par les passages ouverts.',
    }
  const path = [destination],
    edges: Passage[] = []
  let cursor = destination
  while (cursor !== start) {
    const step = previous.get(cursor)!
    edges.push(step.edge)
    path.push(step.from)
    cursor = step.from
  }
  path.reverse()
  edges.reverse()
  return {
    ...base,
    status: 'ok',
    path,
    edges,
    meters,
    minutes: meters / speed,
    steps: edges.map(
      (e, i) =>
        nodes.get(path[i])!.name +
        ' → ' +
        nodes.get(path[i + 1])!.name +
        ' · ' +
        e.meters +
        ' m' +
        (e.stepFree ? '' : ' · escaliers'),
    ),
    reason:
      meters === 0
        ? 'Vous êtes déjà à destination.'
        : 'Chemin ouvert de longueur minimale' +
          (constraints.stepFree ? ', entièrement sans marches.' : '.'),
  }
}
export interface Network {
  origin: string | null
  constraints: Constraints
  routes: Record<string, Route>
}
export function campusNetwork(
  origin: string | null,
  constraints: Constraints,
  prior?: Network,
): Network {
  if (
    prior &&
    origin === prior.origin &&
    prior.constraints.stepFree === constraints.stepFree &&
    prior.constraints.closed.join() === constraints.closed.join()
  )
    return prior
  return {
    origin,
    constraints,
    routes: Object.fromEntries(
      campusGraph.vertices
        .filter((v) => v.type === 'building')
        .map((v) => [
          v.id,
          shortestRoute(campusGraph, origin, v.id, constraints),
        ]),
    ),
  }
}
