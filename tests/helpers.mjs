/**
 * Unelte comune pentru testele end-to-end: pornirea Chrome, pagini noi cu browser „curat”
 * (fără date salvate), colectarea erorilor din consolă și câteva acțiuni frecvente.
 */
import { existsSync, readFileSync } from 'node:fs';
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
    const result = await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'best-practice'] });
    return result.violations.map((v) => `${v.id} (${v.nodes.length}×): ${v.help}`);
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
  session.cleanups.push(() => deleteAccount(session, { email, password }));
  return { email, password };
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

// ——— Simulator ———

/**
 * Adaugă în browser o categorie de test („/categorii/test”) cu un singur scenariu,
 * copiat după unul real și modificat cu `overrides` (ex. { timeLimitSec: 40 }).
 */
export async function addTestCategory(session, overrides = {}, badge = undefined) {
  await session.go('/');
  await session.page.evaluate((extra, categoryBadge) => {
    const scenarios = JSON.parse(localStorage.getItem('eustiu.scenarios'));
    const base = scenarios.find((item) => item.categoryId === 'cat-cutremur');
    const fixture = { ...base, id: 'test-1', slug: 'test-1', title: 'Scenariu de test automat', categoryId: 'cat-test', ...extra };
    localStorage.setItem('eustiu.scenarios', JSON.stringify([...scenarios, fixture]));
    const categories = JSON.parse(localStorage.getItem('eustiu.categories'));
    const category = { id: 'cat-test', slug: 'test', title: 'Test', description: 'Categorie de test automat', icon: '🧪', order: 99, badge: categoryBadge };
    localStorage.setItem('eustiu.categories', JSON.stringify([...categories, category]));
  }, overrides, badge);
}

/** Faza curentă a scenariului afișat: reading | answering | feedback. */
export async function phase(page) {
  return page.$eval('article[data-phase]', (el) => el.dataset.phase).catch(() => null);
}

/** Indexul variantei corecte pentru scenariul afișat, citit din datele salvate în browser. */
export async function correctIndexOnScreen(page) {
  return page.evaluate(() => {
    const title = document.querySelector('article[data-phase] h2')?.textContent?.trim();
    const scenarios = JSON.parse(localStorage.getItem('eustiu.scenarios') ?? '[]');
    const scenario = scenarios.find((item) => item.title === title);
    return scenario ? scenario.options.findIndex((option) => option.isCorrect) : -1;
  });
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
