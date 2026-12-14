// Temporal, fuera del repo: capturas antes/después de user-kpis-sin-scroll-completa (modo demo, servidor propio 4561;
// 1440, 1280 y 880 de ancho).
import { defineConfig } from '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/node_modules/@playwright/test/index.mjs';

const APP = '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app';

export default defineConfig({
  testDir: '/tmp/ksc-w/tests',
  timeout: 180000,
  retries: 0,
  workers: 1,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:4561', locale: 'es-MX', timezoneId: 'America/Mexico_City', colorScheme: 'light' },
  projects: [
    { name: 'w1440', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'w1280', use: { viewport: { width: 1280, height: 800 } } },
    { name: 'w880', use: { viewport: { width: 880, height: 800 } } },
  ],
  webServer: {
    command: 'VITE_SUPABASE_URL= VITE_SUPABASE_ANON_KEY= npm run dev -- --port 4561 --strictPort',
    cwd: APP,
    url: 'http://localhost:4561',
    reuseExistingServer: false,
    timeout: 60000,
  },
});
