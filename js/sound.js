// TypePulse Sound Engine
class SoundEngine {
  constructor() {
    this.audioContext = null;
    this.audioBuffer = null;
    this.soundEnabled = true;
    this.volume = 0.5;
    this.faahAudio = null;
    this.faahEnabled = false;
    this.initialized = false;

    // Load sound preference from localStorage
    const savedSound = localStorage.getItem("typepulse_sound");
    if (savedSound !== null) {
      this.soundEnabled = savedSound === "true";
    }
    const savedVol = localStorage.getItem("typepulse_volume");
    if (savedVol !== null) {
      this.volume = Math.max(0, Math.min(1, parseFloat(savedVol)));
    }
  }

  init() {
    if (this.initialized) return;
    this.initialized = true;

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.audioContext = new AudioCtx();
        this.loadAudioSprite();
      }
    } catch (e) {
      console.warn("Web Audio API not supported", e);
    }

    // Auto resume on first interaction
    const unlockAudio = () => {
      if (this.audioContext && this.audioContext.state === "suspended") {
        this.audioContext.resume();
      }
    };
    window.addEventListener("keydown", unlockAudio, { once: true });
    window.addEventListener("pointerdown", unlockAudio, { once: true });
  }

  async loadAudioSprite() {
    try {
      const response = await fetch("sounds/sound.ogg");
      if (!response.ok) throw new Error("Failed to fetch sound.ogg");
      const arrayBuffer = await response.arrayBuffer();
      this.audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer);
    } catch (err) {
      console.info("Using synthesized mechanical audio fallback", err);
    }
  }

  playDown(keyCode) {
    if (!this.soundEnabled || this.volume <= 0) return;
    this.init();

    if (this.audioContext && this.audioContext.state === "suspended") {
      this.audioContext.resume();
    }

    if (this.audioContext && this.audioBuffer && typeof SOUND_DEFINES_DOWN !== "undefined") {
      const def = SOUND_DEFINES_DOWN[keyCode] || SOUND_DEFINES_DOWN.KeyA;
      if (def) {
        const [startMs, durationMs] = def;
        this.playBufferSlice(startMs / 1000, durationMs / 1000);
        return;
      }
    }

    // Synthesized mechanical key click fallback
    this.playSynthClick(true);
  }

  playUp(keyCode) {
    if (!this.soundEnabled || this.volume <= 0) return;
    this.init();

    if (this.audioContext && this.audioBuffer && typeof SOUND_DEFINES_UP !== "undefined") {
      const def = SOUND_DEFINES_UP[keyCode] || SOUND_DEFINES_UP.KeyA;
      if (def) {
        const [startMs, durationMs] = def;
        this.playBufferSlice(startMs / 1000, durationMs / 1000);
        return;
      }
    }

    this.playSynthClick(false);
  }

  playBufferSlice(startTimeSec, durationSec) {
    try {
      const source = this.audioContext.createBufferSource();
      const gainNode = this.audioContext.createGain();

      source.buffer = this.audioBuffer;
      gainNode.gain.value = this.volume;

      source.connect(gainNode);
      gainNode.connect(this.audioContext.destination);

      source.start(0, startTimeSec, durationSec);
    } catch (e) {
      // ignore playback errors
    }
  }

  playSynthClick(isDown) {
    if (!this.audioContext) return;
    try {
      const ctx = this.audioContext;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      const freq = isDown ? 380 + Math.random() * 80 : 520 + Math.random() * 80;
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime);

      const now = ctx.currentTime;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(this.volume * 0.25, now + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.05);
    } catch (e) {
      // ignore
    }
  }

  playWrong() {
    if (!this.faahEnabled || !this.soundEnabled) return;
    try {
      if (!this.faahAudio) {
        this.faahAudio = new Audio("sounds/fahhhhh.mp3");
      }
      this.faahAudio.volume = this.volume;
      this.faahAudio.currentTime = 0;
      this.faahAudio.play().catch(() => {});
    } catch (e) {}
  }

  setSoundEnabled(enabled) {
    this.soundEnabled = enabled;
    localStorage.setItem("typepulse_sound", String(enabled));
  }

  setVolume(vol) {
    this.volume = Math.max(0, Math.min(1, vol));
    localStorage.setItem("typepulse_volume", String(this.volume));
  }
}

const soundManager = new SoundEngine();
