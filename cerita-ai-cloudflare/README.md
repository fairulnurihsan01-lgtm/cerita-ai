# CERITA AI — Cloudflare Pages

Website pembuat naskah dan animasi kartun pendek vertikal 9:16. Pengguna memasukkan tema, Claude merekomendasikan 4 ide, pengguna memilih satu, lalu Claude menyusun adegan dan subtitle. Browser menggambar animasi 2D vektor dan merekamnya sebagai WebM tanpa audio.

## Penting sebelum deploy
- Hosting Cloudflare Pages dapat memakai paket gratis.
- Pemanggilan Claude API memerlukan akun Anthropic dan API key. API Claude tidak otomatis gratis; pemakaian API dapat dikenai biaya sesuai tarif akun.
- Jangan pernah menaruh API key di `index.html` atau JavaScript browser. Simpan sebagai secret di Cloudflare Pages.
- Versi ini menghasilkan animasi vektor sederhana dengan karakter dan latar yang digambar oleh Canvas, bukan video AI fotorealistis atau klip video generatif.

## Deploy ke Cloudflare Pages
1. Ekstrak ZIP ini di komputer.
2. Buat akun Cloudflare di https://dash.cloudflare.com/ dan akun Anthropic di https://console.anthropic.com/ .
3. **Penting:** karena proyek memakai Cloudflare Pages Functions (`/functions`), jangan memakai drag-and-drop dashboard. Cloudflare menyatakan upload drag-and-drop dashboard belum mengompilasi folder `functions`; gunakan Git integration atau Wrangler.
4. Cara paling mudah tanpa terminal: unggah isi folder proyek ke repository GitHub, lalu di Cloudflare pilih **Workers & Pages → Create → Pages → Connect to Git** dan hubungkan repository tersebut. Framework preset: `None`; Build command: kosong; Build output directory: `/` (root).
5. Setelah deploy, buka proyek Pages → **Settings → Variables and Secrets**. Tambahkan secret bernama `ANTHROPIC_API_KEY`, isi dengan API key dari Anthropic. Jangan menaruh API key di file website atau membagikannya.
6. Redeploy proyek agar secret tersedia.
7. Buka URL `*.pages.dev`, masukkan tema, minta rekomendasi ide, pilih satu, lalu buat video.

Alternatif lewat terminal: pasang Node.js, buka terminal di folder proyek, jalankan `npx wrangler login`, lalu `npx wrangler pages project create` (ikuti prompt). Tambahkan secret dengan `npx wrangler pages secret put ANTHROPIC_API_KEY --project-name NAMA_PROYEK`, lalu deploy dengan `npx wrangler pages deploy . --project-name NAMA_PROYEK`.

## Format ekspor
- Video vertikal 540×960 (9:16), 30 fps, tanpa audio.
- Ekspor langsung dari browser dalam format `.webm` menggunakan MediaRecorder.
- Jika membutuhkan MP4, konversi file WebM melalui editor video atau konverter tepercaya.

## Pengujian lokal
Jangan membuka `index.html` langsung dengan `file://` untuk menguji API. Jalankan dengan Cloudflare Pages dev setelah memasang Wrangler dan secret lokal, atau deploy ke Pages. Fungsi server berada di `functions/api/ideas.js` dan `functions/api/generate.js`.
