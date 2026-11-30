export const intro = {
  hello: 'hello!',
  brand: 'f3nta1',
  caption: 'btw, I use Arch',
  speed: 1,
  particleSize: 1,
  timing: {
    hello: { dust: 680, gather: 1750, hold: 1250, dissolve: 1370 },
    tux: { dust: 400, gather: 1850, hold: 1700, dissolve: 1470 },
    brand: { dust: 450, gather: 1940, hold: 2500, dissolve: 1570 },
  },
} as const

export const quality = {
  low: { count: 360, ambient: 22, dpr: 1, pixels: 650_000, fps: 30, dotScale: 1.12 },
  mobile: { count: 560, ambient: 32, dpr: 1.35, pixels: 1_000_000, fps: 60, dotScale: 1 },
  desktop: { count: 820, ambient: 46, dpr: 1.5, pixels: 1_650_000, fps: 60, dotScale: 1 },
} as const

export const fontFamily = '"JetBrains Mono Variable", monospace'
export type Form = keyof typeof intro.timing
export type Quality = (typeof quality)[keyof typeof quality]
