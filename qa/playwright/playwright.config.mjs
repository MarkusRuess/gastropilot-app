import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
 testDir: './tests', timeout: 30000, retries: process.env.CI ? 1 : 0,
 reporter: [['list'], ['html', { outputFolder: 'test-report', open: 'never' }]],
 use: { trace: 'retain-on-failure', screenshot: 'only-on-failure', video: 'off' },
 projects: [
  { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
  { name: 'mobile', use: { ...devices['iPhone 13'], browserName: 'chromium' } },
  { name: 'webkit', use: { ...devices['iPhone 13'], browserName: 'webkit' } }
 ]
});
