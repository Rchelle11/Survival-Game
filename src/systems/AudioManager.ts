/**
 * Fully procedural audio using the Web Audio API — no external sound files,
 * so every sound is original and license-free.
 */
export type Sfx =
  | 'click'
  | 'jump'
  | 'land'
  | 'coin'
  | 'fall'
  | 'splash'
  | 'zap'
  | 'hit'
  | 'warning'
  | 'checkpoint'
  | 'victory'
  | 'gameover'
  | 'dash'
  | 'unlock';

class AudioManagerImpl {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private musicTimer: number | undefined;
  private musicStep = 0;
  private nextNoteTime = 0;
  private musicOn = false;
  private noiseBuffer: AudioBuffer | null = null;
  private volumes = { music: 0.5, sfx: 0.8, muted: false };
  private lastPlayed: Partial<Record<Sfx, number>> = {};

  /** Must be called from a user gesture (browsers block audio until then). */
  unlock() {
    if (!this.ctx) {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.connect(this.master);
      this.musicGain = this.ctx.createGain();
      this.musicGain.connect(this.master);
      const len = this.ctx.sampleRate * 0.6;
      this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.applyVolumes();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  setVolumes(music: number, sfx: number, muted: boolean) {
    this.volumes = { music, sfx, muted };
    this.applyVolumes();
  }

  private applyVolumes() {
    if (!this.master || !this.sfxGain || !this.musicGain || !this.ctx) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.volumes.muted ? 0 : 1, t, 0.02);
    this.sfxGain.gain.setTargetAtTime(this.volumes.sfx * 0.6, t, 0.02);
    this.musicGain.gain.setTargetAtTime(this.volumes.music * 0.22, t, 0.05);
  }

  private tone(freq: number, dur: number, type: OscillatorType, vol: number, slideTo?: number, delay = 0) {
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private noise(dur: number, vol: number, filterFreq: number, filterType: BiquadFilterType = 'lowpass', sweepTo?: number) {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = filterType;
    f.frequency.setValueAtTime(filterFreq, t);
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.sfxGain);
    src.start(t);
    src.stop(t + dur);
  }

  play(name: Sfx) {
    if (!this.ctx) return;
    // simple rate limit so a sound can't stack up in a single frame
    const now = performance.now();
    if (now - (this.lastPlayed[name] ?? 0) < 45) return;
    this.lastPlayed[name] = now;
    switch (name) {
      case 'click':
        this.tone(660, 0.07, 'triangle', 0.25, 880);
        break;
      case 'jump':
        this.tone(320, 0.18, 'square', 0.12, 720);
        break;
      case 'land':
        this.noise(0.09, 0.25, 600);
        break;
      case 'dash':
        this.noise(0.22, 0.3, 1800, 'bandpass', 400);
        break;
      case 'coin':
        this.tone(988, 0.08, 'square', 0.12);
        this.tone(1319, 0.18, 'square', 0.12, undefined, 0.07);
        break;
      case 'fall':
        this.tone(600, 0.6, 'triangle', 0.25, 120);
        break;
      case 'splash':
        this.noise(0.6, 0.5, 2500, 'lowpass', 300);
        break;
      case 'zap':
        this.tone(1200, 0.3, 'sawtooth', 0.15, 80);
        this.noise(0.2, 0.2, 4000, 'highpass');
        break;
      case 'hit':
        this.tone(160, 0.15, 'square', 0.25, 60);
        this.noise(0.12, 0.3, 900);
        break;
      case 'warning':
        this.tone(880, 0.1, 'square', 0.08);
        break;
      case 'checkpoint':
        [523, 659, 784].forEach((f, i) => this.tone(f, 0.18, 'triangle', 0.22, undefined, i * 0.08));
        break;
      case 'unlock':
        [659, 880, 1175].forEach((f, i) => this.tone(f, 0.16, 'square', 0.12, undefined, i * 0.06));
        break;
      case 'victory':
        [523, 659, 784, 1047, 784, 1047].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.25, undefined, i * 0.12));
        break;
      case 'gameover':
        [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.32, 'triangle', 0.25, undefined, i * 0.2));
        break;
    }
  }

  // ---------- background music: a cheerful procedural loop ----------
  private static MELODY = [
    72, 0, 76, 79, 77, 76, 74, 0, 71, 0, 74, 77, 76, 74, 72, 0,
    72, 0, 76, 79, 81, 79, 77, 76, 74, 76, 77, 74, 72, 0, 0, 0,
  ];
  private static BASS = [48, 48, 55, 55, 53, 53, 55, 55];
  private static midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

  startMusic() {
    if (!this.ctx || this.musicOn) return;
    this.musicOn = true;
    this.nextNoteTime = this.ctx.currentTime + 0.1;
    this.musicStep = 0;
    const schedule = () => {
      if (!this.ctx || !this.musicGain) return;
      const stepDur = 0.16;
      while (this.nextNoteTime < this.ctx.currentTime + 0.3) {
        const step = this.musicStep;
        const m = AudioManagerImpl.MELODY[step % AudioManagerImpl.MELODY.length];
        if (m) this.musicNote(AudioManagerImpl.midi(m), stepDur * 0.9, 'triangle', 0.5, this.nextNoteTime);
        if (step % 4 === 0) {
          const b = AudioManagerImpl.BASS[(step / 4) % AudioManagerImpl.BASS.length];
          this.musicNote(AudioManagerImpl.midi(b), stepDur * 3.5, 'sine', 0.8, this.nextNoteTime);
        }
        if (step % 2 === 0) this.musicHat(this.nextNoteTime);
        this.nextNoteTime += stepDur;
        this.musicStep++;
      }
    };
    schedule();
    this.musicTimer = window.setInterval(schedule, 100);
  }

  stopMusic() {
    this.musicOn = false;
    if (this.musicTimer !== undefined) window.clearInterval(this.musicTimer);
    this.musicTimer = undefined;
  }

  private musicNote(freq: number, dur: number, type: OscillatorType, vol: number, t: number) {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.musicGain);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  private musicHat(t: number) {
    if (!this.ctx || !this.musicGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 7000;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.15, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    src.connect(f).connect(g).connect(this.musicGain);
    src.start(t);
    src.stop(t + 0.06);
  }

  suspend() {
    if (this.ctx && this.ctx.state === 'running') void this.ctx.suspend();
  }
  resume() {
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
  }
}

export const AudioManager = new AudioManagerImpl();
