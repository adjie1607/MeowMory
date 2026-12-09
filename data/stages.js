/**
 * Meowmory - Stage Configurations
 * Sesuai spesifikasi GDD & TDD v1.0
 */

export const STAGES = [
  {
    id: 1,
    name: 'Babak 1',
    previewMs: 6000,
    durationMs: 240000, // 4 menit = 240 detik
    targetCount: 1,
    description: 'Ingat dan pilih posisi 1 kartu target.'
  },
  {
    id: 2,
    name: 'Babak 2',
    previewMs: 8000,
    durationMs: 120000, // 2 menit = 120 detik
    targetCount: 3,
    description: 'Ingat dan pilih posisi 3 kartu target secara berurutan.'
  },
  {
    id: 3,
    name: 'Babak 3',
    previewMs: 10000,
    durationMs: 60000, // 1 menit = 60 detik
    targetCount: 5,
    description: 'Ingat dan pilih posisi 5 kartu target secara berurutan.'
  }
];
