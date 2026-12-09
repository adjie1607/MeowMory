# Aset audio Meowmory

`js/audio.js` menggunakan berkas audio berikut:

- `bgm.mp3` — musik latar berulang selama permainan berlangsung.
- `win.mp3` — diputar setelah semua babak selesai.
- `lose.wav` — diputar saat pemain salah memilih kartu atau kehabisan waktu.

Tombol suara di dalam game mengatur ketiga berkas tersebut serta efek klik dan pilihan kartu yang dibuat dengan Web Audio API. Jika berkas efek hasil tidak dapat diputar, game menggunakan efek Web Audio sebagai cadangan.
