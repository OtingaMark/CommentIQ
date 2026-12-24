import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:5179';
const port = Number(process.env.COMMENTIQ_TEST_PORT || 8765);
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('Invalid test port');
const api = 'http://127.0.0.1:' + port;
export default defineConfig({
  testDir: './e2e',
  workers: 2,
  use: { baseURL, channel: process.env.TEST_BROWSER || 'chrome', trace: 'retain-on-failure' },
  projects: [
    { name: 'tablet', use: { viewport: { width: 768, height: 1024 } } },
    { name: 'laptop', use: { viewport: { width: 1100, height: 768 } } },
    { name: 'desktop', use: { viewport: { width: 1366, height: 850 } } },
    { name: 'mobile', use: { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true } },
  ],
  webServer: [
    { command: 'npm run dev -- --host 127.0.0.1 --port 5179 --strictPort --config e2e/vite.config.js', url: baseURL,
      env: { VITE_API_URL: api } },
    { command: (process.platform === 'win32' ? '.venv\\Scripts\\python.exe' : '.venv/bin/python') +
        ' -m uvicorn app.main:app --host 127.0.0.1 --port ' + port + ' --no-access-log',
      cwd: '../backend', url: api + '/api/health',
      env: { FRONTEND_ORIGIN: baseURL, GEMINI_API_KEY: '', YOUTUBE_API_KEY: '', PYTHON_DOTENV_DISABLED: '1' } },
  ],
});
