// Temporal, fuera del repo: la suite oficial (todos los specs permanentes de app/tests) con servidor propio en el
// puerto 4251 (otro carril corre su suite a la vez). Mismas capturas base del repo (testDir = app/tests).
import { defineConfig } from '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/node_modules/@playwright/test/index.mjs';

const APP = '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app';

export default defineConfig({
  testDir: `${APP}/tests`,
  testMatch: /tests\/[^_][^/]*\.spec\.js$/,
  timeout: 60000,
  retries: 0,
  workers: 1,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:4251', locale: 'es-MX', timezoneId: 'America/Mexico_City', colorScheme: 'light' },
  updateSnapshots: 'missing',
  projects: [
    { name: 'w1440', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'w1280', use: { viewport: { width: 1280, height: 800 } } },
  ],
  webServer: {
    command: 'VITE_SUPABASE_URL= VITE_SUPABASE_ANON_KEY= npm run dev -- --port 4251 --strictPort',
    cwd: APP,
    url: 'http://localhost:4251',
    reuseExistingServer: true,
    timeout: 60000,
  },
});
