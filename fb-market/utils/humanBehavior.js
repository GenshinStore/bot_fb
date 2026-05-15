export const randomDelay = async (min = 2000, max = 8000) => {
    const delay = Math.floor(Math.random() * (max - min + 1) + min);
    return new Promise(resolve => setTimeout(resolve, delay));
};

export const naturalScroll = async (page) => {
    await page.evaluate(async () => {
        await new Promise((resolve) => {
            let totalHeight = 0;
            const distance = Math.floor(Math.random() * 100) + 50;
            const timer = setInterval(() => {
                const scrollHeight = document.body.scrollHeight;
                window.scrollBy(0, distance);
                totalHeight += distance;
                if (totalHeight >= scrollHeight - window.innerHeight || totalHeight > 1500) {
                    clearInterval(timer);
                    resolve();
                }
            }, Math.floor(Math.random() * 200) + 100);
        });
    });
};

export const randomMouseMove = async (page) => {
    const width = page.viewportSize()?.width || 1280;
    const height = page.viewportSize()?.height || 720;
    
    for (let i = 0; i < 3; i++) {
        const x = Math.floor(Math.random() * width);
        const y = Math.floor(Math.random() * height);
        await page.mouse.move(x, y, { steps: Math.floor(Math.random() * 10) + 5 });
        await randomDelay(100, 500);
    }
};