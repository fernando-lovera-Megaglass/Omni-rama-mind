// Contact avatar inheritance (pedido del usuario, 30-dic-2026): in record context a contact without a
// photo of its own inherits the company's circle when the company has a logo (companyAvatarHtml), and
// keeps its coloured initials (recordAvatarHtml) when the company has none or there is no company.
// primaryCompanyOf resolves the contact's primary company (companyId, else the first association link).
// Run: node scripts/smoke-contact-avatar.mjs
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const log = (...a) => console.log('[contact-avatar]', ...a);
const fail = (msg) => { console.error(`[contact-avatar] FAIL: ${msg}`); process.exit(1); };
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {}, key: () => null, length: 0 };

const data = await import(resolve(here, '../src/data.js'));
const { contactAvatarHtml, recordAvatarHtml } = await import(resolve(here, '../src/owner.js'));

// ---- primaryCompanyOf over the demo dataset ----
const withCompany = data.allContacts().find((r) => r.companyId);
const withoutCompany = data.allContacts().find((r) => !r.companyId && !(r.assoc_companies || []).length);
if (!withCompany || !withoutCompany) fail('demo dataset needs contacts with and without a company');
const company = data.primaryCompanyOf(withCompany);
if (!company || Number(company.id) !== Number(withCompany.companyId)) fail(`primary company (${company && company.id} ≠ ${withCompany.companyId})`);
if (data.primaryCompanyOf(withoutCompany) !== null) fail('contact without company → null');
log(`empresa principal: «${withCompany.name}» → «${company.name}»; contacto sin empresa → null`);

// ---- no logo (demo default): the contact keeps its coloured initials, no image ----
const plain = contactAvatarHtml(withCompany, '', company);
if (!plain.includes(`avatar`) || plain.includes('<img') || !plain.includes('style="background:#')) fail(`coloured initials without logo (${plain.slice(0, 120)})`);
if (plain !== recordAvatarHtml(withCompany, '')) fail('without a logo it is exactly the coloured initials');
log(`sin logo: círculo de iniciales con color (${withCompany.name.split(' ').map((w) => w[0]).join('')})`);

// ---- with a logo: the contact inherits the company's circle (soft, with the image) ----
const withLogo = { ...data.findRecord('companies', company.id), logoUrl: 'https://example.com/logo.png' };
const inherited = contactAvatarHtml(withCompany, '', withLogo);
if (!inherited.includes('avatar--soft') || !inherited.includes('src="https://example.com/logo.png"')) fail(`inherits the company circle (${inherited.slice(0, 160)})`);
const initials = company.name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
if (!inherited.includes(`>${initials}<img`)) fail(`company initials behind the image (${inherited.slice(0, 160)})`);
log(`con logo: hereda el círculo de «${company.name}» (iniciales ${initials} + imagen)`);

// ---- a contact with no company never inherits, even asked ----
const solo = contactAvatarHtml(withoutCompany, '', null);
if (solo.includes('<img') || solo.includes('avatar--soft')) fail('no company → no inheritance');
log('sin empresa: nunca hereda');

console.log('[contact-avatar] OK');
process.exit(0);
