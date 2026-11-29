# Eu Știu! — specificație proiect

> Fișier de context pentru agentul AI (Claude Code / Copilot). Se pune în rădăcina folderului proiectului.
> Proiect final — disciplina „Programare asistată de Inteligența Artificială" (UVT), autor: Alex Daniel Chișea.
>
> **Pentru agent, la reluarea lucrului:** citește întâi secțiunea **STARE PROIECT** (la final) — „Unde am rămas”,
> „Mod de lucru”, jurnalul săptămânilor și „Următorul pas”. Restul fișierului e specificația de referință.

## SYSTEM
Platformă web gratuită, în limba română, care **pregătește** oamenii pentru situații de urgență și situații dificile: incendii, cutremur,
accidente auto, siguranță digitală și financiară, conflict în public, situații sociale dificile.
„Eu Știu!” NU este o bibliotecă de ghiduri: oamenii exersează luând decizii în scenarii ipotetice, inspirate din
viața reală („Ce ai face dacă…?”), în loc să citească varianta ideală. Exercițiul este teoretic, nu o simulare fizică.
**Ghidurile îți spun ce să faci; „Eu Știu!” te pregătește să reacționezi.**

**Funcția principală — Simulatorul de scenarii:** o situație ipotetică inspirată din viața reală, 3–4 variante de răspuns,
cronometru, feedback cu consecința fiecărei alegeri și scor. Expirarea timpului contează ca răspuns greșit
(ezitarea are și ea o consecință).

**Funcții secundare:**
- Lecții scurte (capitole, „Reține”, quiz) — teoria care pregătește scenariile, vizuală și interactivă
  unde se poate (imagini adnotate, „găsește pericolele”, ordonează pașii, adevărat/fals).
- **Plan de urgență** personal (contacte, puncte de întâlnire, trusă de urgență), cu **memento** pentru
  produsele din trusă care expiră.
- **Dashboard** cu **„scor de pregătire”**, **insigne** și progres.

Poziționare: complementar platformei oficiale Fii Pregătit (DSU), nu concurent. Fii Pregătit are deja
34 de ghiduri text, dar fără interactivitate — noi adăugăm exercițiul interactiv. Ghidurile Fii Pregătit se
citează ca surse, iar pentru dezastre majore trimitem către fiipregatit.ro.

## SCOPE v1
Toate temele v1 au scenarii; diferențierea față de Fii Pregătit vine din format (exercițiu interactiv pe scenarii), nu din temă.
Organizare internă (NU se afișează pe site):
- Teme de bază: Incendii și casă, Cutremur, Accidente auto (nemedical), Siguranță digitală și financiară.
- Teme pe care Fii Pregătit nu le acoperă: Conflict în public, Situații sociale dificile.
Pe site, categoriile apar într-o singură listă, în ordinea importanței (risc și frecvență):
1. Incendii și casă, 2. Cutremur, 3. Accidente auto, 4. Siguranță digitală și financiară,
5. Conflict în public, 6. Situații sociale dificile. Ordinea = câmpul `order` din `Category`.
Excluse în v1: orice tratament medical / prim ajutor (CPR, hemoragii etc.). Se tratează doar ca
„sună la 112" + trimitere la cursuri acreditate.
Ulterior: Autoapărare (doar prevenție), Orientare și supraviețuire.

## CERINȚE CURS → CUM LE ACOPERIM
| Cerință | Implementare |
|---|---|
| User authentication | Register / login / logout, roluri `user` și `admin`, sesiune în localStorage |
| Database operations | localStorage prin strat de repository (înlocuibil ulterior cu API) |
| CRUD | (1) Plan de urgență al utilizatorului: contacte, puncte de întâlnire, obiecte trusă (cu dată de expirare); (2) Admin: scenarii, lecții și categorii; (3) Notițe/marcaje pe lecții |
| Responsive design | Mobile-first, Tailwind |
| Form handling | Login/register, formulare plan de urgență, editor scenarii și lecții (admin) — cu validare |
| State management | React Context (auth, progres) + hooks; stare simulator (cronometru, alegere, feedback) |
| Search / filter | Căutare text în scenarii și lecții, filtre după categorie, dificultate, status (nou/în curs/terminat) |
| Data visualization | Dashboard: scor de pregătire, insigne, scoruri la scenarii în timp, progres pe categorii, completitudinea trusei (Recharts) |

## TECH STACK
- React 18 + Vite + TypeScript (strict)
- Tailwind CSS
- React Router
- Recharts
- Persistență: localStorage, acces DOAR prin `src/repositories/*`
- Parole: hash SHA-256 + salt cu Web Crypto API (limitare cunoscută: aplicație client-side, educațională)
- Fără backend în v1

## STRUCTURĂ FOLDERE
```
src/
├── components/    # UI reutilizabil (Button, Card, ScenarioCard, Timer, QuizCard, SourceList, Disclaimer...)
├── pages/         # Home, Category, Scenario, Lesson, Dashboard, Plan, Search, Login, Register, Admin/*
├── context/       # AuthContext, ProgressContext
├── hooks/         # useAuth, useProgress, useTimer, useSearch...
├── repositories/  # UserRepository, ScenarioRepository, AttemptRepository, LessonRepository, ProgressRepository, PlanRepository
├── services/      # logică: authService, scenarioService, readinessService, badgeService, quizService, searchService
├── data/          # seed JSON: categories.json, scenarios/*.json, lessons/*.json
├── types/         # tipuri TypeScript
└── utils/         # helperi (validare, hash, formatare)
```

## MODELE DE DATE
```ts
User      { id, name, email, passwordHash, salt, role: 'user'|'admin', createdAt }
Category  { id, slug, title, description, icon, order }
Lesson    { id, categoryId, slug, title, summary, difficulty: 'usor'|'mediu'|'avansat',
            durationMin, tags: string[],
            chapters: { title, body /* Markdown */, image?, imageAlt?,
                        keyPoints: string[],
                        quiz: { question, options: string[], correctIndex, explanation }[] }[],
            sources: { title, url, publisher }[],
            updatedAt }
Scenario  { id, categoryId, title, situation, timeLimitSec,
            options: { text, isCorrect, consequence }[],          // 3–4 variante
            sources: { title, url, publisher }[] }
ScenarioAttempt { id, userId, scenarioId,
            chosenIndex: number | null,                           // null = timpul a expirat
            isCorrect, timeTakenSec, score, attemptedAt }
UserBadge { userId, badgeId, earnedAt }                           // definițiile insignelor = constante în cod
Progress  { userId, lessonId, completed, bestScore, attempts, lastAttemptAt }
Plan      { userId,
            contacts: { id, name, relation, phone }[],
            meetingPoints: { id, label, address }[],
            kitItems: { id, name, quantity, checked, expiresAt? }[],   // expiresAt → memento expirare
            notes }
Note      { id, userId, lessonId, text, createdAt }
```
„Scor de pregătire” = valoare calculată (nu stocată) în `readinessService`, din încercările la scenarii,
lecțiile terminate și completitudinea Planului de urgență. Formula se stabilește cu autorul în săpt. 5.

## CONVENȚII
- Numele platformei se scrie mereu „Eu Știu!” (Ș mare, cu semnul exclamării), în interfață și în documentație.
- Cod și nume în engleză; tot textul din interfață în română (cu diacritice).
- Componente: PascalCase; hooks: `useX`; repositories: `[Entity]Repository.ts`.
- Funcții scurte, fără `any`, fără `innerHTML` / `dangerouslySetInnerHTML` cu date de la utilizator.
- Componentele nu ating localStorage direct — doar prin repositories.
- Orice scenariu și orice lecție TREBUIE să aibă cel puțin o sursă oficială și disclaimerul vizibil.
- Accesibilitate: contrast bun, `alt` la imagini, navigare din tastatură.

## DISCLAIMER (pe fiecare scenariu și lecție)
„Informațiile au scop educativ și nu înlocuiesc instruirea oficială. În caz de urgență sunați la 112."

## DECIZII (log)
1. Stocare: localStorage prin repositories.
2. Fără conținut medical în v1.
3. Conținutul lecțiilor = JSON seed, încărcat în localStorage la prima rulare; adminul îl editează din UI.
4. Commit-uri săptămânale în branch-ul și folderul cu numele autorului.
5. „Reține” și quiz-ul sunt per capitol (nu per lecție).
6. Textul capitolelor este Markdown, randat cu `react-markdown` cu HTML brut dezactivat (`skipHtml`).
7. Lecțiile se adaugă/editează din interfață (admin, săpt. 6); până atunci, conținutul vine din seed JSON prin `LessonRepository`.
8. Accent pe învățare activă prin scenarii.
9. Lecțiile rămân, dar secundare: teorie scurtă care pregătește scenariile.
10. Cronometru expirat = răspuns greșit, cu afișarea consecinței lipsei de reacție și a variantei corecte.
11. Scope v1: 6 teme, toate cu scenarii; diferențierea vine din format, nu din temă. Pe site: o singură listă, ordonată după importanță (fără grupare pe tipuri).
12. Teoria e vizuală și interactivă unde se poate (imagini, ordonare pași, identifică pericolele). Structura exactă a blocurilor interactive se stabilește cu autorul când ajungem la lecții.
13. Formulare în interfață: „te pregătește”, „exersezi”, „scenarii inspirate din viața reală” — NU „te antrenează” / „trăiești situații reale” (exercițiul e ipotetic, nu fizic).
14. Contul NU e obligatoriu: lecțiile și scenariile sunt accesibile oricui; contul e necesar doar pentru salvare (progres, scor de pregătire, insigne, Plan de urgență).
15. Admin = cont înregistrat cu un email din lista de admini. În cod se păstrează doar hash-ul SHA-256 al email-ului (`ADMIN_EMAIL_HASHES` în `services/authService.ts`), nu adresa — repo-ul e public.
16. Înregistrare: nume, email, parolă (min. 6 caractere) + confirmare + bifă de acord cu disclaimerul. Fără date de localizare la înregistrare.
17. Locațiile pentru Planul de urgență se aleg pe pagina Planului, din liste (județ → localitate), opțional — nu se cer la înregistrare.

## ROADMAP
| Săpt. | Livrabil |
|---|---|
| 1 | Setup Vite + TS + Tailwind, routing, layout, design de bază, pagină Home + Categorie + Lecție cu date mock |
| 2 | Auth (register/login/roluri) + repositories |
| 3 | **Simulator de scenarii** (cronometru, feedback cu consecințe, scor, ScenarioAttempt) + lecție + progres — categoria Incendii și casă |
| 4 | Plan de urgență (CRUD complet) + memento pentru produsele din trusă care expiră |
| 5 | Dashboard: scor de pregătire, insigne, grafice + căutare și filtre |
| 6 | Admin: CRUD scenarii/lecții/categorii + categoria Accidente auto |
| 7 | Conflict în public + Situații sociale dificile |
| 8 | Cutremur + Siguranță digitală și financiară |
| 9 | Teste, review de securitate, accesibilitate, README final |
| 10+ | Categorii noi (Autoapărare — doar prevenție, Orientare și supraviețuire), publicare online |

## STARE PROIECT (jurnal săptămânal)
> Secțiune actualizată la finalul fiecărei săptămâni. Agentul o citește întâi, ca să știe ce s-a făcut și ce urmează.

### Unde am rămas (actualizat 29.11.2026)
- Săptămânile 1 și 2 sunt ✅ finalizate, confirmate de autor, cu commit (ultimul: `e157544`), push și publicate online.
- Online: https://alexdanielc.github.io/eu-stiu/ · cod: branch `Daniel-Chișea` (repo curs) + repo public `AlexDanielC/eu-stiu`.
- 29.11.2026: verificare completă a platformei + corecturi (vezi „Corecturi după verificarea platformei”).
- Următorul pas: **Săptămâna 3 — Simulatorul de scenarii, categoria Incendii și casă** (vezi „Următorul pas” la final).
  Se începe cu întrebările de clarificare listate acolo, NU direct cu codul.
- De replanificat împreună cu autorul: roadmap-ul (tabelul ROADMAP e cel inițial; autorul mai are ~7 săptămâni).

### Mod de lucru stabilit cu autorul
- Comunicare în română, cu diacritice. Autorul e student, nu programator de meserie: explicații clare, fără jargon inutil.
- Înainte de orice modificare: întrebări de clarificare (cu variante + o recomandare), apoi implementare.
  Consultanța contează mai mult decât viteza. Când autorul spune explicit „surprinde-mă / cum vrei tu”, agentul decide singur.
- La modificări de specificație/documente: **arată modificările înainte de salvare** și așteaptă confirmarea.
- Commit doar după ce tot ce e planificat pentru săptămâna curentă e gata și confirmat de autor; pe branch-ul
  `Daniel-Chișea`, doar în folderul `Eu stiu`. Înainte de commit: verificat că email-ul autorului nu apare în fișiere (repo public).
- După commit, autorul vrea și push + publicare online (ca să testeze de pe telefon).
- Lecțiile și scenariile le scrie autorul, din interfață (editorul admin). Agentul nu adaugă conținut din proprie inițiativă;
  excepție: lecția de test din săpt. 1, cerută explicit.
- Verificare înainte de predare: `npm run build` + test vizual în Chrome (desktop și lățime de telefon) + consola fără erori.
- Publicare: vezi „Săptămâna 2” (comanda `subtree push`); GitHub Actions construiește și publică automat în ~1 minut.

### Detalii mici stabilite (de respectat)
- Numele: mereu „Eu Știu!” (Ș mare, semnul exclamării). Folderul rămâne `Eu stiu`, linkul public `/eu-stiu/`.
- Formulări: „te pregătește”, „exersezi”, „scenarii inspirate din viața reală” — niciodată „te antrenează” sau
  „trăiești situații reale” (decizia 13). Butonul principal: „Începe să exersezi”.
- Hero Home: „Știi ce să faci când contează?” + „Ghidurile îți spun ce să faci. «Eu Știu!» te pregătește să reacționezi: …”.
- Categoriile pe site: o singură listă, fără grupare, ordinea: Incendii și casă, Cutremur, Accidente auto,
  Siguranță digitală și financiară, Conflict în public, Situații sociale dificile (ultimele două fără conținut încă).
- Design: albastru-închis (`navy-*`) bază, portocaliu (`accent-*`) accent, fundal deschis, colțuri rotunjite; emoji ca iconițe.
- Pagina 404 = mini-scenariu glumeț; insigna-glumă se numește „Evacuare reușită” (aleasă de autor).
- Lecția de test „Ce faci dacă ia foc uleiul în tigaie”: conținut scris de agent, încă neverificat de autor;
  sursele indică doar paginile principale fiipregatit.ro / igsu.ro (de înlocuit cu pagini exacte).
- Teoria interactivă (idei agreate): imagini adnotate, „găsește pericolele din imagine”, ordonează pașii, adevărat/fals.
- Testele automate (Puppeteer, 18 verificări auth + 404) au rulat dintr-un folder temporar și NU sunt salvate în proiect;
  de refăcut în proiect la etapa de teste.

### De rezolvat la etapa de securitate (săpt. 9)
- **`react-router-dom` 6.30 — vulnerabilitate moderată** (`npm audit`, GHSA-wrjc-x8rr-h8h6: open redirect prin backslash în
  `<Link>` / `useNavigate`). Risc practic mic la noi: redirecționarea după autentificare vine din `location.state`
  (stare internă), nu din URL. Repararea cere trecerea la React Router 7 (schimbare majoră) — se face și se testează
  la review-ul de securitate. (A doua alertă, `postcss-selector-parser`, e doar în uneltele de build.)

### Săptămâna 1 — ✅ finalizată (18.11.2026)
Realizat:
- Setup: React 18 + Vite 6 + TypeScript strict + Tailwind 4 (`@tailwindcss/vite`, `@tailwindcss/typography`) + React Router 6 + `react-markdown`.
- Temă în `src/index.css` (`@theme`): culori `navy-*` (bază), `accent-*` (portocaliu), `surface` (fundal deschis). Butoanele cu text alb folosesc `accent-700` pentru contrast.
- Rute (`src/App.tsx`): `/`, `/categorii`, `/categorii/:categorySlug`, `/categorii/:categorySlug/:lessonSlug`, `*` (404).
- Componente (`src/components`): Layout, Header (meniu + hamburger), Footer (disclaimer + fiipregatit.ro), Logo, Breadcrumbs, CategoryGrid/CategoryCard, LessonCard, DifficultyBadge, ChapterStepper, ChapterView, MarkdownContent, KeyPoints („Reține”), ChapterQuiz, SourceList, Disclaimer (`DISCLAIMER_TEXT`).
- Pagini (`src/pages`): HomePage, CategoriesPage, CategoryPage, LessonPage, NotFoundPage.
- Date: `src/data/categories.json` (4 categorii v1) + `src/data/lessons/*.json` (încărcate automat cu `import.meta.glob`). O lecție de test: „Ce faci dacă ia foc uleiul în tigaie” (2 capitole) — conținut scris de agent, de verificat de autor; sursele indică deocamdată paginile principale fiipregatit.ro și igsu.ro.
- `src/repositories/LessonRepository.ts`: singurul acces la categorii/lecții. Deocamdată citește din seed JSON, în memorie.
- Quiz-ul per capitol ține starea doar local (fără salvare); scorul nu se păstrează încă.
- `Readme.md`: instrucțiuni de pornire.

### Săptămâna 2 — ✅ finalizată (18.11.2026): Auth + repositories
Realizat:
- Numele platformei unificat: „Eu Știu!” (logo, titlu, footer, Home, Readme, spec, descrierea repo-ului).
- Publicare online: https://alexdanielc.github.io/eu-stiu/ (repo public AlexDanielC/eu-stiu, GitHub Actions + Pages;
  actualizare: `git -c core.quotePath=false subtree push --prefix "Chișea Alex Daniel/Eu stiu" eustiu main`, din rădăcina repo-ului).
- `utils/storage.ts` (singurul acces la localStorage, chei cu prefix `eustiu.`, protejat cu try/catch), `utils/crypto.ts`
  (SHA-256 + salt, Web Crypto), `utils/validation.ts` (mesaje în română).
- Repositories: `UserRepository`, `SessionRepository`, `LessonRepository` (seed copiat în localStorage, `SEED_VERSION = 2`).
- `services/authService.ts` (register / login / logout / utilizator curent, rol admin după hash-ul email-ului),
  `context/AuthContext.tsx`, `hooks/useAuth.ts`, `hooks/useLogout.ts`.
- Pagini: `/autentificare`, `/inregistrare`, `/cont` (protejată; placeholder pentru scor, insigne, plan), `/admin` (doar admin; placeholder).
- Header: Autentificare + „Creează cont” fără cont; „Contul meu”, „Admin” (doar admin) și „Ieși” cu cont. Funcționează și în meniul mobil.
- Pagina 404 refăcută ca mini-scenariu („Ups! Pagina asta a fost evacuată.”): ilustrație SVG — „404” cu un colac de salvare
  în loc de zero, pe valuri (animație oprită la `prefers-reduced-motion`); cronometru de 404 s; 4 variante cu consecințe
  amuzante (112, panică, adăpost sub birou, punctul de întâlnire = pagina principală ✔); insigna-glumă „Evacuare reușită”
  (nesalvată); linkuri directe spre Acasă / Categorii.
- Testat end-to-end în Chrome (18 verificări: validări, înregistrare, parolă nesalvată în clar, sesiune după refresh,
  ieșire, email duplicat, parolă greșită, protecția /cont și /admin, rol admin). Scriptul a rulat local, nu e încă în proiect (teste: săpt. 9).

Întrebări deschise (de decis până la editorul admin):
- **Datele stau doar în browserul curent** (fără backend). Lecțiile/scenariile adăugate de admin NU vor apărea pe alte
  dispozitive sau la alți vizitatori. Variante: (a) editorul exportă JSON pe care îl adăugăm în `src/data` și publicăm;
  (b) backend gratuit (Supabase / Firebase). Tot de aici: reîncărcarea seed-ului (`SEED_VERSION`) suprascrie editările locale.
- Roadmap-ul trebuie replanificat pe ~7 săptămâni rămase.

### Corecturi după verificarea platformei (29.11.2026, înainte de săpt. 3)
- Linkurile directe (ex. `/eu-stiu/categorii/cutremur`) primeau statusul 404 de la GitHub Pages (pagina apărea totuși).
  Acum `scripts/static-routes.mjs` rulează în `npm run build` și creează câte o copie a paginii pentru fiecare rută
  cunoscută (categorii, lecții, autentificare, înregistrare, cont, admin) + `404.html` pentru rest. Rutele noi adăugate
  doar din admin (localStorage) folosesc în continuare `404.html` — funcționează, dar cu status 404.
- Home, „Cum funcționează”: „Scenarii reale” → „Scenarii din viața reală” (decizia 13).
- Pagina Categorii: titlurile cardurilor sunt `h2` (sub `h1`), nu `h3` — ordine corectă a titlurilor (accesibilitate).
- Breadcrumb-ul lecției include acum „Categorii”, la fel ca pagina de categorie.
- `npm run preview` servește acum corect build-ul (adresa de bază `/eu-stiu/`).

### Următorul pas — Săptămâna 3: Simulatorul de scenarii — Incendii și casă
- Tipuri `Scenario` / `ScenarioAttempt`, `ScenarioRepository`, `AttemptRepository`, `scenarioService`, `useTimer`.
- Pagina de scenariu: situație, 3–4 variante, cronometru (expirare = greșit), consecința fiecărei alegeri, scor.
- Salvarea încercărilor doar pentru utilizatorii autentificați; fără cont — se poate exersa, dar fără salvare.
- Întrebări pentru autor înainte de start: cum se calculează scorul (timp? corect/greșit?), câte scenarii per sesiune,
  cum apar scenariile în pagina de categorie față de lecții, conținutul scenariilor de test.

### Schimbare de poziționare (18.11.2026, după săpt. 1)
Platforma devine una de pregătire prin scenarii ipotetice, cu Simulatorul de scenarii ca funcție principală (vezi SYSTEM, SCOPE, DECIZII 8–12).
Aplicat deja pe site: textele din Home (hero „Ghidurile îți spun ce să faci. «Eu Știu!» te pregătește să reacționezi”, buton „Începe să exersezi”, secțiunea
„Cum funcționează”), cele 6 categorii în ordinea importanței (2 noi, fără conținut încă: Conflict în public, Situații
sociale dificile), grilă pe 3 coloane; `Readme.md` actualizat.
**Roadmap-ul de mai sus a fost gândit pentru începutul semestrului și nu mai poate fi respectat.** Autorul mai are
~7 săptămâni: la începutul sesiunii următoare îl replanificăm împreună (prioritate: auth → simulator → teorie interactivă →
plan de urgență → dashboard → admin).
