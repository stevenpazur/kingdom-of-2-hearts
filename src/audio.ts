// A tiny generative soundtrack made entirely with the Web Audio API, so no audio files are needed.
// Soft koto-like plucks in a Japanese pentatonic scale, a warm drone, a breath of wind and the odd wind chime.
const HIRAJOSHI = [293.66, 329.63, 349.23, 440.0, 466.16, 587.33, 659.25, 698.46, 880.0, 932.33]

export class Ambience {
  private ctx: AudioContext | null = null
  private master!: GainNode
  private wet!: GainNode
  private timer: number | null = null
  private nextPhrase = 0
  private running = false
  private lastIdx = 3

  private build() {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return false
    const ctx = new Ctor()
    this.ctx = ctx
    this.master = ctx.createGain()
    this.master.gain.value = 0
    this.master.connect(ctx.destination)

    // dreamy reverb from generated noise
    const len = ctx.sampleRate * 3.2
    const ir = ctx.createBuffer(2, len, ctx.sampleRate)
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c)
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6)
    }
    const conv = ctx.createConvolver()
    conv.buffer = ir
    this.wet = ctx.createGain()
    this.wet.gain.value = 0.55
    this.wet.connect(conv)
    conv.connect(this.master)

    // warm drone (D2 + A2)
    ;[73.42, 110.0, 146.83].forEach((f, i) => {
      const o = ctx.createOscillator()
      o.type = 'sine'
      o.frequency.value = f
      const g = ctx.createGain()
      g.gain.value = i === 2 ? 0.012 : 0.03
      const lfo = ctx.createOscillator()
      lfo.frequency.value = 0.06 + i * 0.03
      const lg = ctx.createGain()
      lg.gain.value = 0.012
      lfo.connect(lg)
      lg.connect(g.gain)
      o.connect(g)
      g.connect(this.master)
      g.connect(this.wet)
      o.start()
      lfo.start()
    })

    // wind
    const nlen = ctx.sampleRate * 4
    const nb = ctx.createBuffer(1, nlen, ctx.sampleRate)
    const nd = nb.getChannelData(0)
    let last = 0
    for (let i = 0; i < nlen; i++) {
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02
      nd[i] = last * 3.2
    }
    const noise = ctx.createBufferSource()
    noise.buffer = nb
    noise.loop = true
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = 520
    bp.Q.value = 0.6
    const wg = ctx.createGain()
    wg.gain.value = 0.05
    const wl = ctx.createOscillator()
    wl.frequency.value = 0.09
    const wlg = ctx.createGain()
    wlg.gain.value = 0.035
    wl.connect(wlg)
    wlg.connect(wg.gain)
    noise.connect(bp)
    bp.connect(wg)
    wg.connect(this.master)
    noise.start()
    wl.start()
    return true
  }

  private pluck(freq: number, when: number, vel = 0.2) {
    const ctx = this.ctx!
    const o1 = ctx.createOscillator()
    const o2 = ctx.createOscillator()
    o1.type = 'triangle'
    o2.type = 'sine'
    o1.frequency.value = freq
    o2.frequency.value = freq * 2.003
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(3600, when)
    lp.frequency.exponentialRampToValueAtTime(700, when + 0.7)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, when)
    g.gain.exponentialRampToValueAtTime(vel, when + 0.006)
    g.gain.exponentialRampToValueAtTime(0.0008, when + 2.6)
    const g2 = ctx.createGain()
    g2.gain.value = 0.28
    o1.connect(lp)
    o2.connect(g2)
    g2.connect(lp)
    lp.connect(g)
    g.connect(this.master)
    g.connect(this.wet)
    o1.start(when)
    o2.start(when)
    o1.stop(when + 2.8)
    o2.stop(when + 2.8)
  }

  /** a soft glass chime, used when a lantern is lit */
  chime() {
    if (!this.ctx || !this.running) return
    const t = this.ctx.currentTime + 0.02
    ;[1318.5, 1760, 2093].forEach((f, i) => this.pluck(f, t + i * 0.11, 0.07))
  }

  private schedule = () => {
    const ctx = this.ctx
    if (!ctx || !this.running) return
    const now = ctx.currentTime
    if (now + 1.5 < this.nextPhrase) return
    let t = Math.max(this.nextPhrase, now + 0.1)
    const count = 3 + Math.floor(Math.random() * 3)
    for (let i = 0; i < count; i++) {
      const step = Math.floor(Math.random() * 5) - 2
      this.lastIdx = Math.min(HIRAJOSHI.length - 1, Math.max(0, this.lastIdx + step))
      this.pluck(HIRAJOSHI[this.lastIdx], t, 0.11 + Math.random() * 0.08)
      t += 0.5 + Math.random() * 0.55
    }
    if (Math.random() < 0.3) this.pluck(HIRAJOSHI[Math.floor(Math.random() * 3)] / 2, t - 0.3, 0.1)
    if (Math.random() < 0.25) this.pluck(1760 + Math.random() * 400, t + 0.2, 0.035)
    this.nextPhrase = t + 2.2 + Math.random() * 2.5
  }

  async start() {
    if (this.running) return
    if (!this.ctx && !this.build()) return
    const ctx = this.ctx!
    if (ctx.state === 'suspended') await ctx.resume()
    this.running = true
    this.master.gain.cancelScheduledValues(ctx.currentTime)
    this.master.gain.setTargetAtTime(0.5, ctx.currentTime, 1.2)
    this.nextPhrase = ctx.currentTime + 0.6
    if (this.timer === null) this.timer = window.setInterval(this.schedule, 400)
  }

  stop() {
    if (!this.ctx || !this.running) return
    this.running = false
    this.master.gain.cancelScheduledValues(this.ctx.currentTime)
    this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.4)
    if (this.timer !== null) { window.clearInterval(this.timer); this.timer = null }
  }

  /** pause audio while the tab is hidden */
  setHidden(hidden: boolean) {
    if (!this.ctx) return
    if (hidden) void this.ctx.suspend()
    else if (this.running) void this.ctx.resume()
  }
}

export const ambience = new Ambience()
