// Temporal: capturas ANTES desde el worktree del commit base (/tmp/spf-w/base), servidor fresco en el puerto 4441.
import { defineConfig } from '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/node_modules/@playwright/test/index.mjs';

const APP = '/tmp/spf-w/base';

export default defineConfig({
  testDir: '/tmp/spf-w/tests',
  timeout: 180000,
  retries: 0,
  workers: 1,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:4441', locale: 'es-MX', timezoneId: 'America/Mexico_City', colorScheme: 'light' },
  projects: [
    { name: 'w1440', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'w1280', use: { viewport: { width: 1280, height: 800 } } },
  ],
  webServer: {
    command: 'VITE_SUPABASE_URL= VITE_SUPABASE_ANON_KEY= npm run dev -- --port 4441 --strictPort',
    cwd: APP,
    url: 'http://localhost:4441',
    reuseExistingServer: false,
    timeout: 60000,
  },
});
