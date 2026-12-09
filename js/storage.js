/**
 * Meowmory - Storage Service
 * Sesuai spesifikasi TDD Bagian 9
 */

import { GameOverReason, isValidNickname } from './state.js';

const STORAGE_KEY = 'meowmory:v1:profile';
const HISTORY_KEY = 'meowmory:v1:history';
const MAX_HISTORY_ENTRIES = 12;
const CURRENT_SCHEMA_VERSION = 1;
const CURRENT_RULES_VERSION = '1.0';

export function createDefaultProfile() {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    rulesVersion: CURRENT_RULES_VERSION,
    nickname: 'Mochi',
    soundEnabled: true,
    bestScore: null,
    bestClearTime: null,
    lastResult: null
  };
}

/**
 * Validasi objek profil dari storage
 */
function isValidTimeRecord(record) {
  return record !== null && typeof record === 'object' && isValidNickname(record.nickname) &&
    Number.isInteger(record.elapsedMs) && record.elapsedMs >= 0 && record.elapsedMs <= 420000 &&
    typeof record.recordedAt === 'string' && Number.isFinite(Date.parse(record.recordedAt));
}

function isValidResult(record, requireReason) {
  if (!isValidTimeRecord(record) || !Number.isInteger(record.score) || record.score < 0 || record.score > 3900) {
    return false;
  }
  const hasReason = requireReason || record.reason !== undefined;
  if (record.outcome === 'victory') {
    return record.stagesCleared === 3 && (!hasReason || record.reason === GameOverReason.COMPLETED);
  }
  return record.outcome === 'game_over' && Number.isInteger(record.stagesCleared) &&
    record.stagesCleared >= 0 && record.stagesCleared < 3 &&
    (!hasReason || [GameOverReason.WRONG_CARD, GameOverReason.TIMEOUT].includes(record.reason));
}

function isValidProfile(data) {
  return data !== null && typeof data === 'object' &&
    data.schemaVersion === CURRENT_SCHEMA_VERSION && data.rulesVersion === CURRENT_RULES_VERSION &&
    isValidNickname(data.nickname) && typeof data.soundEnabled === 'boolean' &&
    (data.bestScore === null || isValidResult(data.bestScore, false)) &&
    (data.bestClearTime === null || isValidTimeRecord(data.bestClearTime)) &&
    (data.lastResult === null || isValidResult(data.lastResult, true));
}

export class StorageService {
  constructor(storage) {
    this.memoryProfile = createDefaultProfile();
    this.memoryHistory = [];
    this.isStorageAvailable = false;
    try {
      this.storage = storage ?? globalThis.localStorage;
      const testKey = '__meowmory_test__';
      this.storage.setItem(testKey, '1');
      this.storage.removeItem(testKey);
      this.isStorageAvailable = true;
    } catch {
      // Rekor sementara tetap dapat dipakai selama halaman terbuka.
    }
  }

  loadProfile() {
    if (!this.isStorageAvailable) {
      return { ...this.memoryProfile };
    }

    let raw;
    try {
      raw = this.storage.getItem(STORAGE_KEY);
    } catch {
      this.isStorageAvailable = false;
      return { ...this.memoryProfile };
    }

    try {
      const parsed = JSON.parse(raw);
      this.memoryProfile = isValidProfile(parsed) ? parsed : createDefaultProfile();
    } catch {
      this.memoryProfile = createDefaultProfile();
    }
    return { ...this.memoryProfile };
  }

  saveProfile(profile) {
    this.memoryProfile = { ...profile };
    if (!this.isStorageAvailable) return false;

    try {
      this.storage.setItem(STORAGE_KEY, JSON.stringify(profile));
      return true;
    } catch {
      this.isStorageAvailable = false;
      return false;
    }
  }

  loadHistory() {
    if (!this.isStorageAvailable) return this.memoryHistory.map(entry => ({ ...entry }));

    let raw;
    try {
      raw = this.storage.getItem(HISTORY_KEY);
    } catch {
      this.isStorageAvailable = false;
      return this.memoryHistory.map(entry => ({ ...entry }));
    }

    try {
      const parsed = JSON.parse(raw);
      this.memoryHistory = Array.isArray(parsed)
        ? parsed.filter(entry => isValidResult(entry, true)).slice(0, MAX_HISTORY_ENTRIES)
        : [];
    } catch {
      this.memoryHistory = [];
    }
    return this.memoryHistory.map(entry => ({ ...entry }));
  }

  saveHistory(history) {
    this.memoryHistory = history.slice(0, MAX_HISTORY_ENTRIES).map(entry => ({ ...entry }));
    if (!this.isStorageAvailable) return false;

    try {
      this.storage.setItem(HISTORY_KEY, JSON.stringify(this.memoryHistory));
      return true;
    } catch {
      this.isStorageAvailable = false;
      return false;
    }
  }

  /**
   * Menyimpan hasil sesi permainan dan memperbarui rekor terbaik
   * sesuai aturan TDD U05 & Bagian 9.
   */
  recordResult(result) {
    const profile = this.loadProfile();
    const recordedAt = new Date().toISOString();

    const formattedResult = {
      nickname: result.nickname,
      score: Math.max(0, Math.min(3900, Math.floor(result.score || 0))),
      outcome: result.outcome, // 'victory' | 'game_over'
      reason: result.reason,   // 'completed' | 'wrong_card' | 'timeout'
      stagesCleared: result.stagesCleared || 0,
      elapsedMs: Math.max(0, Math.min(420000, Math.floor(result.elapsedMs || 0))),
      recordedAt
    };

    profile.lastResult = formattedResult;
    this.saveHistory([formattedResult, ...this.loadHistory()].slice(0, MAX_HISTORY_ENTRIES));

    // Evaluasi Best Score
    let isNewBestScore = false;
    if (!profile.bestScore) {
      profile.bestScore = formattedResult;
      isNewBestScore = true;
    } else {
      const prev = profile.bestScore;
      const isHigherScore = formattedResult.score > prev.score;
      const isTieWithBetterVictory =
        formattedResult.score === prev.score &&
        formattedResult.outcome === 'victory' &&
        prev.outcome !== 'victory';
      const isTieWithMoreStages =
        formattedResult.score === prev.score &&
        formattedResult.outcome === prev.outcome &&
        formattedResult.stagesCleared > prev.stagesCleared;
      const isTieWithFasterTime =
        formattedResult.score === prev.score &&
        formattedResult.outcome === prev.outcome &&
        formattedResult.stagesCleared === prev.stagesCleared &&
        formattedResult.elapsedMs < prev.elapsedMs;

      if (isHigherScore || isTieWithBetterVictory || isTieWithMoreStages || isTieWithFasterTime) {
        profile.bestScore = formattedResult;
        isNewBestScore = true;
      }
    }

    // Evaluasi Best Clear Time (hanya untuk Victory)
    let isNewBestTime = false;
    if (formattedResult.outcome === 'victory') {
      const timeRecord = {
        nickname: formattedResult.nickname,
        elapsedMs: formattedResult.elapsedMs,
        recordedAt
      };

      if (!profile.bestClearTime || formattedResult.elapsedMs < profile.bestClearTime.elapsedMs) {
        profile.bestClearTime = timeRecord;
        isNewBestTime = true;
      }
    }

    this.saveProfile(profile);

    return {
      profile,
      isNewBestScore,
      isNewBestTime
    };
  }
}
