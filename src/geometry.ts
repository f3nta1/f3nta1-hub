export const fieldModes = ['Knot', 'Bloom', 'Coil'] as const
export const TAU = Math.PI * 2

type Point = [number, number, number]

function center(mode: number, u: number): Point {
  if (mode === 0) {
    const radius = 0.65 + 0.33 * Math.cos(3 * u)
    return [radius * Math.cos(2 * u), radius * Math.sin(2 * u), 0.34 * Math.sin(3 * u)]
  }
  if (mode === 1) {
    const radius = 0.78 + 0.21 * Math.cos(5 * u)
    return [radius * Math.cos(u), radius * Math.sin(u), 0.22 * Math.sin(5 * u)]
  }
  return [0.67 * Math.cos(u), 0.73 * Math.sin(2 * u), 0.42 * Math.sin(u)]
}

export function makeSurfaces(rings: number, sides: number) {
  return fieldModes.map((_, mode) => {
    const surface = new Float32Array(rings * sides * 6)
    for (let ring = 0; ring < rings; ring++) {
      const u = ring / rings * TAU
      const [x, y, z] = center(mode, u)
      const [nextX, nextY, nextZ] = center(mode, u + 0.001)
      const dx = nextX - x, dy = nextY - y, dz = nextZ - z
      const lateral = Math.hypot(dx, dy) || 1
      const length = Math.hypot(lateral, dz)
      const tx = dx / length, ty = dy / length, tz = dz / length
      const nx = dy / lateral, ny = -dx / lateral
      const bx = -tz * ny, by = tz * nx, bz = tx * ny - ty * nx
      const radius = [0.17, 0.21, 0.23][mode] * (1 + 0.19 * Math.cos(u * 3 - mode))
      for (let side = 0; side < sides; side++) {
        const angle = side / sides * TAU + 0.16 * Math.sin(u * 3)
        const cosine = Math.cos(angle), sine = Math.sin(angle)
        const a = nx * cosine + bx * sine
        const b = ny * cosine + by * sine
        const c = bz * sine
        const i = (ring * sides + side) * 6
        surface[i] = x + a * radius
        surface[i + 1] = y + b * radius
        surface[i + 2] = z + c * radius
        surface[i + 3] = a
        surface[i + 4] = b
        surface[i + 5] = c
      }
    }
    return surface
  })
}
