import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'

const modules = ['Mount identity', 'Start renderer', 'Attach input', 'Launch F3NTA1 HUB']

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
      const timer = window.setTimeout(onComplete, focusSkip ? 450 : 0)
      return () => window.clearTimeout(timer)
    }
    const context = gsap.context(() => {
      gsap.timeline({ onComplete })
        .fromTo('.boot-head', { y: 5, opacity: 0 }, { y: 0, opacity: 1, duration: 0.25 })
        .fromTo('.boot-row', { opacity: 0 }, { opacity: 1, duration: 0.12, stagger: 0.19 }, 0.27)
        .fromTo('.boot-progress span', { scaleX: 0 }, { scaleX: 1, duration: 1.15, ease: 'steps(12)' }, 0.16)
        .to('.boot-panel', { opacity: 0, y: -7, duration: 0.23 }, 1.47)
        .to('.boot', { clipPath: 'inset(0 0 100% 0)', duration: 0.36, ease: 'power3.inOut' }, 1.60)
    }, panel)
    return () => context.revert()
  }, [focusSkip, onComplete, reduced])

  return (
    <div ref={panel} className="boot-root" onKeyDown={(event) => {
      if (event.key === 'Escape') onComplete()
    }}>
      <div className="boot">
        <section className="boot-panel" aria-label="System startup">
          <div className="boot-head"><span aria-hidden="true">::</span><h2>Arch Linux</h2></div>
          <ul className="boot-log" aria-hidden="true">
            {modules.map((module) => <li className="boot-row" key={module}>{module}<span>[ OK ]</span></li>)}
          </ul>
          <div className="boot-progress" aria-hidden="true"><span /></div>
          <button ref={skip} className="boot-skip" type="button" onClick={onComplete}>Skip boot</button>
        </section>
      </div>
    </div>
  )
}
