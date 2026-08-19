const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({
    args: ['--no-sandbox'],
  });
  const page = await browser.newPage();

  try {
    await page.goto('http://localhost:8080/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);

    // Test ball movement
    const result = await page.evaluate(() => {
      window.__carom.reset();
      window.__carom.startMatch('versus');
      // Skip through countdown (1.0 seconds = 120 ticks)
      window.__carom.step(120);
      window.__carom.setBall(0, { x: 100, y: 360, vx: 100, vy: 0, spin: 0 });
      const before = window.__carom.snapshot();
      // Now step and check if ball moved
      window.__carom.step(12); // 12 ticks = 0.1 seconds
      const after = window.__carom.snapshot();
      return { before, after };
    });

    console.log('Ball position before:', Math.round(result.before.ball.x * 100) / 100);
    console.log('Ball position after 12 steps:', Math.round(result.after.ball.x * 100) / 100);
    console.log('Expected movement (vx=100, t=0.1s):', 100 * 0.1);
    console.log('Actual movement:', Math.round((result.after.ball.x - result.before.ball.x) * 100) / 100);
    console.log(
      result.after.ball.x > result.before.ball.x ? '✓ Ball moved' : '✗ Ball did not move'
    );

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await browser.close();
  }
})();
