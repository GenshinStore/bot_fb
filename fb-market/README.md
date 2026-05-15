# FB Marketplace Auto-Updater Bot
Bot otomasi Playwright + Node.js untuk update masal foto listing FB Marketplace.

## 1. Persiapan VPS Ubuntu
Update OS dan install dependensi dasar:
```bash
sudo apt update && sudo apt upgrade -y
sudo apt install curl dirmngr apt-transport-https lsb-release ca-certificates -y

curl -fsSL [https://deb.nodesource.com/setup_20.x](https://deb.nodesource.com/setup_20.x) | sudo -E bash -
sudo apt install -y nodejs
node -v # Pastikan versi 20+

cd /path/to/fb-market
npm install

npx playwright install chromium
npx playwright install-deps
Cara Login Akun Pertama Kali (Manual)
Karena kita menggunakan launchPersistentContext, sesi akan disimpan di folder sessions/. Untuk login pertama kali, atur headless: false di config.json, dan jalankan bot di komputer lokal atau menggunakan X11 Forwarding / VNC di VPS untuk login manual.

Jika di VPS tanpa GUI, gunakan cara memindah file:

Jalankan bot di komputer Windows/Mac Anda (setting headless false).

Browser akan terbuka. Login ke Facebook seperti biasa, centang "Remember Me".

Tutup browser.

Upload/Zip folder sessions/akun1/ dari komputer Anda ke dalam folder sessions/ di VPS.

6. Install PM2 & Jalankan Bot
Install PM2 secara global:

Bash
sudo npm install -g pm2
Jalankan bot:

Bash
npm run pm2
# atau
pm2 start ecosystem.config.js

7. Monitoring Log
Untuk melihat proses secara real-time:

Bash
pm2 logs fb-market-bot
Atau cek file log di:

Bash
cat logs/combined.log

### Catatan Penting untuk Production:
1. **Dynamic Selector:** Facebook menggunakan arsitektur React yang mengacak nama class (`x1i10hfl` dll). Pada file `fbWorker.js`, saya menggunakan `.getByRole()` dan `.getByText()`. Metode ini jauh lebih kebal terhadap perubahan update UI FB. Jika bot gagal klik, pastikan bahasa Facebook akun target adalah **Bahasa Inggris** (karena bot mencari string "More options" atau "Edit listing").
2. **Foto Produk:** Letakkan gambar (JPG/PNG) di dalam folder `images/`. Bot akan memilih gambar secara acak. Anda bisa memodifikasi logika ini di `fbWorker.js` jika ingin pemetaan spesifik (Misal: gambar produk A hanya untuk listing A).
3. **Optimasi VPS:** Playwright cukup memakan RAM. Disarankan menggunakan VPS minimal **2GB RAM** (4GB disarankan) untuk menjalankan 3 *concurrency* secara bersamaan.