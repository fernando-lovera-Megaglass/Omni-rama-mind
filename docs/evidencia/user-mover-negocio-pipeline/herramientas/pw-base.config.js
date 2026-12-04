// Temporal: la misma pantalla en el commit base (worktree /tmp/mnp-w/base), servidor fresco en el puerto 4467.
import { defineConfig } from '/Users/fernandolovera/Documents/Craft Anything/app-hubspot-com/app/node_modules/@playwright/test/index.mjs';

const APP = '/tmp/mnp-w/base';

export default defineConfig({
  testDir: `${APP}/tests`,
  testMatch: /tests\/[^_][^/]*\.spec\.js$/,
  timeout: 60000,
  retries: 0,
  workers: 1,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:4467', locale: 'es-MX', timezoneId: 'America/Mexico_City', colorScheme: 'light' },
  updateSnapshots: 'missing',
  projects: [
    { name: 'w1280', use: { viewport: { width: 1280, height: 800 } } },
  ],
  webServer: {
    command: 'VITE_SUPABASE_URL= VITE_SUPABASE_ANON_KEY= npm run dev -- --port 4467 --strictPort',
    cwd: APP,
    url: 'http://localhost:4467',
    reuseExistingServer: false,
    timeout: 60000,
  },
});
