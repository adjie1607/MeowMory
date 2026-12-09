/**
 * Meowmory - Stage Manager
 * Sesuai spesifikasi TDD Bagian 7
 */

/**
 * Pengacakan array menggunakan algoritma Fisher-Yates
 * @template T
 * @param {T[]} array 
 * @param {() => number} rng Generator angka acak (default Math.random)
 * @returns {T[]} Array baru hasil pengacakan
 */
export function shuffle(array, rng = Math.random) {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export class StageManager {
  /**
   * Membangun board 9 kartu dan target misi untuk suatu stage
   * 
   * @param {Object} stageConfig Konfigurasi stage { id, durationMs, targetCount }
   * @param {Array} catalog Daftar seluruh kartu yang tersedia (minimal 9 kartu)
   * @param {() => number} rng Fungsi acak (untuk testing injeksi atau Math.random)
   * @returns {{ board: string[], targetIds: string[], targetIndex: number }}
   */
  static buildStage(stageConfig, catalog, rng = Math.random) {
    if (!catalog || catalog.length < 9) {
      throw new Error(`Katalog kartu tidak mencukupi (minimal 9 kartu, tersedia ${catalog?.length || 0})`);
    }

    const ids = catalog.map(card => card?.id);
    if (ids.some(id => typeof id !== 'string' || !id.trim()) || new Set(ids).size !== ids.length) {
      throw new Error('Setiap kartu harus memiliki ID yang unik.');
    }
    if (catalog.some(card => typeof card.clue !== 'string' || !card.clue.trim())) {
      throw new Error('Setiap kartu harus memiliki petunjuk.');
    }

    if (!Number.isInteger(stageConfig?.targetCount) || stageConfig.targetCount < 1 || stageConfig.targetCount > 9) {
      throw new Error(`Target kartu stage tidak valid: ${stageConfig?.targetCount}`);
    }

    // 1. Acak salinan katalog dan ambil tepat 9 kartu
    const shuffledCatalog = shuffle(catalog, rng);
    const selectedCards = shuffledCatalog.slice(0, 9);
    const board = selectedCards.map(card => card.id);

    // 2. Acak salinan board untuk mengambil targetCount kartu target unik
    const shuffledBoard = shuffle(board, rng);
    const targetIds = shuffledBoard.slice(0, stageConfig.targetCount);

    return {
      board,
      targetIds,
      targetIndex: 0
    };
  }
}
