/**
 * Meowmory - Timer Service
 * Sesuai spesifikasi TDD Bagian 8 & Usulan U06
 * Menggunakan kombinasi performance.now() dan Date.now() untuk akurasi tinggi
 * serta ketahanan terhadap perpindahan tab dan mode sleep.
 */

export class TimerService {
  constructor({ now = () => performance.now(), wallNow = () => Date.now() } = {}) {
    this.now = now;
    this.wallNow = wallNow;
    this.reset();
  }

  reset() {
    this.durationMs = 0;
    this.monoStart = 0;
    this.wallStart = 0;
    this.previousElapsed = 0;
    this.isRunning = false;
  }

  /**
   * Memulai timer dengan durasi tertentu
   * @param {number} durationMs 
   */
  start(durationMs) {
    this.durationMs = durationMs;
    this.monoStart = this.now();
    this.wallStart = this.wallNow();
    this.previousElapsed = 0;
    this.isRunning = true;

    return this.sample();
  }

  /**
   * Mengambil sampel kondisi waktu saat ini
   */
  sample() {
    if (!this.isRunning) {
      const remaining = Math.max(0, this.durationMs - this.previousElapsed);
      return {
        elapsedMs: this.previousElapsed,
        remainingMs: remaining,
        durationMs: this.durationMs,
        ratio: this.durationMs > 0 ? remaining / this.durationMs : 0,
        isExpired: remaining <= 0
      };
    }

    const monoElapsed = this.now() - this.monoStart;
    const wallElapsed = this.wallNow() - this.wallStart;

    const elapsedMs = Math.min(
      this.durationMs,
      Math.max(this.previousElapsed, monoElapsed, wallElapsed)
    );

    const remainingMs = Math.max(0, this.durationMs - elapsedMs);
    this.previousElapsed = elapsedMs;

    return {
      elapsedMs,
      remainingMs,
      durationMs: this.durationMs,
      ratio: this.durationMs > 0 ? remainingMs / this.durationMs : 0,
      isExpired: remainingMs <= 0
    };
  }

  /**
   * Menghentikan timer dan mengembalikan sampel akhir
   */
  stop(finalSample = this.sample()) {
    this.previousElapsed = finalSample.elapsedMs;
    this.isRunning = false;
    return finalSample;
  }

  /**
   * Format milidetik ke string "MM:SS" (dengan pembulatan ceil detik untuk HUD)
   */
  static formatMmSs(ms) {
    const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(minutes)}:${pad(seconds)}`;
  }
}
