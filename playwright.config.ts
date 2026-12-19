import { defineConfig, devices } from '@playwright/test';

// Testes de fluxo contra o build de produção (vite preview).
// BASE_URL permite rodar os mesmos testes contra a URL publicada:
//   BASE_URL=https://tass154.github.io/cardapio-digital-nfc/ npx playwright test
const external = process.env.BASE_URL;

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30_000,
  fullyParallel: true,
  workers: process.env.CI ? 2 : 3,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: external ?? 'http://127.0.0.1:4173/',
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 860 } } },
  ],
  webServer: external
    ? undefined
    : {
        command: 'npm run build && npm run preview -- --host 127.0.0.1',
        url: 'http://127.0.0.1:4173/',
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
      },
});
