/**
 * Meowmory - Asset Manager
 * Sesuai spesifikasi TDD Bagian 10
 */

export class AssetManager {
  constructor() {
    this.loadedImages = new Map();
    this.failedImages = new Set();
  }

  /**
   * Melakukan preload gambar
   * @param {string} src Path gambar
   * @returns {Promise<HTMLImageElement>}
   */
  preloadImage(src) {
    if (this.loadedImages.has(src)) {
      return Promise.resolve(this.loadedImages.get(src));
    }

    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        this.loadedImages.set(src, img);
        resolve(img);
      };
      img.onerror = () => {
        this.failedImages.add(src);
        reject(new Error(`Gagal memuat gambar: ${src}`));
      };
      img.src = src;
    });
  }

  /**
   * Preload seluruh aset kartu penting
   * @param {Array} catalog 
   * @param {Object} cardBack 
   */
  async preloadCriticalAssets(catalog, cardBack) {
    this.failedImages.clear();
    const assetsToLoad = [
      ...catalog.map(c => c.image),
      cardBack.image,
      './assets/ui/play.webp',
      './assets/ui/history-panel.webp',
      './assets/ui/history-row.webp',
      './assets/ui/history-button.webp',
      './assets/ui/history-close.webp'
    ];
    const results = await Promise.allSettled(
      assetsToLoad.map(src => this.preloadImage(src))
    );

    const failures = results.filter(r => r.status === 'rejected');
    if (failures.length > 0) {
      throw new Error(`Terdapat ${failures.length} aset gambar penting yang gagal dimuat.`);
    }

    return true;
  }
}
