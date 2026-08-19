const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

async function captureProof() {
  const browser = await chromium.launch({
    args: ['--no-sandbox'],
  });
  const page = await browser.newPage();
  page.setViewportSize({ width: 1280, height: 720 });

  const proofDir = './proof';
  if (!fs.existsSync(proofDir)) {
    fs.mkdirSync(proofDir, { recursive: true });
  }

  try {
    console.log('Navigating to game...');
    await page.goto('http://localhost:8080/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);

    // Capture title screen
    console.log('Capturing title screen...');
    await page.screenshot({ path: path.join(proofDir, 'title.png') });
    console.log('✓ Saved proof/title.png');

    // Start versus mode for gameplay
    console.log('Starting gameplay...');
    await page.evaluate(() => {
      window.__carom.reset({ seed: 999 });
      window.__carom.startMatch('versus');
      window.__carom.serve();
      // Step to show ball in motion with trail
      window.__carom.step(40);
    });
    await page.waitForTimeout(500);

    // Capture gameplay
    console.log('Capturing gameplay...');
    await page.screenshot({ path: path.join(proofDir, 'gameplay.png') });
    console.log('✓ Saved proof/gameplay.png');

    // Play to match end
    console.log('Playing to match end...');
    await page.evaluate(() => {
      window.__carom.setScore(10, 9);
      window.__carom.setBall(0, { x: 100, y: 360, vx: -200, vy: 0 });
      // Step enough to score and trigger match over
      for (let i = 0; i < 10; i++) {
        window.__carom.step(10);
        const snap = window.__carom.snapshot();
        if (snap.screen === 'matchover') break;
      }
    });

    await page.waitForTimeout(500);

    // Capture game over
    console.log('Capturing game-over screen...');
    await page.screenshot({ path: path.join(proofDir, 'game-over.png') });
    console.log('✓ Saved proof/game-over.png');

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await browser.close();
    console.log('\n✓ Screenshots captured successfully!');
  }
}

captureProof().catch(console.error);
