import { intro, type Form } from './config'

export const forms = ['hello', 'tux', 'brand'] as const
const phases = ['dust', 'gather', 'hold', 'dissolve'] as const

export type Segment = { form: Form; phase: (typeof phases)[number]; start: number; end: number; driftStart: number }
export type Point = { x: number; y: number; tone: number }

const timeline: Segment[] = []
let end = 0
let driftEnd = 0

for (const form of forms) {
  for (const phase of phases) {
    const start = end
    const duration = intro.timing[form][phase]
    end += duration
    timeline.push({ form, phase, start, end, driftStart: driftEnd })
    if (phase !== 'hold') driftEnd += duration
  }
}

export const cycleLength = end
export const driftLength = driftEnd
export const brandHold = timeline.find((segment) => segment.form === 'brand' && segment.phase === 'hold')!

export function segmentAt(time: number) {
  for (const segment of timeline) {
    if (time < segment.end) return segment
  }
  return timeline[0]
}

export const TAU = Math.PI * 2

export function randomFrom(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export function ease(value: number) {
  const t = Math.max(0, Math.min(1, value))
  // Both velocity and acceleration reach zero at each end of the morph.
  return t * t * t * (t * (t * 6 - 15) + 10)
}

export function spreadDust(count: number) {
  const random = randomFrom(6141)
  return Array.from({ length: count }, (_, index): Point => {
    const angle = index * 2.39996323 + random() * 0.3
    const radius = 0.49 * random() ** 0.63
    return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius, tone: 0.2 + random() ** 2.4 * 0.52 }
  })
}

export function spatialOrder(points: readonly Point[]): Point[] {
  // Matching recursive medians preserves neighborhoods between the cloud and each form.
  function visit(group: Point[], axis: 'x' | 'y', result: Point[]) {
    if (group.length <= 1) {
      if (group.length) result.push(group[0])
      return
    }
    group.sort((a, b) => a[axis] - b[axis])
    const middle = Math.floor(group.length / 2)
    const next = axis === 'x' ? 'y' : 'x'
    visit(group.slice(0, middle), next, result)
    visit(group.slice(middle), next, result)
  }

  const result: Point[] = []
  visit([...points], 'x', result)
  return result
}
