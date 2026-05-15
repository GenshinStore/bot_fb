import { chromium } from 'playwright';
import path from 'path';
import fs from 'fs';
import logger from '../utils/logger.js';
import { randomDelay, naturalScroll, randomMouseMove } from '../utils/humanBehavior.js';
import { retryAction } from '../utils/helpers.js';

export default class FBWorker {
    constructor(account, config) {
        this.account = account;
        this.config = config;
        this.sessionPath = path.join(process.cwd(), 'sessions', account.id);
        this.browserContext = null;
        this.page = null;
        this.successCount = 0;
        this.failCount = 0;
    }

    async init() {
        logger.info(`Memulai worker...`, { account: this.account.id });
        
        // Memastikan folder session ada
        if (!fs.existsSync(this.sessionPath)) {
            fs.mkdirSync(this.sessionPath, { recursive: true });
        }

        this.browserContext = await chromium.launchPersistentContext(this.sessionPath, {
            headless: this.config.settings.headless,
            viewport: { width: 1280 + Math.floor(Math.random() * 100), height: 720 + Math.floor(Math.random() * 100) },
            userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36',
            args: ['--disable-blink-features=AutomationControlled', '--no-sandbox', '--disable-setuid-sandbox']
        });

        this.page = await this.browserContext.newPage();
        this.page.setDefaultTimeout(30000);
    }

    async checkLogin() {
        await this.page.goto('https://www.facebook.com/');
        await randomDelay();
        
        const isLoggedOut = await this.page.getByTestId('royal_login_button').isVisible().catch(() => false);
        if (isLoggedOut) {
            logger.error(`Akun belum login! Silakan login manual terlebih dahulu.`, { account: this.account.id });
            throw new Error('AUTH_REQUIRED');
        }
        logger.info(`Sesi login valid.`, { account: this.account.id });
    }

    async processListings() {
        await this.page.goto(this.config.settings.targetUrl, { waitUntil: 'domcontentloaded' });
        await randomDelay(3000, 5000);
        await naturalScroll(this.page);
        
        // Menggunakan selector semantic atau locator terdekat untuk mencari listing
        // Note: Struktur FB sering berubah, sesuaikan locator ini jika diperlukan.
        const listings = this.page.getByRole('button', { name: 'More options' }).or(this.page.getByRole('button', { name: 'Opsi lainnya' }));
        const count = await listings.count();
        
        logger.info(`Ditemukan ${count} listing produk.`, { account: this.account.id });
        
        const limit = Math.min(count, this.config.settings.limitProductsPerSession);

        for (let i = 0; i < limit; i++) {
            try {
                await retryAction(async () => {
                    logger.info(`Memproses listing ${i + 1}/${limit}...`, { account: this.account.id });
                    
                    // 1. Klik titik tiga
                    const item = listings.nth(i);
                    await item.scrollIntoViewIfNeeded();
                    await randomMouseMove(this.page);
                    await item.click();
                    await randomDelay(1000, 2000);

                    // 2. Klik Edit Listing
                    await this.page.getByRole('menuitem', { name: /Edit listing/i }).click();
                    await this.page.waitForLoadState('networkidle');
                    await randomDelay(2000, 4000);

                    // 3. Upload Foto Baru (Ganti foto)
                    // Cari input file
                    const fileInput = this.page.locator('input[type="file"]');
                    
                    // Ambil foto acak/spesifik dari folder (Contoh: foto pertama)
                    const imageFolder = path.join(process.cwd(), this.config.settings.imagePath);
                    const files = fs.readdirSync(imageFolder).filter(f => f.endsWith('.jpg') || f.endsWith('.png'));
                    if (files.length > 0) {
                        const randomImage = path.join(imageFolder, files[Math.floor(Math.random() * files.length)]);
                        
                        // (Opsional) Hapus foto lama jika UI FB mengharuskan via klik tombol 'X'
                        // Untuk contoh ini, kita asumsikan FB menimpa/menambah jika kita upload file.
                        
                        await fileInput.setInputFiles(randomImage);
                        logger.info(`Mengunggah gambar: ${randomImage}`, { account: this.account.id });
                        await randomDelay(4000, 6000); // Tunggu upload selesai
                    }

                    // 4. Save/Perbarui
                    const saveButton = this.page.getByRole('button', { name: /Update|Save|Perbarui/i });
                    await randomMouseMove(this.page);
                    await saveButton.click();
                    
                    // Tunggu kembali ke halaman listing
                    await this.page.waitForURL(this.config.settings.targetUrl, { timeout: 15000 });
                    await randomDelay(this.config.settings.delayMin, this.config.settings.delayMax);
                    
                    this.successCount++;
                }, 3, this.account.id);
            } catch (error) {
                this.failCount++;
                logger.error(`Gagal memproses listing ke-${i + 1}. Melewati...`, { account: this.account.id });
                // Reload jika stuck
                await this.page.goto(this.config.settings.targetUrl);
                await randomDelay(2000, 5000);
            }
        }
    }

    async start() {
        const startTime = Date.now();
        try {
            await this.init();
            await this.checkLogin();
            await this.processListings();
        } catch (error) {
            if (error.message !== 'AUTH_REQUIRED') {
                logger.error(`Worker crash: ${error.message}`, { account: this.account.id });
            }
        } finally {
            if (this.browserContext) {
                await this.browserContext.close();
            }
            const duration = ((Date.now() - startTime) / 1000).toFixed(2);
            logger.info(`Sesi selesai. Sukses: ${this.successCount}, Gagal: ${this.failCount}, Waktu: ${duration}s`, { account: this.account.id });
        }
    }
}