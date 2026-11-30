import { useLayoutEffect, type RefObject } from 'react'
import gsap from 'gsap'
import { fieldModes } from './geometry'
import { Icon } from './Icon'

const arch = [
  '               /\\',
  '              /  \\',
  '             /    \\',
  '            /      \\',
  '           /   /\\   \\',
  '          /   /  \\   \\',
  '         /   /    \\   \\',
  '        /   /      \\   \\',
  '       /   /        \\   \\',
  '      /   /          \\   \\',
  '     /   /____    ____\\   \\',
  '    /_______ /    \\ ________\\',
  '   /________/      \\_________\\',
].join('\n')

type Props = {
  dialog: RefObject<HTMLDialogElement | null>
  open: boolean
  onClose: () => void
  reduced: boolean
  host: string
  mode: number
}

export function Fastfetch({ dialog, open, onClose, reduced, host, mode }: Props) {
  useLayoutEffect(() => {
    if (!open || reduced || !dialog.current) return
    const context = gsap.context(() => {
      gsap.timeline({ defaults: { ease: 'power2.out' } })
        .fromTo('.fetch-body', { opacity: 0, y: 7 }, { opacity: 1, y: 0, duration: 0.30 })
        .fromTo('.fetch-row', { opacity: 0, x: -6 }, { opacity: 1, x: 0, stagger: 0.043, duration: 0.26 }, 0.10)
    }, dialog.current)
    return () => context.revert()
  }, [dialog, open, reduced])

  const rows = [
    ['OS', 'Arch Linux'],
    ['WM', 'i3wm'],
    ['Host', host],
    ['Renderer', 'Canvas 2D'],
    ['Field', fieldModes[mode]],
  ]

  return (
    <dialog ref={dialog} className="fetch-dialog" onClose={onClose} aria-labelledby="fetch-title"
      onClick={(event) => {
        if (event.target !== event.currentTarget) return
        const rect = event.currentTarget.getBoundingClientRect()
        if (event.clientX < rect.left || event.clientX > rect.right ||
            event.clientY < rect.top || event.clientY > rect.bottom) dialog.current?.close()
      }}>
      <div className="fetch-header">
        <h2 id="fetch-title"><span aria-hidden="true">$</span> fastfetch</h2>
        <button type="button" className="icon-btn" onClick={() => dialog.current?.close()} aria-label="Close fastfetch" autoFocus>
          <Icon name="close" />
        </button>
      </div>
      <div className="fetch-body">
        <pre className="fetch-logo" aria-hidden="true">{arch}</pre>
        <section className="fetch-data" aria-label="F3NTA1 profile">
          <h3 className="fetch-row">f3nta1<span>@</span>arch</h3>
          <dl>
            {rows.map(([name, value]) => (
              <div key={name} className="fetch-row"><dt>{name}</dt><dd>{value}</dd></div>
            ))}
          </dl>
        </section>
      </div>
      <div className="fetch-prompt" aria-hidden="true"><span>~</span> $ <i /></div>
    </dialog>
  )
}
