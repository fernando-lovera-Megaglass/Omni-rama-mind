// user-avatar-topbar (pedido del usuario, 15-dic-2026): la foto de perfil subida en Configuración › General › Perfil
// se ve recortada en círculo en la barra superior (chip de cuenta) y en todos los avatares del usuario actual
// (menús de propietario, asignaciones, usuarios y equipos), con el mismo tamaño y círculo que la inicial; sin foto
// vuelve la inicial con su color. La fuente es una sola (el registro de src/avatars.js, alimentado por el perfil
// guardado), se actualiza en caliente al subir o quitar, y funciona igual en modo demo (persistencia local).
import { test, expect } from './fixtures.js';

const PROFILE = { first: 'Fernando', last: 'Lovera', email: 'fernando.lovera@megaglass.us' };
// Una foto de prueba dibujada en el navegador (naranja, círculo azul, cuadro amarillo), como PNG y como data URL.
const drawPhoto = (page) => page.evaluate(() => {
  const c = document.createElement('canvas'); c.width = 320; c.height = 320;
  const g = c.getContext('2d');
  g.fillStyle = '#f07828'; g.fillRect(0, 0, 320, 320);
  g.fillStyle = '#1e5aa0'; g.beginPath(); g.arc(160, 160, 120, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#fadc3c'; g.fillRect(120, 120, 80, 80);
  return { png: c.toDataURL('image/png'), jpeg: c.toDataURL('image/jpeg', 0.9) };
});
const setProfile = (page, profile) => page.evaluate((p) => { localStorage.setItem('crm:profile', JSON.stringify(p)); localStorage.removeItem('crm:avatars'); }, profile);
const rect = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
const chip = (page) => page.locator('#account-avatar');
const expectPhoto = async (loc) => {
  await expect(loc).toHaveClass(/avatar--img/);
  await expect(loc).toHaveText('');
  await expect(loc).toHaveCSS('background-image', /^url\("data:image\/jpeg/);
};
const expectInitials = async (loc, text) => {
  await expect(loc).not.toHaveClass(/avatar--img/);
  await expect(loc).toHaveText(text);
  await expect(loc).toHaveCSS('background-image', 'none');
};
// Sube la foto desde Perfil (recorte → Guardar).
async function uploadPhoto(page) {
  const { png } = await drawPhoto(page);
  await page.setInputFiles('#avatar-file', { name: 'foto.png', mimeType: 'image/png', buffer: Buffer.from(png.split(',')[1], 'base64') });
  await expect(page.locator('#avatar-crop')).toBeVisible();
  await page.click('#avatar-crop [data-ac="save"]');
  await expect(page.locator('.gavatar .avatar--img')).toBeVisible();
}
const openRecordOwner = async (page, url) => {
  await page.goto(url);
  await expect(page.locator('h1:visible').first()).toBeVisible();
  await page.locator('#rec-props .props__row[data-key="owner"] [data-edit-key="owner"]').click();
  const osel = page.locator('#rec-props .osel');
  await osel.locator('.osel__btn').click();
  await expect(osel.locator('.osel__panel')).toBeVisible();
  return osel;
};

test.describe('Foto de perfil en la barra superior y en los avatares', () => {
  test('subir la foto en Perfil la pone al instante en el chip de cuenta, con el mismo tamaño y círculo que la inicial, y en los avatares del propietario en listas, menús, usuarios y equipos', async ({ page }) => {
    await page.goto('/settings/#prefs-general');
    await setProfile(page, PROFILE);
    await page.reload();
    await expectInitials(chip(page), 'M');
    const before = await rect(chip(page));
    await expect(page.locator('.gavatar .avatar')).toHaveText('FL');
    await uploadPhoto(page);
    // En caliente: la misma página, sin recargar.
    await expectPhoto(chip(page));
    expect(await rect(chip(page))).toEqual(before);
    expect(before.w).toBe(28);
    expect(before.h).toBe(28);
    await expect(chip(page)).toHaveCSS('border-radius', '50%');
    await expect(chip(page)).toHaveCSS('background-size', 'cover');
    // Persistida: en la lista de contactos el chip y cada avatar de «Fernando L.» llevan la foto; los demás, iniciales.
    await page.goto('/contacts/');
    await expect(page.locator('#rows tr[data-id]').first()).toBeVisible();
    await expectPhoto(chip(page));
    const mine = page.locator('#rows .avatar[data-avkey="fernando l."]');
    expect(await mine.count()).toBeGreaterThan(0);
    await expect(page.locator('#rows .avatar[data-avkey="fernando l."]:not(.avatar--img)')).toHaveCount(0);
    await expectPhoto(mine.first());
    await expectInitials(page.locator('#rows .avatar[data-avkey="sofia r."]').first(), 'SR');
    // Menú de propietario (asignación) en la ficha: el botón y la opción de Fernando con la foto, los demás con iniciales.
    const osel = await openRecordOwner(page, '/contacts/record/?id=1');
    await expectPhoto(osel.locator('.osel__btn .avatar'));
    await expectPhoto(osel.locator('.osel__opt .avatar[data-avkey="fernando l."]'));
    await expectInitials(osel.locator('.osel__opt .avatar[data-avkey="sofia r."]'), 'SR');
    await expect(osel.locator('.osel__opt .avatar[data-avkey="fernando l."]')).toHaveCSS('width', '24px');
    await page.keyboard.press('Escape');
    // Usuarios y equipos.
    await page.goto('/settings/#account-users');
    await expectPhoto(page.locator('.uname .avatar[data-avkey="fernando l."]').first());
    await expectInitials(page.locator('.uname .avatar[data-avkey="sofia r."]').first(), 'SR');
  });

  test('quitar la foto en Perfil devuelve la inicial al chip y las iniciales con su color a los avatares, al instante y en las demás pantallas', async ({ page }) => {
    await page.goto('/settings/#prefs-general');
    await setProfile(page, PROFILE);
    await page.reload();
    await uploadPhoto(page);
    await expectPhoto(chip(page));
    await page.click('[data-act="avatar-rm"]');
    await expectInitials(chip(page), 'M');
    await expect(page.locator('.gavatar .avatar')).toHaveText('FL');
    await expect(page.locator('[data-act="avatar-rm"]')).toHaveCount(0);
    expect(await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('crm:avatars') || '{}')))).toEqual([]);
    await page.goto('/contacts/');
    await expect(page.locator('#rows tr[data-id]').first()).toBeVisible();
    await expectInitials(chip(page), 'M');
    await expect(page.locator('#rows .avatar[data-avkey="fernando l."].avatar--img')).toHaveCount(0);
    const first = page.locator('#rows .avatar[data-avkey="fernando l."]').first();
    await expectInitials(first, 'FL');
    await expect(first).toHaveCSS('background-color', await page.locator('#rows .avatar[data-avkey="fernando l."]').nth(1).evaluate((el) => getComputedStyle(el).backgroundColor));
  });

  test('la foto guardada en el perfil se ve en la barra superior y en los avatares aunque este navegador no tenga copia local (y una foto quitada en otro navegador desaparece)', async ({ page }) => {
    await page.goto('/contacts/');
    const { jpeg } = await drawPhoto(page);
    // El perfil (lo que muestra el círculo de Perfil) tiene la foto; el registro local no existe.
    await setProfile(page, { ...PROFILE, avatar: jpeg });
    await page.goto('/contacts/');
    await expect(page.locator('#rows tr[data-id]').first()).toBeVisible();
    await expectPhoto(chip(page));
    await expectPhoto(page.locator('#rows .avatar[data-avkey="fernando l."]').first());
    await page.goto('/settings/#prefs-general');
    await expectPhoto(chip(page));
    await expectPhoto(page.locator('.gavatar .avatar'));
    await expect(page.locator('[data-act="avatar-rm"]')).toBeVisible();
    // Al revés: la copia local sigue aquí pero el perfil ya no tiene foto (quitada en otro navegador).
    await page.evaluate((url) => { localStorage.setItem('crm:avatars', JSON.stringify({ __me: url, 'fernando l.': url })); localStorage.setItem('crm:profile', JSON.stringify({ first: 'Fernando', last: 'Lovera', email: 'fernando.lovera@megaglass.us' })); }, jpeg);
    await page.goto('/contacts/');
    await expect(page.locator('#rows tr[data-id]').first()).toBeVisible();
    await expectInitials(chip(page), 'M');
    await expectInitials(page.locator('#rows .avatar[data-avkey="fernando l."]').first(), 'FL');
  });

  test('los avatares ya pintados cambian en caliente cuando el registro cambia, sin volver a pintar la página', async ({ page }) => {
    await page.goto('/contacts/');
    await setProfile(page, PROFILE);
    await page.reload();
    await expect(page.locator('#rows tr[data-id]').first()).toBeVisible();
    const first = page.locator('#rows .avatar[data-avkey="fernando l."]').first();
    const color = await first.evaluate((el) => getComputedStyle(el).backgroundColor);
    const { jpeg } = await drawPhoto(page);
    const rowsBefore = await page.locator('#rows').evaluate((el) => el.children.length);
    await page.evaluate(async (url) => { const m = await import('/src/avatars.js'); m.registerAvatar(['Fernando L.'], url); }, jpeg);
    await expectPhoto(first);
    await expect(page.locator('#rows .avatar[data-avkey="fernando l."]:not(.avatar--img)')).toHaveCount(0);
    await expectInitials(page.locator('#rows .avatar[data-avkey="sofia r."]').first(), 'SR');
    await page.evaluate(async () => { const m = await import('/src/avatars.js'); m.unregisterAvatar(['Fernando L.']); });
    await expectInitials(first, 'FL');
    await expect(first).toHaveCSS('background-color', color);
    expect(await page.locator('#rows').evaluate((el) => el.children.length)).toBe(rowsBefore);
  });
});
