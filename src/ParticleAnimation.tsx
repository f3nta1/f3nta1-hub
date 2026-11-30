import { useLayoutEffect, useRef } from 'react'
import { attachParticleScene } from './particles/scene'

export function ParticleAnimation({ active }: { active: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<ReturnType<typeof attachParticleScene>>(null)
  const currentActivity = useRef(active)

  useLayoutEffect(() => {
    currentActivity.current = active
    scene.current?.setActive(active)
  }, [active])

  useLayoutEffect(() => {
    if (canvas.current) scene.current = attachParticleScene(canvas.current, currentActivity.current)
    return () => {
      scene.current?.dispose()
      scene.current = null
    }
  }, [])

  return <canvas className="particle-canvas" ref={canvas} aria-hidden="true" />
}
