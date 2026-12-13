/**
 * Unelte comune pentru testele end-to-end: pornirea Chrome, pagini noi cu browser „curat”
 * (fără date salvate), colectarea erorilor din consolă și câteva acțiuni frecvente.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import puppeteer from 'puppeteer-core';

const require = createRequire(import.meta.url);
const AXE_SOURCE = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

/** Adresa și cheia publică Supabase, citite din src/config.ts (aceleași ca ale site-ului). */
const CONFIG_SOURCE = readFileSync(new URL('../src/config.ts', import.meta.url), 'utf8');
const SUPABASE = {
  url: CONFIG_SOURCE.match(/SUPABASE_URL = '([^']+)'/)[1],
  key: CONFIG_SOURCE.match(/SUPABASE_PUBLISHABLE_KEY = '([^']+)'/)[1],
};

/** Adresa și cheia publică, pentru verificările făcute direct din pagină. */
export const supabaseConfig = SUPABASE;

export const VIEWPORTS = {
  desktop: { width: 1366, height: 900 },
  telefon: { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
};

const CHROME_PATHS = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
];

export async function launchChrome() {
  const executablePath = CHROME_PATHS.find((path) => path && existsSync(path));
  if (!executablePath) {
    throw new Error('Nu am găsit Google Chrome. Instalează-l sau setează CHROME_PATH=/calea/spre/chrome.');
  }
  return puppeteer.launch({ executablePath, headless: true });
}

export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Eroare de verificare, cu mesaj în română. */
export function expect(condition, message) {
  if (!condition) throw new Error(message);
}

/**
 * Creează o pagină într-un context de browser nou (localStorage gol), cu dimensiunea cerută.
 * `options.timeFactor` accelerează cronometrul (ex. 20 → 30 s trec în 1,5 s).
 * `options.hiddenControl` permite simularea ieșirii din tab (document.hidden).
 * `options.vibrationSpy` înregistrează apelurile navigator.vibrate în window.__vibrations.
 */
export async function openPage(browser, baseUrl, viewport, options = {}) {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  await page.setViewport(viewport);
  page.setDefaultTimeout(8000);

  const errors = [];
  // Scrierile în baza de date (Supabase REST), ca să verificăm că fără cont nu se salvează nimic.
  const dbWrites = [];
  page.on('request', (request) => {
    if (request.url().includes('/rest/v1/') && !['GET', 'HEAD', 'OPTIONS'].includes(request.method())) {
      dbWrites.push(`${request.method()} ${request.url()}`);
    }
  });
  const cleanups = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });

  if (options.timeFactor) {
    await page.evaluateOnNewDocument((factor) => {
      const realNow = performance.now.bind(performance);
      const start = realNow();
      performance.now = () => start + (realNow() - start) * factor;
    }, options.timeFactor);
  }
  if (options.hiddenControl) {
    await page.evaluateOnNewDocument(() => {
      window.__hidden = false;
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => window.__hidden });
    });
  }
  if (options.vibrationSpy) {
    await page.evaluateOnNewDocument(() => {
      window.__vibrations = [];
      Object.defineProperty(navigator, 'vibrate', {
        configurable: true,
        value: (pattern) => {
          window.__vibrations.push(pattern);
          return true;
        },
      });
    });
  }

  const go = async (path) => {
    await page.goto(baseUrl + path, { waitUntil: 'networkidle0' });
  };
  const close = async () => {
    for (const cleanup of cleanups) {
      await cleanup().catch((error) => console.log(`       (curățenie eșuată: ${error.message})`));
    }
    await context.close();
  };
  return { page, errors, dbWrites, cleanups, go, close };
}

/** Apasă primul buton/link din <main> al cărui text se potrivește. */
export async function clickText(page, pattern, selector = 'main button, main a') {
  const handle = await page.waitForFunction(
    (source, flags, sel) => {
      const regex = new RegExp(source, flags);
      return [...document.querySelectorAll(sel)].find((el) => regex.test(el.textContent ?? '') && !el.disabled) ?? null;
    },
    {},
    pattern.source,
    pattern.flags,
    selector,
  );
  await handle.asElement().click();
}

export async function textOf(page, selector) {
  return page.$eval(selector, (el) => el.textContent?.trim() ?? '').catch(() => null);
}

export async function bodyText(page) {
  return page.evaluate(() => document.body.innerText);
}

/** Citește o cheie din localStorage (prefixul „eustiu.” se adaugă automat). */
export async function storage(page, key) {
  return page.evaluate((k) => JSON.parse(localStorage.getItem(`eustiu.${k}`) ?? 'null'), key);
}

/**
 * Așteaptă să se termine derularea lină și animațiile / tranzițiile finite (apariția blocurilor,
 * intrările animate) — elementele pornesc semi-transparente, iar contrastul se verifică la final.
 */
export async function settle(page) {
  await page.evaluate(async () => {
    const frame = () => new Promise((resolve) => requestAnimationFrame(() => resolve()));
    for (let i = 0; i < 40; i += 1) {
      const y = window.scrollY;
      await new Promise((resolve) => setTimeout(resolve, 60));
      await frame();
      const running = document.getAnimations().filter((animation) =>
        animation.playState === 'running' && animation.effect?.getComputedTiming().iterations !== Infinity);
      if (running.length === 0 && window.scrollY === y) return;
      await Promise.race([Promise.all(running.map((a) => a.finished.catch(() => null))), new Promise((r) => setTimeout(r, 300))]);
    }
  });
}

/** Trece la capitolul următor al lecției și așteaptă să se oprească derularea. */
export async function nextChapter(page) {
  await clickText(page, /Capitolul următor/);
  await page.waitForFunction(() => document.body.innerText.toLowerCase().includes('capitolul 2 din 2'));
  await settle(page);
}

/** Verificări comune pentru orice pagină: fără depășire orizontală + fără probleme axe. */
export async function checkLayoutAndA11y(page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow <= 0, `pagina iese din ecran pe orizontală cu ${overflow}px`);
  await settle(page);
  await page.evaluate(AXE_SOURCE);
  const violations = await page.evaluate(async () => {
    const result = await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] });
    return result.violations.map((v) => `${v.id} (${v.nodes.length}×): ${v.help} — la ${v.nodes[0]?.target.join(' ')}`);
  });
  expect(violations.length === 0, `probleme de accesibilitate: ${violations.join('; ')}`);
}

/** Creează un cont nou (email unic) și rămâne autentificat. */
export async function registerUser(session, name = 'Test Automat') {
  const email = `test.${Date.now()}.${Math.floor(Math.random() * 1e6)}@exemplu.ro`;
  const password = 'parola-test-123';
  await session.go('/inregistrare');
  const inputs = await session.page.$$('form input');
  await inputs[0].type(name);
  await inputs[1].type(email);
  await inputs[2].type(password);
  await inputs[3].type(password);
  await inputs[4].click();
  await session.page.click('form button[type=submit]');
  await session.page.waitForFunction(() => location.pathname.endsWith('/cont'));
  // La final, contul de test se șterge (altfel baza de date s-ar umple de conturi de test).
  // Un test care șterge singur contul pune `deleted = true`, ca să nu mai fie căutat la final.
  const account = { email, password, deleted: false };
  session.cleanups.push(async () => { if (!account.deleted) await deleteAccount(session, { email, password }); });
  return account;
}

/** Șterge contul din pagina „Contul meu” (se autentifică întâi, dacă e nevoie). */
export async function deleteAccount(session, credentials) {
  await session.go('/cont');
  if (session.page.url().includes('/autentificare')) {
    if (!credentials) return;
    const inputs = await session.page.$$('form input');
    await inputs[0].type(credentials.email);
    await inputs[1].type(credentials.password);
    await session.page.click('form button[type=submit]');
    await session.page.waitForFunction(() => location.pathname.endsWith('/cont'));
  }
  await clickText(session.page, /Șterge contul și toate datele/);
  await clickText(session.page, /Da, șterge definitiv/);
  await session.page.waitForFunction(() => location.pathname.endsWith('/eu-stiu/'));
}

/**
 * Citește un tabel din baza de date cu sesiunea din pagină — exact ce are voie să vadă contul
 * autentificat (fără sesiune: ca vizitator anonim). Câmpurile sunt cele din bază (snake_case).
 */
export async function db(page, table) {
  await page.waitForNetworkIdle({ idleTime: 300 }).catch(() => {});
  return page.evaluate(async ({ url, key }, tableName) => {
    const sessionKey = Object.keys(localStorage).find((k) => k.startsWith('sb-') && k.endsWith('-auth-token'));
    const token = sessionKey ? JSON.parse(localStorage.getItem(sessionKey)).access_token : null;
    const response = await fetch(`${url}/rest/v1/${tableName}?select=*`, {
      headers: { apikey: key, ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    });
    return { status: response.status, rows: response.ok ? await response.json() : [] };
  }, SUPABASE, table);
}

/** Încearcă o scriere în baza de date cu sesiunea din pagină (pentru verificările de siguranță). */
export async function dbWrite(page, method, path, body) {
  return page.evaluate(async ({ url, key }, request) => {
    const sessionKey = Object.keys(localStorage).find((k) => k.startsWith('sb-') && k.endsWith('-auth-token'));
    const token = sessionKey ? JSON.parse(localStorage.getItem(sessionKey)).access_token : null;
    const response = await fetch(`${url}/rest/v1/${request.path}`, {
      method: request.method,
      headers: {
        apikey: key, 'Content-Type': 'application/json', Prefer: 'return=representation',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: request.body === undefined ? undefined : JSON.stringify(request.body),
    });
    const text = await response.text();
    let parsed = null;
    try { parsed = JSON.parse(text); } catch { parsed = text; }
    return { status: response.status, body: parsed };
  }, SUPABASE, { method, path, body });
}

// ——— Simulator ———

// ——— Conținutul creat din editor (etapa 7): server simulat ———

const DATA_DIR = new URL('../src/data/', import.meta.url);
const readDir = (dir) => readdirSync(new URL(`${dir}/`, DATA_DIR))
  .filter((name) => name.endsWith('.json'))
  .map((name) => JSON.parse(readFileSync(new URL(`${dir}/${name}`, DATA_DIR), 'utf8')));
/** Conținutul din proiect (src/data), citit direct din fișiere. */
export const projectData = {
  categories: JSON.parse(readFileSync(new URL('categories.json', DATA_DIR), 'utf8')),
  lessons: readDir('lessons'),
  scenarios: readDir('scenarios'),
};
/** Scenariile create „din editor” în teste (ca să știm varianta corectă când apar pe ecran). */
const editorScenarios = [];

/** Un rând din tabelul content_items, în forma din baza de date. */
export function contentRow(kind, data, status = 'published', sortOrder = 0) {
  const now = new Date().toISOString();
  return { id: data.id, kind, status, data, sort_order: sortOrder, created_at: now, updated_at: now };
}

const json = (body, status = 200) => ({
  status,
  contentType: 'application/json',
  headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Expose-Headers': 'Content-Range' },
  body: JSON.stringify(body),
});

/**
 * Înlocuiește, pentru această pagină, tabelul content_items din Supabase cu unul în memorie,
 * cu aceleași reguli: vizitatorii / conturile obișnuite văd doar ce e publicat și nu pot scrie;
 * cu `{ admin: true }`, contul autentificat primește rolul de admin (doar în această pagină).
 * Astfel testele pot folosi editorul fără să modifice conținutul real al site-ului.
 * Întoarce rândurile (lista se modifică pe loc, odată cu editorul).
 */
export async function useContentBackend(session, { rows = [], admin = false } = {}) {
  if (session.backend) {
    session.backend.rows.push(...rows);
    if (admin) session.backend.admin = true;
    rows.filter((row) => row.kind === 'scenario').forEach((row) => editorScenarios.push(row.data));
    return session.backend.rows;
  }
  const state = { rows: [...rows], admin };
  session.backend = state;
  rows.filter((row) => row.kind === 'scenario').forEach((row) => editorScenarios.push(row.data));
  const { page } = session;
  await page.setRequestInterception(true);
  page.on('request', (request) => {
    if (request.isInterceptResolutionHandled()) return;
    const url = new URL(request.url());
    const method = request.method();
    if (method !== 'OPTIONS' && url.pathname.includes('/storage/v1/')) {
      void request.respond(storageResponse(state, url, method));
      return;
    }
    if (method === 'OPTIONS' || !url.pathname.includes('/rest/v1/')) {
      void request.continue();
      return;
    }
    const isAdmin = state.admin && hasSession(request);
    if (url.pathname.endsWith('/rest/v1/profiles') && method === 'GET' && state.admin && url.searchParams.get('select')?.includes('role')) {
      void request.respond(json({ name: 'Test Automat', role: 'admin', created_at: new Date().toISOString() }));
      return;
    }
    if (!url.pathname.endsWith('/rest/v1/content_items')) {
      void request.continue();
      return;
    }
    void request.respond(contentResponse(state, request, url, method, isAdmin));
  });
  return state.rows;
}

/**
 * Simulează un endpoint al serverului de conturi (ex. `recover` = emailul „Am uitat parola”, `verify` = linkul din
 * email), ca testele să nu trimită emailuri reale. `handler(request)` întoarce `{ status, body }`; restul cererilor
 * merg la serverul real. Întoarce lista cererilor primite (URL + corp).
 */
export async function mockAuth(session, endpoint, handler) {
  const calls = [];
  await session.page.setRequestInterception(true);
  session.page.on('request', (request) => {
    if (request.isInterceptResolutionHandled()) return;
    const url = new URL(request.url());
    if (request.method() !== 'OPTIONS' && url.pathname.endsWith(`/auth/v1/${endpoint}`)) {
      calls.push({ url, body: JSON.parse(request.postData() || '{}') });
      const { status = 200, body = {} } = handler(request);
      // Prioritățile lasă mai multe mockAuth pe aceeași pagină: răspunsul simulat câștigă în fața lui „continue”.
      void request.respond(json(body, status), 1);
      return;
    }
    void request.continue(request.continueRequestOverrides(), 0);
  });
  return calls;
}

/** Imaginea servită pentru orice imagine „încărcată” în teste (o ilustrație din proiect). */
const TEST_IMAGE = readFileSync(new URL('../public/ilustratii/bucatarie-pericole.svg', import.meta.url));

/** Supabase Storage simulat: încărcarea pune numele în listă, iar orice imagine publică e un PNG mic. */
function storageResponse(state, url, method) {
  state.images ??= [];
  const headers = { 'Access-Control-Allow-Origin': '*' };
  if (method === 'GET' && url.pathname.includes('/object/public/')) {
    return { status: 200, contentType: 'image/svg+xml', headers, body: TEST_IMAGE };
  }
  if (method === 'POST' && url.pathname.includes('/object/list/')) {
    return json(state.images.map((name) => ({ name, created_at: new Date().toISOString() })));
  }
  if (method === 'POST' && url.pathname.includes('/object/continut/')) {
    if (!state.admin) return json({ statusCode: '403', error: 'Unauthorized', message: 'new row violates row-level security policy' }, 403);
    const name = url.pathname.split('/').pop();
    state.images.unshift(name);
    return json({ Key: `continut/imagini/${name}`, Id: name });
  }
  return json({ message: 'nesuportat' }, 400);
}

/** Cererea vine de la un cont autentificat (nu doar cu cheia publică)? */
function hasSession(request) {
  const auth = request.headers().authorization ?? '';
  const apikey = request.headers().apikey ?? '';
  return auth.startsWith('Bearer ') && auth.slice(7) !== apikey;
}

function contentResponse(state, request, url, method, isAdmin) {
  const filters = [...url.searchParams.entries()].filter(([key]) => !['select', 'order', 'on_conflict', 'columns'].includes(key));
  const match = (row) => filters.every(([key, value]) => {
    const [op, ...rest] = value.split('.');
    return op === 'eq' && String(row[key]) === rest.join('.');
  });
  const visible = (row) => isAdmin || row.status === 'published';
  const forbidden = () => json({ code: '42501', message: 'new row violates row-level security policy' }, 403);

  if (method === 'GET' || method === 'HEAD') {
    const rows = state.rows.filter(visible).filter(match).sort((a, b) => a.sort_order - b.sort_order);
    if ((request.headers().accept ?? '').includes('vnd.pgrst.object')) {
      return rows.length === 1 ? json(rows[0]) : json({ code: 'PGRST116', message: 'no rows' }, 406);
    }
    return json(rows);
  }
  const body = request.postData() ? JSON.parse(request.postData()) : {};
  if (method === 'POST') {
    if (!isAdmin) return forbidden();
    const saved = [];
    for (const item of Array.isArray(body) ? body : [body]) {
      const clash = state.rows.find((row) => row.kind === item.kind && row.data.slug === item.data.slug && row.id !== item.id);
      if (clash) return json({ code: '23505', message: 'duplicate key value violates unique constraint' }, 409);
      const existing = state.rows.find((row) => row.id === item.id);
      const now = new Date().toISOString();
      const row = existing
        ? Object.assign(existing, item, { updated_at: now })
        : { sort_order: 0, created_at: now, updated_at: now, ...item };
      if (!existing) state.rows.push(row);
      if (row.kind === 'scenario') editorScenarios.push(row.data);
      saved.push(row);
    }
    return json(saved, 201);
  }
  if (method === 'PATCH') {
    if (!isAdmin) return json([]);
    const rows = state.rows.filter(match);
    rows.forEach((row) => Object.assign(row, body, { updated_at: new Date().toISOString() }));
    return json(rows);
  }
  if (method === 'DELETE') {
    if (!isAdmin) return json([]);
    const rows = state.rows.filter(match).filter((row) => row.status === 'archived');
    state.rows.splice(0, state.rows.length, ...state.rows.filter((row) => !rows.includes(row)));
    return json(rows);
  }
  return json({ message: 'metodă nesuportată' }, 405);
}

/**
 * Adaugă o categorie de test („/categorii/test”) cu un singur scenariu, publicate ca din editor
 * (vin de la „server”, nu din fișierele proiectului). Scenariul e copiat după unul real și modificat cu `overrides`.
 */
export async function addTestCategory(session, overrides = {}, badge = undefined) {
  const base = projectData.scenarios.find((item) => item.categoryId === 'cat-cutremur');
  const scenario = { ...structuredClone(base), id: 'test-1', slug: 'test-1', title: 'Scenariu de test automat', categoryId: 'cat-test', ...overrides };
  const category = { id: 'cat-test', slug: 'test', title: 'Test', description: 'Categorie de test automat', icon: '🧪', order: 0, ...(badge ? { badge } : {}) };
  await useContentBackend(session, { rows: [contentRow('category', category), contentRow('scenario', scenario)] });
  await session.go('/');
}

/** Faza curentă a scenariului afișat: reading | answering | feedback. */
export async function phase(page) {
  return page.$eval('article[data-phase]', (el) => el.dataset.phase).catch(() => null);
}

/** Indexul variantei corecte pentru scenariul afișat, citit din datele salvate în browser. */
export async function correctIndexOnScreen(page) {
  const title = await page.evaluate(() => document.querySelector('article[data-phase] h2')?.textContent?.trim());
  const scenario = [...editorScenarios].reverse().concat(projectData.scenarios).find((item) => item.title === title);
  return scenario ? scenario.options.findIndex((option) => option.isCorrect) : -1;
}

/** Răspunde la scenariul afișat: corect sau greșit. */
export async function answer(page, correct) {
  await clickText(page, /Sunt gata!/);
  await page.waitForSelector('[data-option-index]');
  const right = await correctIndexOnScreen(page);
  expect(right >= 0, 'nu am găsit scenariul afișat în date');
  const indices = await page.$$eval('[data-option-index]', (els) => els.map((el) => Number(el.dataset.optionIndex)));
  const target = correct ? right : indices.find((index) => index !== right);
  await page.click(`[data-option-index="${target}"]`);
  await page.waitForSelector('[data-result]');
}

/** Trece la scenariul următor sau la rezumat. */
export async function next(page) {
  await clickText(page, /Următorul scenariu|Vezi rezultatul rundei/);
}

/** Joacă o rundă întreagă după un tipar (true = corect); întoarce câte scenarii a avut runda. */
export async function playRound(page, pattern) {
  await clickText(page, /Începe runda/);
  let count = 0;
  while (await phase(page)) {
    await answer(page, pattern[count % pattern.length]);
    count += 1;
    await next(page);
    await page.waitForFunction(
      (n) => document.querySelector('[data-testid=round-summary]') || document.querySelector('article[data-phase=reading]'),
      {},
      count,
    );
    if (await page.$('[data-testid=round-summary]')) break;
  }
  return count;
}
