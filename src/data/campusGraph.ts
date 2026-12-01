import { services } from './campus'
export interface Vertex {
  id: string
  name: string
  type: 'building' | 'entrance' | 'intersection'
  x: number
  y: number
}
export interface Passage {
  id: string
  from: string
  to: string
  meters: number
  stepFree: boolean
  open: boolean
  oneWay: boolean
}
export interface Graph {
  vertices: Vertex[]
  edges: Passage[]
}
export const navigationConfig = { metersPerMinute: 75, proximityLimit: 300 }
const vertices: Vertex[] = [
  ...services.map((s) => ({
    id: s.id,
    name: s.name,
    type: 'building' as const,
    x: s.x,
    y: s.y,
  })),
  { id: 'west', name: 'Parvis ouest', type: 'intersection', x: 3, y: 5 },
  {
    id: 'center',
    name: 'Croisement central',
    type: 'intersection',
    x: 6,
    y: 5,
  },
  { id: 'east', name: 'Parvis est', type: 'intersection', x: 8, y: 5 },
  { id: 'gate', name: 'Entrée nord', type: 'entrance', x: 6, y: 0 },
]
function edge(
  id: string,
  from: string,
  to: string,
  meters: number,
  stepFree = true,
): Passage {
  return { id, from, to, meters, stepFree, open: true, oneWay: false }
}
export const campusGraph: Graph = {
  vertices,
  edges: [
    edge('aw', 'bibliotheque', 'west', 60),
    edge('wc', 'west', 'informatique', 20),
    edge('wx', 'west', 'center', 60),
    edge('xe', 'center', 'east', 40),
    edge('eb', 'east', 'restaurant', 40),
    edge('ed', 'east', 'scolarite', 40),
    edge('ag', 'bibliotheque', 'gate', 72),
    edge('gb', 'gate', 'restaurant', 72, false),
    edge('gx', 'gate', 'center', 100),
    edge('ab', 'bibliotheque', 'restaurant', 105, false),
  ],
}
export function vertexName(id: string) {
  return vertices.find((v) => v.id === id)?.name ?? id
}
export function passageName(e: Passage) {
  return vertexName(e.from) + ' ↔ ' + vertexName(e.to)
}
export function distancePoints(meters: number) {
  return Math.max(0, 100 * (1 - meters / navigationConfig.proximityLimit))
}
