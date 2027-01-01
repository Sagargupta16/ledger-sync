const round = (value: number) => Math.round(value * 10) / 10

/**
 * A smooth line through evenly spaced values, scaled to fill a box with `pad` above
 * and below. Each segment bends toward its neighbours, so a steady rise stays steady.
 */
export function curvePath(values: readonly number[], width: number, height: number, pad = 4, floor?: number): string {
  const min = floor ?? Math.min(...values)
  const span = Math.max(...values) - min || 1
  const step = width / Math.max(values.length - 1, 1)
  const points = values.map((value, i) => ({
    x: i * step,
    y: height - pad - ((value - min) / span) * (height - pad * 2),
  }))
  return points.reduce((path, point, i) => {
    if (i === 0) return `M${round(point.x)} ${round(point.y)}`
    const from = points[i - 1]
    const before = points[i - 2] ?? from
    const after = points[i + 1] ?? point
    const first = `${round(from.x + (point.x - before.x) / 6)} ${round(from.y + (point.y - before.y) / 6)}`
    const second = `${round(point.x - (after.x - from.x) / 6)} ${round(point.y - (after.y - from.y) / 6)}`
    return `${path}C${first} ${second} ${round(point.x)} ${round(point.y)}`
  }, '')
}
