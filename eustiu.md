# Eu știu — specificație proiect

> Fișier de context pentru agentul AI (Claude Code / Copilot). Se pune în rădăcina folderului proiectului.
> Proiect final — disciplina „Programare asistată de Inteligența Artificială" (UVT), autor: Alex Chișea.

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
            chapters: { title, body, image?, imageAlt? }[],
            keyPoints: string[],
            quiz: { question, options: string[], correctIndex, explanation }[],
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
