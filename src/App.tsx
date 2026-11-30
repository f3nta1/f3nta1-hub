import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import gsap from 'gsap'
import { Boot } from './Boot'
import { Fastfetch } from './Fastfetch'
import { fieldModes } from './geometry'
import { Icon } from './Icon'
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
  const [booting, setBooting] = useState(() => !reduced)
  const [mode, setMode] = useState(0)
  const [fetchOpen, setFetchOpen] = useState(false)
  const fieldInput = useRef<FieldInteraction>({ x: 0, y: 0, yaw: 0, tilt: 0, pulse: 0 })
  const drag = useRef<Drag | null>(null)
  const suppressClick = useRef(false)
  const consoleRef = useRef<HTMLDivElement>(null)
  const rebootButton = useRef<HTMLButtonElement>(null)
  const fetchDialog = useRef<HTMLDialogElement>(null)
  const replayed = useRef(false)
  const telegram = useTelegram()
  const finishBoot = useCallback(() => setBooting(false), [])

  useEffect(() => {
    const query = matchMedia(motionQuery)
    const update = () => setReduced(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  useLayoutEffect(() => {
    if (booting) return
    if (replayed.current) rebootButton.current?.focus({ preventScroll: true })
    if (reduced) return
    const context = gsap.context(() => {
      gsap.timeline({ defaults: { ease: 'power3.out' } })
        .fromTo('.chrome', { opacity: 0 }, { opacity: 1, duration: 0.68 })
        .fromTo('.field-hit', { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 1.17 }, 0)
        .fromTo('.wordmark', { yPercent: 103 }, { yPercent: 0, duration: 0.84 }, 0.10)
        .fromTo('.wordmark-trace', { opacity: 0.65, x: -5 }, {
          opacity: 0, x: 5, duration: 0.36, ease: 'steps(5)',
        }, 0.45)
        .fromTo('.reveal', { opacity: 0, y: 7 }, { opacity: 1, y: 0, duration: 0.45, stagger: 0.12 }, 0.40)
    }, consoleRef)
    return () => context.revert()
  }, [booting, reduced])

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
    <>
      <div className="console" ref={consoleRef} inert={booting}>
        <header className="masthead chrome">
          <div className="brand"><Icon name="terminal" /><span>F3NTA1 HUB</span></div>
          <div className="masthead-controls">
            <span className="system-status"><i aria-hidden="true" />SYSTEM ONLINE</span>
            {telegram.canFullscreen && (
              <button className="icon-btn" type="button" onClick={telegram.toggleFullscreen}
                aria-label={telegram.expanded ? 'Exit fullscreen' : 'Enter fullscreen'}
                title={telegram.expanded ? 'Exit fullscreen' : 'Enter fullscreen'}>
                <Icon name={telegram.expanded ? 'collapse' : 'expand'} />
              </button>
            )}
          </div>
        </header>

        <main className="viewport">
          <section className="identity" aria-label="F3NTA1 identity">
            <div className="wordmark-window">
              <h1 className="wordmark">F3NTA1</h1>
              <span className="wordmark-trace" aria-hidden="true">F3NTA1</span>
            </div>
            <p className="motto reveal">btw, I use Arch<span className="cursor" aria-hidden="true" /></p>
            <p className="disciplines reveal">Linux <span>/</span> Development <span>/</span> Digital Identity</p>
          </section>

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
              telegram.haptic()
            }}
            aria-label="Send a pulse through the sculpture. Drag to rotate."
            title={reduced ? undefined : 'Drag to rotate. Tap to send a pulse.'}>
            <SignalField active={!booting && !fetchOpen && telegram.active} mode={mode} reduced={reduced} interaction={fieldInput.current} />
          </button>
        </main>

        <footer className="control-strip chrome">
          <button type="button" className="fetch-button" aria-haspopup="dialog" onClick={() => {
            fetchDialog.current?.showModal()
            setFetchOpen(true)
          }}>
            <Icon name="terminal" /><span>fastfetch</span>
          </button>

          <div className="field-modes" role="group" aria-label="Sculpture shape">
            {fieldModes.map((name, index) => (
              <button type="button" key={name} aria-pressed={mode === index} onClick={() => {
                if (index === mode) return
                setMode(index)
                telegram.haptic()
              }}>{name}</button>
            ))}
          </div>

          <button type="button" className="icon-btn reboot-btn" ref={rebootButton}
            onClick={() => {
              replayed.current = true
              setBooting(true)
            }} aria-label="Replay boot sequence" title="Replay boot sequence">
            <Icon name="reboot" />
          </button>
        </footer>
        {telegram.fullscreenFailed && <p className="sr-only" role="status">Fullscreen unavailable.</p>}
      </div>
      <Fastfetch dialog={fetchDialog} open={fetchOpen} onClose={() => setFetchOpen(false)}
        reduced={reduced} host={telegram.inTelegram ? 'Telegram Mini App' : 'Browser'} mode={mode} />
      {booting && <Boot reduced={reduced} onComplete={finishBoot} focusSkip={replayed.current} />}
    </>
  )
}
