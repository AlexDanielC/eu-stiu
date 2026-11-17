# Eu știu — specificație proiect

> Fișier de context pentru agentul AI (Claude Code / Copilot). Se pune în rădăcina folderului proiectului.
> Proiect final — disciplina „Programare asistată de Inteligența Artificială" (UVT), autor: Alex Daniel Chișea.

## SYSTEM
Platformă web gratuită, în limba română, care învață populația abilități practice pentru situații reale:
incendii, cutremur, siguranță digitală, accidente auto etc. Fiecare lecție are capitole scurte, imagini,
„Reține" (keynotes), quiz și surse oficiale. Utilizatorul își urmărește progresul și își construiește
propriul **Plan de urgență** (contacte, puncte de întâlnire, trusă de urgență).

Poziționare: complementar platformei oficiale Fii Pregătit (DSU), nu concurent. Pentru dezastre majore
trimitem către fiipregatit.ro.

## SCOPE v1
Incluse: Incendii și casă, Cutremur, Siguranță digitală și financiară, Accidente auto (nemedical).
Excluse în v1: orice tratament medical / prim ajutor (CPR, hemoragii etc.). Se tratează doar ca
„sună la 112" + trimitere la cursuri acreditate.
Ulterior: Conflict în public, Autoapărare (doar prevenție), Orientare și supraviețuire, Situații sociale dificile.

## CERINȚE CURS → CUM LE ACOPERIM
| Cerință | Implementare |
|---|---|
| User authentication | Register / login / logout, roluri `user` și `admin`, sesiune în localStorage |
| Database operations | localStorage prin strat de repository (înlocuibil ulterior cu API) |
| CRUD | (1) Plan de urgență al utilizatorului: contacte, puncte de întâlnire, obiecte trusă; (2) Admin: lecții și categorii; (3) Notițe/marcaje pe lecții |
| Responsive design | Mobile-first, Tailwind |
| Form handling | Login/register, formulare plan de urgență, editor lecții admin — cu validare |
| State management | React Context (auth, progres) + hooks |
| Search / filter | Căutare text în lecții, filtre după categorie, dificultate, status (nou/în curs/terminat) |
| Data visualization | Dashboard: progres pe categorii, scoruri quiz în timp, completitudinea trusei de urgență (Recharts) |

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
├── components/    # UI reutilizabil (Button, Card, QuizCard, SourceList, Disclaimer...)
├── pages/         # Home, Category, Lesson, Quiz, Dashboard, Plan, Search, Login, Register, Admin/*
├── context/       # AuthContext, ProgressContext
├── hooks/         # useAuth, useProgress, useSearch...
├── repositories/  # UserRepository, LessonRepository, ProgressRepository, PlanRepository
├── services/      # logică: authService, quizService, searchService
├── data/          # seed JSON: categories.json, lessons/*.json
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
Progress  { userId, lessonId, completed, bestScore, attempts, lastAttemptAt }
Plan      { userId,
            contacts: { id, name, relation, phone }[],
            meetingPoints: { id, label, address }[],
            kitItems: { id, name, quantity, checked, expiresAt? }[],
            notes }
Note      { id, userId, lessonId, text, createdAt }
```

## CONVENȚII
- Cod și nume în engleză; tot textul din interfață în română (cu diacritice).
- Componente: PascalCase; hooks: `useX`; repositories: `[Entity]Repository.ts`.
- Funcții scurte, fără `any`, fără `innerHTML` / `dangerouslySetInnerHTML` cu date de la utilizator.
- Componentele nu ating localStorage direct — doar prin repositories.
- Orice lecție TREBUIE să aibă cel puțin o sursă oficială și disclaimerul vizibil.
- Accesibilitate: contrast bun, `alt` la imagini, navigare din tastatură.

## DISCLAIMER (pe fiecare lecție)
„Informațiile au scop educativ și nu înlocuiesc instruirea oficială. În caz de urgență sunați la 112."

## DECIZII (log)
1. Stocare: localStorage prin repositories.
2. Fără conținut medical în v1.
3. Conținutul lecțiilor = JSON seed, încărcat în localStorage la prima rulare; adminul îl editează din UI.
4. Commit-uri săptămânale în branch-ul și folderul cu numele autorului.
5. „Reține” și quiz-ul sunt per capitol (nu per lecție).
6. Textul capitolelor este Markdown, randat cu `react-markdown` cu HTML brut dezactivat (`skipHtml`).
7. Lecțiile se adaugă/editează din interfață (admin, săpt. 6); până atunci, conținutul vine din seed JSON prin `LessonRepository`.

## ROADMAP
| Săpt. | Livrabil |
|---|---|
| 1 | Setup Vite + TS + Tailwind, routing, layout, design de bază, pagină Home + Categorie + Lecție cu date mock |
| 2 | Auth (register/login/roluri) + repositories |
| 3 | Lecția completă + quiz + progres — categoria Incendii și casă |
| 4 | Plan de urgență (CRUD complet) |
| 5 | Dashboard cu grafice + căutare și filtre |
| 6 | Admin: CRUD lecții/categorii + categoria Cutremur |
| 7 | Siguranță digitală |
| 8 | Accidente auto (nemedical) |
| 9 | Teste, review de securitate, accesibilitate, README final |
| 10+ | Categorii noi, publicare online |

## STARE PROIECT (jurnal săptămânal)
> Secțiune actualizată la finalul fiecărei săptămâni. Agentul o citește întâi, ca să știe ce s-a făcut și ce urmează.

### Mod de lucru stabilit cu autorul
- Înainte de orice modificare: întrebări de clarificare, apoi implementare. Consultanța contează mai mult decât viteza.
- Commit doar după ce tot ce e planificat pentru săptămâna curentă e gata și confirmat de autor; pe branch-ul `Daniel-Chișea`, doar în folderul `Eu stiu`.
- Lecțiile le scrie autorul, din interfață (editorul admin, săpt. 6). Agentul nu adaugă conținut de lecții din proprie inițiativă.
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
- Întrebări deschise pentru autor: cum se creează primul admin? ce câmpuri la înregistrare? e nevoie de cont pentru a citi lecțiile?

