import { defineConfig } from '@playwright/test';

const live = process.env.SWARMPAIR_LIVE_TEST === '1';
const url = live ? 'http://127.0.0.1:5173' : 'http://127.0.0.1:4187';

export default defineConfig({
  testDir: './tests',
  use: {
    baseURL: url,
    channel: live ? 'chrome' : undefined,
    reducedMotion: 'reduce',
    launchOptions: { args: ['--enable-unsafe-swiftshader'] },
  },
  webServer: live
    ? undefined
    : {
        command:
          'npm run build && npm run preview -- --host 127.0.0.1 --port 4187 --strictPort',
        url,
        reuseExistingServer: false,
      },
});
