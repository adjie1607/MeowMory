import { GameStatus } from './state.js';
import { TimerService } from './timer.js';

const BOARD_SIZE = 9;

const phaseCopy = {
  [GameStatus.STAGE_READY]: ['Siap mengingat?', 'Buka kartu saat kamu siap.'],
  [GameStatus.MEMORIZING]: ['Ingat letaknya', 'Perhatikan posisi setiap kartu target.'],
  [GameStatus.PLAYING]: ['Pilih kartunya', 'Temukan kartu target sesuai urutan.'],
  [GameStatus.STAGE_CLEAR]: ['Babak selesai', 'Semua kartu target ditemukan.']
};

export class UIController {
  constructor({ cardCatalog, cardBack }) {
    this.catalogMap = new Map(cardCatalog.map(card => [card.id, card]));
    this.cardBack = cardBack;

    const byId = (id) => document.getElementById(id);
    this.screens = {
      menu: byId('screen-menu'),
      gameplay: byId('screen-gameplay'),
      victory: byId('screen-victory'),
      gameOver: byId('screen-game-over'),
      loadError: byId('screen-load-error')
    };
    this.gameBrand = byId('game-brand');

    this.nicknameInput = byId('input-nickname');
    this.nicknameError = byId('nickname-error');
    this.btnPlay = byId('btn-play');
    this.btnRetryLoad = byId('btn-retry-load');
    this.loadStatus = byId('load-status');
    this.storageNotice = byId('storage-notice');
    this.btnSoundToggle = byId('btn-sound-toggle');
    this.menuBestScore = byId('menu-best-score');
    this.menuBestTime = byId('menu-best-time');
    this.scoreHistoryDialog = byId('score-history-dialog');
    this.scoreHistoryList = byId('score-history-list');
    this.btnReveal = byId('btn-reveal');
    this.phaseTitle = byId('phase-title');
    this.phaseInstruction = byId('phase-instruction');
    this.phaseTimer = byId('phase-timer');
    this.timerLabel = byId('timer-label');
    this.hudNickname = byId('hud-nickname');
    this.hudStage = byId('hud-stage');
    this.stageBadge = byId('stage-badge');
    this.hudScore = byId('hud-score');
    this.hudHighScore = byId('hud-high-score');
    this.hudTimerText = byId('hud-timer-text');
    this.timerFill = byId('fish-timer-fill');
    this.targetPanel = byId('target-panel');
    this.targetList = byId('target-list');
    this.targetProgress = byId('target-progress');
    this.cardGrid = byId('card-grid');
    this.victoryNickname = byId('victory-nickname');
    this.victoryScore = byId('victory-score');
    this.victoryTime = byId('victory-time');
    this.victoryRecordBadge = byId('victory-record-badge');
    this.gameOverReason = byId('game-over-reason');
    this.gameOverStage = byId('game-over-stage');
    this.gameOverScore = byId('game-over-score');
    this.loadErrorMessage = byId('load-error-message');
  }

  showScreen(screenName) {
    for (const [name, element] of Object.entries(this.screens)) {
      element.classList.toggle('hidden', name !== screenName);
    }
    const showBrand = screenName === 'gameplay' || screenName === 'victory' || screenName === 'gameOver';
    this.gameBrand.classList.toggle('hidden', !showBrand);
  }

  renderMenuProfile(profile) {
    const { nickname, bestScore, bestClearTime } = profile;
    this.nicknameInput.value = nickname;
    this.menuBestScore.textContent = bestScore ? `${bestScore.score} · ${bestScore.nickname}` : '—';
    this.menuBestTime.textContent = bestClearTime
      ? `${TimerService.formatMmSs(bestClearTime.elapsedMs)} · ${bestClearTime.nickname}`
      : '—';
    this.updateSoundToggleUI(profile.soundEnabled);
  }

  updateSoundToggleUI(isEnabled) {
    this.btnSoundToggle.setAttribute('aria-pressed', String(isEnabled));
  }

  showScoreHistory(history) {
    if (history.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'score-history-empty';
      empty.textContent = 'Belum ada hasil permainan.';
      this.scoreHistoryList.replaceChildren(empty);
    } else {
      this.scoreHistoryList.replaceChildren(...history.map((result) => {
        const item = document.createElement('li');
        item.className = 'score-history-entry';

        const heading = document.createElement('div');
        heading.className = 'score-history-heading';
        const nickname = document.createElement('strong');
        nickname.textContent = result.nickname;
        const date = document.createElement('time');
        date.dateTime = result.recordedAt;
        date.textContent = new Date(result.recordedAt).toLocaleString('id-ID', {
          day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
        });
        heading.append(nickname, date);

        const details = document.createElement('div');
        details.className = 'score-history-details';
        const outcome = document.createElement('span');
        outcome.textContent = result.outcome === 'victory'
          ? 'Menang · 3 babak'
          : `Sampai babak ${result.stagesCleared + 1}`;
        const score = document.createElement('span');
        score.textContent = `${result.score.toLocaleString('id-ID')} poin`;
        const elapsed = document.createElement('span');
        elapsed.textContent = TimerService.formatMmSs(result.elapsedMs);
        details.append(outcome, score, elapsed);

        item.append(heading, details);
        return item;
      }));
    }

    if (!this.scoreHistoryDialog.open) this.scoreHistoryDialog.showModal();
  }

  setLoading(isLoading, canPlay = !isLoading) {
    this.btnPlay.disabled = !canPlay;
    this.btnRetryLoad.disabled = isLoading;
    this.loadStatus.textContent = isLoading ? 'Memuat kartu…' : '';
  }

  setStorageAvailable(isAvailable) {
    const notice = isAvailable ? '' : 'Rekor hanya tersimpan selama halaman ini terbuka.';
    if (this.storageNotice.textContent !== notice) this.storageNotice.textContent = notice;
  }

  showNicknameError(message) {
    this.nicknameError.textContent = message;
    this.nicknameError.classList.remove('hidden');
    this.nicknameInput.setAttribute('aria-invalid', 'true');
    this.nicknameInput.focus();
  }

  clearNicknameError() {
    this.nicknameError.textContent = '';
    this.nicknameError.classList.add('hidden');
    this.nicknameInput.removeAttribute('aria-invalid');
  }

  renderEmptyBoard() {
    this.cardGrid.dataset.phase = 'empty';
    this.cardGrid.replaceChildren(...Array.from({ length: BOARD_SIZE }, (_, index) => {
      const card = document.createElement('div');
      card.className = 'card-slot';
      card.setAttribute('aria-hidden', 'true');
      card.dataset.cardIndex = index;
      return card;
    }));
  }

  renderBoard(state) {
    const memorizing = state.status === GameStatus.MEMORIZING;
    this.cardGrid.dataset.phase = memorizing ? 'preview' : 'selection';

    this.cardGrid.replaceChildren(...state.board.map((cardId, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'card-item';
      button.dataset.cardIndex = index;
      button.disabled = memorizing;

      if (memorizing) {
        this.showCardFace(button, this.catalogMap.get(cardId));
      } else {
        button.setAttribute('aria-label', `Pilih kartu ${index + 1}`);
        button.setAttribute('aria-keyshortcuts', String(index + 1));
        button.append(this.createCardImage(this.cardBack), this.createCardBadge(index + 1, 'card-key'));
      }
      return button;
    }));
  }

  createCardImage(card) {
    const image = document.createElement('img');
    image.className = 'card-image';
    image.src = card.image;
    image.alt = '';
    image.draggable = false;
    return image;
  }

  createCardBadge(text, className) {
    const badge = document.createElement('span');
    badge.className = `card-badge ${className}`;
    badge.textContent = text;
    badge.setAttribute('aria-hidden', 'true');
    return badge;
  }

  showCardFace(button, card) {
    const slot = Number(button.dataset.cardIndex) + 1;
    button.replaceChildren(this.createCardImage(card));
    button.setAttribute('aria-label', `Kartu ${slot}, ${card.label}`);
    button.removeAttribute('aria-keyshortcuts');
  }

  revealSelectedCard(index, cardId) {
    const button = this.cardGrid.children[index];
    const focused = document.activeElement === button;
    this.showCardFace(button, this.catalogMap.get(cardId));
    button.classList.add('card-completed');
    button.append(this.createCardBadge('✓', 'correct-mark'));
    button.disabled = true;

    if (focused) {
      this.cardGrid.querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
    }
  }

  markWrongCard(index) {
    this.cardGrid.children[index].classList.add('card-wrong');
  }

  lockBoard() {
    this.cardGrid.querySelectorAll('button').forEach(button => { button.disabled = true; });
  }

  renderHUD(state, totalStages, bestScore) {
    this.hudNickname.textContent = state.nickname;
    this.hudStage.textContent = `${state.stageId} / ${totalStages}`;
    const badge = `./assets/ui/stage-${state.stageId}.webp`;
    if (this.stageBadge.getAttribute('src') !== badge) this.stageBadge.src = badge;
    this.hudScore.textContent = state.score.toLocaleString('id-ID');
    this.hudHighScore.textContent = Math.max(bestScore, state.score).toLocaleString('id-ID');

    const [title, instruction] = phaseCopy[state.status];
    const ready = state.status === GameStatus.STAGE_READY;
    const memorizing = state.status === GameStatus.MEMORIZING;
    const playing = state.status === GameStatus.PLAYING;
    const activeTarget = this.catalogMap.get(state.targetIds[state.targetIndex]);

    if (this.phaseTitle.textContent !== title) this.phaseTitle.textContent = title;
    this.phaseInstruction.textContent = playing && activeTarget
      ? `Cari kartu ${activeTarget.label}.`
      : instruction;

    this.btnReveal.classList.toggle('hidden', !ready);
    this.phaseTimer.classList.toggle('hidden', !memorizing && !playing);
    this.targetPanel.classList.toggle('hidden', ready);
    const progress = ready ? '' : `${state.targetIndex}/${state.targetIds.length} ditemukan`;
    if (this.targetProgress.textContent !== progress) this.targetProgress.textContent = progress;
    this.timerLabel.textContent = memorizing ? 'Waktu mengingat' : 'Waktu memilih';
    this.phaseTimer.dataset.mode = memorizing ? 'preview' : 'selection';
    this.renderTargets(state, playing);
  }

  renderTargets(state, playing) {
    if (state.status === GameStatus.STAGE_READY) {
      this.targetList.replaceChildren();
      return;
    }

    this.targetList.replaceChildren(...state.targetIds.map((cardId, index) => {
      const item = document.createElement('li');
      item.textContent = this.catalogMap.get(cardId).label;
      if (index < state.targetIndex) item.className = 'target-found';
      if (playing && index === state.targetIndex) item.setAttribute('aria-current', 'step');
      return item;
    }));
  }

  updateTimerUI(sample) {
    const digits = TimerService.formatMmSs(sample.remainingMs);
    if (this.hudTimerText.textContent !== digits) this.hudTimerText.textContent = digits;
    this.timerFill.style.transform = `scaleX(${sample.ratio})`;
    this.phaseTimer.classList.toggle('timer-critical', sample.ratio <= 0.2);
  }

  renderVictoryScreen(result, isNewRecord) {
    this.victoryNickname.textContent = result.nickname;
    this.victoryScore.textContent = result.score.toLocaleString('id-ID');
    this.victoryTime.textContent = TimerService.formatMmSs(result.elapsedMs);
    this.victoryRecordBadge.classList.toggle('hidden', !isNewRecord);
    this.showScreen('victory');
    document.getElementById('victory-title').focus();
  }

  renderGameOverScreen(result) {
    this.gameOverReason.textContent = result.reason === 'timeout' ? 'Waktu memilih habis.' : 'Kartu yang dipilih keliru.';
    this.gameOverStage.textContent = result.stagesCleared + 1;
    this.gameOverScore.textContent = result.score.toLocaleString('id-ID');
    this.showScreen('gameOver');
    document.getElementById('game-over-title').focus();
  }

  showLoadError(message) {
    this.loadErrorMessage.textContent = message;
    this.showScreen('loadError');
    document.getElementById('btn-retry-load').focus();
  }
}
