import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useKingdom } from './store'
import { ANNIVERSARY, FINALE, HERO_NAME, MEMORIES } from './memories'
import { ambience } from './audio'
import { ArrowIcon, CloseIcon, HeartIcon, LanternIcon, SakuraIcon, SoundIcon, SparkleIcon } from './Icons'

export function TopBar() {
  const entered = useKingdom(s => s.entered)
  const soundOn = useKingdom(s => s.soundOn)
  const setSound = useKingdom(s => s.setSound)
  return (
    <header className="topbar">
      <div className="brand-mark"><SakuraIcon /> <span>KINGDOM OF TWO HEARTS</span></div>
      {entered && (
        <button className="sound-toggle" onClick={() => setSound(!soundOn)} aria-pressed={soundOn} aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}>
          <SoundIcon on={soundOn} /> <span>{soundOn ? 'Sound on' : 'Sound off'}</span>
        </button>
      )}
    </header>
  )
}

const Eyebrow = ({ children }: { children: ReactNode }) => (
  <div className="eyebrow"><i /><SakuraIcon /> <span>{children}</span> <SakuraIcon /><i /></div>
)

export function Intro({ ready, onEnter }: { ready: boolean; onEnter: (sound: boolean) => void }) {
  return (
    <>
      <section className="hero" key="intro">
        <Eyebrow>A ROYAL INVITATION</Eyebrow>
        <h1>For my <em>dear {HERO_NAME}</em></h1>
        <p className="lede">A little kingdom, filled with little memories, made for the girl who makes my world magical.</p>
        <div className="date-seal">
          <SparkleIcon />
          <div><small>OUR FIRST ANNIVERSARY</small><strong>{ANNIVERSARY}</strong></div>
          <SparkleIcon />
        </div>
      </section>
      <div className="dock" key="intro-dock">
        <div className="cta-row">
          <button className="primary-button" disabled={!ready} onClick={() => onEnter(true)}>
            <span>{ready ? 'Enter the kingdom' : 'Preparing the garden…'}</span> <ArrowIcon />
          </button>
          <button className="ghost-button" disabled={!ready} onClick={() => onEnter(false)}>Enter quietly</button>
        </div>
        <p className="hint">Best experienced with sound · headphones optional</p>
      </div>
    </>
  )
}

export function Garden() {
  const lit = useKingdom(s => s.lit)
  const open = useKingdom(s => s.open)
  const setHovered = useKingdom(s => s.setHovered)
  const finaleSeen = useKingdom(s => s.finaleSeen)
  const dismissed = useKingdom(s => s.finale)
  const count = lit.filter(Boolean).length
  const all = count === lit.length
  return (
    <>
      <section className="hero compact" key="garden">
        <Eyebrow>THE GATES ARE OPEN</Eyebrow>
        <h1>Welcome home,<br /><em>Princess {HERO_NAME}.</em></h1>
        <p className="lede">The garden has been waiting for you. Light each lantern to find our little memories.</p>
      </section>
      <div className="dock" key="garden-dock">
        <div className="chips" role="group" aria-label="Memory lanterns">
          {lit.map((isLit, i) => (
            <button
              key={i} className="chip" data-lit={isLit}
              aria-label={isLit ? `Read memory ${i + 1} again` : `Light lantern ${i + 1}`}
              onClick={() => open(i)}
              onMouseEnter={() => setHovered(i)} onMouseLeave={() => setHovered(null)} onFocus={() => setHovered(i)} onBlur={() => setHovered(null)}
            >
              <LanternIcon /><span>{i + 1}</span>
            </button>
          ))}
        </div>
        <p className="hint" aria-live="polite">{all ? 'Every lantern is lit' : `${count} of ${lit.length} lanterns lit · tap a lantern in the garden or below`}</p>
        {all && finaleSeen && !dismissed && (
          <button className="ghost-button" onClick={() => useKingdom.setState({ finale: true })}>Read my letter again</button>
        )}
      </div>
    </>
  )
}

export function MemoryModal() {
  const idx = useKingdom(s => s.openMemory)
  const close = useKingdom(s => s.close)
  const soundOn = useKingdom(s => s.soundOn)
  const closeRef = useRef<HTMLButtonElement>(null)
  const returnTo = useRef<Element | null>(null)

  useEffect(() => {
    if (idx === null) return
    returnTo.current = document.activeElement
    document.body.style.cursor = ''
    closeRef.current?.focus()
    if (soundOn) ambience.chime()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
      if (e.key === 'Tab') { e.preventDefault(); closeRef.current?.focus() }
    }
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey); (returnTo.current as HTMLElement | null)?.focus?.() }
  }, [idx, close, soundOn])

  if (idx === null) return null
  const m = MEMORIES[idx]
  return (
    <div className="modal-backdrop" role="presentation" onClick={close}>
      <section className="memory-card" role="dialog" aria-modal="true" aria-labelledby="memory-title" onClick={e => e.stopPropagation()}>
        <button ref={closeRef} className="close-button" onClick={close} aria-label="Close"><CloseIcon /></button>
        <div className="memory-seal"><SakuraIcon /></div>
        <div className="eyebrow small"><i /> <span>MEMORY {idx + 1} OF {MEMORIES.length}</span> <i /></div>
        <h2 id="memory-title">{m.title}</h2>
        {m.lines.map((l, i) => <p key={i}>{l}</p>)}
        {m.signature && <span className="signature">— {m.signature} <HeartIcon /></span>}
        <button className="primary-button small" onClick={close}><span>Continue</span> <ArrowIcon /></button>
      </section>
    </div>
  )
}

export function Finale() {
  const finale = useKingdom(s => s.finale)
  const dismiss = useKingdom(s => s.dismissFinale)
  const btn = useRef<HTMLButtonElement>(null)
  const petals = useMemo(() => Array.from({ length: 28 }, (_, i) => ({
    left: `${(i * 37) % 100}%`, delay: `${(i % 9) * 0.35}s`, dur: `${5.5 + (i % 5) * 0.9}s`, size: 12 + (i % 4) * 5, hue: i % 3,
  })), [])
  useEffect(() => {
    if (!finale) return
    btn.current?.focus()
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') dismiss(); if (e.key === 'Tab') { e.preventDefault(); btn.current?.focus() } }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [finale, dismiss])
  if (!finale) return null
  return (
    <div className="modal-backdrop finale" role="presentation">
      <div className="confetti" aria-hidden="true">
        {petals.map((p, i) => (
          <SakuraIcon key={i} className={`confetti-petal hue${p.hue}`} style={{ left: p.left, animationDelay: p.delay, animationDuration: p.dur, width: p.size, height: p.size }} />
        ))}
      </div>
      <section className="memory-card finale-card" role="dialog" aria-modal="true" aria-labelledby="finale-title">
        <div className="memory-seal heart"><HeartIcon /></div>
        <div className="eyebrow small"><i /> <span>{FINALE.eyebrow}</span> <i /></div>
        <h2 id="finale-title">{FINALE.title}</h2>
        {FINALE.lines.map((l, i) => <p key={i}>{l}</p>)}
        <span className="signature">— {FINALE.signature} <HeartIcon /></span>
        <button ref={btn} className="primary-button small" onClick={dismiss}><span>Wander the garden</span> <ArrowIcon /></button>
      </section>
    </div>
  )
}

export function Loader({ progress, done }: { progress: number; done: boolean }) {
  return (
    <div className="loader" data-done={done} role="status" aria-live="polite" aria-hidden={done}>
      <div className="loader-inner">
        <SakuraIcon className="spin" />
        <p>Preparing the garden</p>
        <div className="bar"><div style={{ width: `${Math.max(6, Math.round(progress))}%` }} /></div>
      </div>
    </div>
  )
}

/** shown instead of the 3D scene if the device can't run WebGL */
export function StaticBackdrop() {
  const [t, setT] = useState(0)
  useEffect(() => { const id = window.setInterval(() => setT(v => v + 1), 2500); return () => window.clearInterval(id) }, [])
  return (
    <div className="static-backdrop" aria-hidden="true">
      {Array.from({ length: 14 }, (_, i) => <SakuraIcon key={i + t * 0} className="confetti-petal hue1" style={{ left: `${(i * 53) % 100}%`, animationDelay: `${i * 0.6}s`, animationDuration: `${8 + (i % 4)}s`, width: 14 + (i % 3) * 6, height: 14 + (i % 3) * 6 }} />)}
    </div>
  )
}
