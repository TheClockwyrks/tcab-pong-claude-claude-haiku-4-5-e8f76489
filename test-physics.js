const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({
    args: ['--no-sandbox'],
  });
  const page = await browser.newPage();

  try {
    await page.goto('http://localhost:8080/', { waitUntil: 'networkidle' });

    // Wait for initialization
    await page.waitForTimeout(2000);

    // Test physics determinism
    const result1 = await page.evaluate(() => {
      window.__carom.reset({ seed: 42 });
      window.__carom.startMatch('versus');
      window.__carom.serve();
      window.__carom.step(120); // 1 second
      return window.__carom.snapshot();
    });

    const result2 = await page.evaluate(() => {
      window.__carom.reset({ seed: 42 });
      window.__carom.startMatch('versus');
      window.__carom.serve();
      window.__carom.step(120); // 1 second
      return window.__carom.snapshot();
    });

    console.log('Physics Determinism Test:');
    console.log('Run 1:', {
      x: Math.round(result1.ball.x * 100) / 100,
      y: Math.round(result1.ball.y * 100) / 100,
      vx: Math.round(result1.ball.vx * 100) / 100,
      vy: Math.round(result1.ball.vy * 100) / 100,
    });
    console.log('Run 2:', {
      x: Math.round(result2.ball.x * 100) / 100,
      y: Math.round(result2.ball.y * 100) / 100,
      vx: Math.round(result2.ball.vx * 100) / 100,
      vy: Math.round(result2.ball.vy * 100) / 100,
    });

    const matches = Math.abs(result1.ball.x - result2.ball.x) < 0.01 &&
                    Math.abs(result1.ball.y - result2.ball.y) < 0.01;
    console.log(matches ? '✓ Physics is deterministic' : '✗ Physics not deterministic');

    // Test paddle interaction
    const paddle = await page.evaluate(() => {
      window.__carom.reset({ seed: 123 });
      window.__carom.startMatch('versus');
      window.__carom.setPaddle('left', { cy: 360, vy: 0 });
      window.__carom.setBall(0, { x: 100, y: 360, vx: 100, vy: 0, spin: 0 });
      window.__carom.step(60); // Move toward paddle
      const snap = window.__carom.snapshot();
      return {
        ballX: snap.ball.x,
        ballVx: snap.ball.vx,
        speed: snap.ball.speed,
      };
    });

    console.log('\nPaddle Interaction Test:');
    console.log('After moving toward paddle:', paddle);
    console.log(paddle.ballX < 100 ? '✓ Ball moved toward goal' : '✗ Ball did not move toward goal');

  } catch (error) {
    console.error('✗ Error:', error.message);
    console.error(error.stack);
  } finally {
    await browser.close();
  }
})();
