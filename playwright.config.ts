import { defineConfig } from '@playwright/test';

const live = process.env.SWARMPAIR_LIVE_TEST === '1';
const url = live ? 'http://127.0.0.1:5173' : 'http://127.0.0.1:4187';

export default defineConfig({
  testDir: './tests',
  forbidOnly: !!process.env.CI, // a test.only left behind would skip every other test and still pass
  workers: 3,
  use: {
    baseURL: url,
    channel: live ? 'chrome' : undefined,
    reducedMotion: 'reduce',
    actionTimeout: 6000,
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'laptop', use: { viewport: { width: 1280, height: 720 } } },
    { name: 'mobile', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
  webServer: live
    ? undefined
    : {
        command: 'npm run build && npm run preview -- --host 127.0.0.1 --port 4187 --strictPort',
        url,
        reuseExistingServer: false,
      },
});
