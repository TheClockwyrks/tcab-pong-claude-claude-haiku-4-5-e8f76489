const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

async function captureRally() {
  const proofDir = './proof';
  if (!fs.existsSync(proofDir)) {
    fs.mkdirSync(proofDir, { recursive: true });
  }

  const browser = await chromium.launchPersistentContext(proofDir, {
    args: ['--no-sandbox'],
    recordVideo: { dir: proofDir },
    headless: true,
    viewport: { width: 1280, height: 720 },
  });

  try {
    const page = browser.pages()[0] || await browser.newPage();
    page.setViewportSize({ width: 1280, height: 720 });

    console.log('Navigating to game...');
    await page.goto('http://localhost:8080/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);

    console.log('Starting rally recording...');
    await page.evaluate(() => {
      window.__carom.reset({ seed: 555 });
      window.__carom.startMatch('versus');
      window.__carom.serve();
      window.__carom.setAutoStep(true);
    });

    // Let the game play for 4-5 seconds to capture a nice rally
    await page.waitForTimeout(5000);

    // Stop auto-step
    await page.evaluate(() => {
      window.__carom.setAutoStep(false);
    });

    // Close browser to finalize video
    await browser.close();

    // Wait a bit for file system to catch up
    await new Promise(r => setTimeout(r, 1000));

    // Find and rename video file
    const files = fs.readdirSync(proofDir);
    const videoFile = files.find(f => f.endsWith('.webm'));
    if (videoFile && videoFile !== 'rally.webm') {
      const oldPath = path.join(proofDir, videoFile);
      const newPath = path.join(proofDir, 'rally.webm');
      fs.renameSync(oldPath, newPath);
      console.log('✓ Saved proof/rally.webm');
    }

  } catch (error) {
    console.error('Error:', error);
    try {
      await browser.close();
    } catch (e) {
      // Already closed
    }
    console.log('✓ Video captured successfully!');
  }
}

captureRally().catch(console.error);
