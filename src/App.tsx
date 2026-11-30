import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { SignalField, type FieldInteraction } from './SignalField'
import { useTelegram } from './useTelegram'

const motionQuery = '(prefers-reduced-motion: reduce)'

type Drag = {
  id: number
  startX: number
  startY: number
  yaw: number
  tilt: number
  moved: boolean
}

export default function App() {
  const [reduced, setReduced] = useState(() => matchMedia(motionQuery).matches)
  const fieldInput = useRef<FieldInteraction>({ x: 0, y: 0, yaw: 0, tilt: 0, pulse: 0 })
  const drag = useRef<Drag | null>(null)
  const suppressClick = useRef(false)
  const active = useTelegram()

  useEffect(() => {
    const query = matchMedia(motionQuery)
    const update = () => setReduced(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  function moveField(event: PointerEvent<HTMLButtonElement>) {
    const input = fieldInput.current
    const field = event.currentTarget.getBoundingClientRect()
    if (field.width === 0 || field.height === 0) return
    const currentDrag = drag.current
    if (currentDrag?.id === event.pointerId) {
      const dx = event.clientX - currentDrag.startX
      const dy = event.clientY - currentDrag.startY
      currentDrag.moved ||= Math.hypot(dx, dy) > 6
      if (currentDrag.moved) {
        input.yaw = currentDrag.yaw + dx / field.width * Math.PI * 2
        input.tilt = Math.max(-1.35, Math.min(1.35, currentDrag.tilt + dy / field.height * 3))
      }
    } else if (event.pointerType === 'mouse') {
      input.x = (event.clientX - field.left) / field.width * 2 - 1
      input.y = (event.clientY - field.top) / field.height * 2 - 1
    }
  }

  return (
    <main className="scene">
      <h1>f3nta1</h1>
      <button type="button" className="field-hit" disabled={reduced}
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0) return
          const { yaw, tilt } = fieldInput.current
          suppressClick.current = false
          drag.current = { id: event.pointerId, startX: event.clientX, startY: event.clientY, yaw, tilt, moved: false }
          event.currentTarget.setPointerCapture(event.pointerId)
        }}
        onPointerMove={moveField}
        onPointerLeave={() => {
          fieldInput.current.x = 0
          fieldInput.current.y = 0
        }}
        onLostPointerCapture={(event) => {
          if (drag.current?.id !== event.pointerId) return
          suppressClick.current ||= drag.current.moved
          drag.current = null
        }}
        onPointerUp={(event) => {
          if (drag.current?.id === event.pointerId) suppressClick.current = drag.current.moved
        }}
        onClick={(event) => {
          if (event.detail > 0 && suppressClick.current) return
          fieldInput.current.pulse++
        }}
        aria-label="Send a pulse through the sculpture. Drag to rotate.">
        <SignalField active={active} reduced={reduced} interaction={fieldInput.current} />
      </button>
    </main>
  )
}
