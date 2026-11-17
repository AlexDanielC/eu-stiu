# Eu știu — specificație proiect

> Fișier de context pentru agentul AI (Claude Code / Copilot). Se pune în rădăcina folderului proiectului.
> Proiect final — disciplina „Programare asistată de Inteligența Artificială" (UVT), autor: Alex Daniel Chișea.

## SYSTEM
Platformă web gratuită, în limba română, care **pregătește** oamenii pentru situații de urgență și situații dificile: incendii, cutremur,
accidente auto, siguranță digitală și financiară, conflict în public, situații sociale dificile.
„Eu știu” NU este o bibliotecă de ghiduri: oamenii exersează luând decizii în scenarii ipotetice, inspirate din
viața reală („Ce ai face dacă…?”), în loc să citească varianta ideală. Exercițiul este teoretic, nu o simulare fizică.
**Ghidurile îți spun ce să faci; „Eu știu” te pregătește să reacționezi.**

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

### Mod de lucru stabilit cu autorul
- Înainte de orice modificare: întrebări de clarificare, apoi implementare. Consultanța contează mai mult decât viteza.
- Commit doar după ce tot ce e planificat pentru săptămâna curentă e gata și confirmat de autor; pe branch-ul `Daniel-Chișea`, doar în folderul `Eu stiu`.
- Lecțiile și scenariile le scrie autorul, din interfață (editorul admin, săpt. 6). Agentul nu adaugă conținut din proprie inițiativă.
- Publicare online pe GitHub Pages: mai târziu (ca la „Calculăm cu Danny”). Routerul folosește deja `basename={import.meta.env.BASE_URL}`.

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

### Următorul pas — Săptămâna 2: Auth + repositories
De făcut (întrebări de clarificare înainte de start):
- Register / login / logout, roluri `user` și `admin`, sesiune în localStorage; parole SHA-256 + salt (Web Crypto) în `utils/`.
- `UserRepository`; `AuthContext` + `useAuth`; formulare cu validare (în română).
- Mutare seed în localStorage la prima rulare (decizia 3): `LessonRepository` citește/scrie din localStorage, cu versiune de seed.
- Header: linkuri Autentificare / Cont / Ieșire; rute protejate (pregătire pentru admin).
- Întrebări deschise pentru autor: cum se creează primul admin? ce câmpuri la înregistrare? e nevoie de cont pentru a citi lecțiile / a încerca scenarii?

### Schimbare de poziționare (18.11.2026, după săpt. 1)
Platforma devine una de pregătire prin scenarii ipotetice, cu Simulatorul de scenarii ca funcție principală (vezi SYSTEM, SCOPE, DECIZII 8–12).
Aplicat deja pe site: textele din Home (hero „Ghidurile îți spun ce să faci. «Eu știu» te pregătește să reacționezi”, buton „Începe să exersezi”, secțiunea
„Cum funcționează”), cele 6 categorii în ordinea importanței (2 noi, fără conținut încă: Conflict în public, Situații
sociale dificile), grilă pe 3 coloane; `Readme.md` actualizat.
**Roadmap-ul de mai sus a fost gândit pentru începutul semestrului și nu mai poate fi respectat.** Autorul mai are
~7 săptămâni: la începutul sesiunii următoare îl replanificăm împreună (prioritate: auth → simulator → teorie interactivă →
plan de urgență → dashboard → admin).

