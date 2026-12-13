/**
 * Teste end-to-end „Eu Știu!” — rulează pe build-ul real (dist/), în Chrome, pe desktop și pe telefon.
 * Pornire: `npm run test:e2e` (face build-ul, apoi rulează testele).
 * Opțional: `npm run test:e2e -- simulator` rulează doar testele al căror nume conține „simulator”.
 */
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { preview } from 'vite';
import {
  addTestCategory, answer, bodyText, checkLayoutAndA11y, clickText, contentRow, expect, launchChrome, next, nextChapter, openPage, phase,
  projectData, useContentBackend,
  db, dbWrite, deleteAccount, mockAuth, supabaseConfig, playRound, registerUser, storage, textOf, VIEWPORTS, wait,
} from './helpers.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUTPUT = join(root, 'tests', 'output');
const filter = process.argv[2]?.toLowerCase();

const PAGES = [
  ['/', 'Știi ce să faci când contează?'],
  ['/categorii', 'Categorii'],
  ['/categorii/incendii-si-casa', 'Incendii și casă'],
  ['/categorii/conflict-in-public', 'Conflict în public'],
  ['/categorii/incendii-si-casa/ulei-aprins-in-tigaie', 'Ce faci dacă ia foc uleiul în tigaie'],
  ['/categorii/incendii-si-casa/bucataria-si-stingatorul', 'Bucătăria și stingătorul'],
  ['/categorii/incendii-si-casa/exerseaza', 'Incendii și casă'],
  ['/exerseaza', 'Scenarii aleatorii'],
  ['/autentificare', 'Autentificare'],
  ['/inregistrare', 'Creează cont'],
  ['/plan', 'Planul de urgență al familiei'],
  ['/progres', 'Cât de pregătit ești?'],
  ['/cautare', 'Ce vrei să exersezi?'],
  ['/am-uitat-parola', 'Am uitat parola'],
  ['/parola-noua', 'Linkul nu mai merge'],
  ['/confidentialitate', 'Datele tale, pe înțelesul tuturor'],
  ['/stergere-date', 'Linkul nu mai merge'],
];

/** Fiecare test primește { browser, url, viewport, name } și aruncă o eroare dacă ceva nu e în regulă. */
const TESTS = [
  // ——— Pagini ———
  ['Pagini: se încarcă, fără erori, fără depășire, accesibile', async ({ browser, url, viewport }) => {
    for (const [path, h1] of PAGES) {
      const s = await openPage(browser, url, viewport);
      await s.go(path);
      const title = await textOf(s.page, 'h1');
      expect(title?.includes(h1), `${path}: titlul h1 e „${title}”, mă așteptam la „${h1}”`);
      await checkLayoutAndA11y(s.page).catch((e) => { throw new Error(`${path}: ${e.message}`); });
      const select = await s.page.evaluate(() => getComputedStyle(document.body).userSelect);
      expect(select === 'none', `${path}: textul paginii se poate selecta (user-select: ${select})`);
      expect(s.errors.length === 0, `${path}: erori în consolă: ${s.errors.join(' | ')}`);
      await s.close();
    }
  }],

  ['Linkuri directe: fiecare rută are fișierul ei în dist/ (răspuns 200 pe GitHub Pages)', async () => {
    const routes = ['categorii', 'exerseaza', 'autentificare', 'inregistrare', 'cont', 'admin', 'progres', 'cautare',
      'am-uitat-parola', 'parola-noua', 'confidentialitate', 'stergere-date',
      'categorii/incendii-si-casa', 'categorii/incendii-si-casa/exerseaza', 'categorii/cutremur/exerseaza',
      'categorii/incendii-si-casa/ulei-aprins-in-tigaie', 'categorii/incendii-si-casa/bucataria-si-stingatorul'];
    for (const route of routes) expect(existsSync(join(root, 'dist', `${route}.html`)), `lipsește dist/${route}.html`);
    expect(existsSync(join(root, 'dist', '404.html')), 'lipsește dist/404.html');
  }],

  ['404: pagina-joc apare pentru adrese inexistente', async ({ browser, url, viewport }) => {
    const s = await openPage(browser, url, viewport);
    await s.go('/adresa-care-nu-exista');
    expect((await textOf(s.page, 'h1'))?.includes('evacuată'), 'nu apare pagina 404');
    await clickText(s.page, /punctul de întâlnire stabilit/);
    expect((await bodyText(s.page)).includes('Evacuare reușită'), 'nu apare insigna „Evacuare reușită”');
    await s.close();
  }],

  // ——— Categorii ———
  ['Categorii: „Scenarii aleatorii” e primul și cardurile arată conținutul', async ({ browser, url, viewport }) => {
    const s = await openPage(browser, url, viewport);
    // O categorie publicată din editor, încă fără conținut, ca să verificăm și cardul gol.
    await useContentBackend(s, { rows: [contentRow('category', { id: 'cat-goala', slug: 'goala', title: 'Categorie goală', description: 'Categorie de test, fără conținut', icon: '🧪', order: 99 })] });
    await s.go('/categorii');
    const firstLink = await s.page.$eval('main a[href$="/exerseaza"]', (a) => a.textContent);
    expect(firstLink.includes('Scenarii aleatorii'), 'butonul „Scenarii aleatorii” lipsește');
    const order = await s.page.evaluate(() => {
      const random = document.querySelector('main a[href$="/exerseaza"]');
      const grid = document.querySelector('main ul');
      return random.compareDocumentPosition(grid) & Node.DOCUMENT_POSITION_FOLLOWING;
    });
    expect(order, '„Scenarii aleatorii” nu e înaintea categoriilor');
    const text = await bodyText(s.page);
    expect(text.includes('5 scenarii · 3 lecții'), 'cardul Incendii nu arată „5 scenarii · 3 lecții”');
    expect(text.includes('3 scenarii · 1 lecție'), 'cardul Cutremur nu arată „3 scenarii · 1 lecție”');
    expect(text.includes('Încă nu există conținut'), 'cardurile fără conținut nu arată „Încă nu există conținut”');
    await s.close();
  }],

  ['Categorie: lecțiile înaintea scenariilor + „Sari la scenarii”', async ({ browser, url, viewport }) => {
    const s = await openPage(browser, url, viewport);
    await s.go('/categorii/incendii-si-casa');
    const lessonsFirst = await s.page.evaluate(() =>
      document.getElementById('lectii-titlu').compareDocumentPosition(document.getElementById('scenarii-titlu')) & Node.DOCUMENT_POSITION_FOLLOWING);
    expect(lessonsFirst, 'scenariile apar înaintea lecțiilor');
    await clickText(s.page, /Sari la scenarii/);
    await wait(800);
    const view = await s.page.evaluate(() => {
      const rect = document.getElementById('scenarii-titlu').getBoundingClientRect();
      return { scrolled: window.scrollY > 0, visible: rect.top >= 0 && rect.bottom <= window.innerHeight };
    });
    expect(view.scrolled && view.visible, '„Sari la scenarii” nu duce la secțiunea scenariilor');
    await s.close();
  }],

  // ——— Autentificare ———
  ['Cont: validări, înregistrare, parolă nesalvată în clar, ieșire, login', async ({ browser, url, viewport }) => {
    const s = await openPage(browser, url, viewport);
    await s.go('/inregistrare');
    const inputSelect = await s.page.$eval('form input', (el) => getComputedStyle(el).userSelect);
    expect(inputSelect !== 'none', 'câmpurile de formular nu se mai pot selecta');
    await s.page.click('form button[type=submit]');
    const errors = await s.page.$$eval('[aria-invalid=true]', (els) => els.length);
    expect(errors >= 4, `formularul gol ar trebui să arate erori la toate câmpurile (are ${errors})`);

    const { email, password } = await registerUser(s);
    const saved = await s.page.evaluate(() => JSON.stringify({ ...localStorage }));
    expect(!saved.includes(password), 'parola apare în clar în browser');
    const profiles = await db(s.page, 'profiles');
    expect(profiles.rows.length === 1 && profiles.rows[0].role === 'user' && profiles.rows[0].name === 'Test Automat',
      `profilul contului nou e greșit: ${JSON.stringify(profiles.rows)}`);

    await clickText(s.page, /Ieși din cont/);
    await s.page.waitForFunction(() => location.pathname.endsWith('/eu-stiu/'));
    await s.go('/cont');
    expect(s.page.url().includes('/autentificare'), '/cont nu redirecționează la autentificare fără cont');

    const inputs = await s.page.$$('form input');
    await inputs[0].type(email);
    await inputs[1].type('parola-gresita');
    await s.page.click('form button[type=submit]');
    await s.page.waitForSelector('[role=alert]');
    expect((await textOf(s.page, '[role=alert]')).includes('greșită'), 'parola greșită nu e semnalată');

    await inputs[1].click({ count: 3 });
    await inputs[1].type(password);
    await s.page.click('form button[type=submit]');
    await s.page.waitForFunction(() => location.pathname.endsWith('/cont'));
    await s.go('/admin');
    await s.page.waitForFunction(() => location.pathname.endsWith('/cont'));
    await clickText(s.page, /Ieși din cont/);
    await s.page.waitForFunction(() => location.pathname.endsWith('/eu-stiu/'));

    // același email a doua oară → eroare
    await s.go('/inregistrare');
    const fields = await s.page.$$('form input');
    await fields[0].type('Alt Nume');
    await fields[1].type(email);
    await fields[2].type(password);
    await fields[3].type(password);
    await fields[4].click();
    await s.page.click('form button[type=submit]');
    await s.page.waitForSelector('[role=alert]');
    expect((await textOf(s.page, '[role=alert]')).includes('Există deja'), 'emailul duplicat nu e semnalat');

    // „Șterge contul”: după ștergere, autentificarea cu aceleași date nu mai merge.
    s.cleanups.length = 0;
    await deleteAccount(s, { email, password });
    await s.go('/autentificare');
    const login = await s.page.$$('form input');
    await login[0].type(email);
    await login[1].type(password);
    await s.page.click('form button[type=submit]');
    await s.page.waitForSelector('[role=alert]');
    expect((await textOf(s.page, '[role=alert]')).includes('greșită'), 'contul șters încă permite autentificarea');
    await s.close();
  }],

  // ——— Parole și confidențialitate (etapa 9a) ———
  ['Parolă: „Am uitat parola” — din autentificare, plicul, același mesaj, „Trimite din nou”, limita de emailuri', async ({ browser, url, viewport }) => {
    const s = await openPage(browser, url, viewport);
    let reply = { status: 200, body: {} };
    const calls = await mockAuth(s, 'recover', () => reply);
    await s.go('/autentificare');
    await (await s.page.$('form input[type=email]')).type('Cineva@Exemplu.ro');
    await clickText(s.page, /Am uitat parola/, 'main a');
    await s.page.waitForFunction(() => location.pathname.endsWith('/am-uitat-parola'));
    // Pagina se descarcă la prima deschidere: așteptăm titlul ei (formularul de autentificare poate fi încă pe ecran).
    await s.page.waitForFunction(() => document.querySelector('h1')?.textContent?.includes('Am uitat parola'));
    await s.page.waitForSelector('form input[type=email]');
    const prefilled = await s.page.$eval('form input[type=email]', (el) => el.value);
    expect(prefilled === 'Cineva@Exemplu.ro', `adresa nu e preluată din autentificare („${prefilled}”)`);

    await s.page.click('form button[type=submit]');
    await s.page.waitForFunction(() => document.querySelector('h1')?.textContent?.includes('Verifică-ți emailul'));
    expect(calls.length === 1 && calls[0].body.email === 'cineva@exemplu.ro', `cererea trimisă e greșită: ${JSON.stringify(calls.map((c) => c.body))}`);
    expect(calls[0].url.searchParams.get('redirect_to')?.endsWith('/parola-noua'), `linkul din email nu duce la „Parolă nouă”: ${calls[0].url}`);
    const text = await bodyText(s.page);
    expect(text.includes('Dacă există un cont') && text.includes('Spam'), 'mesajul nu e cel neutru (cu sfatul pentru Spam)');
    const resendDisabled = await s.page.$$eval('main button', (els) => els.find((el) => /Trimite din nou/.test(el.textContent))?.disabled);
    expect(resendDisabled === true, '„Trimite din nou” ar trebui să aștepte un minut');
    await checkLayoutAndA11y(s.page);

    // Limita de emailuri a serverului → mesaj clar
    reply = { status: 429, body: { error_code: 'over_email_send_rate_limit', msg: 'rate limit' } };
    await clickText(s.page, /Am greșit adresa/);
    await s.page.click('form button[type=submit]');
    await s.page.waitForSelector('[role=alert]');
    expect((await textOf(s.page, '[role=alert]')).includes('Prea multe încercări'), 'limita de emailuri nu e explicată');
    await s.close();
  }],

  ['Parolă: linkul din email — expirat → „Cere un link nou”; valid → parola nouă, intri cu ea', async ({ browser, url, viewport }) => {
    const s = await openPage(browser, url, viewport);
    // Fără link: pagina nu permite schimbarea parolei.
    await s.go('/parola-noua');
    expect((await textOf(s.page, 'h1'))?.includes('Linkul nu mai merge'), 'fără link, pagina ar trebui să ceară un link nou');
    expect(!(await s.page.$('input[type=password]')), 'fără link apare formularul de parolă');

    // Contul real; serverul simulat răspunde la link cu sesiunea acestui cont (ca un link valid).
    const { email, password } = await registerUser(s);
    const sessionJson = await s.page.evaluate(() => localStorage.getItem(Object.keys(localStorage).find((k) => k.startsWith('sb-') && k.endsWith('-auth-token'))));
    let valid = false;
    const calls = await mockAuth(s, 'verify', () => (valid
      ? { body: JSON.parse(sessionJson) }
      : { status: 403, body: { error_code: 'otp_expired', msg: 'Email link is invalid or has expired' } }));

    await s.go('/parola-noua?token_hash=link-expirat&type=recovery');
    await s.page.waitForFunction(() => document.querySelector('h1')?.textContent?.includes('Linkul nu mai merge'));
    expect(!s.page.url().includes('token_hash'), 'codul din link rămâne în bara de adrese');
    expect((await bodyText(s.page)).includes('expirat'), 'linkul expirat nu e explicat');

    valid = true;
    await s.go('/parola-noua?token_hash=link-bun&type=recovery');
    await s.page.waitForFunction(() => document.querySelector('h1')?.textContent?.includes('Alege o parolă nouă'));
    expect(calls.at(-1).body.token_hash === 'link-bun' && calls.at(-1).body.type === 'recovery', 'linkul nu e verificat la server');
    const newPassword = 'Zmeu-Verde-Cartof-77';
    const [first, second] = await s.page.$$('form input[type=password]');
    await first.type('abc');
    expect(await s.page.$eval('[data-testid=password-strength]', (el) => el.dataset.level) === '0', 'o parolă de 3 caractere nu e „prea scurtă”');
    await first.click({ count: 3 });
    await first.type(newPassword);
    expect(await s.page.$eval('[data-testid=password-strength]', (el) => el.dataset.level) === '4', 'o parolă lungă și variată nu e „foarte bună”');
    await second.type(newPassword);
    await checkLayoutAndA11y(s.page);
    await s.page.click('form button[type=submit]');
    await s.page.waitForFunction(() => document.querySelector('h1')?.textContent?.includes('parola e nouă'));

    // Parola s-a schimbat de-adevăratelea: cea veche nu mai merge, cea nouă da.
    await clickText(s.page, /Mergi la contul meu/);
    await clickText(s.page, /Ieși din cont/);
    await s.page.waitForFunction(() => location.pathname.endsWith('/eu-stiu/'));
    await s.go('/autentificare');
    const inputs = await s.page.$$('form input');
    await inputs[0].type(email);
    await inputs[1].type(password);
    await s.page.click('form button[type=submit]');
    await s.page.waitForSelector('[role=alert]');
    await inputs[1].click({ count: 3 });
    await inputs[1].type(newPassword);
    await s.page.click('form button[type=submit]');
    await s.page.waitForFunction(() => location.pathname.endsWith('/cont'));
    await s.close();
  }],

  ['Parolă: „Schimbă parola” din Contul meu — parola actuală greșită, apoi schimbarea reală', async ({ browser, url, viewport }) => {
    const s = await openPage(browser, url, viewport);
    const { email, password } = await registerUser(s);
    // În cont, „Am uitat parola” nu trimite la autentificare, ci înapoi la Contul meu, cu formularul deschis.
    await s.go('/am-uitat-parola');
    expect(await s.page.$eval('form input[type=email]', (el) => el.value) === email, 'adresa contului nu e completată');
    expect(!(await s.page.$('main a[href$="/autentificare"]')), 'în cont, pagina trimite tot la autentificare');
    await s.page.click('main a[href$="/cont#parola"]');
    await s.page.waitForFunction(() => document.querySelectorAll('#parola input[type=password]').length === 3);
    await clickText(s.page, /^Renunță$/, '#parola button');
    await clickText(s.page, /^Schimbă parola$/);
    const [current, next, confirm] = await s.page.$$('#parola input[type=password]');
    await current.type('nu-e-parola-mea');
    await next.type('Mai-Noua-Parola-2026');
    await confirm.type('Mai-Noua-Parola-2026');
    await s.page.click('#parola button[type=submit]');
    await s.page.waitForFunction(() => document.querySelector('#parola')?.textContent?.includes('Parola actuală nu e corectă'));
    await current.click({ count: 3 });
    await current.type(password);
    await checkLayoutAndA11y(s.page);
    await s.page.click('#parola button[type=submit]');
    await s.page.waitForFunction(() => document.querySelector('#parola [role=status]')?.textContent?.includes('Parola a fost schimbată'));

    await clickText(s.page, /Ieși din cont/);
    await s.page.waitForFunction(() => location.pathname.endsWith('/eu-stiu/'));
    await s.go('/autentificare');
    const inputs = await s.page.$$('form input');
    await inputs[0].type(email);
    await inputs[1].type('Mai-Noua-Parola-2026');
    await s.page.click('form button[type=submit]');
    await s.page.waitForFunction(() => location.pathname.endsWith('/cont'));
    await s.close();
  }],

  ['Ștergerea datelor: cererea de la finalul paginii de confidențialitate, apoi linkul din email șterge contul', async ({ browser, url, viewport }) => {
    const s = await openPage(browser, url, viewport);
    const account = await registerUser(s);
    const { email, password } = account;
    const sessionJson = await s.page.evaluate(() => localStorage.getItem(Object.keys(localStorage).find((k) => k.startsWith('sb-') && k.endsWith('-auth-token'))));
    const otpCalls = await mockAuth(s, 'otp', () => ({ body: {} }));
    // Ieșim din cont: cererea se face ca vizitator (cine nu mai poate intra în cont).
    await s.go('/cont');
    await clickText(s.page, /Ieși din cont/);
    await s.page.waitForFunction(() => location.pathname.endsWith('/eu-stiu/'));
    await s.go('/confidentialitate#stergere');
    await s.page.waitForSelector('#stergere');
    expect((await bodyText(s.page)).includes('contact.eustiu@gmail.com'), 'adresa de contact lipsește');
    await clickText(s.page, /Cere ștergerea datelor/, '#stergere summary');
    await (await s.page.$('#stergere-email')).type(email);
    await clickText(s.page, /Trimite linkul de confirmare/);
    await s.page.waitForSelector('#stergere-confirmare-eroare');
    expect(otpCalls.length === 0, 'cererea pleacă fără bifa de confirmare');
    await s.page.click('#stergere input[type=checkbox]');
    await clickText(s.page, /Trimite linkul de confirmare/);
    await s.page.waitForSelector('#stergere [role=status]');
    const sent = otpCalls[0];
    expect(sent?.body.email === email && sent.body.create_user === false, `cererea trimisă e greșită: ${JSON.stringify(sent?.body)}`);
    expect(sent.url.searchParams.get('redirect_to')?.endsWith('/stergere-date'), `linkul din email nu duce la „Ștergerea datelor”: ${sent?.url}`);
    await checkLayoutAndA11y(s.page);

    // Linkul din email (simulat: serverul răspunde cu sesiunea contului) → încă o confirmare → ștergerea reală.
    await mockAuth(s, 'verify', () => ({ body: JSON.parse(sessionJson) }));
    await s.go('/stergere-date?token_hash=link-bun&type=email');
    await s.page.waitForFunction(() => document.querySelector('h1')?.textContent?.includes('Ștergerea datelor'));
    expect(!s.page.url().includes('token_hash'), 'codul din link rămâne în bara de adrese');
    const button = await s.page.$('main button');
    expect(await button.evaluate((el) => el.disabled), 'ștergerea pornește fără bifa „Înțeleg”');
    await checkLayoutAndA11y(s.page);
    await s.page.click('main input[type=checkbox]');
    await button.click();
    await s.page.waitForFunction(() => document.querySelector('h1')?.textContent?.includes('Datele au fost șterse'));
    account.deleted = true;

    // Contul nu mai există: autentificarea cu vechea parolă eșuează.
    await s.go('/autentificare');
    const inputs = await s.page.$$('form input');
    await inputs[0].type(email);
    await inputs[1].type(password);
    await s.page.click('form button[type=submit]');
    await s.page.waitForSelector('[role=alert]');
    await s.close();
  }],

  ['Confidențialitate: legată din subsol și de la înregistrare; „Ce date am eu?” se schimbă după tipul de cont', async ({ browser, url, viewport }) => {
    const s = await openPage(browser, url, viewport);
    await s.go('/inregistrare');
    expect(await s.page.$('main form a[href$="/confidentialitate"]'), 'lipsește linkul spre confidențialitate de la înregistrare');
    await s.page.click('footer a[href$="/confidentialitate"]');
    await s.page.waitForFunction(() => location.pathname.endsWith('/confidentialitate'));
    await s.page.waitForSelector('#ce-date-lista');
    const panel = () => textOf(s.page, '#ce-date-lista');
    expect((await panel()).includes('Parola'), 'contul cu email nu arată parola în lista de date');
    await clickText(s.page, /^Fără cont$/);
    expect((await panel()).includes('Doar în browserul tău'), '„Fără cont” nu spune că datele stau doar în browser');
    await clickText(s.page, /^Cont cu Google$/);
    expect((await panel()).includes('Nu avem acces la Gmail'), '„Cont cu Google” nu explică ce primim de la Google');
    const text = await s.page.evaluate(() => document.querySelector('main').textContent); // și răspunsurile închise
    expect(text.includes('Uniunea Europeană') && !/Irlanda|Dublin|eu-west/i.test(text), 'locul serverului nu e spus ca „Uniunea Europeană”');
    await s.page.click('details summary');
    expect(await s.page.$eval('details', (el) => el.open), 'întrebările nu se deschid');
    expect(text.includes('nu înlocuiesc instruirea oficială') && text.includes('Poliția Română'), 'lipsesc sursele / mențiunea despre instruirea oficială');
    expect(text.includes('În caz de urgență reală') && text.includes('112'), 'lipsește secțiunea „În caz de urgență reală”');
    expect(s.errors.length === 0, `erori în consolă: ${s.errors.join(' | ')}`);
    await s.close();
  }],

  // ——— Lecție + progres ———
  ['Lecție: quiz-ul fără cont nu trimite nimic la server', async ({ browser, url, viewport }) => {
    const s = await openPage(browser, url, viewport);
    await s.go('/categorii/incendii-si-casa/ulei-aprins-in-tigaie');
    await answerChapterQuiz(s.page);
    expect((await bodyText(s.page)).includes('Scor:'), 'quiz-ul nu afișează scorul');
    expect(s.dbWrites.length === 0, `progresul s-a salvat fără cont: ${s.dbWrites.join(', ')}`);
    await s.close();
  }],

  ['Lecție: cu cont, lecția devine „Terminată” după quiz-urile din toate capitolele', async ({ browser, url, viewport }) => {
    const s = await openPage(browser, url, viewport);
    await registerUser(s);
    await s.go('/categorii/incendii-si-casa/ulei-aprins-in-tigaie');
    await answerChapterQuiz(s.page);
    expect(!(await bodyText(s.page)).includes('Ai terminat lecția'), 'lecția apare terminată după un singur capitol');
    await clickText(s.page, /Capitolul următor/);
    await s.page.waitForFunction(() => document.body.innerText.toLowerCase().includes('capitolul 2 din 2'));
    await answerChapterQuiz(s.page);
    await s.page.waitForFunction(() => document.body.innerText.includes('Ai terminat lecția'));
    const progress = (await db(s.page, 'lesson_progress')).rows;
    expect(progress?.[0]?.completed === true, 'progresul salvat în baza de date nu e „completed”');

    await s.go('/categorii/incendii-si-casa');
    expect((await bodyText(s.page)).includes('✓ Terminată'), 'cardul lecției nu arată „✓ Terminată”');
    await s.go('/categorii');
    expect((await bodyText(s.page)).includes('1 din 3 lecții terminate'), 'cardul categoriei nu arată progresul');
    await s.go('/cont');
    expect((await bodyText(s.page)).includes('✓ Ce faci dacă ia foc uleiul în tigaie'), '„Contul meu” nu arată lecția terminată');
    await s.close();
  }],

  // ——— Simulator ———
  ['Simulator: citești întâi, variantele și cronometrul apar după „Sunt gata!”', async ({ browser, url, viewport }) => {
    const s = await openPage(browser, url, viewport);
    await s.go('/categorii/incendii-si-casa/exerseaza');
    expect((await bodyText(s.page)).includes('Exersezi fără cont'), 'fără cont, invitația nu apare deasupra rundei');
    await clickText(s.page, /Începe runda/);
    expect((await phase(s.page)) === 'reading', 'runda nu începe cu citirea situației');
    expect(!(await s.page.$('[data-option-index]')) && !(await s.page.$('[role=timer]')), 'variantele sau cronometrul apar înainte de „Sunt gata!”');
    await clickText(s.page, /Sunt gata!/);
    const options = await s.page.$$('[data-option-index]');
    expect(options.length >= 3 && options.length <= 4, `scenariul are ${options.length} variante`);
    expect(await s.page.$('[role=timer]'), 'cronometrul nu apare');
    const situationVisible = await s.page.$eval('article[data-phase] p.text-lg', (el) => el.getBoundingClientRect().height > 0);
    expect(situationVisible, 'situația nu mai e vizibilă după „Sunt gata!”');
    await wait(900); // derularea lină se termină
    const offscreen = await s.page.$$eval('[data-option-index], [role=timer]', (els) =>
      els.filter((el) => { const r = el.getBoundingClientRect(); return r.top < 0 || r.bottom > window.innerHeight; }).length);
    expect(offscreen === 0, `${offscreen} variante / cronometrul nu încap pe ecran după „Sunt gata!” (trebuie derulat)`);
    await checkLayoutAndA11y(s.page);
    expect(s.errors.length === 0, `erori în consolă: ${s.errors.join(' | ')}`);
    await s.close();
  }],

  ['Simulator: corect / greșit, consecințe, varianta corectă, „De ce?”', async ({ browser, url, viewport }) => {
    const s = await openPage(browser, url, viewport);
    await s.go('/categorii/incendii-si-casa/exerseaza');
    await clickText(s.page, /Începe runda/);
    await answer(s.page, true);
    let text = await bodyText(s.page);
    expect((await s.page.$eval('[data-result]', (el) => el.dataset.result)) === 'correct', 'răspunsul corect nu e marcat corect');
    expect(text.includes('Ce s-ar fi întâmplat') && text.includes('De ce?'), 'lipsește consecința sau „De ce?”');
    await next(s.page);
    await answer(s.page, false);
    text = await bodyText(s.page);
    expect((await s.page.$eval('[data-result]', (el) => el.dataset.result)) === 'wrong', 'răspunsul greșit nu e marcat greșit');
    expect(text.toLowerCase().includes('varianta corectă'), 'la greșit nu apare varianta corectă');
    await checkLayoutAndA11y(s.page);
    await s.close();
  }],

  ['Simulator: timpul expirat contează ca greșit, cu consecința lipsei de reacție', async ({ browser, url, viewport }) => {
    const s = await openPage(browser, url, viewport, { timeFactor: 25 });
    await s.go('/categorii/incendii-si-casa/exerseaza');
    await clickText(s.page, /Începe runda/);
    await clickText(s.page, /Sunt gata!/);
    await s.page.waitForSelector('[data-result=timeout]', { timeout: 6000 });
    const text = await bodyText(s.page);
    expect(text.includes('Timpul a expirat') && text.includes('Nu ai reacționat la timp'), 'mesajul de expirare lipsește');
    expect(text.toLowerCase().includes('varianta corectă'), 'la expirare nu apare varianta corectă');
    const disabled = await s.page.$$eval('[data-option-index]', (els) => els.every((el) => el.disabled));
    expect(disabled, 'după expirare variantele se mai pot apăsa');
    await s.close();
  }],

  ['Simulator: cronometrul stă pe loc cât ești plecat din tab', async ({ browser, url, viewport }) => {
    const s = await openPage(browser, url, viewport, { hiddenControl: true });
    await s.go('/categorii/incendii-si-casa/exerseaza');
    await clickText(s.page, /Începe runda/);
    await clickText(s.page, /Sunt gata!/);
    await wait(300);
    const hide = (hidden) => s.page.evaluate((h) => { window.__hidden = h; document.dispatchEvent(new Event('visibilitychange')); }, hidden);
    const seconds = () => s.page.$eval('[role=timer]', (el) => Number(el.textContent.match(/(\d+) s/)[1]));
    await hide(true);
    const before = await seconds();
    expect((await textOf(s.page, '[role=timer]')).includes('pauză'), 'cronometrul nu arată „pauză”');
    await wait(2500);
    await hide(false);
    await wait(150);
    const after = await seconds();
    expect(before - after <= 1, `cronometrul a mers în pauză: ${before} s → ${after} s`);
    await s.close();
  }],

  ['Simulator: variantele apar în ordine amestecată', async ({ browser, url, viewport }) => {
    // același scenariu, deschis de 8 ori: șansa ca 4 variante să apară mereu la fel e ~1 la 4,5 miliarde
    const s = await openPage(browser, url, viewport);
    await addTestCategory(s);
    const orders = new Set();
    for (let attempt = 0; attempt < 8; attempt += 1) {
      await s.go('/categorii/test/exerseaza');
      await clickText(s.page, /Începe runda/);
      await clickText(s.page, /Sunt gata!/);
      orders.add((await s.page.$$eval('[data-option-index]', (els) => els.map((el) => el.dataset.optionIndex))).join(''));
    }
    expect(orders.size > 1, 'variantele au apărut mereu în aceeași ordine');
    await s.close();
  }],

  ['Simulator: avertizări la 30 s și în ultimele 5 s (culori + vibrații)', async ({ browser, url, viewport, name }) => {
    if (name !== 'telefon') return 'doar pe telefon';
    const s = await openPage(browser, url, viewport, { timeFactor: 12, vibrationSpy: true });
    await addTestCategory(s, { timeLimitSec: 40 }); // 40 s, ca să existe și avertizarea de la 30 s
    await s.go('/categorii/test/exerseaza');
    await clickText(s.page, /Începe runda/);
    await clickText(s.page, /Sunt gata!/);
    expect(await s.page.$('[data-testid=vibration-toggle]'), 'butonul 📳 pentru vibrații nu apare pe telefon');
    const levels = new Set();
    while (!(await s.page.$('[data-result]'))) {
      const level = await s.page.$eval('[data-timer-level]', (el) => el.dataset.timerLevel).catch(() => null);
      if (level) levels.add(level);
      await wait(40);
    }
    const vibrations = await s.page.evaluate(() => window.__vibrations);
    expect(levels.has('warning') && levels.has('danger'), `culorile de avertizare nu au apărut: ${[...levels].join(', ')}`);
    expect(vibrations.includes(200), 'lipsește vibrația de la 30 s');
    expect(vibrations.filter((v) => v === 100).length >= 4, `vibrații în ultimele 5 s: ${vibrations.filter((v) => v === 100).length}`);

    // vibrațiile oprite din buton → niciun apel
    await s.go('/categorii/test/exerseaza');
    await clickText(s.page, /Începe runda/);
    await clickText(s.page, /Sunt gata!/);
    await s.page.click('[data-testid=vibration-toggle]');
    await s.page.evaluate(() => { window.__vibrations = []; });
    await s.page.waitForSelector('[data-result]', { timeout: 8000 });
    expect((await s.page.evaluate(() => window.__vibrations)).length === 0, 'vibrațiile oprite tot vibrează');
    expect((await storage(s.page, 'prefs.vibration')) === false, 'alegerea „vibrații oprite” nu se reține');
    await s.close();
  }],

  ['Simulator: rezumat, „Exersează doar ce ai greșit”, „Reia runda” — fără cont se salvează doar în browser', async ({ browser, url, viewport }) => {
    const s = await openPage(browser, url, viewport);
    await s.go('/categorii/incendii-si-casa/exerseaza');
    const count = await playRound(s.page, [true, false, true, false, false]);
    expect(count === 5, `runda a avut ${count} scenarii, nu 5`);
    const heading = await textOf(s.page, '#rezumat-titlu');
    expect(heading === '2 din 5 corecte', `rezumatul arată „${heading}”`);
    expect((await s.page.$$('[data-testid=round-summary] ol > li')).length === 5, 'lista din rezumat nu are 5 scenarii');
    expect((await bodyText(s.page)).includes('Exersezi fără cont'), 'fără cont, invitația nu apare în rezumat');
    expect(s.dbWrites.length === 0, `s-a trimis ceva la server fără cont: ${s.dbWrites.join(', ')}`);
    const guest = await storage(s.page, 'guestProgress');
    expect(guest?.results.length === 5 && guest.rounds.length === 1 && guest.rounds[0].correct === 2,
      `varianta de test nu a salvat runda în browser: ${JSON.stringify(guest)}`);
    await checkLayoutAndA11y(s.page);

    await clickText(s.page, /Exersează doar ce ai greșit/);
    const wrongRound = await countRound(s.page);
    expect(wrongRound === 3, `runda „doar ce ai greșit” are ${wrongRound} scenarii, nu 3`);

    await clickText(s.page, /Reia runda/);
    expect((await phase(s.page)) === 'reading', '„Reia runda” nu pornește o rundă nouă');
    await s.close();
  }],

  ['Simulator: cu cont se salvează cel mai bun rezultat + istoricul rundelor', async ({ browser, url, viewport }) => {
    const s = await openPage(browser, url, viewport);
    await registerUser(s);
    await s.go('/categorii/incendii-si-casa/exerseaza');
    expect(!(await bodyText(s.page)).includes('Exersezi fără cont'), 'cu cont apare totuși invitația');
    await playRound(s.page, [false]);
    expect((await bodyText(s.page)).includes('Rezultatele tale au fost salvate'), 'nu apare confirmarea salvării');
    await clickText(s.page, /Reia runda/);
    let played = 0;
    while (await phase(s.page)) {
      await answer(s.page, true);
      played += 1;
      await next(s.page);
      if (await s.page.$('[data-testid=round-summary]')) break;
    }
    const results = (await db(s.page, 'scenario_results')).rows;
    const rounds = (await db(s.page, 'rounds')).rows;
    expect(results.length === 5, `rezultate salvate: ${results.length}, nu 5 (doar cel mai bun per scenariu)`);
    expect(results.every((r) => r.best_correct && r.attempts === 2), 'cel mai bun rezultat nu a înlocuit răspunsul greșit');
    expect(rounds.length === 2 && rounds.some((r) => r.correct === 0) && rounds.some((r) => r.correct === 5), 'istoricul rundelor e greșit');
    await s.go('/cont');
    const text = await bodyText(s.page);
    expect(text.includes('Ultimele tale încercări') && text.includes('5 din 5') && text.includes('0 din 5'), '„Contul meu” nu arată rundele');
    await s.go('/categorii/incendii-si-casa');
    expect((await bodyText(s.page)).includes('✓ Rezolvat'), 'pagina categoriei nu arată „✓ Rezolvat”');
    expect(played === 5, `a doua rundă a avut ${played} scenarii`);

    // Siguranță (decizia 26): alt cont și un vizitator fără cont nu văd nimic din datele acestui cont.
    const other = await openPage(browser, url, viewport);
    await registerUser(other, 'Alt Cont');
    // Contul nou nu a jucat nimic, deci orice rând văzut ar fi al altcuiva.
    for (const table of ['rounds', 'scenario_results']) {
      const seen = (await db(other.page, table)).rows;
      expect(seen.length === 0, `alt cont vede ${seen.length} rânduri străine în „${table}”`);
    }
    const otherProfiles = (await db(other.page, 'profiles')).rows;
    expect(otherProfiles.length === 1 && otherProfiles[0].name === 'Alt Cont', 'alt cont vede profilurile altor utilizatori');
    await other.close();
    const guest = await openPage(browser, url, viewport);
    await guest.go('/');
    for (const table of ['rounds', 'scenario_results', 'lesson_progress', 'profiles', 'achievements']) {
      const seen = await db(guest.page, table);
      expect(seen.rows.length === 0, `un vizitator fără cont vede ${seen.rows.length} rânduri din „${table}”`);
    }
    await guest.close();
    await s.close();
  }],

  ['Simulator: „Scenarii aleatorii” amestecă scenarii din mai multe categorii', async ({ browser, url, viewport }) => {
    const categories = new Set();
    for (let attempt = 0; attempt < 6 && categories.size < 2; attempt += 1) {
      const s = await openPage(browser, url, viewport);
      await s.go('/exerseaza');
      await clickText(s.page, /Începe runda/);
      while (await phase(s.page)) {
        const category = await s.page.$eval('article[data-phase]', (el) => el.dataset.category);
        categories.add(category);
        await answer(s.page, true);
        await next(s.page);
        if (await s.page.$('[data-testid=round-summary]')) break;
      }
      await s.close();
    }
    expect(categories.size >= 2, `runda amestecată a avut scenarii dintr-o singură categorie: ${[...categories].join(', ')}`);
  }],

  ['Simulator: se poate juca doar din tastatură', async ({ browser, url, viewport, name }) => {
    if (name !== 'desktop') return 'doar pe desktop';
    const s = await openPage(browser, url, viewport);
    await s.go('/categorii/incendii-si-casa/exerseaza');
    await s.page.focus('main button');
    await s.page.keyboard.press('Enter');
    await s.page.waitForSelector('article[data-phase=reading]');
    await s.page.focus('article[data-phase] button');
    await s.page.keyboard.press('Enter');
    await s.page.waitForSelector('[data-option-index]');
    const focused = await s.page.evaluate(() => document.activeElement?.textContent);
    expect(focused === 'Ce faci?', `după „Sunt gata!” focusul e pe „${focused}”, nu pe „Ce faci?”`);
    await s.page.keyboard.press('Tab');
    await s.page.keyboard.press('Enter');
    await s.page.waitForSelector('[data-result]');
    await s.close();
  }],
  // ——— Robustețe ———
  ['Robustețe: date vechi sau stricate rămase în browser nu strică site-ul (fără ecran alb)', async ({ browser, url, viewport }) => {
    const s = await openPage(browser, url, viewport);
    await s.go('/');
    // copia conținutului din versiunile vechi (înainte de etapa 7) + o copie stricată a conținutului din editor
    await s.page.evaluate(() => {
      localStorage.setItem('eustiu.lessons', JSON.stringify([{ id: 'vechi', chapters: [{ title: 'x', body: 'vechi' }] }]));
      localStorage.setItem('eustiu.seedVersion', '"vechi"');
      localStorage.setItem('eustiu.editorContent', JSON.stringify([{ id: 'ed-stricat', kind: 'lesson', status: 'published', data: { chapters: 5 } }, null, 7]));
    });
    await s.go('/categorii/incendii-si-casa/ulei-aprins-in-tigaie');
    expect((await textOf(s.page, 'h1')) === 'Ce faci dacă ia foc uleiul în tigaie', 'lecția nu se afișează după date vechi');
    expect((await s.page.$$('[data-block-type]')).length > 0, 'blocurile lecției nu se afișează');
    expect(await s.page.evaluate(() => localStorage.getItem('eustiu.lessons') === null), 'copia veche a lecțiilor nu s-a șters din browser');
    expect(s.errors.length === 0, `erori: ${s.errors.join(' | ')}`);
    await s.close();
  }],

  ['Robustețe: o eroare într-o pagină arată un mesaj, iar restul site-ului merge', async ({ browser, url, viewport, name }) => {
    const s = await openPage(browser, url, viewport);
    // o lecție publicată din editor cu un bloc stricat (quiz fără întrebări), care face pagina să se blocheze
    const lesson = structuredClone(projectData.lessons.find((item) => item.categoryId === 'cat-incendii'));
    Object.assign(lesson, { id: 'ed-lectie-stricata', slug: 'lectie-stricata', title: 'Lecție stricată' });
    lesson.chapters[0].blocks.unshift({ id: 'stricat', type: 'quiz', questions: null });
    await useContentBackend(s, { rows: [contentRow('lesson', lesson)] });
    await s.go('/categorii/incendii-si-casa/lectie-stricata');
    await s.page.waitForSelector('[data-testid=error-boundary]');
    expect((await bodyText(s.page)).includes('Ceva n-a mers cum trebuie'), 'nu apare mesajul de eroare');
    expect(await s.page.$('header nav, header button'), 'meniul site-ului a dispărut');
    if (name === 'telefon') {
      await s.page.click('button[aria-controls=mobile-menu]');
      await s.page.click('#mobile-menu a[href$="/categorii"]');
    } else {
      await s.page.click('header nav a[href$="/categorii"]');
    }
    await s.page.waitForFunction(() => document.querySelector('h1')?.textContent === 'Categorii');
    expect(!(await s.page.$('[data-testid=error-boundary]')), 'mesajul de eroare rămâne și pe alte pagini');
    await s.close();
  }],

  // ——— Blocuri interactive (etapa 4), pe lecția de test ———
  ['Blocuri: Text — variantele Mit, Sfat, Atenție', async ({ browser, url, viewport }) => {
    const s = await openPage(browser, url, viewport);
    await s.go(TEST_LESSON);
    expect(await s.page.$('[data-variant=mit]'), 'lipsește caseta „Mit”');
    expect((await textOf(s.page, '[data-variant=mit]')).startsWith('❌Mit: '), 'titlul casetei „Mit” e greșit formatat');
    // textul din blocuri nu se poate selecta (triplu-click)
    await s.page.click('[data-variant=mit] p:last-child', { count: 3 });
    expect((await s.page.evaluate(() => window.getSelection()?.toString() ?? '')) === '', 'textul din bloc se poate selecta');
    await nextChapter(s.page);
    expect(await s.page.$('[data-variant=atentie]'), 'lipsește caseta „Atenție”');
    await checkLayoutAndA11y(s.page);
    await s.close();
  }],

  ['Blocuri: Găsește pericolele — ratare, găsit, tastatură, „Arată-mi pericolele”', async ({ browser, url, viewport, name }) => {
    const s = await openPage(browser, url, viewport);
    await s.go(TEST_LESSON);
    const tapAt = async (x, y) => {
      const area = await s.page.$('[data-testid=hazard-area]');
      await area.scrollIntoView();
      const box = await area.boundingBox();
      await s.page.mouse.click(box.x + (box.width * x) / 100, box.y + (box.height * y) / 100);
    };
    // îndemnul „Atinge / Dă click pe pericolele din imagine”, jos pe imagine; prima atingere doar îl închide
    expect(await s.page.$('[data-testid=hazard-prompt]'), 'lipsește îndemnul de pe imagine');
    const hint = await bodyText(s.page);
    expect(hint.includes(name === 'telefon' ? 'Atinge obiectele din imagine' : 'Dă click pe obiectele din imagine'), 'lipsește indicația potrivită dispozitivului');
    await tapAt(8, 92);
    await s.page.waitForFunction(() => !document.querySelector('[data-testid=hazard-prompt]'));
    expect(!(await bodyText(s.page)).includes('Nu e aici'), 'atingerea care închide îndemnul e numărată ca greșeală');
    await tapAt(8, 92);
    await s.page.waitForFunction(() => document.body.innerText.includes('Nu e aici'));
    await tapAt(42, 40); // chiar în afara cercului perdelei (raza 6): zona de atingere e mai mare decât cercul
    await s.page.waitForFunction(() => document.querySelector('[data-testid=hazard-counter]').textContent.startsWith('1 din 5'));
    expect((await bodyText(s.page)).includes('Perdeaua de lângă aragaz'), 'nu apare explicația pericolului găsit');
    if (name === 'desktop') {
      await s.page.focus('[data-testid=hazard-area]');
      await s.page.keyboard.press('Enter'); // ținta pornește din centru, peste tigaie
      await s.page.waitForFunction(() => document.querySelector('[data-testid=hazard-counter]').textContent.startsWith('2 din 5'));
    }
    expect(!(await findButton(s.page, /Arată-mi pericolele/)), '„Arată-mi pericolele” apare prea devreme');
    await tapAt(8, 92);
    await tapAt(10, 10);
    await tapAt(95, 95);
    await clickText(s.page, /Arată-mi pericolele/);
    await s.page.waitForSelector('[data-block-type=hazards][data-done=true]');
    expect((await s.page.$$('[data-hazard]')).length === 5, 'nu sunt marcate toate pericolele');
    await checkLayoutAndA11y(s.page);
    expect(s.errors.length === 0, `erori: ${s.errors.join(' | ')}`);
    await s.close();
  }],

  ['Blocuri: Adevărat / Fals — glisare și butoane', async ({ browser, url, viewport, name }) => {
    const s = await openPage(browser, url, viewport);
    await s.go(TEST_LESSON);
    const card = await s.page.waitForSelector('[data-card="0"]');
    await card.scrollIntoView();
    const box = await card.boundingBox();
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    // primul cartonaș („Apa stinge orice tip de foc” — fals) se glisează la stânga
    if (name === 'telefon') {
      await s.page.touchscreen.touchStart(cx, cy);
      for (let i = 1; i <= 10; i += 1) await s.page.touchscreen.touchMove(cx - i * 16, cy);
      await s.page.touchscreen.touchEnd();
    } else {
      await s.page.mouse.move(cx, cy);
      await s.page.mouse.down();
      for (let i = 1; i <= 10; i += 1) await s.page.mouse.move(cx - i * 16, cy);
      await s.page.mouse.up();
    }
    await s.page.waitForFunction(() => document.querySelector('[data-card="0"]')?.innerText.includes('Corect!'));
    // după răspuns, cartonașul apare direct în chenar: fără animații, fără tranziție de revenire
    const still = await s.page.$eval('[data-card="0"]', (el) => ({
      animations: el.getAnimations({ subtree: true }).length,
      transition: getComputedStyle(el).transitionDuration,
      transform: el.style.transform,
    }));
    expect(still.animations === 0 && still.transition === '0s' && still.transform.startsWith('translateX(0px)'),
      `după răspuns cartonașul încă se animă: ${JSON.stringify(still)}`);
    const overflow = await s.page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow <= 0, `glisarea a făcut pagina să iasă din ecran (${overflow}px)`);
    for (let i = 1; i < 4; i += 1) {
      await clickText(s.page, /Următorul cartonaș/);
      await s.page.waitForSelector(`[data-card="${i}"]`);
      // cartonașul nou apare direct la locul lui (nu „alunecă” înapoi)
      const fresh = await s.page.$eval(`[data-card="${i}"]`, (el) => el.style.transform);
      expect(fresh.startsWith('translateX(0px)'), `cartonașul ${i + 1} nu apare la locul lui: ${fresh}`);
      await clickText(s.page, /Adevărat →/);
    }
    await clickText(s.page, /Vezi rezultatul/);
    await s.page.waitForFunction(() => /\d din 4 corecte/.test(document.body.innerText));
    expect((await bodyText(s.page)).includes('3 din 4 corecte'), 'scorul cartonașelor e greșit');
    await s.page.waitForSelector('[data-block-type=trueFalse][data-done=true]');
    await s.close();
  }],

  ['Blocuri: Adevărat / Fals — glisarea cu mouse-ul nu rămâne blocată', async ({ browser, url, viewport, name }) => {
    if (name !== 'desktop') return 'doar pe desktop (mouse)';
    const s = await openPage(browser, url, viewport);
    await s.go(TEST_LESSON);
    const transformOf = (i) => s.page.$eval(`[data-card="${i}"]`, (el) => el.style.transform);
    const centerOf = async (i) => {
      const el = await s.page.$(`[data-card="${i}"]`);
      await el.scrollIntoView();
      await wait(300);
      const box = await el.boundingBox();
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    };

    // 1. glisare scurtă + eliberare → cartonașul revine la loc, fără răspuns
    let c = await centerOf(0);
    await s.page.mouse.move(c.x, c.y);
    await s.page.mouse.down();
    await s.page.mouse.move(c.x + 40, c.y, { steps: 5 });
    await s.page.mouse.up();
    await wait(300);
    expect((await transformOf(0)).startsWith('translateX(0px)'), `cartonașul nu revine la loc: ${await transformOf(0)}`);
    expect(!(await s.page.$eval('[data-card="0"]', (el) => el.innerText.includes('Corect') || el.innerText.includes('Greșit'))), 'o glisare scurtă a dat răspuns');

    // 2. glisare spre margine, FĂRĂ eliberare → răspunsul se dă imediat
    await s.page.mouse.move(c.x, c.y);
    await s.page.mouse.down();
    await s.page.mouse.move(c.x - 600, c.y, { steps: 25 });
    await s.page.waitForFunction(() => document.querySelector('[data-card="0"]').innerText.includes('Corect!'));
    expect((await transformOf(0)).startsWith('translateX(0px)'), 'după răspuns cartonașul nu revine în chenar');
    // eliberare mult în afara chenarului / ferestrei
    await s.page.mouse.move(5, c.y, { steps: 5 });
    await s.page.mouse.up();

    // 3. următorul cartonaș: tras în afara ferestrei și eliberat acolo → nu rămâne agățat
    await clickText(s.page, /Următorul cartonaș/);
    await s.page.waitForSelector('[data-card="1"]');
    await wait(300);
    c = await centerOf(1);
    await s.page.mouse.move(c.x, c.y);
    await s.page.mouse.down();
    await s.page.mouse.move(c.x + 20, c.y - 400, { steps: 10 }); // în sus, afară din chenar, fără să atingă marginile laterale
    await s.page.mouse.move(c.x + 20, -50, { steps: 5 });
    await s.page.mouse.up();
    await wait(300);
    const t = await transformOf(1);
    const answered1 = await s.page.$eval('[data-card="1"]', (el) => /Corect|Greșit/.test(el.innerText));
    expect(answered1 || t.startsWith('translateX(0px)'), `cartonașul a rămas agățat: ${t}`);
    const overflow = await s.page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow <= 0, `pagina iese din ecran (${overflow}px)`);
    await s.close();
  }],

  ['Blocuri: Ordonează pașii — greșit, „Arată ordinea corectă”, săgeți ↑↓', async ({ browser, url, viewport, name }) => {
    const s = await openPage(browser, url, viewport);
    await s.go(TEST_LESSON);
    await nextChapter(s.page);
    await clickText(s.page, /Verifică ordinea/);
    await s.page.waitForSelector('[data-step][data-state=wrong]');
    expect(!(await findButton(s.page, /Arată ordinea corectă/)), '„Arată ordinea corectă” apare după o singură încercare');
    await clickText(s.page, /Verifică ordinea/);
    await clickText(s.page, /Arată ordinea corectă/);
    await s.page.waitForSelector('[data-block-type=order][data-done=true]');
    expect((await bodyText(s.page)).includes('Aceasta este ordinea corectă'), 'nu apare ordinea corectă');

    // a doua oară: rezolvat cu săgețile ↑ (merge și din tastatură)
    await s.go(TEST_LESSON);
    await nextChapter(s.page);
    if (name === 'desktop') {
      // tragere cu mouse-ul: primul pas din listă coboară o poziție
      const before = await s.page.$$eval('[data-step]', (els) => els.map((el) => el.dataset.step).join(''));
      const handle = await s.page.$('[data-step] > span');
      await handle.scrollIntoView();
      const box = await handle.boundingBox();
      await s.page.mouse.move(box.x + 40, box.y + box.height / 2);
      await s.page.mouse.down();
      for (let i = 1; i <= 12; i += 1) await s.page.mouse.move(box.x + 40, box.y + box.height / 2 + i * 8);
      await s.page.mouse.up();
      await wait(400);
      const after = await s.page.$$eval('[data-step]', (els) => els.map((el) => el.dataset.step).join(''));
      expect(before !== after, 'tragerea cu mouse-ul nu a schimbat ordinea');
    }
    for (let target = 0; target < 5; target += 1) {
      for (;;) {
        const position = await s.page.$$eval('[data-step]', (els, t) => els.findIndex((el) => el.dataset.step === String(t)), target);
        if (position <= target) break;
        await s.page.click(`[data-step="${target}"] button[aria-label*="mai sus"]`);
      }
    }
    await clickText(s.page, /Verifică ordinea/);
    await s.page.waitForFunction(() => document.body.innerText.includes('Ai pus pașii în ordinea bună'));
    await checkLayoutAndA11y(s.page);
    await s.close();
  }],

  ['Blocuri: Imagine adnotată — punctele își arată explicațiile', async ({ browser, url, viewport, name }) => {
    const s = await openPage(browser, url, viewport);
    await s.go(TEST_LESSON);
    await nextChapter(s.page);
    const point = await s.page.waitForSelector('[data-point="2"]');
    await point.scrollIntoView();
    await point.click();
    const visibleText = await s.page.evaluate(() => document.body.innerText);
    expect(visibleText.includes('Acul trebuie să fie în zona verde'), 'explicația punctului nu apare');
    if (name === 'telefon') {
      const panel = await s.page.$eval('[data-testid=annotation-panel]', (el) => el.getBoundingClientRect().height);
      expect(panel > 0, 'pe telefon explicația nu apare în panoul de sub imagine');
    } else {
      await s.page.keyboard.press('Escape');
      expect(!(await s.page.$('[data-point="2"][aria-expanded=true]')), 'Esc nu închide explicația');
    }
    expect((await bodyText(s.page)).includes('1 din 5 văzute'), 'contorul punctelor văzute nu crește');
    if (name === 'desktop') {
      await point.click();
      const popover = await s.page.waitForSelector('[data-block-type=annotated] .shadow-xl p:last-child');
      const selectable = await popover.evaluate((el) => getComputedStyle(el).userSelect);
      expect(selectable === 'none', `explicația punctului se poate selecta (user-select: ${selectable})`);
    }
    await checkLayoutAndA11y(s.page);
    await s.close();
  }],

  ['Lecție: „Capitolul următor” duce la începutul noului capitol, nu la finalul paginii', async ({ browser, url, viewport }) => {
    const s = await openPage(browser, url, viewport);
    await s.go(TEST_LESSON);
    await s.page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await clickText(s.page, /Capitolul următor/);
    await s.page.waitForFunction(() => {
      const top = document.getElementById('capitol-curent')?.getBoundingClientRect().top ?? -1;
      return top >= 0 && top <= 160;
    }).catch(async () => {
      const top = await s.page.evaluate(() => document.getElementById('capitol-curent')?.getBoundingClientRect().top);
      throw new Error(`după „Capitolul următor”, începutul capitolului e la ${Math.round(top)} px de sus`);
    });
    await s.close();
  }],

  ['Lecție: blocurile noi — înainte / după, sortează, potrivește perechi, mini-scenariu — termină lecția', async ({ browser, url, viewport }) => {
    const s = await openPage(browser, url, viewport);
    await s.go('/categorii/incendii-si-casa/prize-si-prelungitoare');
    await s.page.waitForSelector('[data-block-type=compare]');
    expect((await textOf(s.page, '[data-testid=lesson-progress]')).includes('0 din 3'), 'progresul nu pornește de la 0 din 3 (înainte / după nu contează)');

    // Înainte / după: glisorul se mută cu tastatura și trăgând pe imagine.
    const compare = '[data-block-type=compare]';
    await s.page.focus(`${compare} input[type=range]`);
    await s.page.keyboard.press('End');
    expect(await s.page.$eval(`${compare} [data-compare-position]`, (el) => el.dataset.comparePosition) === '100', 'glisorul nu se mută cu tastatura');
    const frame = await (await s.page.$(`${compare} [data-compare-position]`)).boundingBox();
    await s.page.mouse.click(frame.x + frame.width * 0.25, frame.y + frame.height / 2);
    const moved = Number(await s.page.$eval(`${compare} [data-compare-position]`, (el) => el.dataset.comparePosition));
    expect(Math.abs(moved - 25) <= 2, `glisorul nu se mută la atingerea imaginii (e la ${moved})`);

    // Sortează: un cartonaș pus greșit se întoarce în teanc; cele bune rămân.
    const bins = [0, 0, 1, 1, 0, 1]; // coșurile corecte, în ordinea din lecție
    const sortInto = async (item, bin) => {
      await s.page.click(`[data-sort-item="${item}"]`);
      await s.page.click(`[data-sort-bin="${bin}"]`);
    };
    await sortInto(0, 1); // greșit
    for (let item = 1; item < bins.length; item += 1) await sortInto(item, bins[item]);
    await checkLayoutAndA11y(s.page);
    await clickText(s.page, /^Verifică$/);
    await s.page.waitForSelector('[data-block-type=sort] [data-block-status=checked]');
    expect((await bodyText(s.page)).includes('5 din 6 cartonașe sunt la locul lor'), 'verificarea sortării nu numără bine');
    expect(await s.page.$('[data-sort-item="0"]'), 'cartonașul greșit nu s-a întors în teanc');
    await sortInto(0, 0);
    await clickText(s.page, /^Verifică$/);
    await s.page.waitForSelector('[data-block-type=sort][data-done=true]');

    // Potrivește perechi: două perechi schimbate între ele se desfac la verificare.
    await nextChapter(s.page);
    const link = async (left, right) => {
      await s.page.click(`[data-match-left="${left}"]`);
      await s.page.click(`[data-match-right="${right}"]`);
    };
    await link(0, 1);
    await link(1, 0);
    await link(2, 2);
    await link(3, 3);
    await checkLayoutAndA11y(s.page);
    await clickText(s.page, /Verifică perechile/);
    await s.page.waitForSelector('[data-block-type=match] [data-block-status=checked]');
    expect((await bodyText(s.page)).includes('2 din 4 perechi sunt corecte'), 'verificarea perechilor nu numără bine');
    await link(0, 0);
    await link(1, 1);
    await clickText(s.page, /Verifică perechile/);
    await s.page.waitForSelector('[data-block-type=match][data-done=true]');

    // Mini-scenariu: o alegere greșită arată și varianta bună.
    await s.page.click('[data-choice="0"]');
    await s.page.waitForSelector('[data-block-type=choice][data-done=true]');
    const text = await bodyText(s.page);
    expect(text.includes('Nu e cea mai bună alegere') && text.includes('Varianta bună:'), 'mini-scenariul nu arată varianta bună după o greșeală');
    expect(await s.page.$eval('[data-choice="1"]', (el) => el.disabled), 'după alegere, variantele se mai pot schimba');
    await s.page.waitForFunction(() => document.body.innerText.includes('Ai terminat lecția!'));
    expect((await textOf(s.page, '[data-testid=lesson-progress]')).includes('3 din 3'), 'progresul nu ajunge la 3 din 3');
    await checkLayoutAndA11y(s.page);
    expect(s.errors.length === 0, `erori în consolă: ${s.errors.join(' | ')}`);
    await s.close();
  }],

  ['Lecție pe blocuri: cu cont — progres, ✓ capitole, confetti, salvare', async ({ browser, url, viewport }) => {
    const s = await openPage(browser, url, viewport);
    await registerUser(s);
    await s.go(TEST_LESSON);
    expect((await textOf(s.page, '[data-testid=lesson-progress]')).includes('0 din 4'), 'progresul nu pornește de la 0 din 4');
    await finishTestLesson(s.page);
    await s.page.waitForSelector('[data-testid=confetti]');
    await s.page.waitForFunction(() => document.body.innerText.includes('Ai terminat lecția! Progresul tău a fost salvat.'));
    expect((await textOf(s.page, '[data-testid=lesson-progress]')).includes('4 din 4'), 'progresul nu ajunge la 4 din 4');
    const saved = (await db(s.page, 'lesson_progress')).rows;
    expect(saved?.[0]?.completed && saved[0].done_blocks.length === 4, 'progresul nu s-a salvat complet în baza de date');
    expect(Object.keys(saved[0].quiz_scores).length === 1, 'scorul quiz-ului nu s-a salvat');
    await s.go(TEST_LESSON);
    expect((await textOf(s.page, '[data-testid=lesson-progress]')).includes('4 din 4'), 'după reîncărcare progresul se pierde');
    expect((await s.page.$$('nav[aria-label="Capitolele lecției"] [aria-label=terminat]')).length === 2, 'capitolele nu au ✓');
    await s.close();
  }],

  ['Lecție pe blocuri: fără cont se salvează doar în browser; fără confetti la „mișcare redusă”', async ({ browser, url, viewport }) => {
    const s = await openPage(browser, url, viewport);
    await s.page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    await s.go(TEST_LESSON);
    await finishTestLesson(s.page);
    await s.page.waitForFunction(() => document.body.innerText.includes('Ai terminat lecția!'));
    expect((await bodyText(s.page)).includes('ca să-l păstrezi'), 'fără cont nu apare invitația de salvare');
    expect(!(await s.page.$('[data-testid=confetti]')), 'confetti apare deși e cerută „mișcare redusă”');
    expect(s.dbWrites.length === 0, `progresul s-a trimis la server fără cont: ${s.dbWrites.join(', ')}`);
    const guest = await storage(s.page, 'guestProgress');
    expect(guest?.progress.some((item) => item.completed), 'lecția terminată nu s-a salvat în browser');
    await s.close();
  }],

  // ——— Progresul meu, insigne, căutare (etapa 6) ———
  ['Progres: fără cont — scor 0%, sfaturi, grafice goale, insigne blocate', async ({ browser, url, viewport }) => {
    const s = await openPage(browser, url, viewport);
    await s.go('/progres');
    const text = await bodyText(s.page);
    expect(text.includes('Exersezi fără cont: progresul'), 'fără cont nu apare bannerul „Mod de test”');
    await s.page.waitForFunction(() => document.querySelector('[data-testid=scor]')?.textContent === '0%');
    expect(text.includes('Hai să începem!'), 'mesajul pentru scorul 0 lipsește');
    expect((await s.page.$$('#pas-titlu + ol > li')).length === 3, 'nu apar 3 sfaturi „Următorul pas”');
    expect(text.includes('Fă prima rundă de scenarii'), 'graficul gol nu explică ce ai de făcut');
    expect((await s.page.$$('[data-testid=insigna-castigata]')).length === 0, 'apare o insignă câștigată fără nimic făcut');
    expect(text.includes('Insignă-surpriză'), 'insigna-surpriză nu apare ca surpriză');
    await checkLayoutAndA11y(s.page);
    expect(s.errors.length === 0, `erori în consolă: ${s.errors.join(' | ')}`);
    await s.close();
  }],

  ['Progres: după o rundă fără cont — scor, anunț „Insignă nouă!”, insignele salvate în browser', async ({ browser, url, viewport }) => {
    const s = await openPage(browser, url, viewport);
    await s.go('/categorii/incendii-si-casa/exerseaza');
    await playRound(s.page, [true, true, true, true, true]);
    await s.page.waitForFunction(() => /Insignă nouă!|insigne noi!/.test(document.body.textContent));
    const guest = await storage(s.page, 'guestProgress');
    const ids = guest.achievements.map((item) => item.badgeId);
    for (const id of ['primul-pas', 'fara-greseala', 'reactie-rapida']) expect(ids.includes(id), `insigna „${id}” nu s-a câștigat: ${ids}`);
    await clickText(s.page, /Vezi insignele/, '[role=status] a');
    await s.page.waitForFunction(() => location.pathname.endsWith('/progres'));
    // 5 din 16 scenarii corecte → 5/16 din partea de 50% ≈ 16%
    await s.page.waitForFunction(() => document.querySelector('[data-testid=scor]')?.textContent === '16%');
    expect((await s.page.$$('[data-testid=insigna-castigata]')).length === ids.length, 'pagina nu arată toate insignele câștigate');
    expect(s.dbWrites.length === 0, `s-a trimis ceva la server fără cont: ${s.dbWrites.join(', ')}`);
    await s.close();
  }],

  ['Progres: conținut nou (ca din editor, fără cod) — scorul, graficul și căutarea se actualizează singure', async ({ browser, url, viewport }) => {
    const s = await openPage(browser, url, viewport);
    await s.go('/categorii/incendii-si-casa/exerseaza');
    await playRound(s.page, [true, true, true, true, true]);
    await s.go('/progres');
    // 5 din 16 scenarii → 16%
    await s.page.waitForFunction(() => document.querySelector('[data-testid=scor]')?.textContent === '16%');
    // Un scenariu și o categorie noi, adăugate doar în datele site-ului (cum le va salva editorul), nu în fișierele proiectului.
    await addTestCategory(s, {}, { id: 'test-insigna', title: 'Testerul curajos', icon: '🧪' });
    await s.go('/progres');
    // 5 din 17 scenarii → 15%
    await s.page.waitForFunction(() => document.querySelector('[data-testid=scor]')?.textContent === '15%');
    const text = await bodyText(s.page);
    expect(text.includes('5 din 17 rezolvate'), 'numărul de scenarii nu include scenariul nou');
    expect(text.includes('Testerul curajos'), 'insigna denumită pentru categoria nouă nu apare');
    await s.go('/cautare?q=scenariu de test automat');
    const titles = await s.page.$$eval('[data-testid=rezultat-titlu]', (els) => els.map((el) => el.textContent));
    expect(titles.includes('Scenariu de test automat'), `căutarea nu găsește scenariul nou: ${titles}`);
    await s.close();
  }],

  ['Progres: pagina 404 acordă „Evacuare reușită”', async ({ browser, url, viewport }) => {
    const s = await openPage(browser, url, viewport);
    await s.go('/adresa-care-nu-exista');
    await clickText(s.page, /punctul de întâlnire stabilit/);
    await s.page.waitForFunction(() => localStorage.getItem('eustiu.guestProgress')?.includes('evacuare-reusita'));
    await s.go('/progres');
    expect((await bodyText(s.page)).includes('Evacuare reușită'), 'insigna nu apare pe pagina de progres');
    await s.close();
  }],

  ['Progres: cu cont — progresul de test se mută în cont, insignele ajung în baza de date', async ({ browser, url, viewport }) => {
    const s = await openPage(browser, url, viewport);
    await s.go('/categorii/incendii-si-casa/exerseaza');
    await playRound(s.page, [true, false]);
    await registerUser(s);
    await s.page.waitForFunction(() => localStorage.getItem('eustiu.guestProgress') === null, { timeout: 10000 });
    const results = (await db(s.page, 'scenario_results')).rows;
    const rounds = (await db(s.page, 'rounds')).rows;
    expect(results.length === 5 && rounds.length === 1, `progresul nu s-a mutat în cont: ${results.length} rezultate, ${rounds.length} runde`);
    const badges = (await db(s.page, 'achievements')).rows.map((row) => row.badge_id);
    expect(badges.includes('primul-pas'), `insignele nu sunt în baza de date: ${badges}`);
    expect((await bodyText(s.page)).includes('Progresul meu'), '„Contul meu” nu are legătura spre progres');
    await s.go('/progres');
    expect(!(await bodyText(s.page)).includes('Exersezi fără cont: progresul'), 'cu cont apare totuși bannerul „Mod de test”');
    await s.close();
  }],

  ['Căutare: fără diacritice, evidențiere, filtre în adresă, fără rezultate', async ({ browser, url, viewport }) => {
    const s = await openPage(browser, url, viewport);
    await s.go('/cautare');
    await s.page.type('#cautare', 'STINGATOR');
    await s.page.waitForFunction(() => document.querySelectorAll('main mark').length > 0);
    const marks = await s.page.$$eval('main mark', (els) => els.map((el) => el.textContent.toLowerCase()));
    expect(marks.some((mark) => mark.includes('stingător')), `„STINGATOR” nu găsește „stingător”: ${marks}`);
    expect(s.page.url().includes('q=STINGATOR'), 'căutarea nu apare în adresă');
    await s.page.click('button[aria-pressed][data-filter="tip-scenariu"]');
    await s.page.waitForFunction(() => location.search.includes('tip=scenariu'));
    await s.go('/cautare?q=gaz&tip=scenariu');
    const titles = await s.page.$$eval('[data-testid=rezultat-titlu]', (els) => els.map((el) => el.textContent));
    expect(titles.some((title) => title.includes('Miros de gaz')), `filtrul din link nu funcționează: ${titles}`);
    await s.go('/cautare?q=zzzqqq');
    expect((await bodyText(s.page)).includes('Nu am găsit nimic'), 'lipsește mesajul pentru „niciun rezultat”');
    await checkLayoutAndA11y(s.page);
    expect(s.errors.length === 0, `erori în consolă: ${s.errors.join(' | ')}`);
    await s.close();
  }],

  // ——— Planul meu (etapa 5b) ———
  ['Plan: fără cont — ghid, contact, rucsac, „Casa mea”; planul de test rămâne în browser', async ({ browser, url, viewport }) => {
    const s = await openPage(browser, url, viewport);
    await s.go('/plan');
    expect((await bodyText(s.page)).includes('Încearcă liber!'), 'fără cont nu apare bannerul „Mod de test”');
    await clickText(s.page, /Începe planul/);
    await addContact(s.page, 'Mama', '0722 123 456');
    await addContact(s.page, '', '0722 12'); // număr românesc incomplet → eroare
    expect((await bodyText(s.page)).includes('are 10 cifre'), 'numărul românesc incomplet nu e semnalat');
    await addContact(s.page, 'Unchiul (Germania)', '+49 (151) abc 2345 6789'); // filtrul păstrează doar cifre, spații, +
    await s.page.waitForFunction(() => document.body.innerText.includes('+49 151 2345 6789'));
    if (!viewport.isMobile) expect((await bodyText(s.page)).includes('Principal'), 'primul contact nu devine principal');
    await clickText(s.page, /Mai departe/);
    await clickText(s.page, /Mai departe/);
    await s.page.waitForFunction(() => document.body.innerText.includes('produse în rucsac'));
    await toggleKitItem(s.page, 'Lanternă');
    await s.page.waitForFunction(() => document.body.innerText.includes('1 din 25 produse în rucsac'));
    await clickText(s.page, /Mai departe/);
    const homeInput = await s.page.waitForSelector('main li input');
    await homeInput.type('Lângă contor');
    await s.page.waitForFunction(() => document.body.innerText.includes('1 din 6 locuri știute'));
    await checkLayoutAndA11y(s.page);
    await clickText(s.page, /Termină/);
    await clickText(s.page, /Vezi panoul/);
    await s.page.waitForFunction(() => document.body.innerText.includes('completat'));

    const saved = await storage(s.page, 'guestPlan');
    expect(saved?.contacts?.[0]?.phone === '0722 123 456' && saved.contacts[0].isPrimary, 'contactul nu s-a salvat în planul de test');
    expect(saved.kitItems.some((i) => i.name === 'Lanternă' && i.checked) && saved.wizardDone, 'rucsacul / ghidul nu s-au salvat');
    await s.go('/plan');
    expect((await bodyText(s.page)).includes('Mama'), 'după reîncărcare planul de test se pierde');
    expect(s.dbWrites.length === 0, `planul de test s-a trimis la server: ${s.dbWrites.join(', ')}`);
    await checkLayoutAndA11y(s.page);
    await s.close();
  }],

  ['Plan: puncte de întâlnire — județ, localitate cu diacritice, hartă cu marcaj', async ({ browser, url, viewport }) => {
    const s = await openPage(browser, url, viewport);
    await seedGuestPlan(s, { wizardDone: true });
    await clickText(s.page, /Puncte de întâlnire/);
    await clickText(s.page, /Alege locul/);
    await s.page.type('input[placeholder^="ex. Parcul"]', 'Parcul din fața blocului');
    await s.page.waitForFunction(() => document.querySelectorAll('main select option').length > 40);
    await s.page.select('main select', 'Timiș');
    const locality = await s.page.waitForSelector('input[role=combobox]:not([disabled])');
    await locality.type('timisoara');
    const option = await s.page.waitForSelector('[role=listbox] button');
    expect((await option.evaluate((el) => el.textContent)) === 'Timișoara', 'căutarea fără diacritice nu găsește „Timișoara”');
    await option.click();
    await s.page.waitForSelector('.leaflet-marker-icon');
    await clickText(s.page, /Salvează punctul/);
    await s.page.waitForFunction(() => document.body.innerText.includes('Timișoara, Timiș'));
    const point = (await storage(s.page, 'guestPlan')).meetingPoints[0];
    expect(point.type === 'langa-casa' && Math.abs(point.lat - 45.75) < 0.2 && Math.abs(point.lng - 21.23) < 0.2, `coordonatele punctului sunt greșite: ${JSON.stringify(point)}`);
    await s.close();
  }],

  ['Plan: produse expirate — punct roșu în meniu, alerte, fișier de calendar', async ({ browser, url, viewport }) => {
    const s = await openPage(browser, url, viewport);
    // data LOCALĂ (ca site-ul); cu toISOString (UTC), între 00:00 și 02:00 ora României ieșea ziua de ieri
    const day = (offset) => {
      const d = new Date(Date.now() + offset * 86_400_000);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    };
    await seedGuestPlan(s, { wizardDone: true }, (plan, d) => {
      plan.kitItems[0].checked = true;
      plan.kitItems[0].expiresAt = d.expired;
      plan.kitItems[1].expiresAt = d.soon;
      plan.kitItems[2].expiresAt = d.later;
    }, { expired: day(-3), soon: day(10), later: day(200) });
    const text = await bodyText(s.page);
    expect(text.includes('Ai produse expirate în rucsac') && text.includes('a expirat acum 3 zile') && text.includes('expiră în 10 zile'), 'alertele de expirare lipsesc sau sunt greșite');
    expect(!text.includes('în 200'), 'un produs care expiră peste 200 de zile apare la „curând”');
    const navAlert = await s.page.evaluate(() => document.querySelector('header')?.innerText.includes('2 produse expiră sau au expirat')
      || [...document.querySelectorAll('header .sr-only')].some((el) => el.textContent.includes('2 produse')));
    expect(navAlert, 'meniul nu anunță produsele care expiră');
    await s.page.evaluate(() => {
      window.__downloads = [];
      const original = URL.createObjectURL;
      URL.createObjectURL = (blob) => { window.__downloads.push(blob); return original.call(URL, blob); };
      HTMLAnchorElement.prototype.click = function click() {};
    });
    await clickText(s.page, /Adaugă toate în calendar/);
    const ics = await s.page.evaluate(() => window.__downloads[0]?.text());
    expect(ics?.includes('BEGIN:VCALENDAR') && (ics.match(/BEGIN:VEVENT/g) ?? []).length === 2 && ics.includes('TRIGGER:-P7D'),
      'fișierul de calendar e greșit');
    await checkLayoutAndA11y(s.page);
    await s.close();
  }],

  ['Plan: la crearea contului, planul de test se mută în cont (în baza de date)', async ({ browser, url, viewport }) => {
    const s = await openPage(browser, url, viewport);
    await s.go('/plan');
    await clickText(s.page, /Începe planul/);
    await addContact(s.page, 'Vecina de la 3', '0733 000 111');
    await s.page.waitForFunction(() => localStorage.getItem('eustiu.guestPlan')?.includes('0733 000 111'));
    await registerUser(s);
    await s.go('/plan');
    const text = await bodyText(s.page);
    expect(text.includes('Vecina de la 3') && !text.includes('Încearcă liber!'), 'planul de test nu s-a mutat în cont');
    expect((await storage(s.page, 'guestPlan')) === null, 'planul de test a rămas în browser după mutare');
    const rows = (await db(s.page, 'plans')).rows;
    expect(rows.length === 1 && rows[0].data.contacts[0].phone === '0733 000 111', `planul nu e în baza de date: ${JSON.stringify(rows)}`);
    await s.close();
  }],

  ['Plan: cont cu plan + plan de test diferit → utilizatorul alege pe care îl păstrează', async ({ browser, url, viewport, name }) => {
    if (name !== 'desktop') return 'doar pe desktop (același mecanism)';
    const s = await openPage(browser, url, viewport);
    const credentials = await step('înregistrare', () => registerUser(s));
    await step('planul din cont', async () => {
      await s.go('/plan');
      await clickText(s.page, /Începe planul/);
      // așteptăm confirmarea serverului pentru salvarea planului (pleacă după o scurtă pauză), nu „rețea liniștită”
      const saved = s.page.waitForResponse((r) => r.url().includes('/rest/v1/plans') && r.request().method() === 'POST', { timeout: 15000 });
      await addContact(s.page, 'Din cont', '0711 111 111');
      await s.page.waitForFunction(() => document.body.innerText.includes('Din cont'));
      expect((await saved).ok(), 'salvarea planului în cont a eșuat');
    });
    await step('ieșirea din cont', async () => {
      await s.page.evaluate(() => [...document.querySelectorAll('header button')].find((b) => /Deconectează-te/.test(b.textContent)).click());
      await s.page.waitForFunction(() => location.pathname.endsWith('/eu-stiu/'));
    });
    await step('planul de test', async () => {
      await s.go('/plan');
      await clickText(s.page, /Începe planul/);
      await addContact(s.page, 'Din test', '0722 222 222');
      await s.page.waitForFunction(() => localStorage.getItem('eustiu.guestPlan')?.includes('Din test'));
    });
    await step('autentificarea', async () => {
      await s.go('/autentificare');
      const inputs = await s.page.$$('form input');
      await inputs[0].type(credentials.email);
      await inputs[1].type(credentials.password);
      await s.page.click('form button[type=submit]');
      await s.page.waitForFunction(() => location.pathname.endsWith('/cont') || document.querySelector('[role=alert]'));
      expect(s.page.url().endsWith('/cont'), `autentificarea a eșuat: ${await textOf(s.page, '[role=alert]')}`);
    });
    await step('alegerea', async () => {
      await s.go('/plan');
      expect((await bodyText(s.page)).includes('Ai două planuri'), 'nu apare alegerea între cele două planuri');
      await clickText(s.page, /Păstrez planul de test/);
      await s.page.waitForFunction(() => !document.body.innerText.includes('Ai două planuri'));
    });
    const rows = (await db(s.page, 'plans')).rows;
    expect(rows[0]?.data.contacts[0]?.name === 'Din test', 'planul ales nu a înlocuit planul din cont');
    expect((await storage(s.page, 'guestPlan')) === null, 'planul de test a rămas în browser după alegere');
    await s.close();
  }],
  // ——— Editorul admin (etapa 7) ———
  ['Editor: un admin creează de la zero o categorie cu insignă și un scenariu — apar pe site, în scor, căutare și insigne', async ({ browser, url, viewport, name }) => {
    const s = await openPage(browser, url, viewport);
    const rows = await useContentBackend(s, { admin: true }); // baza de date reală nu se atinge: „serverul” e în memorie
    await registerUser(s);
    await s.go('/admin');
    await s.page.waitForSelector('[data-testid=cifre-admin]');
    expect((await bodyText(s.page)).includes('Din proiect'), 'conținutul din proiect nu apare în panou');

    await step('categoria nouă, cu insigna denumită și emoji ales', async () => {
      await clickText(s.page, /\+ Categorie nouă/);
      await s.page.waitForSelector('#camp-title');
      await s.page.type('#camp-title', 'Inundații test');
      expect(await s.page.$eval('#camp-slug', (el) => el.value) === 'inundatii-test', 'adresa nu s-a completat din titlu');
      await s.page.type('#camp-description', 'Ce faci când apa intră în casă sau pe stradă.');
      await pickEmoji(s.page, 'icon', '🌊');
      await s.page.type('#camp-badge-title', 'Stăpân pe ape');
      await pickEmoji(s.page, 'badge-icon', '🏆');
      const preview = await textOf(s.page, '[data-testid=previzualizare-insigna]');
      expect(preview.includes('Stăpân pe ape') && preview.includes('🏆'), `previzualizarea insignei e greșită: ${preview}`);
      await clickText(s.page, /Publică/);
      await s.page.waitForFunction(() => document.querySelector('[data-testid=mesaj-editor]')?.textContent.includes('Publicat'));
    });
    const category = rows.find((row) => row.kind === 'category');
    expect(category?.status === 'published', 'categoria nu s-a publicat');
    expect(JSON.stringify(category.data.badge) === JSON.stringify({ id: 'stapan-pe-ape', title: 'Stăpân pe ape', icon: '🏆' }),
      `insigna salvată e greșită: ${JSON.stringify(category.data.badge)}`);

    await step('scenariul nou: verificările de dinainte de publicare, apoi publicarea', async () => {
      await s.go('/admin/scenarii/nou');
      await s.page.waitForSelector('#camp-title');
      await clickText(s.page, /Publică/);
      await s.page.waitForSelector('[data-testid=probleme]');
      const problems = await textOf(s.page, '[data-testid=probleme]');
      expect(problems.includes('Completează „Titlu”') && problems.includes('Alege categoria') && problems.includes('sursă oficială'),
        `lista „Ce mai lipsește” e incompletă: ${problems}`);
      await s.page.type('#camp-title', 'Apa intră în casă');
      await s.page.select('#camp-categoryId', category.id);
      await s.page.select('#camp-difficulty', 'mediu');
      await s.page.type('#camp-situation', 'Plouă de două zile. Apa începe să intre pe sub ușă, iar curentul e încă pornit.');
      const options = [
        ['Ridic lucrurile de pe jos și aștept', 'Apa crește, iar prizele ajung sub apă: risc de electrocutare.'],
        ['Opresc curentul de la tablou și urc mai sus', 'Fără curent nu există risc de electrocutare, iar tu ești la adăpost.'],
        ['Ies cu mașina să văd cât de mare e apa', 'Mașina poate fi luată de apă chiar la 30 de centimetri adâncime.'],
      ];
      for (const [index, [text, consequence]] of options.entries()) {
        await s.page.type(`#camp-options-${index}-text`, text);
        await s.page.type(`#camp-options-${index}-consequence`, consequence);
      }
      await s.page.$$eval('[data-testid=varianta-editor] input[type=radio]', (els) => els[1].click());
      expect(await s.page.$$eval('[data-testid=varianta-editor] input[type=radio]', (els) => els[1].checked), 'varianta B nu s-a putut bifa ca fiind corectă');
      await s.page.type('#camp-timeoutConsequence', 'Apa continuă să crească în casă, iar instalația electrică rămâne sub tensiune.');
      await s.page.type('#camp-explanation', 'La inundații, primul pericol din casă este curentul electric. Îl oprești și urci cât mai sus.');
      await s.page.type('#camp-sources-0-publisher', 'IGSU');
      await s.page.type('#camp-sources-0-title', 'Ce faci în caz de inundații');
      await s.page.click('#camp-sources-0-url', { count: 3 });
      await s.page.type('#camp-sources-0-url', 'https://www.igsu.ro/');
      if (name === 'telefon') await clickText(s.page, /Previzualizare/);
      const preview = await textOf(s.page, '[data-testid=previzualizare-scenariu]');
      expect(preview.includes('Apa intră în casă') && preview.includes('Inundații test'), 'previzualizarea nu arată scenariul');
      if (name === 'telefon') await clickText(s.page, /Editează/);

      // modificări nesalvate: ieșirea cere confirmare
      await clickText(s.page, /Înapoi la panou/);
      await s.page.waitForSelector('dialog[open]');
      expect((await textOf(s.page, 'dialog[open]')).includes('Ai modificări nesalvate'), 'ieșirea cu modificări nesalvate nu a cerut confirmare');
      await clickText(s.page, /Rămâi în editor/, 'dialog[open] button');
      await wait(200);
      expect(s.page.url().includes('/admin/scenarii/nou') && !(await s.page.$('dialog[open]')), '„Rămâi în editor” nu a păstrat pagina');

      await clickText(s.page, /Publică/);
      await s.page.waitForFunction(() => document.querySelector('[data-testid=mesaj-editor]')?.textContent.includes('Publicat'));
      await s.page.waitForFunction(() => !location.pathname.endsWith('/nou'), { timeout: 3000 })
        .catch(() => { throw new Error('adresa editorului nu s-a schimbat după prima salvare'); });
    });
    const scenario = rows.find((row) => row.kind === 'scenario');
    expect(scenario?.status === 'published' && scenario.data.options[1].isCorrect, `scenariul nu s-a salvat corect: ${JSON.stringify(scenario)}`);

    await step('pe site: categoria, căutarea, runda și insigna', async () => {
      await s.go('/categorii');
      expect((await bodyText(s.page)).includes('Inundații test'), 'categoria nouă nu apare pe site');
      await s.go('/cautare?q=apa intra in casa');
      const titles = await s.page.$$eval('[data-testid=rezultat-titlu]', (els) => els.map((el) => el.textContent));
      expect(titles.includes('Apa intră în casă'), `căutarea nu găsește scenariul nou: ${titles}`);
      await s.go('/progres');
      expect((await bodyText(s.page)).includes('Stăpân pe ape'), 'insigna categoriei noi nu apare în „Progresul meu”');
      await s.go('/categorii/inundatii-test/exerseaza');
      await playRound(s.page, [true]);
      // rezultatul rundei și insigna ajung întâi la server, apoi reîncărcăm pagina
      for (let i = 0; i < 20 && !(await db(s.page, 'achievements')).rows.some((row) => row.badge_id === 'stapan-pe-ape'); i += 1) await wait(250);
      await s.go('/progres');
      await s.page.waitForFunction(() => [...document.querySelectorAll('[data-testid=insigna-castigata]')]
        .some((el) => el.textContent.includes('Stăpân pe ape')), { timeout: 5000 })
        .catch(() => { throw new Error('insigna nu s-a câștigat după rezolvarea categoriei'); });
    });

    await step('stări: categoria cu conținut publicat nu se arhivează; scenariul se arhivează și se șterge', async () => {
      await s.go(`/admin/categorii/${category.id}`);
      await clickText(s.page, /Arhivează/);
      await clickText(s.page, /^Arhivează$/, 'dialog[open] button');
      await s.page.waitForSelector('[data-testid=probleme]');
      expect(category.status === 'published', 'categoria s-a arhivat deși are un scenariu publicat');

      await s.go(`/admin/scenarii/${scenario.id}`);
      await clickText(s.page, /Arhivează/);
      await clickText(s.page, /^Arhivează$/, 'dialog[open] button');
      await s.page.waitForFunction(() => document.querySelector('[data-status=archived]'));
      await s.go('/categorii/inundatii-test');
      expect(!(await bodyText(s.page)).includes('Apa intră în casă'), 'scenariul arhivat apare încă pe site');
      await s.go(`/admin/scenarii/${scenario.id}`);
      await clickText(s.page, /Șterge definitiv/);
      await clickText(s.page, /^Șterge definitiv$/, 'dialog[open] button');
      await s.page.waitForFunction(() => location.pathname.endsWith('/admin'));
      expect(!rows.some((row) => row.id === scenario.id), 'scenariul nu s-a șters');
    });

    await step('„Duplică în editor”: un scenariu din proiect, refăcut identic din editor', async () => {
      const original = projectData.scenarios[0];
      await s.go(`/admin/scenarii/${original.id}`);
      await clickText(s.page, /Duplică în editor/);
      await s.page.waitForFunction(() => location.search.includes('din='));
      await s.page.waitForSelector('#camp-title');
      await clickText(s.page, /Publică/);
      await s.page.waitForFunction(() => document.querySelector('[data-testid=mesaj-editor]')?.textContent.includes('Publicat'));
      const copy = rows.find((row) => row.kind === 'scenario' && row.data.title === original.title);
      // modificări nesalvate → „Ieși fără să salvezi” duce unde a apăsat utilizatorul
      await s.page.type('#camp-title', ' (modificat)');
      await clickText(s.page, /Înapoi la panou/);
      await clickText(s.page, /Ieși fără să salvezi/, 'dialog[open] button');
      await s.page.waitForFunction(() => location.pathname.endsWith('/admin'));
      expect(!rows.some((row) => row.data.title?.endsWith('(modificat)')), 'modificarea nesalvată s-a salvat totuși');
      const strip = ({ id, slug, ...rest }) => rest;
      expect(copy && JSON.stringify(strip(copy.data)) === JSON.stringify(strip(original)),
        'copia din editor diferă de scenariul din proiect');
    });
    expect(s.errors.length === 0, `erori: ${s.errors.join(' | ')}`);
    await s.close();
  }],

  ['Editor: un admin creează de la zero o lecție cu blocuri (text, quiz, pericole pe imagine) — se parcurge pe site și contează la progres', async ({ browser, url, viewport, name }) => {
    const s = await openPage(browser, url, viewport);
    s.page.on('dialog', (dialog) => void dialog.accept());
    const rows = await useContentBackend(s, { admin: true });
    await registerUser(s);
    await s.go('/admin?tab=lectii');
    await clickText(s.page, /\+ Lecție nouă/);
    await s.page.waitForSelector('#camp-title');

    await step('datele lecției și primul capitol, cu un text și un quiz', async () => {
      await s.page.type('#camp-title', 'Lecție creată din editor');
      await s.page.select('#camp-categoryId', 'cat-incendii');
      await s.page.type('#camp-summary', 'O lecție scurtă, făcută integral din editor, ca să verificăm toate blocurile.');
      await s.page.type('#camp-tags', 'editor, test');
      await s.page.type('#camp-chapters-0-title', 'Primul capitol');
      await addBlock(s.page, 'text');
      await s.page.type('[id^=camp-bloc-][id$=-body]', 'Un paragraf cu **text îngroșat**.');
      await addBlock(s.page, 'quiz');
      const quiz = '[data-testid=bloc-editor][data-block-type=quiz]';
      await s.page.type(`${quiz} [id$=-questions-0-question]`, 'Cât e 1 + 1?');
      await s.page.type(`${quiz} [id$=-questions-0-options]`, 'Unu');
      await s.page.type(`${quiz} [id$=-questions-0-options-1]`, 'Doi');
      await s.page.select(`${quiz} select[id$=-questions-0-correctIndex]`, '1');
      await s.page.type(`${quiz} [id$=-questions-0-explanation]`, 'Unu plus unu fac doi.');
      // ordinea blocurilor: quiz-ul urcă deasupra textului, apoi coboară la loc
      await s.page.click(`${quiz} [aria-label="Mută blocul 2 mai sus"]`);
      expect(await s.page.$eval('[data-testid=bloc-editor]', (el) => el.dataset.blockType) === 'quiz', 'blocul nu s-a mutat mai sus');
      await s.page.click(`${quiz} [aria-label="Mută blocul 1 mai jos"]`);
      if (name === 'telefon') await clickText(s.page, /Previzualizare/);
      await s.page.waitForFunction(() => document.querySelector('[data-testid=previzualizare-lectie]')?.textContent.includes('Cât e 1 + 1?'));
      if (name === 'telefon') await clickText(s.page, /Editează/);
    });

    await step('al doilea capitol: „Găsește pericolele” cu imagine încărcată și punct ales pe imagine', async () => {
      await s.page.evaluate(() => [...document.querySelectorAll('main button')].find((b) => b.textContent.trim() === '+ Capitol').click());
      await s.page.waitForSelector('#camp-chapters-1-title');
      await s.page.type('#camp-chapters-1-title', 'Al doilea capitol');
      await addBlock(s.page, 'hazards');
      const hazards = '[data-testid=bloc-editor][data-block-type=hazards]';
      const file = await s.page.$(`${hazards} input[type=file]`);
      await file.uploadFile(join(root, 'public', 'favicon.svg'));
      await s.page.waitForFunction((sel) => document.querySelector(`${sel} img`)?.src.includes('/storage/v1/object/public/continut/'), {}, hazards);
      await s.page.type(`${hazards} [id$=-imageAlt]`, 'Logo-ul site-ului');
      await clickText(s.page, /\+ Adaugă un pericol/, `${hazards} button`);
      const picker = await s.page.$(`${hazards} [data-testid=alege-pozitia]`);
      const box = await picker.boundingBox();
      await s.page.mouse.click(box.x + box.width * 0.25, box.y + box.height * 0.75);
      await s.page.type(`${hazards} [id$=-hazards-0-title]`, 'Pericolul de test');
      await s.page.type(`${hazards} [id$=-hazards-0-explanation]`, 'De ce e periculos.');
    });

    await step('verificările de dinainte de publicare, apoi publicarea', async () => {
      await clickText(s.page, /Publică/);
      await s.page.waitForSelector('[data-testid=probleme]');
      expect((await textOf(s.page, '[data-testid=probleme]')).includes('sursă oficială'), 'lipsa sursei nu e semnalată');
      await s.page.type('#camp-sources-0-publisher', 'IGSU');
      await s.page.type('#camp-sources-0-title', 'Prevenirea incendiilor');
      await s.page.click('#camp-sources-0-url', { count: 3 });
      await s.page.type('#camp-sources-0-url', 'https://www.igsu.ro/');
      await clickText(s.page, /Publică/);
      await s.page.waitForFunction(() => document.querySelector('[data-testid=mesaj-editor]')?.textContent.includes('Publicat'));
    });
    const lesson = rows.find((row) => row.kind === 'lesson');
    expect(lesson?.status === 'published', 'lecția nu s-a publicat');
    const [first, second] = lesson.data.chapters;
    expect(first.blocks.map((b) => b.type).join() === 'text,quiz' && second.blocks[0].type === 'hazards', 'blocurile nu s-au salvat în ordine');
    expect(first.blocks[1].questions[0].correctIndex === 1, 'varianta corectă a quiz-ului e greșită');
    const hazard = second.blocks[0].hazards[0];
    expect(Math.abs(hazard.x - 25) < 3 && Math.abs(hazard.y - 75) < 3, `punctul nu e unde s-a dat click: ${hazard.x}, ${hazard.y}`);
    expect(JSON.stringify(lesson.data.tags) === '["editor","test"]' && !('title' in first.blocks[0]), 'etichetele / câmpurile goale nu s-au curățat');

    await step('pe site: lecția se parcurge și se termină', async () => {
      await s.go('/categorii/incendii-si-casa');
      expect((await bodyText(s.page)).includes('Lecție creată din editor'), 'lecția nu apare în categorie');
      await s.go(`/categorii/incendii-si-casa/${lesson.data.slug}`);
      await answerChapterQuiz(s.page);
      await s.page.waitForSelector('[data-block-type=quiz][data-done=true]');
      await nextChapter(s.page);
      const area = await s.page.waitForSelector('[data-block-type=hazards] [data-testid=hazard-area]');
      await area.scrollIntoView();
      const box = await area.boundingBox();
      await s.page.mouse.click(box.x + box.width * 0.25, box.y + box.height * 0.75);
      await s.page.waitForFunction(() => document.body.innerText.includes('Ai terminat lecția'));
    });
    expect(s.errors.length === 0, `erori: ${s.errors.join(' | ')}`);
    await s.close();
  }],

  ['Editor: blocurile noi (perechi, sortează, înainte / după, mini-scenariu) se creează din editor și apar în previzualizare', async ({ browser, url, viewport, name }) => {
    const s = await openPage(browser, url, viewport);
    s.page.on('dialog', (dialog) => void dialog.accept());
    await useContentBackend(s, { admin: true });
    await registerUser(s);
    await s.go('/admin?tab=lectii');
    await clickText(s.page, /\+ Lecție nouă/);
    await s.page.waitForSelector('#camp-chapters-0-title');

    // Sortează: coșul corect al fiecărui cartonaș se alege din coșurile scrise mai sus.
    await addBlock(s.page, 'sort');
    const sort = '[data-testid=bloc-editor][data-block-type=sort]';
    await s.page.type(`${sort} [id$=-instruction]`, 'Unde pui fiecare lucru?');
    await s.page.type(`${sort} [id$=-bins]`, 'Sigur');
    await s.page.type(`${sort} [id$=-bins-1]`, 'Periculos');
    const choices = await s.page.$$eval(`${sort} select[id$=-items-0-bin] option`, (els) => els.map((el) => el.textContent));
    expect(choices.join('|') === 'A. Sigur|B. Periculos', `coșurile nu apar la alegerea coșului corect: ${choices.join('|')}`);
    for (const [index, text, bin] of [[0, 'Capac pe tigaie', '0'], [1, 'Apă pe ulei', '1'], [2, 'Stingător', '0'], [3, 'Spray lângă foc', '1']]) {
      await s.page.type(`${sort} [id$=-items-${index}-text]`, text);
      await s.page.select(`${sort} select[id$=-items-${index}-bin]`, bin);
    }
    await s.page.type(`${sort} [id$=-explanation]`, 'Apa și spray-ul aprind și mai tare.');

    // Mini-scenariu: variante cu „varianta bună” bifată.
    await addBlock(s.page, 'choice');
    const choice = '[data-testid=bloc-editor][data-block-type=choice]';
    await s.page.type(`${choice} [id$=-situation]`, 'Uleiul din tigaie ia foc.');
    await s.page.type(`${choice} [id$=-options-0-text]`, 'Pun capacul');
    await s.page.type(`${choice} [id$=-options-0-feedback]`, 'Focul se stinge.');
    await s.page.type(`${choice} [id$=-options-1-text]`, 'Torn apă');
    await s.page.type(`${choice} [id$=-options-1-feedback]`, 'Flacăra explodează.');
    await s.page.type(`${choice} [id$=-explanation]`, 'Fără aer, focul se stinge.');

    // Potrivește perechi și Înainte / după: formularele lor se generează din definiția blocului.
    await addBlock(s.page, 'match');
    expect((await s.page.$$('[data-testid=bloc-editor][data-block-type=match] [id$=-left]')).length === 3, 'blocul nou de perechi nu pornește cu 3 perechi');
    await addBlock(s.page, 'compare');
    expect(await s.page.$('[data-testid=bloc-editor][data-block-type=compare] [id$=-beforeLabel]'), 'formularul „Înainte / după” lipsește');

    if (name === 'telefon') await clickText(s.page, /Previzualizare/);
    await s.page.waitForFunction(() => {
      const preview = document.querySelector('[data-testid=previzualizare-lectie]');
      return preview?.querySelector('[data-block-type=sort]') && preview.querySelector('[data-block-type=choice]');
    });
    await checkLayoutAndA11y(s.page);
    await s.close();
  }],

  ['Editor: fără drept de admin — panoul e închis, iar baza de date refuză scrierea și ascunde ciornele', async ({ browser, url, viewport, name }) => {
    if (name !== 'desktop') return 'verificat o dată, pe desktop';
    const fake = { id: 'ed-test-intrus', kind: 'scenario', status: 'published', data: { id: 'ed-test-intrus', slug: 'intrus' } };
    const guest = await openPage(browser, url, viewport);
    await guest.go('/admin');
    await guest.page.waitForFunction(() => location.pathname.endsWith('/autentificare'));
    const guestRead = await db(guest.page, 'content_items');
    expect(guestRead.status === 200 && guestRead.rows.every((row) => row.status === 'published'), 'un vizitator vede conținut nepublicat');
    const guestWrite = await dbWrite(guest.page, 'POST', 'content_items', fake);
    expect(guestWrite.status === 401 || guestWrite.status === 403, `un vizitator a putut scrie conținut (status ${guestWrite.status})`);
    await guest.close();

    const user = await openPage(browser, url, viewport);
    await registerUser(user);
    await user.go('/admin');
    await user.page.waitForFunction(() => location.pathname.endsWith('/cont'));
    const userRead = await db(user.page, 'content_items');
    expect(userRead.rows.every((row) => row.status === 'published'), 'un cont obișnuit vede ciorne sau arhiva');
    const userWrite = await dbWrite(user.page, 'POST', 'content_items', fake);
    expect(userWrite.status === 401 || userWrite.status === 403, `un cont obișnuit a putut adăuga conținut (status ${userWrite.status})`);
    const userEdit = await dbWrite(user.page, 'PATCH', 'content_items?id=neq.x', { status: 'archived' });
    expect(Array.isArray(userEdit.body) && userEdit.body.length === 0, 'un cont obișnuit a putut modifica conținut');
    const userDelete = await dbWrite(user.page, 'DELETE', 'content_items?id=neq.x');
    expect(Array.isArray(userDelete.body) && userDelete.body.length === 0, 'un cont obișnuit a putut șterge conținut');
    const upload = await user.page.evaluate(async ({ url, key }) => {
      const sessionKey = Object.keys(localStorage).find((k) => k.startsWith('sb-') && k.endsWith('-auth-token'));
      const token = JSON.parse(localStorage.getItem(sessionKey)).access_token;
      const response = await fetch(`${url}/storage/v1/object/continut/imagini/intrus.png`, {
        method: 'POST', headers: { apikey: key, Authorization: `Bearer ${token}`, 'Content-Type': 'image/png' }, body: new Blob(['x'], { type: 'image/png' }),
      });
      return response.status;
    }, supabaseConfig);
    expect(upload >= 400, `un cont obișnuit a putut încărca o imagine (status ${upload})`);
    const role = await dbWrite(user.page, 'POST', 'rpc/is_admin', {});
    expect(role.body === false, 'un cont obișnuit e văzut ca admin');
    await user.close();
  }],

];

/** Adaugă în capitolul deschis un bloc de tipul dat (din meniul „+ Adaugă bloc”). */
async function addBlock(page, type) {
  await clickText(page, /\+ Adaugă bloc/);
  await page.click(`[data-block-choice=${type}]`);
  await page.waitForSelector(`[data-testid=bloc-editor][data-block-type=${type}] [aria-expanded=true]`);
}

/** Alege un emoji din grila de propuneri a câmpului (ex. „icon”, „badge-icon”). */
async function pickEmoji(page, field, emoji) {
  await page.evaluate((id) => document.getElementById(id).parentElement.querySelector('button').click(), `camp-${field}`);
  await page.click(`[data-testid=emoji-uri] [aria-label="Alege ${emoji}"]`);
  expect(await page.$eval(`#camp-${field}`, (el) => el.value) === emoji, `emoji-ul ${emoji} nu s-a ales`);
}

/** Rulează un pas al unui test lung; la eroare, mesajul spune în ce pas a picat. */
async function step(label, run) {
  try {
    return await run();
  } catch (error) {
    throw new Error(`[pasul „${label}”] ${error.message}`);
  }
}

/** Adaugă un contact din formularul de jos al secțiunii Contacte. */
async function addContact(page, name, phone) {
  const forms = await page.$$('main form');
  const form = forms[forms.length - 1];
  const [nameInput, phoneInput] = await form.$$('input:not([type=radio])');
  await nameInput.click({ count: 3 });
  await nameInput.type(name);
  await phoneInput.click({ count: 3 });
  await phoneInput.type(phone);
  await (await form.$('button[type=submit]')).click();
  await wait(150);
}

async function toggleKitItem(page, name) {
  await page.evaluate((n) => [...document.querySelectorAll('main button[aria-pressed]')].find((b) => b.textContent.includes(n)).click(), name);
}

/** Pune în browser un plan de test (plan gol + modificări) și deschide /plan. */
async function seedGuestPlan(s, extra, change = () => {}, arg = null) {
  await s.go('/plan');
  await clickText(s.page, /Începe planul/);
  await s.page.waitForFunction(() => localStorage.getItem('eustiu.guestPlan'));
  await s.page.evaluate((patch, changeSource, changeArg) => {
    const plan = { ...JSON.parse(localStorage.getItem('eustiu.guestPlan')), ...patch };
    // eslint-disable-next-line no-new-func
    new Function('plan', 'd', changeSource)(plan, changeArg);
    localStorage.setItem('eustiu.guestPlan', JSON.stringify(plan));
  }, extra, `(${change.toString()})(plan, d)`, arg);
  await s.go('/plan');
}

const TEST_LESSON = '/categorii/incendii-si-casa/bucataria-si-stingatorul';

/** Caută un buton activ după text, fără să aștepte. */
async function findButton(page, pattern) {
  return page.evaluate((source) => [...document.querySelectorAll('main button')]
    .some((el) => new RegExp(source).test(el.textContent ?? '') && !el.disabled), pattern.source);
}

/** Termină cât mai repede toate blocurile interactive ale lecției de test. */
async function finishTestLesson(page) {
  const area = await page.waitForSelector('[data-testid=hazard-area]');
  await area.scrollIntoView();
  const box = await area.boundingBox();
  // prima atingere doar închide îndemnul de pe imagine; următoarele trei sunt ratări → „Arată-mi pericolele”
  for (const [x, y] of [[8, 92], [8, 92], [10, 10], [95, 95]]) await page.mouse.click(box.x + (box.width * x) / 100, box.y + (box.height * y) / 100);
  await clickText(page, /Arată-mi pericolele/);
  for (let i = 0; i < 4; i += 1) {
    await clickText(page, /Adevărat →/);
    await clickText(page, /Următorul cartonaș|Vezi rezultatul/);
  }
  await page.waitForSelector('[data-block-type=trueFalse][data-done=true]');
  await nextChapter(page);
  await clickText(page, /Verifică ordinea/);
  await clickText(page, /Verifică ordinea/);
  await clickText(page, /Arată ordinea corectă/);
  await answerChapterQuiz(page);
}

async function answerChapterQuiz(page) {
  await page.waitForSelector('fieldset');
  const count = (await page.$$('fieldset')).length;
  // elementele se caută din nou la fiecare pas: React poate reafișa quiz-ul între două clicuri
  for (let i = 0; i < count; i += 1) {
    await page.waitForFunction((index) => document.querySelectorAll('fieldset')[index]?.querySelector('input[type=radio]'), {}, i);
    await page.evaluate((index) => document.querySelectorAll('fieldset')[index].querySelector('input[type=radio]').click(), i);
  }
  await clickText(page, /Verifică răspunsurile/);
  await page.waitForFunction(() => document.body.innerText.includes('Scor:'));
}

async function countRound(page) {
  let count = 0;
  while (await phase(page)) {
    await answer(page, true);
    count += 1;
    await next(page);
    if (await page.$('[data-testid=round-summary]')) break;
  }
  return count;
}

// ——— Rulare ———
async function main() {
  mkdirSync(OUTPUT, { recursive: true });
  // E2E_URL=https://alexdanielc.github.io/eu-stiu → testează site-ul publicat în loc de build-ul local
  const liveUrl = process.env.E2E_URL?.replace(/\/$/, '');
  const server = liveUrl ? null : await preview({ root, logLevel: 'silent', preview: { port: 4317, strictPort: true } });
  const url = liveUrl ?? 'http://localhost:4317/eu-stiu';
  console.log(`Testez: ${url}`);
  const browser = await launchChrome();
  const started = Date.now();
  let passed = 0;
  let skipped = 0;
  const failures = [];

  const selected = TESTS.filter(([title]) => !filter || title.toLowerCase().includes(filter));
  for (const [name, viewport] of Object.entries(VIEWPORTS)) {
    console.log(`\n${name === 'desktop' ? '🖥️ ' : '📱'} ${name} (${viewport.width}×${viewport.height})`);
    for (const [title, run] of selected) {
      const t0 = Date.now();
      try {
        const note = await run({ browser, url, viewport, name });
        if (typeof note === 'string') {
          skipped += 1;
          console.log(`  –  ${title} (sărit: ${note})`);
        } else {
          passed += 1;
          console.log(`  ✓  ${title} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
        }
      } catch (error) {
        failures.push({ name, title, message: error.message });
        console.log(`  ✗  ${title}\n       → ${error.message}`);
        if (process.env.DEBUG) console.log(error.stack);
      }
    }
  }

  await browser.close();
  if (server) await new Promise((resolve) => server.httpServer.close(resolve));
  const seconds = ((Date.now() - started) / 1000).toFixed(0);
  console.log(`\n${failures.length === 0 ? '✅' : '❌'} ${passed} trecute, ${failures.length} picate, ${skipped} sărite — ${seconds} s`);
  process.exit(failures.length === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
