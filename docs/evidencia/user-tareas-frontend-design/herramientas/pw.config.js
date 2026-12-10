// Temporal, fuera del repo: capturas antes/después de user-tareas-frontend-design (modo demo, servidor propio 4521).
import { defineConfig } from '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/node_modules/@playwright/test/index.mjs';

const APP = '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app';

export default defineConfig({
  testDir: '/tmp/tad-w/tests',
  timeout: 180000,
  retries: 0,
  workers: 1,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:4521', locale: 'es-MX', timezoneId: 'America/Mexico_City', colorScheme: 'light' },
  projects: [
    { name: 'w1440', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'w1280', use: { viewport: { width: 1280, height: 800 } } },
  ],
  webServer: {
    command: 'VITE_SUPABASE_URL= VITE_SUPABASE_ANON_KEY= npm run dev -- --port 4521 --strictPort',
    cwd: APP,
    url: 'http://localhost:4521',
    reuseExistingServer: false,
    timeout: 60000,
  },
});
