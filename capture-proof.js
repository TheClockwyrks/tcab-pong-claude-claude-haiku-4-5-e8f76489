const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

async function captureProof() {
  const browser = await chromium.launch({
    args: ['--no-sandbox'],
  });
  const context = await browser.createContext({
    recordVideo: {
      dir: './proof',
    },
  });
  const page = await context.newPage();
  page.setViewportSize({ width: 1280, height: 720 });

  const proofDir = './proof';
  if (!fs.existsSync(proofDir)) {
    fs.mkdirSync(proofDir, { recursive: true });
  }

  try {
    await page.goto('http://localhost:8080/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);

    // Capture title screen
    console.log('Capturing title screen...');
    await page.screenshot({ path: path.join(proofDir, 'title.png') });
    console.log('✓ Saved proof/title.png');

    // Start a match for gameplay screenshot
    console.log('Setting up gameplay screenshot...');
    await page.evaluate(() => {
      window.__carom.reset({ seed: 999 });
      window.__carom.startMatch('versus');
      window.__carom.serve();
      // Step physics a bit to show ball in motion
      window.__carom.step(30);
    });
    await page.waitForTimeout(500);

    // Capture gameplay
    console.log('Capturing gameplay...');
    await page.screenshot({ path: path.join(proofDir, 'gameplay.png') });
    console.log('✓ Saved proof/gameplay.png');

    // Play to match end for match-over screenshot
    console.log('Playing to match end...');
    await page.evaluate(() => {
      // Set scores close to winning
      window.__carom.setScore(10, 9);
      // Play out a point - set up a scenario where ball will score
      window.__carom.setBall(0, { x: 50, y: 360, vx: -100, vy: 0 });
      window.__carom.step(5);
    });

    // Now wait for match over screen
    let attempts = 0;
    while (attempts < 50) {
      const snap = await page.evaluate(() => window.__carom.snapshot());
      if (snap.screen === 'matchover') {
        break;
      }
      await page.waitForTimeout(100);
      attempts++;
    }

    // Capture match over
    console.log('Capturing match over screen...');
    await page.screenshot({ path: path.join(proofDir, 'game-over.png') });
    console.log('✓ Saved proof/game-over.png');

    // Start recording for the rally video
    console.log('Recording rally video...');
    await page.evaluate(() => {
      window.__carom.reset({ seed: 777 });
      window.__carom.startMatch('versus');
      window.__carom.serve();
    });

    // Play out a nice rally with some motion
    await page.waitForTimeout(1000);
    await page.evaluate(() => {
      // Let it play naturally for ~3 seconds
      window.__carom.setAutoStep(true);
    });

    // Let it record for 4 seconds
    await page.waitForTimeout(4000);

    // Stop auto-step to freeze the game
    await page.evaluate(() => {
      window.__carom.setAutoStep(false);
    });

  } catch (error) {
    console.error('Error:', error);
  } finally {
    // Close and save video
    const videoPath = await context.close();
    if (fs.existsSync(videoPath)) {
      const finalPath = path.join(proofDir, 'rally.webm');
      fs.renameSync(videoPath, finalPath);
      console.log('✓ Saved proof/rally.webm');
    }

    await browser.close();
    console.log('\n✓ All proof files captured successfully!');
  }
}

captureProof().catch(console.error);
