/**
 * Meowmory - Score Manager
 * Sesuai spesifikasi TDD Bagian 8 (Usulan U04)
 */

export const ScoreConfig = {
  CORRECT_CHOICE_POINTS: 100,
  MAX_STAGE_BONUS: 1000,
  THEORETICAL_MAX_SCORE: 3900
};

/**
 * Poin yang didapatkan untuk setiap pemilihan kartu yang benar
 */
export function pointsForCorrect() {
  return ScoreConfig.CORRECT_CHOICE_POINTS;
}

/**
 * Menghitung bonus kecepatan stage berdasarkan sisa waktu.
 * Rumus TDD: bonusStage = floor(1000 * remainingMs / durationMs)
 * 
 * @param {number} remainingMs Sisa waktu dalam milidetik
 * @param {number} durationMs Total durasi stage dalam milidetik
 * @returns {number} Bonus poin integer (0 - 1000)
 */
export function calculateStageBonus(remainingMs, durationMs) {
  if (!durationMs || durationMs <= 0) return 0;
  if (!remainingMs || remainingMs <= 0) return 0;
  
  const clampedRemaining = Math.min(durationMs, Math.max(0, remainingMs));
  const rawBonus = Math.floor((ScoreConfig.MAX_STAGE_BONUS * clampedRemaining) / durationMs);
  return Math.max(0, Math.min(ScoreConfig.MAX_STAGE_BONUS, rawBonus));
}
