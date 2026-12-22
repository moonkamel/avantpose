import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: 'tests/e2e', outputDir: 'test-results', timeout: 60000, fullyParallel: true, workers: 3, reporter: 'list',
  use: { deviceScaleFactor: process.env.SORTIE ? 2 : undefined, baseURL: 'http://localhost:3111', viewport: { width: 360, height: 740 }, hasTouch: true, trace: 'off', acceptDownloads: true },
  webServer: { command: 'npx next start -p 3111', url: 'http://localhost:3111', reuseExistingServer: true },
});
