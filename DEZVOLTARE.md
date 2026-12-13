# Ghid tehnic — „Eu Știu!”

Tot ce trebuie știut ca să lucrezi la platformă: cu ce e construită, ce servicii externe folosește și cum sunt setate,
comenzile, testele, publicarea și ce mai e de configurat. Se actualizează la fiecare schimbare de configurare.

- **Ce s-a schimbat și când:** `CHANGELOG.md`
- **Specificația, deciziile și jurnalul pe etape:** `eustiu.md`
- **Aspectul vizual (logo, culori, fonturi):** `BRANDING.md`
- **Prezentarea proiectului și pornirea rapidă:** `Readme.md`

*Ultima actualizare: 04.12.2026 (etapa 5b).*

---

## 1. Pe scurt

| | |
|---|---|
| Site publicat | https://alexdanielc.github.io/eu-stiu/ |
| Cod — repo curs | `orosandrei/uvt-paia-2026`, branch `Daniel-Chișea`, folderul `Chișea Alex Daniel/Eu stiu` |
| Cod — repo public | `AlexDanielC/eu-stiu` (din el se publică site-ul) |
| Bază de date + conturi | Supabase, proiectul `eu-stiu`, server în Uniunea Europeană |
| Autentificare Google | Google Cloud, proiectul `Eu Stiu` |
| Găzduire | GitHub Pages, publicare automată prin GitHub Actions |

## 2. Cu ce e construită

- **Interfață:** React 18 + TypeScript (strict) + Vite, Tailwind CSS 4, React Router 7 (pachetul `react-router`).
- **Conținut:** lecțiile și scenariile sunt fișiere JSON în `src/data/` (până la editorul admin, etapa 7).
- **Date ale utilizatorilor + conturi:** Supabase (`@supabase/supabase-js`) — vezi secțiunea 4.
- **Blocuri interactive:** `@dnd-kit` (tragere), `react-markdown` (text). Fonturi incluse: Inter, Plus Jakarta Sans.
- **Hărți (Planul meu):** Leaflet + `react-leaflet`, cu imagini de la OpenStreetMap (gratuit, cu atribuire pe hartă);
  căutarea opțională a adresei: OpenStreetMap Nominatim (doar la apăsarea butonului, cel mult o cerere pe secundă).
- **Localități:** `public/localitati/` (un fișier JSON pe județ), generate cu
  `node scripts/build-localities.mjs calea/spre/localitati.csv` din `catalin87/baza-de-date-localitati-romania` (Unlicense).
- **Grafice (Progresul meu, etapa 6):** Recharts.
- **Teste:** Puppeteer (`puppeteer-core`) + `axe-core` (accesibilitate), în Chrome-ul instalat.

Reguli de cod importante (detalii în `eustiu.md` → CONVENȚII):
- Componentele nu ating direct stocarea: doar prin `src/repositories/`.
- Fără `any`, fără `innerHTML` cu date de la utilizator. Texte în română, cod în engleză.

## 3. Comenzi

> Pe calculatorul autorului, comenzile se scriu cu **`npm.cmd`** / **`npx.cmd`** (PowerShell blochează `npm` simplu).
> Toate se rulează din folderul `Eu stiu`.

| Comandă | Ce face |
|---|---|
| `npm.cmd install` | Instalează dependențele (prima dată sau după ce se schimbă `package.json`) |
| `npm.cmd run dev` | Pornește site-ul local la **http://localhost:5173/** (fără `/eu-stiu/`) |
| `npm.cmd run build` | Construiește site-ul în `dist/` (+ copiile paginilor pentru linkuri directe) |
| `npm.cmd run preview` | Servește build-ul la http://localhost:4173/eu-stiu/ |
| `npm.cmd run test:e2e` | Build + toate testele (~3–4 minute) |
| `node tests/e2e.mjs simulator` | Doar testele al căror nume conține „simulator” (după un build) |

Testarea site-ului publicat (PowerShell): `$env:E2E_URL="https://alexdanielc.github.io/eu-stiu"; node tests/e2e.mjs`

## 4. Supabase (bază de date și conturi)

**Panou:** https://supabase.com/dashboard → proiectul `eu-stiu`.

| Setare | Valoare | Unde |
|---|---|---|
| Project URL | `https://vasyzjgdmhljmsfxcjgr.supabase.co` | `src/config.ts` |
| Cheia publishable | `sb_publishable_…` (publică prin natura ei) | `src/config.ts` |
| Regiune | Uniunea Europeană (la creare se alege „Europa”) | — |
| Confirm email | **oprit** (decizia 40: emailul servește doar la „Am uitat parola”) | Authentication → Sign In / Providers → Email |
| SMTP (Brevo) | `smtp-relay.brevo.com`, port 587, login + cheia SMTP din Brevo (doar în Supabase), expeditor „Eu Știu!” `contact.eustiu@gmail.com`, interval 60 s | Authentication → Emails → SMTP Settings |
| Șablonul „Reset password” | subiect + `supabase/email/resetare-parola.html` | Authentication → Emails → Templates |
| Anunțul „Password changed” | activat; subiect + `supabase/email/parola-schimbata.html` | Authentication → Emails → Security notifications |
| Șablonul „Magic link” | folosit doar pentru confirmarea ștergerii datelor; subiect + `supabase/email/confirmare-stergere.html` | Authentication → Emails → Templates |
| Site URL | `https://alexdanielc.github.io/eu-stiu/` | Authentication → URL Configuration |
| Redirect URLs | `https://alexdanielc.github.io/eu-stiu/**`, `http://localhost:5173/**` | Authentication → URL Configuration |
| Google | activat (Client ID + Client secret din Google Cloud) | Authentication → Sign In / Providers → Google |

**Tabele** (create cu `supabase/schema.sql`, `002-plan.sql`, `003-insigne.sql` și `004-continut.sql`, rulate câte o singură dată în SQL Editor; `005-imagini.sql` creează dosarul de imagini):

| Tabel | Ce ține |
|---|---|
| `profiles` | numele și rolul (`user` / `admin`) fiecărui cont; creat automat la înregistrare |
| `lesson_progress` | progresul la fiecare lecție (blocuri terminate, scoruri la quiz) |
| `scenario_results` | cel mai bun rezultat la fiecare scenariu |
| `rounds` | rundele terminate (istoric) |
| `plans` | Planul de urgență: un rând pe cont, tot planul într-un câmp JSON (creat cu `supabase/002-plan.sql`) |
| `achievements` | insignele câștigate: un rând pe insignă, cu data câștigării (creat cu `supabase/003-insigne.sql`, rulat pe 09.12.2026) |
| `content_items` | conținutul creat din editor (categorii, lecții, scenarii): obiectul întreg + starea (ciornă / publicat / arhivat). Toți citesc doar ce e publicat; doar adminii scriu (creat cu `supabase/004-continut.sql`, rulat pe 09.12.2026) |

Plus funcțiile `delete_own_account()` (butonul „Șterge contul”) și `is_admin()` (folosită de regulile pentru conținut).

**Imagini (Storage):** dosarul public `continut` (creat cu `supabase/005-imagini.sql`, rulat pe 09.12.2026) ține imaginile
încărcate din editor (`imagini/<dată>-<cod>.webp`). Oricine le poate vedea pe site; doar adminii încarcă, înlocuiesc,
șterg sau văd lista. Limită: 3 MB pe fișier, doar WebP / JPEG / PNG (editorul micșorează imaginile la max. 1600 px).
Ilustrațiile proiectului stau în `public/ilustratii/` și apar și ele în galeria editorului (`ImageRepository.ts`).

**Siguranță:** fiecare tabel are reguli de acces (RLS) — un cont își vede și își modifică doar rândurile lui; vizitatorii
fără cont nu au acces la nimic; rolul nu poate fi schimbat din site.

> ⚠️ Cheia **secret / service_role** (`sb_secret_…`) **nu** se pune niciodată în proiect: ocolește toate regulile.
> Parola bazei de date nu e necesară pentru site.

**Operații de administrare** (SQL Editor):
- Cont nou de admin:
  ```sql
  update public.profiles set role = 'admin'
  where id = (select id from auth.users where email = 'adresa@exemplu.ro');
  ```
- Parolă uitată: din etapa 9a, utilizatorul folosește singur „Am uitat parola” (pagina de autentificare) și
  „Schimbă parola” (Contul meu). Linkul din email duce la `/parola-noua?token_hash=…&type=recovery`; pagina îl verifică
  (`verifyOtp`), deci merge și pe alt dispozitiv. Doar dacă emailurile nu merg, autorul poate seta o parolă temporară:
  ```sql
  update auth.users set encrypted_password = extensions.crypt('parola-temporara', extensions.gen_salt('bf'))
  where email = 'adresa@exemplu.ro';
  ```
  (Cine intră cu Google nu are parolă de uitat.)
- Schimbări în structura bazei: un fișier SQL nou în `supabase/` (ex. `supabase/002-plan.sql`), rulat o dată în SQL Editor,
  notat aici și în `eustiu.md`.

**Limite ale planului gratuit:** proiectul se pune pe **pauză după 7 zile fără activitate** (se repornește din panou,
„Restore project”); emailurile incluse: doar 2 pe oră și doar către membrii echipei — de aceea emailurile pleacă prin
Brevo (decizia 40, configurat în etapa 9a).

## 5. Google Cloud (autentificare cu Google)

**Consolă:** https://console.cloud.google.com → proiectul `Eu Stiu` → Google Auth Platform.

| Setare | Valoare |
|---|---|
| Tip client | Web application („Eu Stiu - site”) |
| Authorized JavaScript origins | `https://alexdanielc.github.io`, `http://localhost:5173` |
| Authorized redirect URIs | `https://vasyzjgdmhljmsfxcjgr.supabase.co/auth/v1/callback` |
| Audience | External, aplicația **publicată** (oricine se poate autentifica) |
| Date cerute | doar numele și emailul (nu e nevoie de verificarea aplicației) |

Client secret stă **doar** în Supabase (secțiunea 4), nu în proiect.
Pe pagina Google apare „continue to vasyzjgdmhljmsfxcjgr.supabase.co”; pentru „Eu Știu!” e nevoie de domeniu propriu (secțiunea 8).

## 6. Publicare

1. Commit pe branch-ul `Daniel-Chișea` (doar în folderul `Eu stiu`), după confirmarea autorului.
   Înainte: verificat că emailul autorului nu apare în fișiere (repo-ul e public).
2. `git push origin Daniel-Chișea`
3. Din **rădăcina** repo-ului cursului:
   ```
   git -c core.quotePath=false subtree push --prefix "Chișea Alex Daniel/Eu stiu" eustiu main
   ```
   (Prima dată pe un calculator nou: `git remote add eustiu https://github.com/AlexDanielC/eu-stiu.git`.)
4. GitHub Actions (`.github/workflows/deploy.yml`) construiește și publică site-ul în ~1 minut.
5. Verificare: testele pe site-ul publicat (secțiunea 3).

## 7. Teste

- `tests/e2e.mjs` (testele) + `tests/helpers.mjs` (unelte comune). Fiecare test rulează pe desktop și pe telefon.
- Testele cu cont creează conturi reale în Supabase (`test.…@exemplu.ro`) și **le șterg singure** la final.
  Dacă un test e oprit la jumătate, poate rămâne un cont de test: se șterge din Authentication → Users.
- Datele salvate se verifică direct în bază, cu sesiunea contului de test (`db()` în `helpers.mjs`).
- Regulă: la o modificare mică se rulează doar testele acelui element; suita completă — la finalul etapei.
- Conținutul din editor se simulează în teste (`useContentBackend()` în `helpers.mjs`): „serverul” e în memorie, deci
  testele editorului nu modifică conținutul real al site-ului. Regulile reale de acces se verifică separat, pe baza reală.
- Testele care ar trimite emailuri („Am uitat parola”, linkul din email) simulează serverul de conturi (`mockAuth()` în
  `helpers.mjs`); schimbarea parolei se face de-adevăratelea, pe contul de test.
- Unealta de test e Puppeteer 26: triplul clic (selectarea textului dintr-un câmp) se scrie `click({ count: 3 })`.
- Ultimul rezultat: **95 trecute, 0 picate, 5 sărite** (14.12.2026, etapa 10a), local; pe GitHub rulează la fiecare publicare.
- Limita Supabase de autentificări (~30 la 5 minute de pe aceeași adresă) poate face să pice un test cu cont la rulări
  repetate ale suitei complete; se poate mări din Authentication → Rate Limits.

## 8. De configurat mai târziu

| Ce | Când | Detalii |
|---|---|---|
| **Serviciu de email** | etapa 9a | **Brevo ✅ configurat (14.12.2026)** (gratuit, 300 emailuri/zi; expeditorul apare ca `…@brevosend.com`, rescris de Brevo; decizia 40). Pentru „Am uitat parola”, „Parola a fost schimbată” și confirmarea ștergerii datelor; „Confirm email” rămâne **oprit**. Pași: contul Brevo → Supabase → Authentication → SMTP Settings (custom SMTP) → șablonul „Reset password” → adresa paginii „Parolă nouă” la Redirect URLs. |
| Domeniu propriu (opțional) | mai târziu | Ex. `eustiu.ro` (~10–15 €/an): adresa site-ului, emailuri care nu ajung în Spam și numele „Eu Știu!” pe pagina Google. Necesită actualizarea adreselor din secțiunile 4 și 5. |
| ~~React Router 7~~ | ✅ etapa 9a | Făcut pe 10.12.2026 (pachetul `react-router` 7). Rămân doar 2 alerte moderate în `@tailwindcss/typography` (unealtă de build, nu ajunge pe site). |
| Testele automat pe GitHub | etapa 9b | Să ruleze la fiecare publicare (GitHub Actions). |
| ~~Pagina de confidențialitate~~ | ✅ etapa 9a | `/confidentialitate` (`PrivacyPage.tsx`). La orice serviciu nou care primește date (ex. alt furnizor de email), se actualizează lista de acolo și data de sus. |

Scoase din listă: conținutul în Supabase (făcut în etapa 7) și criptarea Planului cu PIN („lacăt”, renunțat — decizia 39).
