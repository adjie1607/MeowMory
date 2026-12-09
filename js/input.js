/**
 * Meowmory - Input Controller
 * Sesuai spesifikasi TDD Bagian 4 & 10
 */

export class InputController {
  /**
   * @param {Object} options
   * @param {(index: number) => void} options.onSelectCard Callback pemilihan kartu
   * @param {HTMLElement} options.gridContainer Kontainer grid 9 kartu
   */
  constructor({ onSelectCard, gridContainer }) {
    this.onSelectCard = onSelectCard;
    this.gridContainer = gridContainer;
    this.isEnabled = true;

    this.bindEvents();
  }

  setEnabled(enabled) {
    this.isEnabled = Boolean(enabled);
  }

  bindEvents() {
    // 1. Event delegation untuk klik kartu pada kontainer grid
    this.gridContainer.addEventListener('click', (event) => {
      if (!this.isEnabled) return;

      const cardButton = event.target.closest('button[data-card-index]:not(:disabled)');
      if (!cardButton) return;

      const index = parseInt(cardButton.getAttribute('data-card-index'), 10);
      if (!Number.isNaN(index) && index >= 0 && index <= 8) {
        this.onSelectCard(index);
      }
    });

    // 2. Keyboard shortcut angka 1 sampai 9
    window.addEventListener('keydown', (event) => {
      if (!this.isEnabled) return;
      if (event.repeat) return;
      if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;

      // Abaikan jika fokus sedang berada pada form input
      const activeTag = document.activeElement?.tagName?.toLowerCase();
      if (activeTag === 'input' || activeTag === 'textarea') return;

      const key = event.key;
      if (key >= '1' && key <= '9') {
        const index = parseInt(key, 10) - 1; // '1' -> 0, '9' -> 8
        this.onSelectCard(index);
      }
    });
  }
}
