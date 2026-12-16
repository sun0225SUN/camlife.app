/**
 * Physically modeled Web Audio synthesizer for Nikon Z5II acoustics.
 * Uses pure shaped broadband mechanical impulses (no cartoon pitch-sweeping oscillators)
 * to recreate a crisp, dry magnesium-body focal-plane shutter sound.
 */
class NikonAudioEngine {
  private ctx: AudioContext | null = null

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext
      if (!AudioCtx) return null
      this.ctx = new AudioCtx()
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume()
    }
    return this.ctx
  }

  /**
   * Generates a dry mechanical impulse burst with exponential decay and dual-stage filtering.
   * Zero tonal sine/triangle sweep -> sounds like real mechanical metal/carbon blades & housing.
   */
  private triggerMechanicalImpulse(
    ctx: AudioContext,
    startTime: number,
    options: {
      duration: number
      decayPower: number
      filterType: BiquadFilterType
      freq: number
      q?: number
      gain: number
    },
  ) {
    const length = Math.max(1, Math.floor(ctx.sampleRate * options.duration))
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
    const data = buffer.getChannelData(0)

    // Sharp attack (~0.6ms) + exponential mechanical damping
    const attackSamples = Math.max(1, Math.floor(ctx.sampleRate * 0.0006))
    for (let i = 0; i < length; i++) {
      const attack = i < attackSamples ? i / attackSamples : 1
      const env = attack * (1 - i / length) ** options.decayPower
      data[i] = (Math.random() * 2 - 1) * env
    }

    const src = ctx.createBufferSource()
    src.buffer = buffer

    const filter = ctx.createBiquadFilter()
    filter.type = options.filterType
    filter.frequency.setValueAtTime(options.freq, startTime)
    if (options.q !== undefined) {
      filter.Q.setValueAtTime(options.q, startTime)
    }

    const gain = ctx.createGain()
    gain.gain.setValueAtTime(options.gain, startTime)

    src.connect(filter)
    filter.connect(gain)
    gain.connect(ctx.destination)
    src.start(startTime)
  }

  /**
   * Authentic Nikon Z5II focal-plane shutter:
   *  - 0ms: crisp metallic blade release transient
   *  - 2ms: dry damped magnesium-chassis front-curtain snap
   *  - 30ms: tight rear-curtain magnetic stop click
   */
  playShutter(silent = false) {
    const ctx = this.getContext()
    if (!ctx) return
    const t0 = ctx.currentTime

    if (silent) {
      // Subtle Nikon electronic shutter tick
      this.triggerMechanicalImpulse(ctx, t0, {
        duration: 0.007,
        decayPower: 3.5,
        filterType: 'bandpass',
        freq: 4200,
        q: 2.2,
        gain: 0.09,
      })
      return
    }

    // 1. Front curtain metallic unlatch (crisp high transient, 6ms)
    this.triggerMechanicalImpulse(ctx, t0, {
      duration: 0.008,
      decayPower: 3.2,
      filterType: 'highpass',
      freq: 3800,
      gain: 0.34,
    })

    // 2. Front curtain carbon-blade travel & housing knock (dry mid-low, 16ms)
    this.triggerMechanicalImpulse(ctx, t0 + 0.002, {
      duration: 0.018,
      decayPower: 2.8,
      filterType: 'bandpass',
      freq: 1350,
      q: 1.1,
      gain: 0.65,
    })
    this.triggerMechanicalImpulse(ctx, t0 + 0.002, {
      duration: 0.022,
      decayPower: 3.4,
      filterType: 'lowpass',
      freq: 340,
      q: 0.7,
      gain: 0.55,
    })

    // 3. Rear curtain snap ~30ms later (tighter, slightly brighter mechanical close)
    const t1 = t0 + 0.03
    this.triggerMechanicalImpulse(ctx, t1, {
      duration: 0.009,
      decayPower: 3.4,
      filterType: 'highpass',
      freq: 4400,
      gain: 0.28,
    })
    this.triggerMechanicalImpulse(ctx, t1 + 0.001, {
      duration: 0.02,
      decayPower: 2.9,
      filterType: 'bandpass',
      freq: 1750,
      q: 1.25,
      gain: 0.58,
    })
    this.triggerMechanicalImpulse(ctx, t1 + 0.002, {
      duration: 0.024,
      decayPower: 3.6,
      filterType: 'lowpass',
      freq: 280,
      q: 0.7,
      gain: 0.44,
    })
  }

  /** Crisp, understated Nikon Z-series dual-chirp AF confirmation beep */
  playAfConfirm() {
    const ctx = this.getContext()
    if (!ctx) return
    const now = ctx.currentTime

    for (const offset of [0, 0.058]) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(2820, now + offset)
      gain.gain.setValueAtTime(0.0001, now + offset)
      gain.gain.linearRampToValueAtTime(0.055, now + offset + 0.004)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.042)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + offset)
      osc.stop(now + offset + 0.045)
    }
  }

  /** Dry mechanical knurled command/mode dial detent tick */
  playDialClick() {
    const ctx = this.getContext()
    if (!ctx) return
    const now = ctx.currentTime
    this.triggerMechanicalImpulse(ctx, now, {
      duration: 0.008,
      decayPower: 3.6,
      filterType: 'bandpass',
      freq: 2600,
      q: 2.0,
      gain: 0.24,
    })
    this.triggerMechanicalImpulse(ctx, now, {
      duration: 0.01,
      decayPower: 3.8,
      filterType: 'lowpass',
      freq: 480,
      gain: 0.18,
    })
  }

  /** Tactile micro-switch button click */
  playButtonClick() {
    const ctx = this.getContext()
    if (!ctx) return
    this.triggerMechanicalImpulse(ctx, ctx.currentTime, {
      duration: 0.007,
      decayPower: 3.8,
      filterType: 'bandpass',
      freq: 3400,
      q: 1.8,
      gain: 0.16,
    })
  }

  /** Mechanical power lever click */
  playPower(on: boolean) {
    const ctx = this.getContext()
    if (!ctx) return
    const now = ctx.currentTime
    this.triggerMechanicalImpulse(ctx, now, {
      duration: 0.012,
      decayPower: 3.2,
      filterType: 'bandpass',
      freq: on ? 2200 : 1700,
      q: 1.5,
      gain: 0.28,
    })
  }

  /** Short self-timer countdown beep */
  playTimerBeep(final = false) {
    const ctx = this.getContext()
    if (!ctx) return
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(final ? 2600 : 2100, now)
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(0.05, now + 0.004)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.055)
  }

  /** Video record start/stop tone */
  playRecord(starting: boolean) {
    const ctx = this.getContext()
    if (!ctx) return
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(starting ? 1850 : 1380, now)
    gain.gain.setValueAtTime(0.05, now)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.08)
  }
}

export const nikonAudio = new NikonAudioEngine()
