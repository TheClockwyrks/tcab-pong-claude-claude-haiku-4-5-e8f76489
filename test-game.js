const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({
    args: ['--no-sandbox'],
  });
  const page = await browser.newPage();

  try {
    await page.goto('http://localhost:8080/', { waitUntil: 'networkidle' });
    console.log('✓ Page loaded');

    // Wait for the game to initialize
    await page.waitForTimeout(2000);

    // Check if window.__carom exists
    const caromExists = await page.evaluate(() => typeof window.__carom !== 'undefined');
    console.log(caromExists ? '✓ window.__carom exists' : '✗ window.__carom missing');

    // Get initial snapshot
    if (caromExists) {
      const snapshot = await page.evaluate(() => window.__carom.snapshot());
      console.log('✓ Got snapshot:', {
        screen: snapshot.screen,
        version: snapshot.version,
        score: snapshot.score,
      });

      // Test reset
      await page.evaluate(() => window.__carom.reset({ seed: 12345 }));
      console.log('✓ Reset with seed');

      // Test startMatch
      await page.evaluate(() => window.__carom.startMatch('versus'));
      console.log('✓ Started versus match');

      // Test serve
      await page.evaluate(() => window.__carom.serve());
      console.log('✓ Called serve');

      // Step physics a few times
      await page.evaluate(() => window.__carom.step(5));
      console.log('✓ Stepped 5 ticks');

      // Get new snapshot
      const snapshot2 = await page.evaluate(() => window.__carom.snapshot());
      console.log('✓ Got snapshot after step:', {
        screen: snapshot2.screen,
        ball: { x: Math.round(snapshot2.ball.x), y: Math.round(snapshot2.ball.y) },
      });
    }

    // Check canvas exists
    const canvasExists = await page.evaluate(() => document.querySelector('canvas') !== null);
    console.log(canvasExists ? '✓ Canvas exists' : '✗ Canvas missing');

    // Screenshot
    await page.screenshot({ path: '/tmp/game-test.png', fullPage: true });
    console.log('✓ Screenshot saved to /tmp/game-test.png');

  } catch (error) {
    console.error('✗ Error:', error.message);
  } finally {
    await browser.close();
  }
})();
