import fs from 'fs';
import logger from './utils/logger.js';
import FBWorker from './workers/fbWorker.js';

// Load Config
const config = JSON.parse(fs.readFileSync('./config.json', 'utf-8'));

async function main() {
    logger.info('======================================');
    logger.info('  FB MARKETPLACE AUTOMATOR STARTED    ');
    logger.info('======================================');

    const activeAccounts = config.accounts.filter(acc => acc.active);
    if (activeAccounts.length === 0) {
        logger.error('Tidak ada akun yang aktif di config.json.');
        process.exit(1);
    }

    // Queue system for concurrency
    const concurrencyLimit = config.settings.concurrency;
    const executing = [];

    for (const account of activeAccounts) {
        const worker = new FBWorker(account, config);
        const p = worker.start().then(() => {
            executing.splice(executing.indexOf(p), 1);
        });
        
        executing.push(p);
        
        if (executing.length >= concurrencyLimit) {
            // Tunggu salah satu selesai sebelum lanjut
            await Promise.race(executing);
        }
        
        // Delay kecil antar spawn browser agar VPS tidak CPU spike
        await new Promise(res => setTimeout(res, 2000));
    }

    // Tunggu semua sisa proses selesai
    await Promise.all(executing);
    logger.info('Semua tugas untuk semua akun telah selesai.');
    
    // Auto Shutdown & Cleanup (PM2 will restart if configured with cron/watch, or exit gracefully)
    process.exit(0);
}

// Graceful shutdown handling
process.on('SIGINT', () => {
    logger.info('Menerima sinyal SIGINT, menutup aplikasi secara aman...');
    process.exit(0);
});

main().catch(err => {
    logger.error(`Critical Error: ${err.stack}`);
    process.exit(1);
});