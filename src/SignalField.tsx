import { useEffect, useRef } from 'react'

export const fieldModes = ['Orbit', 'Helix', 'Shell'] as const
const TAU = Math.PI * 2

export type FieldInteraction = {
  x: number
  y: number
  pulse: number
}

type Props = {
  active: boolean
  reduced: boolean
  mode: number
  interaction: FieldInteraction
}

function random(index: number) {
  const value = Math.sin(index * 127.1 + 91.7) * 43758.5453
  return value - Math.floor(value)
}

function makePoints(columns: number, rows: number) {
  return Array.from({ length: columns * rows }, (_, i) => {
    const u = (Math.floor(i / rows) / columns) * TAU
    const v = ((i % rows) / rows) * TAU
    const orbitRadius = 0.73 + 0.25 * Math.cos(v)
    const helixSide = i % rows < rows / 2 ? 0 : Math.PI
    const helixRim = v * 2
    const helixPhase = u * 2 + helixSide
    const helixRadius = 0.52 + 0.095 * Math.cos(helixRim)
    const latitude = Math.PI * ((i % rows) + 0.5) / rows
    const shellRadius = 0.79 + 0.06 * Math.sin(u * 5 + latitude * 8)
    return {
      shapes: [
        [orbitRadius * Math.cos(u), orbitRadius * Math.sin(u), 0.25 * Math.sin(v)],
        [helixRadius * Math.cos(helixPhase), (u / TAU - 0.5) * 1.77 + 0.10 * Math.sin(helixRim), helixRadius * Math.sin(helixPhase)],
        [shellRadius * Math.sin(latitude) * Math.cos(u), shellRadius * Math.cos(latitude), shellRadius * Math.sin(latitude) * Math.sin(u)],
      ],
      phase: random(i) * TAU,
      bright: random(i + 791) > 0.96,
    }
  })
}

export function SignalField({ active, reduced, mode, interaction }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const targetMode = useRef(mode)
  const enabled = useRef(active)
  const syncLoop = useRef<(() => void) | null>(null)
  const drawStill = useRef<(() => void) | null>(null)

  useEffect(() => {
    enabled.current = active
    syncLoop.current?.()
  }, [active])

  useEffect(() => {
    const element = canvas.current
    const ctx = element?.getContext('2d')
    if (!element || !ctx) return

    const compact = matchMedia('(pointer: coarse)').matches
    const points = makePoints(compact ? 59 : 81, compact ? 14 : 18)
    const buckets = Array.from({ length: 10 }, () => new Path2D())
    const palette = ['#24312f', '#3c5350', '#52706b', '#789c93', '#b9d1c9', '#effdf6', '#9bf3d9', '#e9fff7', '#1d2c28', '#304a44']
    const stars = Array.from({ length: compact ? 34 : 65 }, (_, i) =>
      [random(i), random(i + 992), random(i + 307)])
    let frame = 0
    let width = 0
    let height = 0
    let last = 0
    let time = 0
    let x = 0
    let y = 0
    let pulse = -10
    let lastPulse = interaction.pulse
    const weights = fieldModes.map((_, i) => Number(i === targetMode.current))

    function draw(delta: number) {
      if (!ctx || width < 1 || height < 1) return
      time += delta
      if (lastPulse !== interaction.pulse) {
        lastPulse = interaction.pulse
        pulse = time
      }
      const elapsed = time - pulse
      const impulse = reduced ? 0 : Math.max(0, 1 - elapsed * 0.78)
      const ease = 1 - Math.exp(-delta * 5)
      x += ((reduced ? 0 : interaction.x) - x) * ease
      y += ((reduced ? 0 : interaction.y) - y) * ease
      weights.forEach((value, i) => {
        const target = Number(i === targetMode.current)
        weights[i] = reduced ? target : value + (target - value) * ease
      })

      const unit = Math.min(width, height)
      const centerX = width * 0.5
      const centerY = height * 0.5
      const scale = unit * 0.359
      const slow = time * 0.27
      const tilt = 0.89 + Math.sin(slow) * 0.12 + y * 0.28
      const yaw = -0.27 + x * 0.43 + Math.sin(slow * 0.8) * 0.2
      const roll = -0.30 + Math.sin(slow * 0.6) * 0.16
      const ct = Math.cos(tilt), st = Math.sin(tilt)
      const cy = Math.cos(yaw), sy = Math.sin(yaw)
      const cr = Math.cos(roll), sr = Math.sin(roll)
      const cosSpin = Math.cos(time * 0.105), sinSpin = Math.sin(time * 0.105)
      const scan = (time * 0.17 % 1) * 2.8 - 1.4
      ctx.clearRect(0, 0, width, height)
      ctx.fillStyle = '#6e9a90'
      for (const [starX, starY, phase] of stars) {
        ctx.globalAlpha = 0.12 + 0.24 * (0.5 + 0.5 * Math.sin(time * 0.92 + phase * TAU))
        const size = phase > 0.9 ? 1.4 : 0.8
        ctx.fillRect(starX * width, starY * height, size, size)
      }
      ctx.globalAlpha = 1

      const ring = unit * 0.436
      ctx.lineWidth = 0.65
      ctx.strokeStyle = '#24302e'
      ctx.setLineDash([2, 5])
      ctx.beginPath()
      ctx.arc(centerX, centerY, ring, 0, TAU)
      ctx.stroke()
      ctx.setLineDash([])
      ctx.strokeStyle = '#3e5a54'
      ctx.beginPath()
      const sweep = reduced ? -1.05 : slow * 1.45 - 1.05
      ctx.arc(centerX, centerY, ring, sweep, sweep + 0.42)
      ctx.stroke()
      ctx.strokeStyle = '#23312d'
      ctx.beginPath()
      for (let i = 0; i < 12; i++) {
        const angle = i * TAU / 12
        ctx.moveTo(centerX + Math.cos(angle) * (ring + 4), centerY + Math.sin(angle) * (ring + 4))
        ctx.lineTo(centerX + Math.cos(angle) * (ring + 9), centerY + Math.sin(angle) * (ring + 9))
      }
      ctx.stroke()
      if (impulse > 0) {
        ctx.strokeStyle = `rgba(152, 238, 214, ${impulse * 0.42})`
        ctx.beginPath()
        ctx.ellipse(centerX, centerY, 8 + ring * elapsed * 1.16, 8 + ring * elapsed * 1.16, 0, 0, TAU)
        ctx.stroke()
      }

      for (let i = 0; i < buckets.length; i++) buckets[i] = new Path2D()
      for (const point of points) {
        const [orbit, helix, shell] = point.shapes
        const localX = orbit[0] * weights[0] + helix[0] * weights[1] + shell[0] * weights[2]
        const localY = orbit[1] * weights[0] + helix[1] * weights[1] + shell[1] * weights[2]
        const localZ = orbit[2] * weights[0] + helix[2] * weights[1] + shell[2] * weights[2]
        const spinX = localX * cosSpin - localZ * sinSpin
        const spinZ = localX * sinSpin + localZ * cosSpin
        const tiltedY = localY * ct - spinZ * st
        const tiltedZ = localY * st + spinZ * ct
        const rotatedX = spinX * cy + tiltedZ * sy
        const depth = -spinX * sy + tiltedZ * cy
        const wave = 1 + impulse * 0.17 * Math.cos(point.phase + elapsed * 15)
        const perspective = scale * wave / (1.10 - depth * 0.22)
        const px = centerX + (rotatedX * cr - tiltedY * sr) * perspective
        const py = centerY + (rotatedX * sr + tiltedY * cr) * perspective
        const scanned = Math.abs(tiltedY - scan) < 0.026 && !reduced
        const depthIndex = Math.max(0, Math.min(5, Math.floor(2.4 + depth * 3.8)))
        const bucket = scanned ? 6 : point.bright ? (depth > 0 ? 7 : 9) : depthIndex === 0 ? 8 : depthIndex
        const size = point.bright || scanned ? (0.95 + (depth + 1) * 0.62) : 0.85 + (depth + 1) * 0.46
        buckets[bucket].rect(px - size / 2, py - size / 2, size, size)
      }
      for (let i = 0; i < buckets.length; i++) {
        ctx.fillStyle = palette[i]
        ctx.fill(buckets[i])
      }
    }

    const resize = () => {
      const bounds = element.getBoundingClientRect()
      width = bounds.width
      height = bounds.height
      const dpr = Math.min(window.devicePixelRatio || 1, compact ? 1.5 : 2)
      element.width = Math.round(width * dpr)
      element.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      draw(0)
    }
    const tick = (now: number) => {
      if (now - last >= (compact ? 30 : 15)) {
        draw(last ? Math.min((now - last) / 1000, 0.06) : 0)
        last = now
      }
      frame = requestAnimationFrame(tick)
    }
    const sync = () => {
      cancelAnimationFrame(frame)
      last = 0
      if (enabled.current && !reduced && !document.hidden) frame = requestAnimationFrame(tick)
    }
    const observer = new ResizeObserver(resize)
    observer.observe(element)
    drawStill.current = () => draw(0)
    syncLoop.current = sync
    resize()
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      drawStill.current = null
      syncLoop.current = null
      document.removeEventListener('visibilitychange', sync)
    }
  }, [interaction, reduced])

  useEffect(() => {
    targetMode.current = mode
    if (reduced) drawStill.current?.()
  }, [mode, reduced])

  return <canvas ref={canvas} aria-hidden="true" />
}
