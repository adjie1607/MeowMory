/**
 * Meowmory - Audio Manager
 * Sesuai spesifikasi TDD Bagian 4 & 10
 * 
 * Memutar musik dan efek dari berkas audio, dengan Web Audio API untuk efek UI.
 */

export class AudioManager {
  constructor() {
    this.soundEnabled = true;
    this.audioCtx = null;
    this.audioBuffers = new Map();
    this.isInitialized = false;
    this.musicRequested = false;
    this.failedMedia = new WeakSet();
    this.backgroundMusic = this.createMedia('./assets/audio/bgm.mp3', { loop: true, volume: 0.24 });
    this.victoryTrack = this.createMedia('./assets/audio/win.mp3');
    this.defeatTrack = this.createMedia('./assets/audio/lose.wav');
  }

  createMedia(src, { loop = false, volume = 1 } = {}) {
    if (typeof Audio === 'undefined') return null;
    try {
      const media = new Audio(src);
      media.preload = 'auto';
      media.loop = loop;
      media.volume = volume;
      media.addEventListener('error', () => this.failedMedia.add(media), { once: true });
      return media;
    } catch {
      return null;
    }
  }

  /**
   * Inisialisasi AudioContext setelah interaksi pengguna (misal tombol Play)
   */
  init() {
    if (this.isInitialized) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        this.audioCtx = new AudioContextClass();
        this.isInitialized = true;
      }
    } catch (err) {
      console.warn('Web Audio API tidak didukung:', err);
    }
  }

  setSoundEnabled(enabled) {
    this.soundEnabled = Boolean(enabled);
    if (!this.soundEnabled) {
      for (const media of [this.backgroundMusic, this.victoryTrack, this.defeatTrack]) {
        if (!media) continue;
        media.pause();
        try {
          media.currentTime = 0;
        } catch {
          // Posisi audio dapat belum tersedia sebelum metadata dimuat.
        }
      }
    } else if (this.musicRequested) {
      this.resumeContextIfNeeded();
      this.playBackgroundMusic();
    }
  }

  startMusic() {
    this.musicRequested = true;
    this.resumeContextIfNeeded();
    this.playBackgroundMusic();
  }

  stopMusic() {
    this.musicRequested = false;
    this.backgroundMusic?.pause();
    if (this.backgroundMusic) this.backgroundMusic.currentTime = 0;
  }

  playBackgroundMusic() {
    if (!this.soundEnabled || !this.musicRequested || !this.backgroundMusic || this.failedMedia.has(this.backgroundMusic)) return;
    try {
      const playback = this.backgroundMusic.play();
      playback?.catch(() => {});
    } catch {
      // Musik bersifat opsional; kegagalannya tidak menghentikan sesi permainan.
    }
  }

  playMedia(media, fallback) {
    if (!this.soundEnabled) return;
    this.resumeContextIfNeeded();
    if (!media || this.failedMedia.has(media)) {
      fallback();
      return;
    }

    try {
      media.currentTime = 0;
      const playback = media.play();
      playback?.catch(() => fallback());
    } catch {
      fallback();
    }
  }

  playVictory() {
    this.playMedia(this.victoryTrack, () => this.playMeow());
  }

  playDefeat() {
    this.playMedia(this.defeatTrack, () => this.playWrong());
  }

  resumeContextIfNeeded() {
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
  }

  /**
   * Putar efek suara kucing mengeong (Meow)
   */
  playMeow() {
    if (!this.soundEnabled) return;
    this.resumeContextIfNeeded();
    if (!this.audioCtx) return;

    try {
      const now = this.audioCtx.currentTime;
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();

      osc.type = 'sine';
      // Pitch bend meow (naik lalu turun perlahan)
      osc.frequency.setValueAtTime(450, now);
      osc.frequency.exponentialRampToValueAtTime(850, now + 0.14);
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.45);

      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(0.2, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);

      osc.connect(gain);
      gain.connect(this.audioCtx.destination);

      osc.start(now);
      osc.stop(now + 0.5);
    } catch (err) {
      console.warn('Audio meow gagal diputar:', err);
    }
  }

  /**
   * Putar efek suara pilihan benar (Cheerful high ding)
   */
  playCorrect() {
    if (!this.soundEnabled) return;
    this.resumeContextIfNeeded();
    if (!this.audioCtx) return;

    try {
      const now = this.audioCtx.currentTime;
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();

      osc.type = 'triangle';
      // Dua nada ceria cepat
      osc.frequency.setValueAtTime(587.33, now); // D5
      osc.frequency.setValueAtTime(880.00, now + 0.08); // A5

      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

      osc.connect(gain);
      gain.connect(this.audioCtx.destination);

      osc.start(now);
      osc.stop(now + 0.36);
    } catch (err) {
      console.warn('Audio correct gagal diputar:', err);
    }
  }

  /**
   * Putar efek suara pilihan salah (Buzzer lembut / thud)
   */
  playWrong() {
    if (!this.soundEnabled) return;
    this.resumeContextIfNeeded();
    if (!this.audioCtx) return;

    try {
      const now = this.audioCtx.currentTime;
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.linearRampToValueAtTime(90, now + 0.25);

      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

      osc.connect(gain);
      gain.connect(this.audioCtx.destination);

      osc.start(now);
      osc.stop(now + 0.3);
    } catch (err) {
      console.warn('Audio wrong gagal diputar:', err);
    }
  }

  /**
   * Putar efek klik antarmuka (Wood tap)
   */
  playClick() {
    if (!this.soundEnabled) return;
    this.resumeContextIfNeeded();
    if (!this.audioCtx) return;

    try {
      const now = this.audioCtx.currentTime;
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(700, now);
      osc.frequency.exponentialRampToValueAtTime(200, now + 0.04);

      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

      osc.connect(gain);
      gain.connect(this.audioCtx.destination);

      osc.start(now);
      osc.stop(now + 0.06);
    } catch (err) {
      console.warn('Audio click gagal diputar:', err);
    }
  }
}
