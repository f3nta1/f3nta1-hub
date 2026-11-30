import { fontFamily, intro, type Form } from './config'
import { forms, randomFrom, spatialOrder, type Point } from './morph'
import { paintTux } from './tux'

const width = 420
const height = 300

type Mask = {
  alpha: Uint8Array
  left: number
  top: number
  right: number
  bottom: number
  area: number
}

function paintText(context: CanvasRenderingContext2D, text: string, weight: number) {
  context.font = `${weight} 110px ${fontFamily}`
  context.textBaseline = 'middle'
  const glyphs = Array.from(text)
  const tracking = -5
  const advances = glyphs.map((glyph) => context.measureText(glyph).width + tracking)
  const lineWidth = advances.reduce((sum, advance) => sum + advance, -tracking)
  const scale = Math.min(1, (width - 24) / lineWidth)
  context.translate((width - lineWidth * scale) / 2, height / 2)
  context.scale(scale, scale)
  let x = 0
  glyphs.forEach((glyph, index) => {
    context.fillText(glyph, x, 0)
    x += advances[index]
  })
}

function density(tone: number) {
  return tone > 0.12 ? 0.18 + tone * 0.82 : 0
}

function readMask(context: CanvasRenderingContext2D, paint: () => void): Mask {
  context.clearRect(0, 0, width, height)
  context.save()
  context.fillStyle = '#fff'
  context.strokeStyle = '#fff'
  paint()
  context.restore()

  const rgba = context.getImageData(0, 0, width, height).data
  const alpha = new Uint8Array(width * height)
  let left = width, top = height, right = 0, bottom = 0, area = 0
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = y * width + x
      alpha[index] = rgba[index * 4 + 3]
      const weight = density(alpha[index] / 255)
      if (!weight) continue
      left = Math.min(left, x)
      top = Math.min(top, y)
      right = Math.max(right, x)
      bottom = Math.max(bottom, y)
      area += weight
    }
  }
  return { alpha, left, top, right, bottom, area }
}

export function rasterizeForms(): Record<Form, Mask> | null {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) return null

  const masks = {
    hello: readMask(context, () => paintText(context, intro.hello, 710)),
    tux: readMask(context, () => paintTux(context)),
    brand: readMask(context, () => paintText(context, intro.brand, 780)),
  }
  // The pixel buffers are independent of the canvas backing store.
  canvas.width = canvas.height = 1
  return forms.every((form) => masks[form].area > 0) ? masks : null
}

export function sampleForm(mask: Mask, count: number, form: Form) {
  const { alpha, left, top, right, bottom, area } = mask
  const centerX = (left + right) / 2
  const centerY = (top + bottom) / 2
  const extent = form === 'tux'
    ? bottom - top + 1
    : Math.max(right - left + 1, (bottom - top + 1) * 1.6)
  const random = randomFrom(2783)
  const points: (Point & { rank: number })[] = []
  const toPoint = (x: number, y: number, tone: number) => ({
    x: (x - centerX) / extent,
    y: (y - centerY) / extent,
    tone,
    rank: random(),
  })
  let step = Math.sqrt(area / (count * 1.055 * 0.866))

  // A staggered grid with light jitter gives even spacing and keeps small features legible.
  for (; step >= 0.25; step *= 0.94) {
    points.length = 0
    let row = 0
    for (let y = top + step * 0.35; y <= bottom + 0.5; y += step * 0.866, row++) {
      for (let x = left + step * (row % 2 ? 0.65 : 0.15); x <= right + 0.5; x += step) {
        const px = x + (random() - 0.5) * step * 0.36
        const py = y + (random() - 0.5) * step * 0.36
        const ix = Math.round(px), iy = Math.round(py)
        if (ix < left || ix > right || iy < top || iy > bottom) continue
        const tone = alpha[iy * width + ix] / 255
        if (random() < density(tone)) {
          points.push(toPoint(px, py, tone))
        }
      }
    }
    if (points.length >= count) break
  }

  // Very thin custom glyphs sometimes leave fewer candidates than there are particles.
  if (points.length < count) {
    const occupied: number[] = []
    for (let i = 0; i < alpha.length; i++) {
      if (density(alpha[i] / 255)) occupied.push(i)
    }
    while (points.length < count) {
      const i = occupied[Math.floor(random() * occupied.length)]
      points.push(toPoint(i % width + random() - 0.5, Math.floor(i / width) + random() - 0.5, alpha[i] / 255))
    }
  }
  points.sort((a, b) => a.rank - b.rank)
  return spatialOrder(points.slice(0, count))
}
