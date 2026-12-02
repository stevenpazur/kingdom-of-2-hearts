import * as THREE from 'three'

const make = (w: number, h = w) => {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}
const finish = (c: HTMLCanvasElement, repeat?: number) => {
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat) }
  return t
}
const rnd = (seed: number) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) }

/** soft mossy twilight lawn with a few fallen petals; tiles seamlessly */
export function groundTexture() {
  const c = make(512), g = c.getContext('2d')!, r = rnd(11)
  g.fillStyle = '#2f3e48'; g.fillRect(0, 0, 512, 512)
  const palette = ['#3b5150', '#35455a', '#3f4a58', '#2a3744', '#44564f', '#4a4561']
  for (let i = 0; i < 260; i++) {
    const x = r() * 512, y = r() * 512, rad = 18 + r() * 60
    for (const [ox, oy] of [[0, 0], [512, 0], [-512, 0], [0, 512], [0, -512]]) {
      const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad)
      gr.addColorStop(0, palette[Math.floor(r() * palette.length)] + 'aa'); gr.addColorStop(1, 'transparent')
      g.fillStyle = gr; g.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2)
    }
  }
  for (let i = 0; i < 90; i++) {
    g.save(); g.translate(r() * 512, r() * 512); g.rotate(r() * 6.28)
    g.fillStyle = r() > 0.5 ? 'rgba(255,200,222,.55)' : 'rgba(255,233,242,.5)'
    g.beginPath(); g.ellipse(0, 0, 3.5 + r() * 2, 2 + r(), 0, 0, 6.28); g.fill(); g.restore()
  }
  return finish(c, 14)
}

/** raked gravel path */
export function gravelTexture() {
  const c = make(256, 512), g = c.getContext('2d')!, r = rnd(5)
  g.fillStyle = '#b3a4b4'; g.fillRect(0, 0, 256, 512)
  for (let i = 0; i < 26; i++) {
    g.strokeStyle = i % 2 ? 'rgba(255,255,255,.18)' : 'rgba(80,60,100,.22)'; g.lineWidth = 2
    g.beginPath(); g.moveTo(i * 10 + 4, 0); g.bezierCurveTo(i * 10 + 10, 170, i * 10 - 2, 340, i * 10 + 4, 512); g.stroke()
  }
  for (let i = 0; i < 1100; i++) { g.fillStyle = `rgba(${90 + r() * 120},${80 + r() * 90},${110 + r() * 100},.35)`; g.fillRect(r() * 256, r() * 512, 2, 2) }
  const t = finish(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 4); return t
}

/** round stone terrace with a five-petal sakura inlay in the centre */
export function platformTexture() {
  const S = 1024, c = make(S), g = c.getContext('2d')!, r = rnd(3), m = S / 2
  const base = g.createRadialGradient(m, m, 40, m, m, m)
  base.addColorStop(0, '#8d8197'); base.addColorStop(1, '#6f6580')
  g.fillStyle = base; g.fillRect(0, 0, S, S)
  for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${r() > .5 ? '255,255,255' : '40,30,60'},.05)`; g.beginPath(); g.arc(r() * S, r() * S, 4 + r() * 16, 0, 6.28); g.fill() }
  // flagstone seams
  g.strokeStyle = 'rgba(40,28,58,.35)'; g.lineWidth = 3
  for (let ring = 1; ring <= 3; ring++) { g.beginPath(); g.arc(m, m, ring * 150 + 40, 0, 6.28); g.stroke() }
  for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.28 + Math.sin(i) * .05; g.beginPath(); g.moveTo(m + Math.cos(a) * 190, m + Math.sin(a) * 190); g.lineTo(m + Math.cos(a) * 490, m + Math.sin(a) * 490); g.stroke() }
  // outer rim
  g.strokeStyle = 'rgba(255,225,238,.5)'; g.lineWidth = 8; g.beginPath(); g.arc(m, m, 492, 0, 6.28); g.stroke()
  // sakura flower inlay
  g.save(); g.translate(m, m)
  const glow = g.createRadialGradient(0, 0, 10, 0, 0, 250); glow.addColorStop(0, 'rgba(255,190,220,.55)'); glow.addColorStop(1, 'transparent')
  g.fillStyle = glow; g.fillRect(-260, -260, 520, 520)
  for (let i = 0; i < 5; i++) {
    g.save(); g.rotate((i / 5) * 6.28 - 1.57)
    const gr = g.createLinearGradient(0, 0, 0, -230); gr.addColorStop(0, '#ffe3ef'); gr.addColorStop(1, '#f6a6c7')
    g.fillStyle = gr; g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 4
    g.beginPath(); g.moveTo(0, -18); g.bezierCurveTo(-95, -80, -88, -200, -30, -232); g.lineTo(0, -202); g.lineTo(30, -232); g.bezierCurveTo(88, -200, 95, -80, 0, -18); g.closePath(); g.fill(); g.stroke(); g.restore()
  }
  g.fillStyle = '#ffd98e'; g.beginPath(); g.arc(0, 0, 22, 0, 6.28); g.fill()
  g.restore()
  return finish(c)
}

export function glowTexture(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') {
  const c = make(128), g = c.getContext('2d')!
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  gr.addColorStop(0, inner); gr.addColorStop(0.35, inner.replace(/[\d.]+\)$/, '0.35)')); gr.addColorStop(1, outer)
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128)
  return finish(c)
}

export function moonTexture() {
  const c = make(256), g = c.getContext('2d')!, r = rnd(9)
  g.fillStyle = '#fff3e8'; g.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 26; i++) {
    const x = r() * 256, y = r() * 256, rad = 14 + r() * 42, gr = g.createRadialGradient(x, y, 0, x, y, rad)
    gr.addColorStop(0, 'rgba(236,198,196,.5)'); gr.addColorStop(1, 'transparent'); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2)
  }
  return finish(c)
}
