import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { Icon } from './Icon'

const modules = ['Mounting identity layer', 'Loading particle renderer', 'Synchronizing input devices', 'Starting F3NTA1 HUB']

export function Boot({ reduced, onComplete, focusSkip }: {
  reduced: boolean
  onComplete: () => void
  focusSkip: boolean
}) {
  const panel = useRef<HTMLDivElement>(null)
  const skip = useRef<HTMLButtonElement>(null)

  useLayoutEffect(() => {
    if (focusSkip) skip.current?.focus()
    if (reduced) {
      const timer = window.setTimeout(onComplete, focusSkip ? 550 : 0)
      return () => window.clearTimeout(timer)
    }
    const context = gsap.context(() => {
      gsap.timeline({ onComplete })
        .fromTo('.boot-head', { y: 8, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35 })
        .fromTo('.boot-row', { x: -7, opacity: 0 }, {
          x: 0, opacity: 1, duration: 0.14, stagger: 0.26,
        }, 0.38)
        .fromTo('.boot-progress span', { scaleX: 0 }, { scaleX: 1, duration: 1.44, ease: 'power2.inOut' }, 0.25)
        .to('.boot-panel', { opacity: 0, y: -8, duration: 0.30 }, 1.94)
        .to('.boot', { clipPath: 'inset(0 0 100% 0)', duration: 0.36, ease: 'power3.inOut' }, 2.10)
    }, panel)
    return () => context.revert()
  }, [focusSkip, onComplete, reduced])

  return (
    <div ref={panel} className="boot-root" onKeyDown={(event) => {
      if (event.key === 'Escape') onComplete()
    }}>
      <div className="boot">
        <section className="boot-panel" aria-label="System startup">
          <div className="boot-head">
            <span className="brand-mark"><Icon name="terminal" /></span>
            <div><small>F3NTA1 HUB</small><h2>Arch Linux</h2></div>
          </div>
          <ul className="boot-log" aria-hidden="true">
            {modules.map((module) => <li className="boot-row" key={module}><span>[ OK ]</span>{module}</li>)}
          </ul>
          <div className="boot-progress" aria-hidden="true"><span /></div>
          <button ref={skip} className="boot-skip" type="button" onClick={onComplete}>Skip boot <Icon name="chevron" /></button>
        </section>
      </div>
    </div>
  )
}
