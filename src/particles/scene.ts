import { fontFamily, intro, quality, type Form, type Quality } from './config'
import {
  brandHold, cycleLength, driftLength, ease, randomFrom, segmentAt, spatialOrder, spreadDust,
  TAU, type Point, type Segment,
} from './morph'
import { rasterizeForms, sampleForm } from './shapes'

const shades = [0.14, 0.25, 0.40, 0.57, 0.76, 0.92, 1].map((alpha) => `rgba(255,255,255,${alpha})`)

function makeDust(count: number) {
  const random = randomFrom(4181)
  return spatialOrder(spreadDust(count)).map((point) => ({
    ...point,
    size: random(),
    delay: random(),
    bend: 0.08 + random() * 0.22,
    drift: random() * 2 - 1,
  }))
}

function makeAmbient(count: number) {
  const random = randomFrom(162)
  return Array.from({ length: count }, () => ({
    x: random(),
    y: random(),
    size: 0.32 + random() * 0.41,
    tone: 0.14 + random() * 0.22,
    drift: random() * 2 - 1,
  }))
}

export function attachParticleScene(canvas: HTMLCanvasElement, initiallyActive: boolean) {
  const drawingContext = canvas.getContext('2d', { alpha: false })
  if (!drawingContext) return null
  const context = drawingContext

  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const coarsePointer = matchMedia('(pointer: coarse)')
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory
  const limitedHardware = (memory !== undefined && memory <= 2) ||
    (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 4)

  let profile: Quality | undefined
  let width = 0, height = 0
  let typeWidth = 0, tuxHeight = 0, cloudWidth = 0, cloudHeight = 0
  let dust: ReturnType<typeof makeDust> = []
  let ambient: ReturnType<typeof makeAmbient> = []
  let masks: ReturnType<typeof rasterizeForms> | undefined
  let targets: Partial<Record<Form, Point[]>> = {}
  let active = initiallyActive
  let onPage = true
  let disposed = false
  let contextLost = false
  let adaptiveLow = false
  let decreaseQuality = false
  let motionFrames = 0, slowFrames = 0
  let time = 0, lastTick = 0, nextDraw = 0
  let frame: number | null = null
  let drawnHold: Segment | null = null

  function resize() {
    const newWidth = canvas.clientWidth
    const newHeight = canvas.clientHeight
    if (!newWidth || !newHeight) return false
    const compact = coarsePointer.matches || newWidth < 720
    const nextProfile = adaptiveLow || (compact && limitedHardware) || newWidth < 350
      ? quality.low
      : compact ? quality.mobile : quality.desktop
    if (profile !== nextProfile) {
      profile = nextProfile
      dust = makeDust(profile.count)
      ambient = makeAmbient(profile.ambient)
      targets = {}
    }

    width = newWidth
    height = newHeight
    const dpr = Math.min(window.devicePixelRatio || 1, profile.dpr, Math.sqrt(profile.pixels / (width * height)))
    const bufferWidth = Math.max(1, Math.floor(width * dpr))
    const bufferHeight = Math.max(1, Math.floor(height * dpr))
    if (canvas.width !== bufferWidth) canvas.width = bufferWidth
    if (canvas.height !== bufferHeight) canvas.height = bufferHeight
    context.setTransform(bufferWidth / width, 0, 0, bufferHeight / height, 0, 0)

    typeWidth = Math.min(width * 0.79, height * 0.96, 568)
    tuxHeight = Math.min(width * 0.61, height * 0.56, 315)
    cloudWidth = Math.min(width * 0.98, height * 1.38, 1120)
    cloudHeight = Math.min(height * 0.76, cloudWidth * 0.78 + 95, 690)
    return true
  }

  function getTarget(form: Form) {
    if (masks === undefined) masks = rasterizeForms()
    if (masks) targets[form] ??= sampleForm(masks[form], dust.length, form)
    return targets[form]
  }

  function render(now: number, segment: Segment, still: boolean) {
    if (!profile || !width || !height) return
    const target = segment.phase === 'dust' ? undefined : getTarget(segment.form)
    if (segment.phase !== 'dust' && !target) {
      canvas.removeAttribute('data-rendered')
      return
    }

    const elapsed = now - segment.start
    const progress = elapsed / (segment.end - segment.start)
    // Drift stops at the exact hold boundary and wraps with the cycle.
    const driftTime = segment.driftStart + (segment.phase === 'hold' ? 0 : elapsed)
    const angle = driftTime / driftLength * TAU
    const driftX = still ? 0 : Math.sin(angle * 2)
    const driftY = still ? 0 : Math.cos(angle * 3)
    const centerX = width * 0.5
    const centerY = height * 0.48
    const isBrand = segment.form === 'brand'
    const isTux = segment.form === 'tux'
    const extent = isTux ? tuxHeight : typeWidth * (isBrand ? 1 : 0.84)
    const dotScale = intro.particleSize * profile.dotScale * Math.min(1.45, Math.max(0.82, Math.sqrt(extent / 275)))
    const paths = shades.map(() => new Path2D())

    function dot(x: number, y: number, radius: number, tone: number) {
      // Bucket brightness so hundreds of particles take only a few fill calls.
      const path = paths[Math.max(0, Math.min(shades.length - 1, Math.round(tone * 6)))]
      path.moveTo(x + radius, y)
      path.arc(x, y, radius, 0, TAU)
    }

    if (!still) {
      for (const point of ambient) {
        dot(
          point.x * width + driftX * point.drift * 4,
          point.y * height + driftY * point.drift * 3,
          point.size * intro.particleSize,
          point.tone,
        )
      }
    }

    for (let i = 0; i < dust.length; i++) {
      const particle = dust[i]
      const looseX = particle.x * cloudWidth + driftX * particle.drift * 9
      const looseY = particle.y * cloudHeight + driftY * particle.drift * 7
      const looseRadius = (0.37 + particle.size * 0.6) * intro.particleSize
      if (!target) {
        dot(centerX + looseX, centerY + looseY, looseRadius, particle.tone)
        continue
      }

      const destination = target[i]
      let blend = 1
      let arc = 0
      if (segment.phase === 'gather') {
        blend = ease((progress - particle.delay * 0.27) / 0.73)
        arc = particle.bend * 4 * blend * (1 - blend)
      } else if (segment.phase === 'dissolve') {
        blend = 1 - ease((progress - (1 - particle.delay) * 0.22) / 0.78)
        arc = -particle.bend * 4 * blend * (1 - blend)
      }

      const x = destination.x * extent + driftX * particle.drift * 0.5
      const y = destination.y * extent + driftY * particle.drift * 0.5
      const dx = x - looseX
      const dy = y - looseY
      const radius = (0.74 + particle.size * 0.5 + (isBrand ? 0.2 : isTux ? 0.42 : 0)) * dotScale
      const tone = destination.tone * (0.8 + particle.size * 0.19) + (isBrand ? 0.07 : 0)
      dot(
        centerX + looseX + dx * blend - dy * arc,
        centerY + looseY + dy * blend + dx * arc,
        looseRadius + (radius - looseRadius) * blend,
        particle.tone + (tone - particle.tone) * blend,
      )
    }

    context.clearRect(0, 0, width, height)
    for (let i = 0; i < paths.length; i++) {
      context.fillStyle = shades[i]
      context.fill(paths[i])
    }
    drawnHold = segment.phase === 'hold' ? segment : null
    if (!canvas.hasAttribute('data-rendered')) canvas.setAttribute('data-rendered', '')
  }

  function visible() {
    return !disposed && onPage && active && !contextLost && !document.hidden
  }

  function tick(now: number) {
    frame = null
    if (!visible() || motion.matches || !profile) return
    const delta = lastTick ? now - lastTick : 0
    lastTick = now
    time = (time + Math.min(delta, 80) * intro.speed) % cycleLength
    const segment = segmentAt(time)
    const { phase } = segment
    const moving = phase === 'gather' || phase === 'dissolve'

    if (decreaseQuality && phase === 'dust') {
      adaptiveLow = true
      decreaseQuality = false
      resize()
      nextDraw = 0
    }

    const interval = 1000 / (moving ? profile.fps : Math.min(profile.fps, 30))
    // A settled form needs one paint. The clock keeps running for the next transition.
    if (segment !== drawnHold && now >= nextDraw - 1) {
      const started = performance.now()
      render(time, segment, false)
      if (masks === null) return
      // Lower the tier only after sustained pressure, then apply it while the form is dispersed.
      if (moving && profile !== quality.low && !decreaseQuality && delta > 0) {
        motionFrames++
        if (delta > 24 || performance.now() - started > 9) slowFrames++
        if (motionFrames >= 36) {
          decreaseQuality = slowFrames / motionFrames > 0.4
          slowFrames = motionFrames = 0
        }
      }
      nextDraw = Math.max(now + interval - 1, nextDraw + interval)
    }
    frame = requestAnimationFrame(tick)
  }

  function stop() {
    if (frame !== null) cancelAnimationFrame(frame)
    frame = null
    lastTick = nextDraw = slowFrames = motionFrames = 0
  }

  function refresh() {
    if (!visible() || !resize()) return
    if (motion.matches) render(brandHold.start, brandHold, true)
    else render(time, segmentAt(time), false)
    if (frame === null && !motion.matches && masks !== null) frame = requestAnimationFrame(tick)
  }

  function sync() {
    stop()
    refresh()
  }

  function pageHide() {
    onPage = false
    stop()
  }

  function pageShow(event: PageTransitionEvent) {
    onPage = true
    if (event.persisted) sync()
  }

  function loseContext() {
    contextLost = true
    canvas.removeAttribute('data-rendered')
    stop()
  }

  function restoreContext() {
    contextLost = false
    sync()
  }

  const observer = new ResizeObserver(refresh)
  observer.observe(canvas)
  document.addEventListener('visibilitychange', sync)
  window.addEventListener('pagehide', pageHide)
  window.addEventListener('pageshow', pageShow)
  canvas.addEventListener('contextlost', loseContext)
  canvas.addEventListener('contextrestored', restoreContext)
  motion.addEventListener('change', sync)
  coarsePointer.addEventListener('change', refresh)
  sync()

  // The first dust frame is ready before the font is requested. Reuse the masks across resizes.
  void document.fonts.load(`780 110px ${fontFamily}`, intro.hello + intro.brand).then(() => {
    if (!visible()) return
    if (!masks || motion.matches) {
      masks = rasterizeForms()
      targets = {}
      if (motion.matches || frame === null) refresh()
    }
  }).catch(() => {})

  return {
    setActive(value: boolean) {
      if (value === active) return
      active = value
      sync()
    },
    dispose() {
      disposed = true
      stop()
      observer.disconnect()
      document.removeEventListener('visibilitychange', sync)
      window.removeEventListener('pagehide', pageHide)
      window.removeEventListener('pageshow', pageShow)
      canvas.removeEventListener('contextlost', loseContext)
      canvas.removeEventListener('contextrestored', restoreContext)
      motion.removeEventListener('change', sync)
      coarsePointer.removeEventListener('change', refresh)
      canvas.removeAttribute('data-rendered')
    },
  }
}
