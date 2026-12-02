import type { SVGProps } from 'react'
type P = SVGProps<SVGSVGElement>
const base = { viewBox: '0 0 24 24', width: '1em', height: '1em', fill: 'none', 'aria-hidden': true, focusable: false } as const

export const SakuraIcon = (p: P) => (
  <svg {...base} {...p}>
    <g fill="currentColor">
      {[0, 72, 144, 216, 288].map(a => (
        <path key={a} transform={`rotate(${a} 12 12)`} d="M12 11.6C7.9 10.3 6.9 5.5 9.3 2.7 10.2 2.2 11.2 2.6 12 4 12.8 2.6 13.8 2.2 14.7 2.7 17.1 5.5 16.1 10.3 12 11.6Z" />
      ))}
      <circle cx="12" cy="12" r="1.7" fill="#ffe9a8" />
    </g>
  </svg>
)
export const SparkleIcon = (p: P) => (
  <svg {...base} {...p}><path fill="currentColor" d="M12 2c.7 5.2 2.8 7.3 8 8-5.2.7-7.3 2.8-8 8-.7-5.2-2.8-7.3-8-8 5.2-.7 7.3-2.8 8-8Z" /></svg>
)
export const HeartIcon = (p: P) => (
  <svg {...base} {...p}><path fill="currentColor" d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2Z" /></svg>
)
export const CloseIcon = (p: P) => (
  <svg {...base} {...p}><path stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" d="M6 6l12 12M18 6 6 18" /></svg>
)
export const ArrowIcon = (p: P) => (
  <svg {...base} {...p}><path stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" d="M5 12h13M13 6l6 6-6 6" /></svg>
)
export const LanternIcon = (p: P) => (
  <svg {...base} {...p}>
    <path fill="currentColor" d="M12 2.5 18.5 7H5.5L12 2.5Z" />
    <rect x="8" y="8.2" width="8" height="8" rx="1" fill="currentColor" opacity=".9" />
    <rect x="9.6" y="9.8" width="4.8" height="4.8" rx=".6" className="lantern-window" />
    <path fill="currentColor" d="M10.7 17.2h2.6v3.1h2.1v1.2H8.6v-1.2h2.1v-3.1Z" />
  </svg>
)
export const SoundIcon = ({ on, ...p }: P & { on: boolean }) => (
  <svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden focusable="false" {...p}>
    <g fill="currentColor" className={on ? 'bars on' : 'bars'}>
      <rect x="4" y="9" width="2.6" height="6" rx="1.3" />
      <rect x="9" y="5" width="2.6" height="14" rx="1.3" />
      <rect x="14" y="8" width="2.6" height="8" rx="1.3" />
      <rect x="19" y="10.5" width="2.2" height="3" rx="1.1" />
    </g>
    {!on && <path d="M3 21 21 3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />}
  </svg>
)
