/**
 * Meowmory - Game Controller
 * Sesuai spesifikasi TDD Bagian 4, 5, 7, dan 8
 */

import { GameStatus, GameOverReason, createInitialState, isValidNickname } from './state.js';
import { StageManager } from './stage-manager.js';
import { TimerService } from './timer.js';
import { pointsForCorrect, calculateStageBonus } from './score.js';

const STAGE_TRANSITION_MS = 500;

export class GameController {
  constructor({
    cardCatalog,
    cardBack,
    stagesConfig,
    uiController,
    storageService,
    audioManager,
    assetManager,
    timer = new TimerService(),
    browser = window
  }) {
    this.catalog = cardCatalog;
    this.cardBack = cardBack;
    this.stagesConfig = stagesConfig;
    this.ui = uiController;
    this.storage = storageService;
    this.audio = audioManager;
    this.assets = assetManager;

    this.timer = timer;
    this.browser = browser;
    this.state = createInitialState();
    this.runSequence = 0;
    this.animFrameId = null;
    this.stageTransitionId = null;

    this.setupVisibilityListener();
  }

  setupVisibilityListener() {
    const syncVisibleTimer = () => {
      if (this.browser.document.visibilityState === 'visible') this.updatePhaseTimer();
    };
    this.browser.document.addEventListener('visibilitychange', syncVisibleTimer);
    this.browser.addEventListener('pageshow', syncVisibleTimer);
  }

  /**
   * Booting awal aplikasi: memuat profil dan preload aset penting
   */
  async boot() {
    this.state.status = GameStatus.BOOT;
    this.ui.renderEmptyBoard();
    this.ui.setLoading(true);
    const profile = this.loadProfile();
    this.audio.setSoundEnabled(profile.soundEnabled);
    this.ui.renderMenuProfile(profile);

    try {
      await this.assets.preloadCriticalAssets(this.catalog, this.cardBack);
      this.state.status = GameStatus.MENU;
      this.ui.setLoading(false);
      this.ui.showScreen('menu');
    } catch (err) {
      console.error('Error saat memuat aset:', err);
      this.showLoadError(err);
    }
  }

  /**
   * Memulai sesi permainan baru
   * @param {string} nickname 
   */
  startRun(nickname) {
    if (![GameStatus.MENU, GameStatus.VICTORY, GameStatus.GAME_OVER].includes(this.state.status)) return false;

    if (!isValidNickname(nickname)) {
      this.ui.showNicknameError('Nama harus berupa 1-20 karakter.');
      return false;
    }
    const trimmed = nickname.trim();

    this.ui.clearNicknameError();
    this.audio.init(); // Inisialisasi AudioContext pada interaksi user
    this.audio.playClick();

    // Perbarui nickname di profil storage
    const profile = this.loadProfile();
    profile.nickname = trimmed;
    this.storage.saveProfile(profile);
    this.updateStorageNotice();

    // Reset state sesi
    this.clearScheduledWork();
    this.timer.reset();
    this.state = createInitialState();
    this.state.nickname = trimmed;
    this.state.runId = ++this.runSequence;

    if (!this.setupCurrentStage()) return false;
    this.audio.startMusic?.();
    this.startPreview();
    return true;
  }

  /**
   * Menyiapkan dan memulai stage aktif
   */
  setupCurrentStage() {
    const stageConfig = this.stagesConfig.find(s => s.id === this.state.stageId);

    try {
      if (!stageConfig || !Number.isInteger(stageConfig.durationMs) || stageConfig.durationMs <= 0 ||
          !Number.isInteger(stageConfig.previewMs) || stageConfig.previewMs <= 0) {
        throw new Error(`Durasi babak ${this.state.stageId} tidak valid.`);
      }
      const { board, targetIds, targetIndex } = StageManager.buildStage(stageConfig, this.catalog);
      Object.assign(this.state, { board, targetIds, targetIndex });
    } catch (error) {
      this.showLoadError(error);
      return false;
    }

    this.stageConfig = stageConfig;
    this.state.status = GameStatus.STAGE_READY;
    this.state.stageToken += 1;
    this.state.selectedIds.clear();

    this.ui.renderEmptyBoard();
    this.updateHUD();
    this.ui.showScreen('gameplay');
    this.ui.btnReveal.focus();
    return true;
  }

  showLoadError(error) {
    this.state.status = GameStatus.LOAD_ERROR;
    this.ui.setLoading(false, false);
    this.ui.showLoadError(error.message || 'Gagal memuat aset penting permainan.');
  }

  startPreview() {
    if (this.state.status !== GameStatus.STAGE_READY) return;

    this.state.status = GameStatus.MEMORIZING;
    this.ui.renderBoard(this.state);
    this.updateHUD();
    this.ui.phaseTitle.focus();
    this.ui.updateTimerUI(this.timer.start(this.stageConfig.previewMs));
    this.startTimerLoop();
  }

  updateHUD() {
    const profile = this.loadProfile();
    this.ui.renderHUD(this.state, this.stagesConfig.length, profile.bestScore?.score ?? 0);
  }

  loadProfile() {
    const profile = this.storage.loadProfile();
    this.updateStorageNotice();
    return profile;
  }

  updateStorageNotice() {
    this.ui.setStorageAvailable(this.storage.isStorageAvailable);
  }

  updatePhaseTimer() {
    const status = this.state.status;
    if (status !== GameStatus.MEMORIZING && status !== GameStatus.PLAYING) return false;

    const sample = this.timer.sample();
    this.ui.updateTimerUI(sample);
    if (!sample.isExpired) return true;

    if (status === GameStatus.PLAYING) {
      this.finishRun(GameOverReason.TIMEOUT, sample);
      return false;
    }

    if (this.browser.document.visibilityState !== 'visible') return true;

    this.state.status = GameStatus.PLAYING;
    this.ui.renderBoard(this.state);
    this.updateHUD();
    this.ui.updateTimerUI(this.timer.start(this.stageConfig.durationMs));
    return true;
  }

  startTimerLoop() {
    this.stopTimerLoop();
    const { runId, stageToken } = this.state;

    const loop = () => {
      if (!this.isCurrentStage(runId, stageToken)) return;
      this.animFrameId = null;
      if (this.updatePhaseTimer()) this.animFrameId = this.browser.requestAnimationFrame(loop);
    };

    this.animFrameId = this.browser.requestAnimationFrame(loop);
  }

  stopTimerLoop() {
    if (this.animFrameId !== null) {
      this.browser.cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
  }

  clearScheduledWork() {
    this.stopTimerLoop();
    this.browser.clearTimeout(this.stageTransitionId);
    this.stageTransitionId = null;
  }

  isCurrentStage(runId, stageToken) {
    return this.state.runId === runId && this.state.stageToken === stageToken;
  }

  /**
   * Jalur tunggal pemrosesan input pemilihan kartu
   * Sesuai alur TDD Bagian 7
   * 
   * @param {number} index Indeks kartu pada grid (0..8)
   */
  selectCard(index) {
    if (this.state.status !== GameStatus.PLAYING) return;

    // 1. Ambil sampel timer terlebih dahulu
    const clock = this.timer.sample();
    if (clock.isExpired) {
      this.finishRun(GameOverReason.TIMEOUT, clock);
      return;
    }

    // 2. Validasi index kartu
    if (!Number.isInteger(index) || index < 0 || index >= this.state.board.length) return;

    const cardId = this.state.board[index];
    if (!cardId) return;

    // 3. Abaikan jika kartu sudah dipilih benar sebelumnya
    if (this.state.selectedIds.has(cardId)) return;

    const currentTargetId = this.state.targetIds[this.state.targetIndex];

    // 4. Periksa apakah kartu yang dipilih benar sesuai petunjuk
    if (cardId !== currentTargetId) {
      // Salah memilih kartu -> Game Over langsung (Sesuai Keputusan TDD U01)
      if (this.audio.playDefeat) this.audio.playDefeat();
      else this.audio.playWrong();
      this.ui.markWrongCard(index);
      this.finishRun(GameOverReason.WRONG_CARD, clock);
      return;
    }

    // 5. Kartu Benar!
    this.state.selectedIds.add(cardId);
    this.state.targetIndex += 1;
    this.state.score += pointsForCorrect();

    const stageCleared = this.state.targetIndex === this.state.targetIds.length;
    if (stageCleared) this.completeStage(clock);

    this.audio.playCorrect();
    this.ui.revealSelectedCard(index, cardId);
    if (stageCleared) this.ui.lockBoard();
    this.updateHUD();
  }

  completeStage(clock) {
    this.stopTimerLoop();
    this.timer.stop(clock);
    this.state.status = GameStatus.STAGE_CLEAR;

    const { runId, stageToken, stageId, targetIndex } = this.state;
    const bonus = calculateStageBonus(clock.remainingMs, clock.durationMs);
    this.state.score += bonus;
    this.state.stageResults.push({ stageId, elapsedMs: clock.elapsedMs, correctCount: targetIndex, bonus, completed: true });

    this.stageTransitionId = this.browser.setTimeout(() => {
      if (!this.isCurrentStage(runId, stageToken) || this.state.status !== GameStatus.STAGE_CLEAR) return;
      this.stageTransitionId = null;
      if (stageId < this.stagesConfig.length) {
        this.state.stageId += 1;
        this.setupCurrentStage();
      } else {
        this.finishRun(GameOverReason.COMPLETED);
      }
    }, STAGE_TRANSITION_MS);
  }

  /**
   * Mengakhiri sesi (Victory atau Game Over) dan menyimpan rekor
   * Menggunakan flag resultCommitted agar tidak diproses ganda.
   */
  finishRun(reason, clock) {
    if (this.state.resultCommitted) return;
    const isVictory = reason === GameOverReason.COMPLETED;
    const expectedStatus = isVictory ? GameStatus.STAGE_CLEAR : GameStatus.PLAYING;
    if (this.state.status !== expectedStatus || (isVictory && this.state.stageResults.length !== this.stagesConfig.length)) return;
    this.state.resultCommitted = true;

    this.clearScheduledWork();
    this.audio.stopMusic?.();
    const currentTimer = this.timer.stop(clock);

    // Hitung total elapsedMs aktif di seluruh stage
    const previousStagesElapsed = this.state.stageResults.reduce((acc, r) => acc + r.elapsedMs, 0);
    const totalElapsedMs = previousStagesElapsed + (isVictory ? 0 : currentTimer.elapsedMs);
    this.state.status = isVictory ? GameStatus.VICTORY : GameStatus.GAME_OVER;
    this.ui.lockBoard();
    const stagesCleared = isVictory ? this.stagesConfig.length : Math.max(0, this.state.stageId - 1);

    const result = {
      nickname: this.state.nickname,
      score: this.state.score,
      outcome: isVictory ? 'victory' : 'game_over',
      reason,
      stagesCleared,
      elapsedMs: totalElapsedMs
    };

    // Simpan ke localStorage melalui storageService
    const { isNewBestScore, isNewBestTime } = this.storage.recordResult(result);
    this.updateStorageNotice();

    if (isVictory) {
      if (this.audio.playVictory) this.audio.playVictory();
      else this.audio.playMeow();
      this.ui.renderVictoryScreen(result, isNewBestScore || isNewBestTime);
    } else {
      if (reason === GameOverReason.TIMEOUT) {
        if (this.audio.playDefeat) this.audio.playDefeat();
        else this.audio.playWrong();
      }
      this.ui.renderGameOverScreen(result);
    }
  }

  /**
   * Mengulang sesi dari Stage 1 dengan nickname yang sama
   */
  restart() {
    this.startRun(this.state.nickname);
  }

  /**
   * Kembali ke layar Menu Utama
   */
  goToMenu() {
    this.clearScheduledWork();
    this.audio.stopMusic?.();
    this.timer.reset();
    this.state = createInitialState();
    this.state.status = GameStatus.MENU;
    this.ui.renderEmptyBoard();
    const profile = this.loadProfile();
    this.ui.renderMenuProfile(profile);
    this.ui.showScreen('menu');
    this.ui.btnPlay.focus();
  }

  /**
   * Toggle status suara dan simpan ke profil
   */
  toggleSound() {
    const profile = this.loadProfile();
    profile.soundEnabled = !profile.soundEnabled;
    this.storage.saveProfile(profile);
    this.updateStorageNotice();
    this.audio.setSoundEnabled(profile.soundEnabled);
    this.ui.updateSoundToggleUI(profile.soundEnabled);
    if (profile.soundEnabled) {
      this.audio.playClick();
    }
  }
}
