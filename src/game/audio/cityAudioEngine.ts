import {
  type AudioSettings,
  DEFAULT_AUDIO_SETTINGS,
  getDistrictAudioMix,
  type MusicTrackId,
} from '../environment/worldEnv';

export interface AudioUpdateInput {
  x: number;
  z: number;
  nightFactor: number;
  rainIntensity: number;
  thunderSeq: number;
  isDriving: boolean;
  speedKmh: number;
  isBraking: boolean;
  isPlayerMoving: boolean;
  isSprinting: boolean;
  paused: boolean;
}

/**
 * Self-contained procedural Web Audio soundscape for GTA Jabalpur:
 * - Zero external audio assets or copyrighted music (100% original synthesized Web Audio)
 * - Lazy AudioContext creation honoring browser autoplay policies
 * - Separate Master, Music, Environment, and Vehicle gain buses
 * - District-specific mixes (busy Gol Bazar market, Civic Centre, Sadar, residential Adhartal, quiet Madan Mahal / Balancing Rock)
 * - Indian twin-tone auto-rickshaw horns, birds, breeze, rain, rolling thunder, motorcycle engine
 * - Optional original Raag-inspired ambient background music tracks
 * - Automatically fades/pauses when tab is hidden
 */
export class CityAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private envGain: GainNode | null = null;
  private vehicleGain: GainNode | null = null;

  // Ambient continuous nodes
  private trafficGain: GainNode | null = null;
  private marketGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private rainFilter: BiquadFilterNode | null = null;

  // Motorcycle engine synth
  private engineOsc1: OscillatorNode | null = null;
  private engineOsc2: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;
  private tireHissGain: GainNode | null = null;

  // Music pad synth
  private musicPadGain: GainNode | null = null;
  private musicOscs: OscillatorNode[] = [];
  private musicStep = 0;
  private musicTimer = 0;

  // Event timers
  private hornTimer = 4.0;
  private birdTimer = 1.6;
  private chatterTimer = 1.8;
  private lastThunderSeq = 0;
  private settings: AudioSettings = { ...DEFAULT_AUDIO_SETTINGS };
  private tabHidden = false;
  private initialized = false;
  private disposed = false;

  private readonly onVisibilityChange = () => {
    this.tabHidden = document.hidden;
    if (!this.ctx || !this.masterGain) return;
    if (this.tabHidden) {
      this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
    } else {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.applySettingsGains();
    }
  };

  constructor(initialSettings?: AudioSettings) {
    if (initialSettings) this.settings = { ...initialSettings };
    if (typeof document !== 'undefined') {
      this.tabHidden = document.hidden;
      document.addEventListener('visibilitychange', this.onVisibilityChange);
    }
  }

  public unlockAndStart(): void {
    if (this.disposed) return;
    if (!this.initialized) {
      this.initGraph();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.applySettingsGains();
  }

  public updateSettings(next: AudioSettings): void {
    this.settings = { ...next };
    this.applySettingsGains();
  }

  private createNoiseBuffer(ctx: AudioContext, seconds = 3, brown = false): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const len = sampleRate * seconds;
    const buf = ctx.createBuffer(1, len, sampleRate);
    const data = buf.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      if (brown) {
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = lastOut * 3.0;
      } else {
        // Soft pink-ish tilt
        lastOut = lastOut * 0.65 + white * 0.35;
        data[i] = lastOut * 0.9;
      }
    }
    return buf;
  }

  private initGraph(): void {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;
    this.initialized = true;

    const masterGain = ctx.createGain();
    const musicGain = ctx.createGain();
    const envGain = ctx.createGain();
    const vehicleGain = ctx.createGain();

    masterGain.gain.value = 0;
    musicGain.connect(masterGain);
    envGain.connect(masterGain);
    vehicleGain.connect(masterGain);
    masterGain.connect(ctx.destination);

    this.masterGain = masterGain;
    this.musicGain = musicGain;
    this.envGain = envGain;
    this.vehicleGain = vehicleGain;

    const brownBuf = this.createNoiseBuffer(ctx, 4, true);
    const pinkBuf = this.createNoiseBuffer(ctx, 3, false);

    // 1. Traffic low rumble bed
    const trafficSrc = ctx.createBufferSource();
    trafficSrc.buffer = brownBuf;
    trafficSrc.loop = true;
    const trafficFilter = ctx.createBiquadFilter();
    trafficFilter.type = 'lowpass';
    trafficFilter.frequency.value = 240;
    const trafficGain = ctx.createGain();
    trafficGain.gain.value = 0;
    trafficSrc.connect(trafficFilter).connect(trafficGain).connect(envGain);
    trafficSrc.start();
    this.trafficGain = trafficGain;

    // 2. Market / shopper murmur bed
    const marketSrc = ctx.createBufferSource();
    marketSrc.buffer = pinkBuf;
    marketSrc.loop = true;
    const marketFilter = ctx.createBiquadFilter();
    marketFilter.type = 'bandpass';
    marketFilter.frequency.value = 720;
    marketFilter.Q.value = 0.7;
    const marketGain = ctx.createGain();
    marketGain.gain.value = 0;
    marketSrc.connect(marketFilter).connect(marketGain).connect(envGain);
    marketSrc.start();
    this.marketGain = marketGain;

    // 3. Natural outdoor breeze / wind
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = pinkBuf;
    windSrc.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 390;
    windFilter.Q.value = 1.2;
    const windGain = ctx.createGain();
    windGain.gain.value = 0;
    windSrc.connect(windFilter).connect(windGain).connect(envGain);
    windSrc.start();
    this.windGain = windGain;

    // 4. Rain ambience
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = pinkBuf;
    rainSrc.loop = true;
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 1650;
    rainFilter.Q.value = 0.55;
    const rainGain = ctx.createGain();
    rainGain.gain.value = 0;
    rainSrc.connect(rainFilter).connect(rainGain).connect(envGain);
    rainSrc.start();
    this.rainFilter = rainFilter;
    this.rainGain = rainGain;

    // 5. Motorcycle engine harmonic synth (4-stroke purr)
    const engineOsc1 = ctx.createOscillator();
    engineOsc1.type = 'sawtooth';
    engineOsc1.frequency.value = 44;
    const engineOsc2 = ctx.createOscillator();
    engineOsc2.type = 'triangle';
    engineOsc2.frequency.value = 88;
    const engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 260;
    engineFilter.Q.value = 1.8;
    const engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    engineOsc1.connect(engineFilter);
    engineOsc2.connect(engineFilter);
    engineFilter.connect(engineGain).connect(vehicleGain);
    engineOsc1.start();
    engineOsc2.start();
    this.engineOsc1 = engineOsc1;
    this.engineOsc2 = engineOsc2;
    this.engineFilter = engineFilter;
    this.engineGain = engineGain;

    // 6. Wet tire hiss
    const hissSrc = ctx.createBufferSource();
    hissSrc.buffer = pinkBuf;
    hissSrc.loop = true;
    const hissFilter = ctx.createBiquadFilter();
    hissFilter.type = 'highpass';
    hissFilter.frequency.value = 1100;
    const tireHissGain = ctx.createGain();
    tireHissGain.gain.value = 0;
    hissSrc.connect(hissFilter).connect(tireHissGain).connect(vehicleGain);
    hissSrc.start();
    this.tireHissGain = tireHissGain;

    // 7. Soft ambient music pad (3 detuned warm sine voices)
    const musicPadGain = ctx.createGain();
    musicPadGain.gain.value = 0;
    const musicFilter = ctx.createBiquadFilter();
    musicFilter.type = 'lowpass';
    musicFilter.frequency.value = 920;
    musicPadGain.connect(musicFilter).connect(musicGain);
    for (let i = 0; i < 3; i++) {
      const osc = ctx.createOscillator();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.value = 220;
      const g = ctx.createGain();
      g.gain.value = i === 0 ? 0.24 : 0.12;
      osc.connect(g).connect(musicPadGain);
      osc.start();
      this.musicOscs.push(osc);
    }
    this.musicPadGain = musicPadGain;
  }

  private applySettingsGains(): void {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.envGain || !this.vehicleGain) {
      return;
    }
    const now = this.ctx.currentTime;
    const master = this.settings.muted || this.tabHidden ? 0 : this.settings.master;
    this.masterGain.gain.setTargetAtTime(master, now, 0.08);
    this.musicGain.gain.setTargetAtTime(
      this.settings.musicTrack === 'off' ? 0 : this.settings.music * 0.42,
      now,
      0.1,
    );
    this.envGain.gain.setTargetAtTime(this.settings.environment, now, 0.1);
    this.vehicleGain.gain.setTargetAtTime(this.settings.vehicle, now, 0.08);
  }

  /** Play an authentic twin-tone Indian auto-rickshaw / traffic horn burst. */
  private playAutoHorn(): void {
    const ctx = this.ctx;
    if (!ctx || !this.envGain) return;
    const now = ctx.currentTime;
    const base = 390 + Math.random() * 90;
    const pattern = Math.random() > 0.45 ? [0, 0.2] : [0];
    for (const off of pattern) {
      const t0 = now + off;
      const dur = 0.12 + Math.random() * 0.08;
      const g = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = base * 2.1;
      filter.Q.value = 1.6;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.045 + Math.random() * 0.03, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      const o1 = ctx.createOscillator();
      o1.type = 'sawtooth';
      o1.frequency.value = base;
      const o2 = ctx.createOscillator();
      o2.type = 'sawtooth';
      o2.frequency.value = base * 1.24;

      o1.connect(filter);
      o2.connect(filter);
      filter.connect(g).connect(this.envGain);
      o1.start(t0);
      o2.start(t0);
      o1.stop(t0 + dur + 0.02);
      o2.stop(t0 + dur + 0.02);
    }
  }

  /** Play gentle melodic Indian park/hill birds chirp. */
  private playBirdChirp(): void {
    const ctx = this.ctx;
    if (!ctx || !this.envGain) return;
    const now = ctx.currentTime;
    const notes = 2 + Math.floor(Math.random() * 2);
    const fBase = 2150 + Math.random() * 950;
    for (let i = 0; i < notes; i++) {
      const t0 = now + i * (0.11 + Math.random() * 0.06);
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      const g = ctx.createGain();
      osc.frequency.setValueAtTime(fBase, t0);
      osc.frequency.exponentialRampToValueAtTime(fBase * (1.28 + Math.random() * 0.2), t0 + 0.055);
      osc.frequency.exponentialRampToValueAtTime(fBase * 0.92, t0 + 0.1);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.032, t0 + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.11);
      osc.connect(g).connect(this.envGain);
      osc.start(t0);
      osc.stop(t0 + 0.13);
    }
  }

  /** Subtle rolling distant thunder during heavy rain. */
  private playThunder(): void {
    const ctx = this.ctx;
    if (!ctx || !this.envGain) return;
    const now = ctx.currentTime;
    const dur = 2.6;
    const buf = this.createNoiseBuffer(ctx, 3, true);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(160, now);
    filter.frequency.exponentialRampToValueAtTime(52, now + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.55, now + 0.14);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filter).connect(g).connect(this.envGain);
    src.start(now);
    src.stop(now + dur + 0.1);
  }

  /** Original ambient Raag-inspired plucked note for optional background music. */
  private playMusicPluck(track: MusicTrackId): void {
    const ctx = this.ctx;
    if (!ctx || !this.musicGain || track === 'off') return;
    const now = ctx.currentTime;
    // Original Bhupali / Yaman pentatonic frequencies (zero copyrighted melodies)
    const scale =
      track === 'breeze'
        ? [261.63, 293.66, 329.63, 392.0, 440.0, 523.25]
        : [220.0, 246.94, 277.18, 329.63, 369.99, 440.0];
    const chords = [
      [scale[0] * 0.5, scale[2] * 0.5, scale[3] * 0.5],
      [scale[1] * 0.5, scale[3] * 0.5, scale[4] * 0.5],
      [scale[2] * 0.5, scale[4] * 0.5, scale[5] * 0.5],
      [scale[0] * 0.5, scale[1] * 0.5, scale[3] * 0.5],
    ];

    // Shift warm pad chord softly
    const chord = chords[this.musicStep % chords.length];
    this.musicOscs.forEach((osc, i) => {
      osc.frequency.setTargetAtTime(chord[i % chord.length], now, 0.35);
    });

    // Gentle plucked melodic note
    const noteFreq = scale[(this.musicStep * 2 + (this.musicStep % 3)) % scale.length];
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1400;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.4);
    osc.frequency.setValueAtTime(noteFreq, now);
    osc.connect(filter).connect(g).connect(this.musicGain);
    osc.start(now);
    osc.stop(now + 1.5);

    this.musicStep += 1;
  }

  /** Brief subtle market conversation murmur blip in busy bazaars. */
  private playMarketChatter(): void {
    const ctx = this.ctx;
    if (!ctx || !this.envGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    const f = 155 + Math.random() * 145;
    osc.frequency.setValueAtTime(f, now);
    osc.frequency.linearRampToValueAtTime(f * (0.88 + Math.random() * 0.25), now + 0.16);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 640 + Math.random() * 480;
    filter.Q.value = 3.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.016, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(filter).connect(g).connect(this.envGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public update(dt: number, state: AudioUpdateInput): void {
    if (!this.initialized || !this.ctx || this.disposed || this.tabHidden || state.paused) {
      if (this.ctx && this.masterGain && state.paused) {
        this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
      }
      return;
    }

    const now = this.ctx.currentTime;
    const activeMaster = this.settings.muted ? 0 : this.settings.master;
    this.masterGain?.gain.setTargetAtTime(activeMaster, now, 0.08);

    const mix = getDistrictAudioMix(state.x, state.z);
    // Night calms markets & traffic slightly while boosting distant breeze
    const nightCalm = 1 - state.nightFactor * 0.42;

    if (this.trafficGain) {
      this.trafficGain.gain.setTargetAtTime(mix.traffic * 0.16 * nightCalm, now, 0.25);
    }
    if (this.marketGain) {
      this.marketGain.gain.setTargetAtTime(
        mix.market * 0.085 * (1 - state.nightFactor * 0.65) * (1 - state.rainIntensity * 0.45),
        now,
        0.25,
      );
    }
    if (this.windGain) {
      this.windGain.gain.setTargetAtTime(
        (mix.wind * 0.095 + state.rainIntensity * 0.06),
        now,
        0.3,
      );
    }
    if (this.rainGain && this.rainFilter) {
      this.rainGain.gain.setTargetAtTime(state.rainIntensity * 0.22, now, 0.18);
      this.rainFilter.frequency.setTargetAtTime(1250 + state.rainIntensity * 950, now, 0.2);
    }

    // Motorcycle engine pitch & filter follow real speed
    if (this.engineOsc1 && this.engineOsc2 && this.engineFilter && this.engineGain) {
      if (state.isDriving) {
        const spNorm = Math.min(1, state.speedKmh / 110);
        const baseFreq = 46 + spNorm * 118;
        this.engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.05);
        this.engineOsc2.frequency.setTargetAtTime(baseFreq * 2.02, now, 0.05);
        this.engineFilter.frequency.setTargetAtTime(220 + spNorm * 680, now, 0.06);
        this.engineGain.gain.setTargetAtTime(
          state.isBraking ? 0.09 : 0.11 + spNorm * 0.14,
          now,
          0.07,
        );
      } else {
        this.engineGain.gain.setTargetAtTime(0, now, 0.12);
      }
    }

    // Wet tire hiss when riding in rain
    if (this.tireHissGain) {
      const targetHiss =
        state.isDriving && state.rainIntensity > 0.1
          ? Math.min(1, state.speedKmh / 70) * state.rainIntensity * 0.095
          : 0;
      this.tireHissGain.gain.setTargetAtTime(targetHiss, now, 0.12);
    }

    // Thunder burst synced with heavy rain lightning flash
    if (state.thunderSeq !== this.lastThunderSeq) {
      this.lastThunderSeq = state.thunderSeq;
      if (state.rainIntensity > 0.6) {
        this.playThunder();
      }
    }

    // Occasional Indian auto-rickshaw / traffic horns in busier districts
    this.hornTimer -= dt;
    if (this.hornTimer <= 0) {
      if (mix.horns > 0.2 && Math.random() < mix.horns * nightCalm) {
        this.playAutoHorn();
      }
      this.hornTimer = 3.2 + Math.random() * (6.5 - mix.horns * 3.0);
    }

    // Birds chirp brightly during morning/daytime in Madan Mahal, Balancing Rock, Adhartal
    this.birdTimer -= dt;
    if (this.birdTimer <= 0) {
      if (
        mix.birds > 0.2 &&
        state.nightFactor < 0.45 &&
        state.rainIntensity < 0.45 &&
        Math.random() < mix.birds
      ) {
        this.playBirdChirp();
      }
      this.birdTimer = 2.0 + Math.random() * 3.5;
    }

    // Subtle bazaar conversation bursts in Gol Bazar / Civic Centre / Sadar
    this.chatterTimer -= dt;
    if (this.chatterTimer <= 0) {
      if (mix.market > 0.35 && state.nightFactor < 0.72 && state.rainIntensity < 0.5) {
        this.playMarketChatter();
      }
      this.chatterTimer = 1.4 + Math.random() * 2.2;
    }

    // Optional original ambient background music scheduler
    if (this.musicPadGain) {
      const musicOn = this.settings.musicTrack !== 'off';
      this.musicPadGain.gain.setTargetAtTime(musicOn ? 0.36 : 0, now, 0.25);
      if (musicOn) {
        this.musicTimer -= dt;
        if (this.musicTimer <= 0) {
          this.playMusicPluck(this.settings.musicTrack);
          this.musicTimer = this.settings.musicTrack === 'breeze' ? 2.4 : 2.9;
        }
      }
    }
  }

  public dispose(): void {
    this.disposed = true;
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.onVisibilityChange);
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
