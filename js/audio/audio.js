// Procedural Web Audio API sound synthesizer (zero external audio files needed)

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.appActive = true;
    this.lastFlameTime = 0;
  }

  ensureContext() {
    if (this.muted || !this.appActive || typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setAppActive(active) {
    if (this.appActive === active) return;
    this.appActive = active;
    // Drop scheduled sounds rather than playing a stale queue after resuming.
    if (!active && this.ctx) {
      const old = this.ctx;
      this.ctx = null;
      old.close?.().catch(()=>{});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playTone(freq, endFreq, duration, type = "square", volume = 0.12) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playNoise(duration, volume = 0.14, lowpassFreq = 1800) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.45));
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(lowpassFreq, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  playShot(weaponId) {
    switch (weaponId) {
      case "silenced":
        this.playNoise(0.055, 0.06, 2600);
        this.playTone(520, 180, 0.05, "triangle", 0.05);
        break;
      case "smg":
      case "minigun":
        this.playNoise(0.05, 0.1, 2200);
        this.playTone(300, 95, 0.045, "sawtooth", 0.07);
        break;
      case "pump":
      case "sawedoff":
        this.playNoise(0.18, 0.22, 1100);
        this.playTone(150, 38, 0.16, "sawtooth", 0.16);
        break;
      case "sniper":
        this.playNoise(0.22, 0.24, 3000);
        this.playTone(460, 55, 0.2, "sawtooth", 0.15);
        break;
      case "rpg":
        this.playNoise(0.28, 0.18, 900);
        this.playTone(200, 90, 0.26, "sawtooth", 0.12);
        break;
      case "flamethrower": {
        const now = performance.now();
        if (now - this.lastFlameTime > 85) {
          this.lastFlameTime = now;
          this.playNoise(0.11, 0.08, 700);
        }
        break;
      }
      case "m4":
        this.playNoise(0.08, 0.13, 2100);
        this.playTone(340, 95, 0.075, "square", 0.09);
        break;
      default:
        this.playNoise(0.09, 0.12, 1900);
        this.playTone(380, 110, 0.08, "triangle", 0.1);
        break;
    }
  }

  playExplosion() {
    this.playNoise(0.45, 0.3, 600);
    this.playTone(110, 24, 0.42, "sawtooth", 0.22);
  }

  playCash() {
    this.playTone(680, 1040, 0.09, "sine", 0.1);
  }

  playUiClick() {
    this.playTone(540, 720, 0.04, "triangle", 0.06);
  }
}

export const audio = new SoundEngine();
