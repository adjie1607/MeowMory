/**
 * Meowmory - Main Application Entry Point
 * Sesuai arsitektur ES Modules tanpa framework
 */

import { CATALOG_CARDS, CARD_BACK } from '../data/cards.js';
import { STAGES } from '../data/stages.js';

import { StorageService } from './storage.js';
import { AudioManager } from './audio.js';
import { AssetManager } from './assets.js';
import { UIController } from './ui.js';
import { GameController } from './game-controller.js';
import { InputController } from './input.js';

document.addEventListener('DOMContentLoaded', () => {
  // 1. Inisialisasi Service & Manager
  const storageService = new StorageService();
  const audioManager = new AudioManager();
  const assetManager = new AssetManager();

  // 2. Inisialisasi UI Controller
  const uiController = new UIController({
    cardCatalog: CATALOG_CARDS,
    cardBack: CARD_BACK
  });

  // 3. Inisialisasi Game Controller (Pusat Logika)
  const gameController = new GameController({
    cardCatalog: CATALOG_CARDS,
    cardBack: CARD_BACK,
    stagesConfig: STAGES,
    uiController,
    storageService,
    audioManager,
    assetManager
  });

  // 4. Inisialisasi Input Controller (Jalur Input Kartu)
  new InputController({
    gridContainer: document.getElementById('card-grid'),
    onSelectCard: (index) => gameController.selectCard(index)
  });

  // 5. Hubungkan tombol-tombol antarmuka (UI Buttons)
  const playForm = document.getElementById('play-form');
  const inputNickname = document.getElementById('input-nickname');

  playForm.addEventListener('submit', (event) => {
    event.preventDefault();
    gameController.startRun(inputNickname.value);
  });

  document.getElementById('btn-reveal').addEventListener('click', () => {
    gameController.startPreview();
  });

  const btnSoundToggle = document.getElementById('btn-sound-toggle');
  btnSoundToggle?.addEventListener('click', () => {
    gameController.toggleSound();
  });

  const historyDialog = document.getElementById('score-history-dialog');
  document.getElementById('btn-score-history')?.addEventListener('click', () => {
    audioManager.playClick();
    uiController.showScoreHistory(storageService.loadHistory());
  });
  document.getElementById('btn-close-score-history')?.addEventListener('click', () => {
    audioManager.playClick();
    historyDialog.close();
  });

  // Victory buttons
  document.getElementById('btn-victory-restart')?.addEventListener('click', () => {
    gameController.restart();
  });
  document.getElementById('btn-victory-menu')?.addEventListener('click', () => {
    audioManager.playClick();
    gameController.goToMenu();
  });

  // Game Over buttons
  document.getElementById('btn-game-over-restart')?.addEventListener('click', () => {
    gameController.restart();
  });
  document.getElementById('btn-game-over-menu')?.addEventListener('click', () => {
    audioManager.playClick();
    gameController.goToMenu();
  });

  // Retry loading button
  document.getElementById('btn-retry-load')?.addEventListener('click', () => {
    gameController.boot();
  });

  // 6. Jalankan Booting Game
  gameController.boot();
});
