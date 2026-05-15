import logger from './logger.js';

export const retryAction = async (action, maxRetries = 3, accountId = 'SYSTEM') => {
    let attempt = 0;
    while (attempt < maxRetries) {
        try {
            return await action();
        } catch (error) {
            attempt++;
            logger.warn(`Action failed (Attempt ${attempt}/${maxRetries}): ${error.message}`, { account: accountId });
            if (attempt >= maxRetries) throw error;
            // Exponential backoff: 2s, 4s, 8s...
            const backoff = Math.pow(2, attempt) * 1000;
            await new Promise(res => setTimeout(res, backoff));
        }
    }
};