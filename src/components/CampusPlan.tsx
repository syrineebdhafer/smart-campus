import { campusGraph } from '../data/campusGraph'
import type { Network, Route } from '../engines/navigationEngine'
import { services } from '../data/campus'
type Point = [number, number, number?]
function project([x, y, z = 0]: Point) {
  return [220 + (x - y) * 17, 40 + (x + y) * 8 - z]
}
function face(points: Point[]) {
  return points.map((p) => project(p).join(',')).join(' ')
}
function Block({
  x,
  y,
  w,
  d,
  h,
  base = 0,
  colors,
}: {
  x: number
  y: number
  w: number
  d: number
  h: number
  base?: number
  colors: string[]
}) {
  const top = base + h
  return (
    <g strokeLinejoin="round">
      <polygon
        fill={colors[1]}
        points={face([
          [x, y + d, base],
          [x + w, y + d, base],
          [x + w, y + d, top],
          [x, y + d, top],
        ])}
      />
      <polygon
        fill={colors[2]}
        points={face([
          [x + w, y, base],
          [x + w, y + d, base],
          [x + w, y + d, top],
          [x + w, y, top],
        ])}
      />
      <polygon
        fill={colors[0]}
        points={face([
          [x, y, top],
          [x + w, y, top],
          [x + w, y + d, top],
          [x, y + d, top],
        ])}
      />
    </g>
  )
}
function Building({ x, y, index }: { x: number; y: number; index: number }) {
  const w = index === 0 ? 3.4 : 2.6,
    d = 1.65,
    h = index === 0 ? 26 : 18
  return (
    <g>
      <Block
        x={x - 0.15}
        y={y - 0.15}
        w={w + 0.3}
        d={d + 0.3}
        h={3}
        colors={['#dedbc8', '#bdc3ac', '#9bb5a4']}
      />
      <Block
        x={x}
        y={y}
        w={w}
        d={d}
        h={h}
        base={3}
        colors={['#fff3d5', '#f5dfbc', '#c5baa4']}
      />
      {Array.from({ length: Math.floor(w * 3) }, (_, i) => {
        const a = x + 0.12 + i * 0.32
        return (
          <g key={i}>
            {[6, 14].map((z) => (
              <polygon
                key={z}
                fill="#54798a"
                points={face([
                  [a, y + d, z],
                  [a + 0.19, y + d, z],
                  [a + 0.19, y + d, z + 5],
                  [a, y + d, z + 5],
                ])}
              />
            ))}
          </g>
        )
      })}
      {[0, 1, 2, 3].map((i) => (
        <polygon
          key={i}
          fill="#4a687c"
          points={face([
            [x + w, y + 0.14 + i * 0.38, 7],
            [x + w, y + 0.34 + i * 0.38, 7],
            [x + w, y + 0.34 + i * 0.38, 17],
            [x + w, y + 0.14 + i * 0.38, 17],
          ])}
        />
      ))}
      <Block
        x={x - 0.1}
        y={y - 0.1}
        w={w + 0.2}
        d={d + 0.2}
        h={2.5}
        base={h + 3}
        colors={['#f9efdd', '#decfb4', '#b7aaa1']}
      />
      <Block
        x={x + 0.24}
        y={y + 0.23}
        w={w - 0.48}
        d={d - 0.46}
        h={2}
        base={h + 5.5}
        colors={['#94aaae', '#7a9096', '#687f88']}
      />
    </g>
  )
}
function Tree({ x, y }: { x: number; y: number }) {
  const [a, b] = project([x, y])
  return (
    <g transform={`translate(${a} ${b})`}>
      <ellipse cx="3" cy="1" rx="8" ry="3" fill="#95bda4" />
      <path d="M0 1v-16" stroke="#817b64" strokeWidth="2.5" />
      <path
        d="M0 -29Q7 -25 7 -16Q10 -8 0 -7Q-10 -8 -7 -18Q-5 -26 0 -29"
        fill="#62a584"
      />
      <path d="M0 -29Q-7 -25 -7 -16Q-9 -9 0 -7Z" fill="#86be93" />
    </g>
  )
}
function NetworkLayer({
  network,
  route,
}: {
  network: Network
  route: Route | null
}) {
  const coords = (id: string) => {
    const v = campusGraph.vertices.find((n) => n.id === id)!
    return project([v.x, v.y])
  }
  const active = new Set(route?.edges.map((e) => e.id))
  return (
    <g>
      {campusGraph.edges.map((e) => {
        const [x1, y1] = coords(e.from),
          [x2, y2] = coords(e.to)
        const closed = !e.open || network.constraints.closed.includes(e.id)
        return (
          <g key={e.id}>
            <title>
              {e.id} ·{' '}
              {closed ? 'Fermé' : e.stepFree ? 'Sans marches' : 'Escaliers'} ·{' '}
              {e.meters} m
            </title>
            <line
              {...{ x1, y1, x2, y2 }}
              stroke="#fff"
              strokeWidth={active.has(e.id) ? 7 : 4}
            />
            <line
              {...{ x1, y1, x2, y2 }}
              stroke={closed ? '#b42328' : e.stepFree ? '#486155' : '#995915'}
              strokeWidth={3}
              strokeDasharray={closed ? '4 3' : e.stepFree ? undefined : '1 3'}
            />
            {active.has(e.id) && (
              <line
                {...{ x1, y1, x2, y2 }}
                stroke="#2459dd"
                strokeWidth={4}
                strokeDasharray={e.stepFree ? undefined : '6 2'}
              />
            )}
          </g>
        )
      })}
      {campusGraph.vertices.map((v) => {
        const [x, y] = coords(v.id),
          start = v.id === network.origin,
          end = v.id === route?.destination
        return (
          <g key={v.id}>
            <title>{v.name}</title>
            <circle
              cx={x}
              cy={y}
              r={start || end ? 6 : 2.5}
              fill={start ? '#087452' : end ? '#6d28d9' : 'white'}
              stroke="#20384b"
            />
            {start && end && <circle cx={x} cy={y} r={3} fill="#6d28d9" />}
            {(start || end) && (
              <text
                x={x + 7}
                y={y - 5}
                fontSize={8}
                fontWeight="bold"
                stroke="white"
                strokeWidth={2.5}
                paintOrder="stroke"
                fill="#15243a"
              >
                {start && end ? 'D/A' : start ? 'D' : 'A'}
              </text>
            )}
          </g>
        )
      })}
    </g>
  )
}
export function CampusPlan({
  selected,
  network,
  route = null,
  zoom = 1,
}: {
  selected?: string
  network?: Network
  route?: Route | null
  zoom?: number
}) {
  const trees = [
    [1, 1],
    [2, 1],
    [6, 1],
    [8, 1],
    [10, 1],
    [1, 3],
    [1, 4],
    [1, 7],
    [2, 9],
    [4, 9],
    [6, 9],
    [7, 6],
    [10, 5],
    [10.8, 8.5],
    [9, 9.5],
  ]
  const objects = [
    ...services.map((s, i) => ({
      depth: s.x + s.y + 2,
      el: <Building x={s.x - 1.3} y={s.y - 0.7} index={i} key={s.id} />,
    })),
    ...trees.map(([x, y]) => ({
      depth: x + y,
      el: <Tree x={x} y={y} key={x + ',' + y} />,
    })),
  ]
  const active = services.find((s) => s.id === selected)
  const pin = project(active ? [active.x, active.y, 32] : [3, 2, 38])
  return (
    <svg
      viewBox={`${232 - 190 / zoom} ${133 - 99 / zoom} ${380 / zoom} ${198 / zoom}`}
      role="img"
      aria-label="Maquette isométrique du campus fictif"
      className="campus-plan"
    >
      <Block
        x={0}
        y={0}
        w={11.6}
        d={10}
        h={5}
        base={-5}
        colors={['#b9d9ae', '#8bb397', '#78a89b']}
      />
      <polygon
        points={face([
          [0, 4.5],
          [11.6, 4.5],
          [11.6, 5.5],
          [0, 5.5],
        ])}
        fill="#e9dfc9"
      />
      <polygon
        points={face([
          [5.6, 0],
          [6.6, 0],
          [6.6, 10],
          [5.6, 10],
        ])}
        fill="#ece3ca"
      />
      {objects.sort((a, b) => a.depth - b.depth).map((o) => o.el)}
      {network && <NetworkLayer network={network} route={route} />}
      {active && (
        <g transform={`translate(${pin[0]} ${pin[1]})`}>
          <path
            d="M0 0C-3 -4 -10 -11 -10 -17a10 10 0 0 1 20 0C10 -11 3 -4 0 0"
            fill="#2863e9"
            stroke="white"
            strokeWidth="2"
          />
          <circle cy="-17" r="3" fill="white" />
        </g>
      )}
    </svg>
  )
}
