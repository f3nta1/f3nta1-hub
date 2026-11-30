import { useEffect, useRef } from 'react'
import { makeTube } from './geometry'

export type FieldInteraction = {
  x: number
  y: number
  yaw: number
  tilt: number
  pulse: number
}

type Props = {
  active: boolean
  reduced: boolean
  interaction: FieldInteraction
}

const palette = [
  '#292d34', '#394453', '#4b5a69', '#697a89', '#899ba9', '#aebbc6',
  '#c6d0d9', '#dce5eb', '#f1f4f7', '#abcdf5', '#e6f4ff',
]

export function SignalField({ active, reduced, interaction }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const enabled = useRef(active)
  const syncLoop = useRef<(() => void) | null>(null)

  useEffect(() => {
    enabled.current = active
    syncLoop.current?.()
  }, [active])

  useEffect(() => {
    const element = canvas.current
    const ctx = element?.getContext('2d')
    if (!element || !ctx) return

    const compact = matchMedia('(pointer: coarse)').matches
    const rings = compact ? 78 : 132
    const sides = compact ? 21 : 28
    const tube = makeTube(rings, sides)
    const points = rings * sides
    const screenX = new Float32Array(points)
    const screenY = new Float32Array(points)
    const screenZ = new Float32Array(points)
    const brightness = new Float32Array(points)
    const gridSize = 100
    const depthGrid = new Float32Array(gridSize ** 2)
    const paths = palette.map(() => new Path2D())
    let frame = 0
    let width = 0
    let height = 0
    let last = 0
    let time = 0
    let yaw = 0
    let tilt = 0
    let pulse = -10
    let lastPulse = interaction.pulse

    function draw(delta: number) {
      if (!ctx || width < 1 || height < 1) return
      time += delta
      if (lastPulse !== interaction.pulse) {
        lastPulse = interaction.pulse
        pulse = time
      }
      const elapsed = time - pulse
      const impulse = reduced ? 0 : Math.max(0, 1 - elapsed * 0.64)
      const ease = 1 - Math.exp(-delta * 5)
      yaw += ((reduced ? 0 : interaction.yaw + interaction.x * 0.42) - yaw) * ease
      tilt += ((reduced ? 0 : interaction.tilt + interaction.y * 0.31) - tilt) * ease
      const unit = Math.min(width, height)
      const scale = unit * 0.39
      const centerX = width * 0.50
      const centerY = height * 0.50
      const spin = -0.10 + time * 0.24 + yaw
      const pitch = 0.39 + 0.22 * Math.sin(time * 0.29) + tilt
      const roll = -0.24 + 0.13 * Math.sin(time * 0.31)
      const cs = Math.cos(spin), ss = Math.sin(spin)
      const cp = Math.cos(pitch), sp = Math.sin(pitch)
      const cr = Math.cos(roll), sr = Math.sin(roll)
      const scan = (time * 0.165 % 1) * 2.8 - 1.4
      const gridX = (gridSize - 1) / width
      const gridY = (gridSize - 1) / height

      ctx.clearRect(0, 0, width, height)
      depthGrid.fill(-10)
      for (let i = 0; i < points; i++) {
        const j = i * 6
        const x = tube[j]
        const y = tube[j + 1]
        const z = tube[j + 2]
        const nx = tube[j + 3]
        const ny = tube[j + 4]
        const nz = tube[j + 5]
        const turnX = x * cs - z * ss
        const turnZ = x * ss + z * cs
        const liftY = y * cp - turnZ * sp
        const depth = y * sp + turnZ * cp
        const wave = impulse > 0 ? impulse * 0.14 * Math.sin(x * 13 + y * 5 - elapsed * 21) : 0
        const projection = scale * (1 + wave) / (1.1 - depth * 0.23)
        screenX[i] = centerX + (turnX * cr - liftY * sr) * projection
        screenY[i] = centerY + (turnX * sr + liftY * cr) * projection
        screenZ[i] = depth
        const normalX = nx * cs - nz * ss
        const normalZ = nx * ss + nz * cs
        const normalY = ny * cp - normalZ * sp
        const facing = ny * sp + normalZ * cp
        const light = Math.max(0, 0.72 * facing - 0.40 * normalX - 0.58 * normalY)
        const sheen = Math.max(0, 0.89 * facing - 0.25 * normalX - 0.38 * normalY)
        const exposure = 0.19 + 0.66 * light + 0.27 * sheen ** 12
        brightness[i] = facing < -0.16 ? exposure * 0.43 : exposure
        const gx = Math.round(screenX[i] * gridX)
        const gy = Math.round(screenY[i] * gridY)
        if (gx < 0 || gx >= gridSize || gy < 0 || gy >= gridSize) continue
        // Nearby samples approximate the front surface and hide lines on the back of crossing tubes.
        for (let row = Math.max(0, gy - 1); row <= Math.min(gridSize - 1, gy + 1); row++) {
          const start = row * gridSize + Math.max(0, gx - 1)
          const end = row * gridSize + Math.min(gridSize - 1, gx + 1)
          for (let cell = start; cell <= end; cell++) depthGrid[cell] = Math.max(depthGrid[cell], depth)
        }
      }

      for (let i = 0; i < paths.length; i++) paths[i] = new Path2D()
      for (let i = 0; i < points; i++) {
        const nextSide = i % sides === sides - 1 ? i - sides + 1 : i + 1
        const mx = (screenX[i] + screenX[nextSide]) * 0.5
        const my = (screenY[i] + screenY[nextSide]) * 0.5
        const gx = Math.round(mx * gridX), gy = Math.round(my * gridY)
        if (gx < 0 || gx >= gridSize || gy < 0 || gy >= gridSize) continue
        const depth = (screenZ[i] + screenZ[nextSide]) * 0.5
        if (depthGrid[gy * gridSize + gx] - depth > 0.16) continue
        const glow = (brightness[i] + brightness[nextSide]) * 0.5
        const isScanned = !reduced && Math.abs((my - centerY) / scale - scan) < 0.022
        const bucket = isScanned ? (glow > 0.48 ? 10 : 9) : Math.min(8, Math.floor(glow * 9))
        const path = paths[bucket]
        path.moveTo(screenX[i], screenY[i])
        path.lineTo(screenX[nextSide], screenY[nextSide])
        if (i % 43 === 0 && glow > 0.45) {
          path.rect(mx - 0.6, my - 0.6, 1.2, 1.2)
        }
      }
      ctx.lineWidth = compact ? 0.75 : 0.92
      for (let i = 0; i < paths.length; i++) {
        ctx.strokeStyle = palette[i]
        ctx.stroke(paths[i])
      }
    }

    const resize = () => {
      width = element.clientWidth
      height = element.clientHeight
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
    syncLoop.current = sync
    resize()
    sync()
    document.addEventListener('visibilitychange', sync)

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      syncLoop.current = null
      document.removeEventListener('visibilitychange', sync)
    }
  }, [interaction, reduced])

  return <canvas ref={canvas} aria-hidden="true" />
}
