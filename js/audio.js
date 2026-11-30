(function () {
  const TA = (window.TypingArcade = window.TypingArcade || {});

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.enabled = true;
      this.volume = 0.65;
      this.noiseBuffer = null;
    }

    ensureContext() {
      if (!this.enabled) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    setEnabled(val) {
      this.enabled = Boolean(val);
    }

    setVolume(val) {
      this.volume = Math.max(0, Math.min(1, Number(val) || 0));
    }

    playTone({ freq = 440, endFreq = null, duration = 0.08, type = "sine", gain = 0.2, delay = 0 }) {
      const ctx = this.ensureContext();
      if (!ctx || this.volume <= 0.01) return;

      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }

      const scaledGain = Math.max(0.0001, gain * this.volume);
      amp.gain.setValueAtTime(scaledGain, now);
      amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(amp);
      amp.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.01);
    }

    playKeyHit(combo = 0) {
      const step = Math.min(combo, 28);
      const baseFreq = 360 + step * 14;
      this.playTone({
        freq: baseFreq,
        endFreq: baseFreq * 1.28,
        duration: 0.055,
        type: "triangle",
        gain: 0.14,
      });
    }

    playKeyError() {
      this.playTone({
        freq: 150,
        endFreq: 75,
        duration: 0.12,
        type: "sawtooth",
        gain: 0.16,
      });
    }

    playWordComplete(isBonus = false) {
      if (isBonus) {
        this.playTone({ freq: 523.25, duration: 0.09, type: "triangle", gain: 0.18, delay: 0 });
        this.playTone({ freq: 659.25, duration: 0.09, type: "triangle", gain: 0.18, delay: 0.05 });
        this.playTone({ freq: 783.99, duration: 0.14, type: "triangle", gain: 0.2, delay: 0.1 });
        this.playTone({ freq: 1046.5, duration: 0.2, type: "sine", gain: 0.22, delay: 0.15 });
      } else {
        this.playTone({ freq: 540, endFreq: 860, duration: 0.09, type: "sine", gain: 0.16 });
      }
    }

    playExplosion(isBoss = false) {
      const ctx = this.ensureContext();
      if (!ctx || this.volume <= 0.01) return;

      const dur = isBoss ? 0.45 : 0.22;
      if (!this.noiseBuffer) {
        const len = Math.floor(ctx.sampleRate * 0.5);
        this.noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = Math.random() * 2 - 1;
        }
      }

      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(isBoss ? 900 : 1200, ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(90, ctx.currentTime + dur);

      const amp = ctx.createGain();
      amp.gain.setValueAtTime(Math.max(0.001, (isBoss ? 0.34 : 0.2) * this.volume), ctx.currentTime);
      amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);

      src.connect(filter);
      filter.connect(amp);
      amp.connect(ctx.destination);
      src.start();
      src.stop(ctx.currentTime + dur);

      this.playTone({
        freq: isBoss ? 120 : 160,
        endFreq: 38,
        duration: dur,
        type: "sine",
        gain: isBoss ? 0.3 : 0.18,
      });
    }

    playNova() {
      this.playTone({ freq: 220, endFreq: 1320, duration: 0.35, type: "sawtooth", gain: 0.22 });
      this.playTone({ freq: 440, endFreq: 110, duration: 0.48, type: "sine", gain: 0.26, delay: 0.08 });
    }

    playPlayerHit() {
      this.playTone({ freq: 190, endFreq: 65, duration: 0.22, type: "square", gain: 0.2 });
    }

    playLevelUp() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, idx) => {
        this.playTone({ freq: f, duration: 0.15, type: "triangle", gain: 0.2, delay: idx * 0.07 });
      });
    }

    playBossAlert() {
      this.playTone({ freq: 290, endFreq: 210, duration: 0.18, type: "sawtooth", gain: 0.2, delay: 0 });
      this.playTone({ freq: 290, endFreq: 210, duration: 0.18, type: "sawtooth", gain: 0.2, delay: 0.24 });
    }
  }

  TA.Audio = new SoundEngine();
})();
