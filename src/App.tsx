import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { Boot } from './Boot'
import { Icon } from './Icon'
import { SignalField, fieldModes, type FieldInteraction } from './SignalField'
import { useTelegram } from './useTelegram'

const motionQuery = '(prefers-reduced-motion: reduce)'

export default function App() {
  const [reduced, setReduced] = useState(() => matchMedia(motionQuery).matches)
  const [booting, setBooting] = useState(() => !reduced)
  const [mode, setMode] = useState(0)
  const [pulseCount, setPulseCount] = useState(0)
  const fieldInput = useRef<FieldInteraction>({ x: 0, y: 0, pulse: 0 })
  const consoleRef = useRef<HTMLDivElement>(null)
  const fieldButton = useRef<HTMLButtonElement>(null)
  const rebootButton = useRef<HTMLButtonElement>(null)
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
        .fromTo('.chrome', { opacity: 0 }, { opacity: 1, duration: 0.6 })
        .fromTo('.viewport', { opacity: 0 }, { opacity: 1, duration: 0.75 }, 0)
        .fromTo('.field-hit', { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 1.05 }, 0.10)
        .fromTo('.wordmark', { yPercent: 103 }, { yPercent: 0, duration: 0.87 }, 0.13)
        .fromTo('.reveal', { opacity: 0, y: 9 }, { opacity: 1, y: 0, duration: 0.52, stagger: 0.1 }, 0.35)
        .fromTo('.ghost-wordmark', { opacity: 0.6 }, { opacity: 0, duration: 0.42, ease: 'steps(6)' }, 0.61)
    }, consoleRef)
    return () => context.revert()
  }, [booting, reduced])

  function changeField() {
    setMode((current) => (current + 1) % fieldModes.length)
    telegram.haptic()
  }

  return (
    <>
      <div className="console" ref={consoleRef} inert={booting}>
        <header className="masthead chrome">
          <div className="brand">
            <span className="brand-mark"><Icon name="terminal" /></span>
            <span>F3NTA1<span className="brand-separator"> / </span>HUB</span>
          </div>
          <div className="masthead-controls">
            <span className="system-status"><i aria-hidden="true" />SYSTEM ONLINE</span>
            {telegram.canFullscreen && (
              <button className="icon-btn fullscreen" type="button" onClick={telegram.toggleFullscreen}
                aria-label={telegram.expanded ? 'Exit fullscreen' : 'Enter fullscreen'}
                title={telegram.expanded ? 'Exit fullscreen' : 'Enter fullscreen'}>
                <Icon name={telegram.expanded ? 'collapse' : 'expand'} />
              </button>
            )}
          </div>
        </header>

        <main className="viewport" onPointerMove={(event) => {
          const field = fieldButton.current?.getBoundingClientRect()
          if (!field || field.width === 0 || field.height === 0) return
          fieldInput.current.x = Math.max(-1, Math.min(1, (event.clientX - field.left) / field.width * 2 - 1))
          fieldInput.current.y = Math.max(-1, Math.min(1, (event.clientY - field.top) / field.height * 2 - 1))
        }} onPointerLeave={() => {
          fieldInput.current.x = 0
          fieldInput.current.y = 0
        }}>
          <div className="corner top-left" /><div className="corner top-right" />
          <div className="corner bottom-left" /><div className="corner bottom-right" />
          <div className="edge-label"><span className="edge-line" />IDENTITY / ROOT</div>
          <div className="edge-cross"><Icon name="plus" /></div>

          <section className="identity" aria-label="F3NTA1 identity">
            <div className="prompt reveal" aria-hidden="true"><span>~</span><span className="dollar">$</span> whoami</div>
            <div className="wordmark-window">
              <h1 className="wordmark">F3NTA1</h1>
              <span className="ghost-wordmark" aria-hidden="true">F3NTA1</span>
            </div>
            <p className="motto reveal"><span className="comment-token" aria-hidden="true">//</span> btw, I use Arch<span className="cursor" aria-hidden="true" /></p>
            <div className="identity-rule reveal" aria-hidden="true" />
            <p className="disciplines reveal">Linux <span>/</span> Development <span>/</span> Digital Identity</p>
          </section>

          <div className="field">
            <button type="button" className="field-hit" ref={fieldButton} disabled={reduced}
              onClick={() => {
                fieldInput.current.pulse++
                setPulseCount(fieldInput.current.pulse)
                telegram.haptic()
              }}
              aria-label="Send a pulse through the field" title={reduced ? undefined : 'Send a pulse'}>
              <SignalField active={!booting && telegram.active} mode={mode} reduced={reduced} interaction={fieldInput.current} />
              <span className="field-focus" aria-hidden="true" />
            </button>
            <div className="field-caption" aria-hidden="true">
              <span className="field-tick" />
              <span>FIELD / {fieldModes[mode].toUpperCase()}</span>
              <span className="field-tick" />
            </div>
          </div>

          <div className="viewport-foot" aria-hidden="true"><span>~</span><span>+</span></div>
        </main>

        <footer className="control-strip chrome">
          <button type="button" className="field-control" onClick={changeField} aria-label="Change field mode">
            <span className="control-icon"><Icon name="wave" /></span>
            <span className="control-copy"><span>FIELD MODE</span><strong aria-live="polite">{fieldModes[mode]}</strong></span>
            <span className="control-chevron"><Icon name="chevron" /></span>
          </button>

          <div className="footer-center" aria-hidden="true">
            <Icon name="signal" />
            <span className="pulse-indicator" key={pulseCount} data-pulse={pulseCount > 0}>SIGNAL STABLE</span>
          </div>

          <button type="button" className="reboot-btn" ref={rebootButton}
            onClick={() => {
              replayed.current = true
              setBooting(true)
            }} aria-label="Replay boot sequence" title="Replay boot sequence">
            <span>REBOOT</span><span className="control-icon"><Icon name="reboot" /></span>
          </button>
        </footer>
        {telegram.fullscreenFailed && <p className="sr-only" role="status">Fullscreen unavailable.</p>}
      </div>
      {booting && <Boot reduced={reduced} onComplete={finishBoot} focusSkip={replayed.current} />}
    </>
  )
}
