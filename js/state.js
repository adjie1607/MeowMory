/**
 * Meowmory - Game State Definitions
 * Sesuai spesifikasi TDD Bagian 5 & 6
 */

export const GameStatus = Object.freeze({
  BOOT: 'BOOT',
  LOAD_ERROR: 'LOAD_ERROR',
  MENU: 'MENU',
  STAGE_READY: 'STAGE_READY',
  MEMORIZING: 'MEMORIZING',
  PLAYING: 'PLAYING',
  STAGE_CLEAR: 'STAGE_CLEAR',
  VICTORY: 'VICTORY',
  GAME_OVER: 'GAME_OVER'
});

export const GameOverReason = Object.freeze({
  WRONG_CARD: 'wrong_card',
  TIMEOUT: 'timeout',
  COMPLETED: 'completed'
});

export function isValidNickname(nickname) {
  if (typeof nickname !== 'string') return false;
  const length = [...nickname.trim()].length;
  return length >= 1 && length <= 20;
}

/**
 * Membuat objek state sesi baru
 */
export function createInitialState() {
  return {
    runId: null,
    stageToken: 0,
    status: GameStatus.BOOT,
    stageId: 1,
    board: [], // 9 ID kartu pada posisi 0..8
    targetIds: [], // Daftar ID yang harus dicari pada stage ini
    targetIndex: 0, // Indeks target aktif dalam targetIds
    selectedIds: new Set(), // ID kartu yang sudah benar dipilih
    score: 0,
    stageResults: [], // { stageId, elapsedMs, correctCount, bonus, completed }
    nickname: 'Player',
    resultCommitted: false
  };
}
