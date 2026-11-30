const paths = {
  terminal: 'M4 6l5 5-5 5m8 1h7',
  expand: 'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5',
  collapse: 'M4 9h5V4m11 5h-5V4M9 20v-5H4m11 5v-5h5',
  reboot: 'M4 11a8 8 0 1 1 2 6m-2-6V5m0 6h6',
  wave: 'M2 12h4l3-6 4 12 3-6h6',
  signal: 'M2 12h2m3-4v8m5-12v16m5-12v8m3-4h2',
  plus: 'M12 5v14M5 12h14',
  chevron: 'm9 6 6 6-6 6',
}

export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.5" strokeLinecap="square" strokeLinejoin="miter">
      <path d={paths[name]} />
    </svg>
  )
}
