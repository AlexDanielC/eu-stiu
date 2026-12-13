# Eu Știu! — specificație proiect

> Fișier de context pentru agentul AI (Claude Code / Copilot). Se pune în rădăcina folderului proiectului.
> Proiect final — disciplina „Programare asistată de Inteligența Artificială" (UVT), autor: Alex Daniel Chișea.
>
> **Pentru agent, la reluarea lucrului:** citește întâi secțiunea **STARE PROIECT** (la final) — „Unde am rămas”,
> „Mod de lucru”, jurnalul etapelor și „Următorul pas”. Restul fișierului e specificația de referință.
>
> Fișiere însoțitoare: **`DEZVOLTARE.md`** (ghid tehnic: servicii externe și setările lor, comenzi, publicare, teste,
> ce mai e de configurat) · **`CHANGELOG.md`** (actualizările pe date, pe limba oricui) · `BRANDING.md` (aspectul vizual).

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
| Teste (extra) | Teste end-to-end automate în `tests/` (`npm run test:e2e`), desktop + telefon, din etapa 3 |

## TECH STACK
> Actualizat 04.12.2026 (etapa 5a). Detalii, versiuni și setări: `DEZVOLTARE.md`.
- React 18 + Vite + TypeScript (strict), Tailwind CSS 4, React Router 7 (din 10.12.2026; înainte 6)
- Conținutul (lecții, scenarii): JSON în `src/data/` (până la etapa 7)
- Conturi + datele utilizatorilor: **Supabase** (Auth cu email + parolă și Google; Postgres cu reguli RLS), server în UE;
  acces DOAR prin `src/repositories/*` și `services/authService.ts`
- Preferințele browserului: localStorage (tot prin repositories)
- Grafice (etapa 6): Recharts
- Găzduire: GitHub Pages (site static), publicare prin GitHub Actions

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
            chapters: { title, blocks: Block[] }[],                // din etapa 4 (vezi „Etapa 4”)
            sources: { title, url, publisher }[],
            updatedAt, isDraft? }
Block     = { id, type: 'text', variant: 'normal'|'atentie'|'sfat'|'mit', title?, body /* Markdown */, image?, imageAlt? }
          | { id, type: 'keyPoints', points: string[] }
          | { id, type: 'quiz', questions: { question, options: string[], correctIndex, explanation }[] }
          | { id, type: 'order', instruction, steps: string[] /* în ordinea corectă */, explanation }
          | { id, type: 'trueFalse', instruction, cards: { statement, isTrue, explanation }[] }
          | { id, type: 'hazards', instruction, image, imageAlt, hazards: { x, y, r, title, explanation }[] }  // procente
          | { id, type: 'annotated', image, imageAlt, points: { x, y, title, text }[] }                       // procente
Scenario  { id, categoryId, slug, title, situation, difficulty, timeLimitSec /* implicit 30 */,
            image?, imageAlt?,
            options: { text, isCorrect, consequence }[],          // 3–4 variante, exact una corectă
            timeoutConsequence,                                   // ce se întâmplă dacă nu reacționezi
            explanation,                                          // „De ce?”
            relatedLessonSlug?, sources: { title, url, publisher }[], isDraft? }
ScenarioResult { userId, scenarioId, bestCorrect, bestTimeSec, attempts, lastAttemptAt }  // doar cel mai bun rezultat
RoundRecord    { id, userId, categoryId: string | null /* null = rundă amestecată */,
                 total, correct, finishedAt }                     // istoric pentru „Ultimele încercări” și grafic
UserBadge { userId, badgeId, earnedAt }                           // definițiile insignelor = constante în cod
Progress  { userId, lessonId, doneBlocks: string[], quizScores: Record<blockId, cel mai bun scor>, completed, attempts, lastAttemptAt }
Plan      { userId,
            contacts: { id, name, relation, phone }[],
            meetingPoints: { id, label, address }[],
            kitItems: { id, name, quantity, checked, expiresAt? }[],   // expiresAt → memento expirare
            notes }
Note      { id, userId, lessonId, text, createdAt }
```
„Scor de pregătire” = valoare calculată (nu stocată) în `readinessService`, din încercările la scenarii,
lecțiile terminate și completitudinea Planului de urgență. Formula se stabilește cu autorul în etapa 6.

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
4. Commit la finalul fiecărei etape, în branch-ul și folderul cu numele autorului.
5. „Reține” și quiz-ul sunt per capitol (nu per lecție). → Din etapa 4 sunt **blocuri** și pot apărea oriunde în capitol (vezi „Etapa 4”).
6. Textul capitolelor este Markdown, randat cu `react-markdown` cu HTML brut dezactivat (`skipHtml`).
7. Lecțiile se adaugă/editează din interfață (admin, etapa 7); până atunci, conținutul vine din seed JSON prin `LessonRepository`.
8. Accent pe învățare activă prin scenarii.
9. Lecțiile rămân, dar secundare: teorie scurtă care pregătește scenariile.
10. Cronometru expirat = răspuns greșit, cu afișarea consecinței lipsei de reacție și a variantei corecte.
11. Scope v1: 6 teme, toate cu scenarii; diferențierea vine din format, nu din temă. Pe site: o singură listă, ordonată după importanță (fără grupare pe tipuri).
12. Teoria e vizuală și interactivă unde se poate (imagini, ordonare pași, identifică pericolele). Structura exactă a blocurilor interactive se stabilește cu autorul când ajungem la lecții. → stabilită în deciziile 18–21.
13. Formulare în interfață: „te pregătește”, „exersezi”, „scenarii inspirate din viața reală” — NU „te antrenează” / „trăiești situații reale” (exercițiul e ipotetic, nu fizic).
14. Contul NU e obligatoriu: lecțiile și scenariile sunt accesibile oricui; contul e necesar doar pentru salvare (progres, scor de pregătire, insigne, Plan de urgență).
15. Admin = cont înregistrat cu un email din lista de admini. În cod se păstrează doar hash-ul SHA-256 al email-ului (`ADMIN_EMAIL_HASHES` în `services/authService.ts`), nu adresa — repo-ul e public.
16. Înregistrare: nume, email, parolă (min. 6 caractere) + confirmare + bifă de acord cu disclaimerul. Fără date de localizare la înregistrare.
17. Locațiile pentru Planul de urgență se aleg pe pagina Planului, din liste (județ → localitate), opțional — nu se cer la înregistrare.
18. **Lecțiile se construiesc din blocuri.** Un capitol = o listă de blocuri. Fiecare tip de bloc e o componentă interactivă
    (animații, drag, swipe, hold), programată o singură dată; lecțiile doar combină și completează blocurile.
    Textul rămâne Markdown (decizia 6), în blocul Text.
19. **Regula editorului:** orice tip de bloc creat pentru site trebuie să poată fi adăugat și configurat și din editorul admin,
    fără cod, cu previzualizare. În editor apare explicația: „Fiecare element interactiv de pe site poate fi adăugat
    într-o lecție direct din platformă.”
20. **Conținutul lecțiilor, deocamdată:** îl creează agentul împreună cu autorul — autorul dă tema și materialul, agentul
    construiește lecția în fișierele seed, autorul o verifică și o aprobă. Editorul rămâne opțiunea oficială de adăugare
    a lecțiilor din platformă.
21. **Blocuri v1:** Text + Reține, Imagine adnotată / Găsește pericolele, Ordonează pașii, Adevărat/Fals, Quiz.
    Dacă rămâne timp: Ține apăsat, Înainte/După, Potrivește perechile.
22. **Branding (30.11.2026):** kit-ul vizual e în `BRANDING.md` (+ `src/assets/brand/`), dar din el se aplică **doar logo-ul**
    (mâna ridicată pe pătrat portocaliu, componenta `<Logo variant="dark|light" size="sm|md|lg" />`), **favicon-ul** și
    **fontul textului „Eu Știu!” din logo** (Plus Jakarta Sans 800, inclus în proiect prin `@fontsource`, fără Google Fonts).
    Restul site-ului (culori, emoji, componente) rămâne cum e — decizia autorului. Tot textul site-ului folosește **Inter**,
    inclus în proiect (`@fontsource/inter`), ca să arate la fel pe orice dispozitiv (cerința autorului, 30.11.2026).
    `BRANDING.md` a fost rescris ca să descrie aspectul **real** al platformei.
23. **Stocare: Supabase (04.12.2026)** — server în Uniunea Europeană, plan gratuit; site-ul rămâne pe GitHub Pages.
    Înlocuiește decizia 1 pentru **datele utilizatorilor** (conturi, progres, rezultate, runde, Plan). Lecțiile și scenariile
    rămân în fișierele proiectului (seed) până la etapa 7. Componentele lucrează tot prin repositories.
24. **Conturi: Supabase Auth**, cu email + parolă și **Google**. Deocamdată fără confirmare pe email și fără resetare de parolă
    (serviciul de email inclus în Supabase trimite doar către membrii echipei proiectului; un serviciu de email propriu se
    adaugă în etapa 9). Până atunci, parola uitată se rezolvă manual de autor, din panoul Supabase.
    Adminul = coloana `role` din tabelul `profiles`, setată manual, verificată de regulile bazei (înlocuiește decizia 15).
25. **Datele vechi din browser** (conturile de test, progresul) se șterg la prima vizită după actualizare.
26. **Siguranța datelor:** reguli de acces în bază (RLS) — fiecare utilizator își vede doar datele lui; criptare standard
    (pe drum și pe server). Datele din Plan (contacte, adrese, locații) sunt **confidențiale**. ~~Criptarea completă
    („lacăt”) → etapa 9.~~ → renunțat (decizia 39).
27. **Planul utilizatorilor cu cont se salvează mereu online, în cont** (disponibil pe orice dispozitiv). Fără opțiunea
    „doar pe acest dispozitiv” (decizia autorului: prea complicat). Transparență: mesaj 🔒 lângă date + „Cum funcționează?”,
    cu limitele spuse cinstit; sugestia de a avea planul și pe hârtie. Date minime (fără nume de familie; la contact doar
    telefonul e obligatoriu). Butoane „Șterge tot planul” și „Șterge contul și toate datele”; pagină de confidențialitate.
28. **Planul fără cont (varianta de test):** funcționează complet, salvat temporar în browser, cu banner care amintește că
    e nevoie de cont. La înregistrare se mută automat în cont; dacă contul are deja un plan, utilizatorul alege pe care îl păstrează.
29. **Scorul de pregătire (08.12.2026):** calculat, nu stocat — scenarii 50% (corect 1 punct, încercat 0,5), lecții 25%,
    Planul 25%, raportat la tot conținutul existent. Detalii: „Etapa 6”.
30. **Insignele (08–09.12.2026):** 12, cu nume și iconițe alese de mână; o insignă câștigată nu se pierde (tabelul
    `achievements`). Insignele de categorie stau în datele categoriei (`badge`) și se denumesc din editor; nu se generează automat.
31. **Varianta de test pentru progres (08.12.2026):** fără cont, rezultatele, lecțiile și insignele se păstrează temporar
    în browser și se mută automat în cont la autentificare (ca la Plan, decizia 28).
32. **Locul serverului (09.12.2026):** pe site și în documente se scrie doar „Uniunea Europeană”, fără țară sau oraș.
33. **Conținut combinat (09.12.2026):** conținutul scris în proiect (`src/data`) rămâne în fișiere și nu se modifică din
    editor (în panou: eticheta „Din proiect” + „Duplică în editor”, care face o copie identică). Ce se creează din editor
    stă în Supabase (`content_items`); site-ul le combină. Ce se publică apare imediat, fără cod și fără republicarea
    site-ului. Dacă serverul nu răspunde, conținutul din proiect rămâne vizibil.
34. **Stările conținutului din editor (09.12.2026):** Ciornă (doar adminii o văd) → Publicat → Retras (înapoi la ciornă) /
    Arhivat (progresul utilizatorilor rămâne) → Restaurat sau Șters definitiv (doar din arhivă, cu confirmare). O categorie
    cu conținut publicat nu se poate retrage / arhiva; una cu conținut nu se poate șterge. Adresa (slug) nu se mai schimbă
    după publicare.
35. **Insigna unei categorii din editor (09.12.2026):** nume + emoji alese de autor; id-ul se generează din nume la prima
    salvare și rămâne fix (chiar dacă numele se schimbă), ca insignele câștigate să nu se piardă.
36. **Formularele blocurilor (09.12.2026):** editorul de lecții își construiește formularele din descrierea fiecărui tip de
    bloc (`fields` + `empty()` din registru, decizia 19) — un tip de bloc nou apare automat în „+ Adaugă bloc”, fără cod
    în editor.
37. **Imaginile din editor (09.12.2026):** se încarcă în Supabase Storage (dosarul public `continut`), micșorate în browser
    la cel mult 1600 px (WebP / JPEG); descrierea imaginii (text alternativ) e obligatorie. Doar adminii încarcă.
38. **Conținut exemplu (09.12.2026):** la cererea autorului, fiecare categorie are cel puțin o lecție și scenarii exemplu,
    scrise în proiect (`src/data`), care folosesc toate tipurile de blocuri și se pot recrea identic din editor
    (verificat cu regulile de publicare ale editorului). Insignele noi au numele alese de autor.
39. **Fără „lacăt” (10.12.2026):** autorul a renunțat la criptarea Planului cu PIN. Rămâne protecția existentă: reguli
    de acces (fiecare își vede doar datele lui) + criptare pe drum și pe server (decizia 26).
40. **Emailurile (10.12.2026):** prin **Brevo** (gratuit, ~300/zi), de pe o adresă Gmail dedicată; mai târziu se poate
    trece la un domeniu propriu. Șabloane în română, cu logo și buton portocaliu. **„Confirm email” rămâne oprit**
    (decizia autorului): emailul servește doar la „Am uitat parola”.
41. **Ordinea etapelor (10.12.2026):** întâi platforma (9a, 9b, 10), **conținutul (etapa 8) la final**, ca să fie scris
    direct pe varianta finală a platformei.
42. **Etapa 10 (14.12.2026), împărțită:** **10a** — 4 blocuri noi: „Potrivește perechi” (`match`), „Sortează în
    categorii” (`sort`), „Înainte / după” cu glisor (`compare`, neinteractiv — nu contează la terminare) și
    „Mini-scenariu” în lecție (`choice`, fără cronometru); **10b** — scenarii **ramificate** (alegerea duce la situații
    diferite, scorul ține cont de tot drumul); **10c** — categoriile noi (Autoapărare — doar prevenție; Orientare și
    supraviețuire) **vizibile, cu „În curând”**, fără lecții încă. Totul se poate crea și din editor.
43. **Etapa 11 (cerută 14.12.2026), după 10:** verificare completă de securitate + verificare legală (GDPR, termeni,
    disclaimer-e, stocarea în browser, surse, imagini).

## ROADMAP
> Replanificat la 29.11.2026 și la 10.12.2026 (decizia 41: conținutul la final). „Etapele” nu sunt date fixe: termenul
> de predare nu e stabilit, autorul lucrează cât poate, uneori mai multe etape odată.

| Etapa | Livrabil |
|---|---|
| 1 | ✅ Setup Vite + TS + Tailwind, routing, layout, Home + Categorie + Lecție cu date mock |
| 2 | ✅ Auth (register/login/roluri) + repositories, publicare online |
| 3 | ✅ Simulatorul de scenarii — Incendii și casă |
| 4 | ✅ Blocuri interactive v1 + lecțiile trecute pe blocuri |
| 5a | ✅ Baza de date online (Supabase) + conturi reale (email + parolă, Google); datele utilizatorilor pe orice dispozitiv |
| 5b | ✅ Planul meu (ghid + panou, contacte, puncte de întâlnire cu hartă, rucsacul-trusă, Casa mea, memento, card de portofel) |
| 6 | ✅ Dashboard (scor de pregătire, insigne, grafice) + căutare și filtre |
| 7 | ✅ Editorul admin — **7a** (categorii cu insignă, scenarii, panou) · **7b** (lecții pe blocuri, imagini). Conținutul din proiect rămâne în fișiere; cel din editor stă în Supabase |
| 9a | Securitate și conturi: React Router 7, „Am uitat parola” + „Parolă nouă”, „Schimbă parola”, pagina de confidențialitate, emailuri prin Brevo |
| 9b | ✅ Calitate: testele automat pe GitHub, accesibilitate, README final |
| 10 | Extra (decizia 42): **10a ✅** 4 blocuri noi · **10b** scenarii ramificate · **10c** categoriile noi (Autoapărare — doar prevenție, Orientare și supraviețuire) vizibile cu „În curând” |
| 11 (cerut 14.12.2026) | **Verificare completă de securitate** a site-ului (cont, RLS, linkuri din email, editor, imagini, chei, dependențe) + **verificare legală** (GDPR: informare, temei, drepturi, contact; termeni de utilizare; disclaimer-ele; cookie-uri / stocare locală; conținut și surse; imaginile) — ce mai trebuie precizat și unde |
| 8 (la final) | Conținut: lecții și scenarii reale în toate categoriile — pornind de la exemplele din 7b |
| ~~„Lacăt”~~ | Renunțat (decizia 39) |

## STARE PROIECT (jurnal pe etape)
> Secțiune actualizată pe parcursul și la finalul fiecărei etape. Agentul o citește întâi, ca să știe ce s-a făcut și ce urmează.

### Unde am rămas (actualizat 14.12.2026, seara)
- **Data viitoare: etapa 10b** — scenarii **ramificate** (alegerea duce la situații diferite, uneori te poți redresa;
  scorul ține cont de tot drumul; timp pe pas; editor pentru ramuri; teste). Apoi **10c** (Autoapărare — doar
  prevenție; Orientare și supraviețuire: vizibile pe Categorii cu „În curând”, fără lecții, cu insignă), apoi **11**
  (securitate completă + verificare legală, vezi ROADMAP). **Conținutul (8) chiar la final**, înainte de deadline.
- **Conținutul (14.12.2026):** autorul face un curs cu ChatGPT despre **prim ajutor** și **incendii** și va aduce
  extrase din cursuri + exemple, ca agentul să înțeleagă stilul și direcția. **Atenție:** SCOPE v1 exclude
  tratamentul medical / primul ajutor (doar „sună la 112” + trimitere la cursuri acreditate) — de discutat cu autorul
  când aduce materialul (o categorie nouă de prim ajutor ar schimba decizia din SCOPE).
- **Commit-uri săptămânale** până la deadline (autorul): lucrul se publică treptat.
- **Etapa 9b ✅ terminată (14.12.2026):** testele rulează pe GitHub înainte de publicare (site-ul se publică doar dacă
  trec), accesibilitate WCAG 2.1/2.2 + tastatură, culorile lipsă (`navy-400/600`, `accent-200/300`) definite,
  README final cu cerințele cursului. **Etapa 10a ✅ (14.12.2026):** blocurile `match`, `sort`, `compare`, `choice` +
  lecția-exemplu „Prize și prelungitoare”. Detalii: „Etapa 9b” și „Etapa 10a” (mai jos).
- **10.12.2026: ordinea s-a schimbat** (decizia 41): 9a → 9b → 10 → conținutul (8) la final. „Lacătul” s-a scos
  (decizia 39).
- **Etapa 9a ✅ terminată (14.12.2026):** React Router 7, „Am uitat parola”, „Parolă nouă”, „Schimbă parola”,
  confidențialitate + surse + „te pregătește, nu te certifică”, meniul nou, bug-urile de pe telefon, emailurile prin
  Brevo (resetare, „Parola a fost schimbată”, confirmarea ștergerii), contactul și „Cere ștergerea datelor”. Codul din
  10.12 e publicat (commit 4e5741e); cel din 14.12 e în commit, se publică la finalul zilei, după suita completă.
  Posibil rămase în Supabase câteva conturi de test `test.…@exemplu.ro` (rulări de teste oprite la jumătate pe
  10.12) — se șterg din Authentication → Users. Detalii: „Etapa 9a” (mai jos).
- **Următorul pas: Etapa 9b** — testele automat pe GitHub, accesibilitate (întâi `navy-600`), README final.
- **Etapa 7b ✅ terminată (09.12.2026):** editorul de lecții (capitole, blocuri, imagini încărcate, puncte pe imagine) +
  conținut exemplu în toate categoriile (5 lecții și 9 scenarii noi, 4 insigne noi). Detalii: „Etapa 7b” (mai jos).
- **Etapa 7a ✅ terminată (09.12.2026):** editorul admin — panoul `/admin`, editorul de categorii (insignă cu nume +
  emoji, previzualizare) și editorul de scenarii (previzualizare live). Conținutul din editor stă în Supabase; cel din
  proiect rămâne în fișiere (decizia 33). Detalii: secțiunea „Etapa 7” (mai jos). Commit făcut; publicarea — după
  verificarea locală a autorului.
- **Etapa 6 ✅** (09.12.2026, publicată): „Progresul meu”, insigne, căutare.
- **Etapele 1–5 sunt ✅ finalizate**, confirmate de autor, cu commit, push și publicate online.
  - 1–2 (18.11.2026): structura site-ului, conturile · 3–4 (29.11.2026): simulatorul, lecțiile din blocuri ·
    30.11.2026: logo, banner, fonturi · **5a (04.12.2026): Supabase + conturi reale + Google** ·
    **5b (04.12.2026): Planul meu** (ghid, panou, hartă, rucsac, „Casa mea”, memento, card de portofel).
- 04.12.2026: s-au adăugat și `CHANGELOG.md` (actualizările pe date, pe limba oricui) și `DEZVOLTARE.md` (ghidul tehnic:
  servicii externe și setările lor, comenzi, publicare, teste, ce mai e de configurat).
- Online: https://alexdanielc.github.io/eu-stiu/ · cod: branch `Daniel-Chișea` (repo curs) + repo public `AlexDanielC/eu-stiu`.
- Testele automate: 09.12.2026 (etapa 6) — 73 trecute; **09.12.2026 (etapa 7a) — 78 trecute, 0 picate, 5 sărite
  intenționat** (desktop + telefon); **09.12.2026 (etapa 7b) — 79 trecute, 0 picate, 5 sărite**; **10.12.2026 (etapa 9a) — 87 trecute, 0 picate, 5 sărite**.
- **Clip „cum a evoluat site-ul”** (cerut de autor, 09.12.2026): la finalul fiecărei etape, capturi în
  `Documents\eu-stiu-clip\` (în afara repo-ului); la final, capturi refăcute din fiecare versiune din istoricul git.
- **Următorul pas: Etapa 9b — calitate**, apoi 10 și la final conținutul (8).

### Cum reluăm data viitoare (pentru agent)
1. Citește „Unde am rămas”, „Mod de lucru” și „De făcut / de verificat” de mai jos; pentru detalii tehnice, `DEZVOLTARE.md`.
2. Spune-i autorului pe scurt unde am rămas și ce urmează, apoi continuă etapa în lucru (vezi „Unde am rămas”).
   La **Etapa 8 (conținut, ultima)**: întreabă întâi cum vrea să lucrăm (cine scrie textele, câte lecții / scenarii pe
   categorie, ce surse). Conținutul exemplu din 7b e punctul de plecare. **Regula de bază rămâne:** tot ce scrie agentul
   trebuie să poată fi creat identic, de la zero, din editor.
3. Așteptările autorului pentru orice funcție nouă (vezi „Mod de lucru”): interactivă, cu efect „WOW”, nu „basic”;
   o variantă de test pentru vizitatorii fără cont, cu mesajul că salvarea cere cont (ca la Planul meu).
4. Înainte de a scrie cod: arată planul etapei (decizii) și așteaptă confirmarea; după confirmare, notează-l aici.

### Mod de lucru stabilit cu autorul
- Comunicare în română, cu diacritice. Autorul e student, nu programator de meserie: explicații clare, fără jargon inutil.
- Înainte de orice modificare: întrebări de clarificare (cu variante + o recomandare), apoi implementare.
  Consultanța contează mai mult decât viteza. Când autorul spune explicit „surprinde-mă / cum vrei tu”, agentul decide singur.
- La modificări de specificație/documente: **arată modificările înainte de salvare** și așteaptă confirmarea.
- Commit doar după ce tot ce e planificat pentru etapa curentă e gata și confirmat de autor; pe branch-ul
  `Daniel-Chișea`, doar în folderul `Eu stiu`. Înainte de commit: verificat că email-ul autorului nu apare în fișiere (repo public).
- După commit, autorul vrea și push + publicare online (ca să testeze de pe telefon).
- Lecțiile le creează agentul la cererea autorului, pe tema și materialul dat de autor; autorul aprobă conținutul
  înainte de publicare (decizia 20). Agentul nu adaugă conținut din proprie inițiativă. Scenariile: modul de redactare
  se stabilește când ajungem la ele.
- Totul se stabilește concret la începutul etapei (întrebări cu variante + recomandare), abia apoi se scrie cod.
- Pe parcurs se notează în `eustiu.md` TOT: decizii, fiecare modificare, problemele găsite, întrebările pentru mai târziu.
- La finalul etapei se testează totul, pe desktop și pe telefon (consola fără erori), înainte de predare.
- **Testare proporțională (cerința autorului, 29.11.2026):** la o modificare mică a unui singur element se rulează doar testele
  acelui element (`node tests/e2e.mjs "<cuvânt din numele testului>"`). **Suita completă — o singură dată, la finalul
  zilei, când autorul spune „atât pe azi”** (cerința autorului, 10.12.2026; înlocuiește regula „la finalul etapei”).
- Verificare înainte de predare: `npm run build` + test vizual în Chrome (desktop și lățime de telefon) + consola fără erori.
- Publicare: vezi „Etapa 2” (comanda `subtree push`); GitHub Actions construiește și publică automat în ~1 minut.
- **Documentare la fiecare actualizare publicată:** intrare nouă, sus, în `CHANGELOG.md` (pe limba oricui); la orice
  schimbare de configurare (Supabase, Google, publicare, servicii noi) se actualizează `DEZVOLTARE.md` — 04.12.2026.
- **Comenzile npm se scriu mereu `npm.cmd` / `npx.cmd`** (PowerShell-ul autorului blochează `npm`) — 04.12.2026.
- Local (`npm.cmd run dev`), site-ul stă la `http://localhost:5173/` — partea `/eu-stiu/` există doar pe GitHub Pages
  și la `npm.cmd run preview`.
- **Ce așteaptă autorul de la funcții (04.12.2026):** foarte interactive, cu efecte vizuale, animații și „efect WOW”, care
  atrag publicul — nu secțiuni „basic”. Animațiile se opresc mereu la „mișcare redusă”.
- **Funcțiile care cer cont au o variantă de test** pentru vizitatori: totul merge, cu un banner care spune că salvarea
  cere cont; la crearea contului, ce s-a făcut se mută automat în cont (modelul: Planul meu, decizia 28).
- **Textele pentru utilizatori se scriu pe înțelesul oricui**, mai ales la siguranța datelor (autorul a cerut rescrierea
  explicațiilor tehnice: întrebări simple + răspunsuri, fără jargon). Fără promisiuni neadevărate; limitele se spun cinstit.
- **Mesajele reacționează la context:** platforma nu laudă un rezultat slab (ex. planul la 0%); dă sfaturi concrete, în
  ordinea importanței, cu buton direct spre ce lipsește.
- **Conținutul (liste, sfaturi) vine din surse oficiale**, citate pe pagină (ex. Fii Pregătit: „Rucsacul de urgență”,
  „Elaborează și exersează un plan de urgență”). Paginile Fii Pregătit se încarcă doar în modul portret și prin butoane
  (aplicație Next.js) — se citesc cu Chrome (Puppeteer) la mărime de telefon.
- **Verificare vizuală înainte de predare:** agentul parcurge funcția în Chrome (Puppeteer), pe desktop și pe telefon, cu
  capturi, și corectează ce nu arată bine înainte să i-o arate autorului (a prins probleme reale pe 04.12.2026).
- **Serverul local îl pornește agentul** (`npm.cmd run dev`, în fundal), verifică paginile fără erori și îi dă autorului
  linkurile; autorul nu mai rulează comenzi în terminal (cerința autorului, 10.12.2026).
- **Autorul verifică local** (`http://localhost:5173/...`) după ce agentul termină, apoi confirmă commit-ul. „Fă-ți
  damblaua” / „fă totul” = agentul continuă singur până la capăt (inclusiv documentarea); commit-ul tot după confirmare.
- **Servicii externe:** conturile și setările din panouri (Supabase, Google Cloud) le face autorul, ghidat de agent pas cu
  pas (clic cu clic, ce se copiază, ce NU se trimite niciodată: cheile secrete, parola bazei de date). Agentul verifică apoi
  din afară că setarea a mers (cereri la API, testul în Chrome).
- **Schimbări în baza de date:** câte un fișier SQL nou, numerotat, în `supabase/` (`schema.sql`, `002-plan.sql`, următorul
  `003-…sql`), rulat o singură dată de autor în SQL Editor; agentul verifică după aceea că tabelul există și că vizitatorii
  fără cont nu au acces.
- **Conturile (inclusiv al autorului) se creează din platformă**, nu din SQL (cerința autorului).
- **Note tehnice pentru agent (din experiența de pe 04.12.2026):**
  - comenzile cu „heredoc” lungi în Bash pot fi oprite de o verificare de siguranță (fals pozitiv); pentru fișiere se
    folosesc Write / Edit, iar scripturile mai lungi se scriu într-un fișier în folderul temporar și apoi se rulează;
  - secvențele `\u0300`, `\uFEFF` etc. scrise în cod pot ajunge litere invizibile; se verifică cu
    `LC_ALL=C.UTF-8 grep -rlP "[\x{0300}-\x{036F}\x{FEFF}]" src scripts tests` (fără `LC_ALL` comanda dă eroare) și se refac;
  - testele cu cont creează conturi reale în Supabase și le șterg singure; limita de autentificări (~30 / 5 minute) poate
    face să pice intermitent un test cu cont la rulări repetate.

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
  → se refac în proiect în etapa 3 (`tests/`).

### Întrebări deschise (pentru tot proiectul)
- ~~**Stocarea**~~ → **rezolvată 04.12.2026: Supabase** (decizia 23). Datele utilizatorilor se mută în etapa 5a,
  conținutul (lecții, scenarii, imagini) în etapa 7.
- **Termenul de predare:** nu e fix; autorul lucrează cât poate, uneori mai multe etape odată.
- **Redactarea scenariilor** (cine le scrie, în ce format): se stabilește când ajungem la conținutul lor.

### De făcut / de verificat (stabilite pe 04.12.2026)
- ~~**Contul de admin al autorului**~~ → **rezolvat (verificat 08.12.2026):** autorul are rol de admin pe un cont separat,
  cu email și parolă (adresa universității). Contul Google al autorului rămâne intenționat utilizator obișnuit.
- **Pagina de confidențialitate** (decizia 27): încă nu există. Pe pagina Planului e deja explicația „Cum îmi sunt protejate
  datele?”; pagina separată (legată din subsol și de la înregistrare) se face cel târziu în etapa 9.
- **Supabase, planul gratuit:** proiectul se pune pe pauză după 7 zile fără activitate → dacă site-ul arată avertismentul
  galben „Nu ne-am putut conecta la server”, autorul intră în panou și apasă „Restore project”.
- **Serviciul de email** (confirmarea contului, „Am uitat parola”, „Schimbă parola”) — etapa 9; variante și pași în
  `DEZVOLTARE.md`, secțiunea 8. Până atunci, „Confirm email” rămâne OPRIT în Supabase.
- **Domeniu propriu** (opțional, etapa 9): ar pune „Eu Știu!” în locul adresei Supabase pe pagina Google.
- ~~**„Lacătul”** (planul criptat pe dispozitiv, cu PIN) — etapa 9.~~ → renunțat (decizia 39).
- **Imaginile hărții** vin de la OpenStreetMap (gratuit, cu atribuire); la trafic mare ar trebui un furnizor dedicat.

### De rezolvat la etapa de securitate (etapa 9)
- Lista completă a ce mai e de configurat (emailuri, domeniu, testele pe GitHub): `DEZVOLTARE.md`, secțiunea 8.
- **Nuanța `navy-600` nu există** în paleta site-ului (are 50–500, 700–950), dar e folosită în ~18 locuri (`text-navy-600`, `bg-navy-600`):
  textul ia culoarea de la părinte. De corectat la verificarea accesibilității (etapa 9b). Găsit pe 10.12.2026.
- ✅ **Rezolvat 10.12.2026 (etapa 9a):** trecut la React Router 7; pagina de confidențialitate există.
- ~~**`react-router-dom` 6.30 — vulnerabilitate moderată**~~ (`npm audit`, GHSA-wrjc-x8rr-h8h6: open redirect prin backslash în
  `<Link>` / `useNavigate`). Risc practic mic la noi: redirecționarea după autentificare vine din `location.state`
  (stare internă), nu din URL. Repararea cere trecerea la React Router 7 (schimbare majoră) — se face și se testează
  la review-ul de securitate. (A doua alertă, `postcss-selector-parser`, e doar în uneltele de build.)

### Etapa 1 — ✅ finalizată (18.11.2026)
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

### Etapa 2 — ✅ finalizată (18.11.2026): Auth + repositories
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
  ieșire, email duplicat, parolă greșită, protecția /cont și /admin, rol admin). Scriptul a rulat local, nu e încă în proiect (teste: mutate în etapa 3, vezi acolo).

Întrebări deschise (de decis până la editorul admin):
- **Datele stau doar în browserul curent** (fără backend). Lecțiile/scenariile adăugate de admin NU vor apărea pe alte
  dispozitive sau la alți vizitatori. Variante: (a) editorul exportă JSON pe care îl adăugăm în `src/data` și publicăm;
  (b) backend gratuit (Supabase / Firebase). Tot de aici: reîncărcarea seed-ului (`SEED_VERSION`) suprascrie editările locale.
- Roadmap-ul trebuie replanificat. → ✅ rezolvat 29.11.2026 (vezi ROADMAP).

### Corecturi după verificarea platformei (29.11.2026, înainte de etapa 3)
- Linkurile directe (ex. `/eu-stiu/categorii/cutremur`) primeau statusul 404 de la GitHub Pages (pagina apărea totuși).
  Acum `scripts/static-routes.mjs` rulează în `npm run build` și creează câte o copie a paginii pentru fiecare rută
  cunoscută (categorii, lecții, autentificare, înregistrare, cont, admin) + `404.html` pentru rest. Rutele noi adăugate
  doar din admin (localStorage) folosesc în continuare `404.html` — funcționează, dar cu status 404.
- Home, „Cum funcționează”: „Scenarii reale” → „Scenarii din viața reală” (decizia 13).
- Pagina Categorii: titlurile cardurilor sunt `h2` (sub `h1`), nu `h3` — ordine corectă a titlurilor (accesibilitate).
- Breadcrumb-ul lecției include acum „Categorii”, la fel ca pagina de categorie.
- `npm run preview` servește acum corect build-ul (adresa de bază `/eu-stiu/`).

### Etapa 3 — ✅ finalizată (29.11.2026): Simulatorul de scenarii (decizii stabilite cu autorul pe 29.11.2026)

**Scenariul (model de date)**
- `Scenario { id, categoryId, slug, title, situation, difficulty, timeLimitSec, image?, imageAlt?, options, timeoutConsequence, explanation, relatedLessonSlug?, sources, isDraft? }`
- `options`: 3–4 variante `{ text, isCorrect, consequence }`, **exact una corectă** (validat în cod).
- `timeLimitSec`: ales per scenariu, în funcție de conținut; **implicit 30 s**.
- `timeoutConsequence`: ce s-ar fi întâmplat dacă nu reacționai (decizia 10).
- `explanation`: „De ce?” — explicația scenariului, afișată după orice răspuns.
- `relatedLessonSlug`: link opțional spre lecția potrivită.
- `image` + `imageAlt`: opționale, folosite doar dacă există.
- `isDraft`: scenariu provizoriu → pe pagină apare eticheta „Scenariu de test — de verificat de autor”.
- Toate câmpurile (inclusiv `timeoutConsequence`) vor fi completabile din editorul admin (etapa 7).
- Formatul e gândit ca mai târziu să poată primi scenarii pe mai mulți pași, fără refacere.

**Desfășurarea unei runde**
1. Început: câte scenarii are runda + cum funcționează. Fără cont: bandou „Creează cont ca să-ți salvezi rezultatele”.
2. Fiecare scenariu: situația (+ imagine) → butonul „Sunt gata!” → apar variantele (amestecate) și pornește cronometrul.
   Situația rămâne vizibilă tot timpul.
3. Cronometrul: bară + secunde rămase. Se oprește când ieși din tab / aplicație și repornește când revii.
   - La **30 s rămase** (doar dacă scenariul are > 30 s): o vibrație scurtă, bara devine portocalie.
   - În **ultimele 5 s**: câte o vibrație pe secundă, bara roșie.
   - Buton 📳 pentru vibrații pornit/oprit (alegerea se reține în browser).
   - Cu „mișcare redusă” (setarea sistemului), fără animații.
4. După răspuns: corect/greșit, consecința variantei alese, varianta corectă (dacă ai greșit), „De ce?”, link spre lecție,
   apoi „Următorul scenariu”.
5. Timp expirat: „Timpul a expirat” + consecința lipsei de reacție + varianta corectă; contează **greșit**.
6. Rezumat: „X din Y corecte”, lista scenariilor (ce ai ales vs varianta corectă / „timp expirat”), butoane
   „Reia runda”, „Exersează doar ce ai greșit” (doar dacă există greșeli), „Citește lecția”. Fără cont: invitația din nou.
- **Scor: doar corect / greșit** (fără puncte) — accentul e pe reținerea informației, nu pe adunat scor.
- Rundă = **5 scenarii** amestecate; dacă sunt mai puține, intră toate.

**Salvare (doar cu cont)**
- Per scenariu, doar **cel mai bun rezultat** (`ScenarioResult`): corect bate greșit; între două corecte câștigă cel mai rapid.
  Plus numărul de încercări și data ultimei.
- Per rundă terminată, un rând scurt (`RoundRecord`): data, categoria (sau „amestecat”), câte corecte din câte —
  pentru „Ultimele tale încercări” și pentru graficul în timp din etapa 6.

**Pagini și adrese**
- Rundă pe categorie: `/categorii/<categorie>/exerseaza` (cuvântul `exerseaza` e rezervat — nicio lecție nu se poate numi așa).
- Rundă amestecată, din toate categoriile cu scenarii: `/exerseaza`.
- Ambele adrese se adaugă în `scripts/static-routes.mjs` (linkuri directe cu 200).
- Pagina Categorii: primul element, butonul **„🎲 Scenarii aleatorii”** → `/exerseaza`.
- Pagina de categorie: antet → buton „Sari la scenarii ↓” → **Lecții** → **Scenarii** (câte sunt + „Începe runda”).
- Home: butonul „Începe să exersezi” rămâne neschimbat (→ Categorii).
- Cardurile categoriilor: conținutul („5 scenarii · 1 lecție”); fără conținut: „Încă nu există conținut”;
  cu cont, și progresul („1 din 1 lecții terminate”).

**Progres la lecții (doar cu cont)**
- O lecție e **terminată** când ai verificat quiz-urile din toate capitolele (se pot face în zile diferite — se salvează pe capitol).
- Se salvează cel mai bun scor; pe cardul lecției apare „✓ Terminată”.
- În etapa 4 (blocuri), regula se adaptează: contează toate blocurile interactive.

**„Contul meu”:** „Ultimele tale încercări” (ultimele 5 runde) + „Lecții terminate”.

**Conținut provizoriu:** 5 scenarii la Incendii și casă + 2 la Cutremur, toate cu `isDraft` (scrise de agent, la cererea
autorului, doar pentru testarea platformei). Surse provizorii: paginile generale fiipregatit.ro / igsu.ro — cele exacte le
dă autorul când facem lecțiile.

**Teste automate (în proiect, de acum înainte)**
- Folderul `tests/`, comanda `npm run test:e2e`. Rulează pe build-ul real, în Chrome-ul instalat (fără descărcări mari),
  pe desktop și pe telefon.
- Verifică: fiecare pagină (se încarcă, consolă fără erori, nimic nu iese din ecran, accesibilitate cu axe); autentificarea
  (înregistrare, validări, login, ieșire, pagini protejate, rol admin); lecția + quiz + progresul salvat; simulatorul
  („Sunt gata!”, cronometru, expirare = greșit, pauză la ieșirea din tab, variante amestecate, consecințe, rezumat,
  „Exersează doar ce ai greșit”); salvarea cu cont și nesalvarea fără cont; runda amestecată; 404 și linkurile directe.
- Fiecare funcție nouă de acum înainte își adaugă verificările ei.

**Limitări cunoscute**
- iPhone (Safari) nu permite vibrațiile — acolo rămân doar culorile.
- Datele stau doar în browserul fiecăruia (vezi „Întrebări deschise”).

**Idee aprobată pentru mai târziu:** scenarii pe mai mulți pași (etapa „Dacă rămâne timp”).

#### Modificări (Etapa 3) — 29.11.2026
Date și logică:
- `types/index.ts`: tipuri noi `Scenario`, `ScenarioOption`, `ScenarioResult`, `RoundRecord`, `ScenarioAnswer`, `LessonProgress`.
- `repositories/seed.ts` (nou): seed comun pentru categorii, lecții și scenarii; `SEED_VERSION` 2 → **3**
  (browserele cu date vechi primesc automat noul seed). `LessonRepository` folosește acum `seed.ts`
  (+ `getCategoryById`, `getLessonById`).
- Repositories noi: `ScenarioRepository`, `ScenarioResultRepository` (cel mai bun rezultat per scenariu),
  `RoundRepository` (istoricul rundelor), `ProgressRepository` (progres lecții), `PreferencesRepository` (vibrații pornit/oprit).
  Chei noi în localStorage: `eustiu.scenarios`, `eustiu.scenarioResults`, `eustiu.rounds`, `eustiu.lessonProgress`, `eustiu.prefs.vibration`.
- `services/scenarioService.ts` (nou): constante (`DEFAULT_TIME_LIMIT_SEC = 30`, `ROUND_SIZE = 5`, praguri 30 s / 5 s),
  validarea scenariului (3–4 variante, exact una corectă, cel puțin o sursă — scenariile invalide nu intră în runde),
  construirea rundei, amestecarea variantelor, salvarea celui mai bun rezultat și a rundei.
- `services/progressService.ts` (nou): progresul la lecții, pe capitole (lecția e terminată când toate capitolele cu quiz au fost verificate).
- `utils/random.ts` (nou): amestecare Fisher–Yates. `utils/format.ts`: `pluralRo`, `formatContentCount` („5 scenarii · 1 lecție”),
  `formatDateTime`; `formatLessonCount` eliminat (înlocuit).
- `hooks/useCountdown.ts` (nou): cronometru care numără doar timpul cu pagina vizibilă (pauză la ieșirea din tab).
- `hooks/useVibration.ts` (nou): vibrații, doar unde browserul le permite, cu preferința salvată.

Interfață:
- `pages/PracticePage.tsx` (nou): runda — introducere („cum funcționează”, invitație de cont), scenariile, rezumatul.
  Rute noi în `App.tsx`: `/categorii/:categorySlug/exerseaza` și `/exerseaza` (rundă amestecată).
- `components/ScenarioPlayer.tsx` (nou): un scenariu în 3 faze (citire → „Sunt gata!” → feedback). Feedback: corect / greșit /
  timp expirat, consecința alegerii, varianta corectă, „De ce?”, link spre lecție, surse.
  **Extra (confirmat de autor, 29.11.2026):** secțiune pliabilă „Ce s-ar fi întâmplat la celelalte variante” — ajută la reținere.
- `components/ScenarioTimer.tsx` (nou): bară + secunde; verde → portocaliu la 30 s (doar dacă scenariul are > 30 s) → roșu
  pulsând în ultimele 5 s; buton „📳 Vibrații pornite/oprite” (doar pe ecrane tactile). Anunț pentru cititoare de ecran la 30 s și 5 s.
- `components/RoundSummary.tsx` (nou): „X din Y corecte” + mesaj, lista (ales vs corect), „Exersează doar ce ai greșit”,
  „Reia runda”, „Citește lecția” (sau „Vezi lecțiile”), invitația de cont; confirmare „Rezultatele tale au fost salvate”.
- `components/AccountInvite.tsx`, `components/DraftBadge.tsx` (noi).
- Pagina Categorii: cardul „🎲 Scenarii aleatorii” primul; textul introductiv menționează lecțiile + scenariile (text confirmat de autor).
- `CategoryCard` / `CategoryGrid`: „5 scenarii · 1 lecție” / „Încă nu există conținut”; cu cont, „1 din 1 lecție terminată”.
- Pagina de categorie: „Sari la scenarii ↓” în antet; „📖 Pregătește-te cu teoria” (lecții) apoi „🎯 Exersează scenarii”
  (număr, „Începe runda”, lista scenariilor cu dificultate, eticheta de test și — cu cont — „✓ Rezolvat” / „De reluat”).
- Lecția: quiz-ul raportează scorul; capitolele verificate au ✓ în listă; la final „🎉 Ai terminat lecția!” +
  „Exersează scenariile →” (confirmat de autor); fără cont, pe ultimul capitol, link „Exersează scenariile din categorie”. `LessonCard`: „✓ Terminată”.
- „Contul meu”: „Ultimele tale încercări” (ultimele 5 runde) și „Lecții terminate”.
- Animații (`index.css`): `rise`, `pop`, `shake`, `urgent` — toate doar cu `motion-safe:` (oprite la „mișcare redusă”).
- Pe telefon, la „Sunt gata!” pagina se derulează singură cât să se vadă cronometrul și toate variantele.
- Focus: după „Sunt gata!” focusul trece pe „Ce faci?”, după răspuns pe rezultat (pentru tastatură / cititoare de ecran);
  aceste titluri nu au contur de focus (`[tabindex="-1"]`).
- `data/scenarios/*.json`: 7 scenarii provizorii (`isDraft`) — 5 Incendii și casă, 2 Cutremur.
- `scripts/static-routes.mjs`: rutele `exerseaza` (19 rute în total) + oprește build-ul dacă o lecție folosește slugul rezervat.

Teste automate:
- `tests/e2e.mjs` + `tests/helpers.mjs`, comanda `npm run test:e2e` (build + teste); opțional `npm run test:e2e -- simulator`
  rulează doar testele care conțin cuvântul. Dependențe noi (doar de dezvoltare): `puppeteer-core`, `axe-core`. Folosesc
  Chrome-ul instalat (sau `CHROME_PATH`). `tests/output` e ignorat de git.
- 18 teste × desktop + telefon = **34 de verificări trecute** (2 sărite intenționat: vibrațiile doar pe telefon, tastatura doar pe desktop).
- Pentru teste, cronometrul se poate accelera (ex. 30 s în 1,5 s), ieșirea din tab și vibrațiile se simulează; o categorie
  de test se adaugă doar în browserul de test, nu în proiect.
- `E2E_URL=https://alexdanielc.github.io/eu-stiu node tests/e2e.mjs` rulează aceleași teste pe site-ul publicat.
  După publicarea etapei 3: 34 trecute, 0 picate pe site-ul live.

#### Probleme găsite (Etapa 3)
- ✅ Pe telefon, după „Sunt gata!”, variantele ajungeau sub marginea ecranului — utilizatorul pierdea timp derulând.
  Rezolvat: derulare automată; acoperit de un test.
- ✅ În timpul rundei și în rezumat pagina nu avea titlu `h1` (reper pentru cititoarele de ecran). Rezolvat (titlu ascuns vizual).
- ✅ Invitația de cont era un `<aside>` în interiorul altei secțiuni (problemă de accesibilitate). Rezolvat (`<section>`).
- ✅ Titlurile care primesc focus din cod aveau contur portocaliu. Rezolvat.
- ℹ️ Testul de contrast eșua în timpul animației de intrare (elementele pornesc semi-transparente); după animație contrastul
  e corect. Testele așteaptă acum terminarea animațiilor.
- ℹ️ Rutele cu slash la final (ex. `/categorii/`) primesc încă 404 pe GitHub Pages (pagina apare corect). Linkurile din site
  nu folosesc această formă.
- ℹ️ Rolul de admin nu e testat automat (ar cere emailul real de admin în teste — repo public).

#### Întrebări pentru mai târziu (Etapa 3)
- Pe telefon, la situații lungi, situația nu mai încape lângă variante (se vede doar partea de jos; restul e la o derulare
  în sus). Variante dacă devine o problemă: situație restrânsă cu „vezi tot”, sau un cronometru fix în partea de jos.
- Scenariile provizorii (`isDraft`) se înlocuiesc cu cele reale când redactăm conținutul (sursele exacte de la autor).
- Testele ar putea rula și automat pe GitHub, la fiecare publicare (GitHub Actions) — de discutat în etapa 9.
- **Vibrații pe iPhone:** Safari nu permite vibrații din cod (`navigator.vibrate` lipsește). Alternative discutate cu autorul
  (29.11.2026), de decis: avertizare sonoră opțională (bip la 30 s / 5 s) sau „tic” haptic doar la atingeri (truc iOS 18+,
  nu funcționează pentru avertizările cronometrului).

### Etapa 4 — ✅ finalizată (29.11.2026): Blocuri interactive v1 (decizii stabilite cu autorul pe 29.11.2026)

**Parcurgerea lecției**
- Capitolul se parcurge prin **derulare**; blocurile apar animat pe măsură ce ajung pe ecran (doar `motion-safe`).
- Navigare **liberă** între capitole (fără blocare).
- O lecție e **terminată** când toate blocurile interactive din toate capitolele sunt „terminate”:
  quiz verificat o dată · ordonare: ordinea corectă sau „Arată ordinea corectă” · adevărat/fals: toate cartonașele răspunse ·
  pericole: toate găsite sau „Arată-mi pericolele”. **Imaginea adnotată nu contează** (e de explorat).
- Scor păstrat doar la quiz (cel mai bun). Accentul e pe învățare, nu pe puncte.
- La terminarea lecției: **confetti** (oprit la „mișcare redusă”) + „Ai terminat lecția!” + „Exersează scenariile →”.
- Reacții ca la simulator: verde / „pop” la corect, „tremurat” la greșit.

**Tipurile de blocuri (v1)**
1. **Text** — Markdown (decizia 6), titlu și imagine opționale. Variante: normal, **„⚠️ Atenție”**, **„💡 Sfat”**, **„❌ Mit”**.
2. **Reține** — lista de idei-cheie (ca acum).
3. **Quiz** — întrebări cu variante și explicații; e bloc, poate apărea oriunde și de mai multe ori (implicit la final de capitol).
4. **Ordonează pașii** — tragi pașii cu degetul / mouse-ul + butoane ↑↓ (tastatură). „Verifică”: corecți verzi, greșiți roșii;
   încercări nelimitate; după 2 greșite apare „Arată ordinea corectă”; la final, explicația.
5. **Adevărat / Fals** — teanc de cartonașe: glisezi dreapta = Adevărat, stânga = Fals (+ două butoane). Explicație imediată
   la fiecare cartonaș; la final „X din Y”.
6. **Găsește pericolele** — atingi imaginea; atingerea corectă marchează pericolul + explicația; contor „3 din 5 găsite”;
   atingere greșită → mic „nu e aici”, fără penalizare; după 3 atingeri greșite apare „Arată-mi pericolele”.
7. **Imagine adnotată** — puncte numerotate care pulsează; la atingere se deschide explicația (lângă punct pe desktop,
   într-un panou jos pe telefon).

**Model de date**
- `Chapter { title, blocks: Block[] }`; fiecare bloc are `id`, `type` și câmpurile tipului său. Câmpurile vechi
  `body` / `image` / `keyPoints` / `quiz` dispar — devin blocuri.
- Pozițiile pe imagine (puncte, pericole) se dau în **procente** (`x`, `y`, rază), ca să se potrivească pe orice ecran.
- `Lesson.isDraft` — lecție de test (etichetă „Lecție de test — de verificat de autor”).
- `LessonProgress` pe bloc: `doneBlocks` (id-urile blocurilor terminate), `quizScores` (cel mai bun scor pe fiecare quiz),
  `completed`, `attempts`, `lastAttemptAt`. Lecțiile terminate deja rămân terminate; doar detaliile se resetează (date de test).
- `SEED_VERSION` 3 → 4.

**Regula editorului (decizia 19), în cod**
- Fiecare tip de bloc stă în `src/blocks/<tip>/`: componenta, lista de câmpuri (etichetă în română + tipul câmpului),
  validarea și „e interactiv sau nu”. Toate sunt adunate în registrul `src/blocks/registry.ts` — un tip nou nu poate exista
  fără descrierea câmpurilor, așa că editorul din etapa 7 își va putea genera singur formularele.

**Ilustrații:** desenate de agent în cod (SVG), în stilul site-ului, în `public/ilustratii/`. Blocurile acceptă orice imagine,
deci se pot înlocui oricând.

**Conținut**
- Lecția „ulei aprins”: trecută pe blocuri **1:1** (același conținut). Rămâne de verificat de autor spre final.
- **Lecție de test nouă** la Incendii și casă (`isDraft`, scrisă de agent la cererea autorului, doar pentru testarea blocurilor):
  câte un bloc din fiecare tip — bucătăria cu pericole, stingătorul adnotat, pașii de folosire a stingătorului,
  mituri adevărat/fals, quiz, texte în toate cele 4 variante.

**Tehnic:** drag & drop cu biblioteca `dnd-kit` (telefon, mouse, tastatură). Swipe, confetti și animații — scrise de agent
(CSS + evenimente de atingere), fără o bibliotecă mare de animații.

**Teste:** verificări pentru fiecare bloc, pe desktop și telefon: ordonare (corect, greșit, „Arată ordinea corectă”, tastatură),
adevărat/fals (glisare și butoane), pericole (găsit, ratat, „Arată-mi pericolele”), imagine adnotată (deschide explicațiile),
variantele de text, terminarea lecției (confetti, progres, card), accesibilitate și „nimic nu iese din ecran”.

#### Modificări (Etapa 4) — 29.11.2026
Model și logică:
- `types/index.ts`: `Chapter { title, blocks }`; tipuri noi pentru cele 7 blocuri (`TextBlock`, `KeyPointsBlock`, `QuizBlock`,
  `OrderBlock`, `TrueFalseBlock`, `HazardsBlock`, `AnnotatedBlock`) + `Lesson.isDraft`; `LessonProgress` pe blocuri
  (`doneBlocks`, `quizScores`).
- `src/blocks/` (nou): câte un folder pe tip (componenta + `fields` pentru editor + `validate` + `interactive`),
  `types.ts` (contractul), `registry.ts` (registrul — TypeScript nu compilează dacă un tip nu are definiție),
  `BlockView.tsx` (afișează orice bloc: etichetă tip + „✓ Terminat” la blocurile interactive, apariție animată la derulare;
  un bloc invalid nu se afișează și raportează eroarea în consolă — testele o prind).
- `services/progressService.ts` rescris: `recordBlock`, `isLessonComplete`; progresul vechi (pe capitole) e convertit
  automat, lecțiile terminate rămân terminate.
- `repositories/seed.ts`: versiunea seed-ului e acum o **amprentă calculată automat** din conținutul `src/data` (înainte:
  număr mărit manual); verificare de formă a datelor salvate; `resetSeededContent()`. `LessonRepository`: lecțiile de test
  apar ultimele în categorie.
- `components/ErrorBoundary.tsx` (nou), folosit în `Layout` în jurul paginilor (se resetează la schimbarea paginii).
- `utils/assets.ts` (nou): calea imaginilor din conținut (funcționează și sub `/eu-stiu/`).

Interfață:
- `LessonPage`: bară „Activități terminate X din Y”; blocurile terminate se țin minte și fără cont (în vizita curentă);
  la final confetti + „Ai terminat lecția!” (cu cont: „Progresul tău a fost salvat”; fără cont: „Creează cont ca să-ți
  salvezi progresul”) + „Exersează scenariile →”. Capitolele terminate au ✓ în listă. Eticheta „Lecție de test”.
- `ChapterView`: afișează blocurile capitolului. `ChapterQuiz` e folosit acum de blocul Quiz.
- `components/Confetti.tsx` (nou): ~90 de bucăți, 3 s, nu blochează click-urile, oprit la „mișcare redusă”.
- `DraftBadge` primește textul ca parametru; `LessonCard` arată „🧪 Lecție de test”.
- `index.css`: apariția blocurilor la derulare (`.reveal`) și animația confetti — doar cu animații permise.
- Blocuri: Text (4 stiluri), Reține, Quiz, Ordonează pașii (`dnd-kit` + săgeți ↑↓; „Arată ordinea corectă” după 2 greșeli),
  Adevărat/Fals (glisare deget/mouse + butoane; explicație la fiecare cartonaș; „X din Y” + „Încearcă din nou”),
  Găsește pericolele (atingere; contor; „Nu e aici 🙂”; „Arată-mi pericolele” după 3 ratări; **din tastatură**: săgețile
  mută o țintă, Enter „atinge”), Imagine adnotată (puncte care pulsează; explicație lângă punct pe desktop — se închide
  cu ×, click sau Esc —, panou sub imagine pe telefon; contor „văzute”).
- Imaginile din blocuri au cel mult 70% din înălțimea ecranului (stingătorul nu mai ocupă tot ecranul pe desktop).

Conținut:
- Lecția „ulei aprins” trecută pe blocuri 1:1 (text + Reține + quiz în fiecare capitol, același conținut).
- Lecție de test nouă „Lecție de test: bucătăria și stingătorul” (`isDraft`): 2 capitole, câte un bloc din fiecare tip.
- Ilustrații SVG noi: `public/ilustratii/bucatarie-pericole.svg` (5 pericole printre obiecte obișnuite),
  `public/ilustratii/stingator.svg` (5 părți adnotate).
- Dependențe noi: `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`.

Teste (`tests/`): 7 teste noi (variantele de text, pericole, adevărat/fals cu glisare — pe telefon cu atingere reală —,
ordonare cu tragere de mouse + săgeți, imagine adnotată, lecție terminată cu cont / fără cont + „mișcare redusă”) +
2 teste de robustețe (date vechi în browser, eroare într-o pagină) + 1 test pentru glisarea cu mouse-ul;
`settle()` așteaptă derularea și animațiile, `nextChapter()` trece la capitolul următor. **53 de verificări trecute**
(2 sărite intenționat), stabil la rulări repetate.

#### Probleme găsite (Etapa 4)
- ✅ Stingătorul (imagine înaltă) ocupa mai mult de un ecran pe desktop → înălțime maximă 70% din ecran.
- ✅ Explicația unui punct putea acoperi alte puncte pe desktop → se închide cu ×, click sau Esc.
- ✅ Cartonașul glisat putea ieși din bloc (risc de derulare orizontală pe telefon) → tăiat la marginea blocului.
- ✅ „Mit :” avea un spațiu în plus.
- ✅ După limitarea înălțimii, imaginile SVG fără dimensiuni proprii se strângeau la zero → SVG-urile au acum `width`/`height`.
  **Regulă pentru ilustrații noi: orice SVG are `width`, `height` și `viewBox`.**
- ℹ️ Două teste picau din cauza testului, nu a site-ului (derularea lină după „Capitolul următor” muta elementele;
  contrastul măsurat în timpul tranziției de apariție) — testele așteaptă acum să se termine derularea și tranzițiile.
- ℹ️ Pe desktop, explicația deschisă a unui punct poate acoperi temporar punctele vecine (se închide ușor).
- ✅ **Ecran alb (găsit de autor, 29.11.2026):** click pe lecția „ulei aprins” → pagină complet albă, iar și „înapoi” rămânea alb.
  Cauza: browserul autorului (pagina era deschisă în timp ce codul se actualiza) salvase versiunea 4 a datelor, dar cu lecția
  încă în formatul vechi (fără blocuri); datele nu se mai înlocuiau, iar o singură eroare albea tot site-ul.
  Reparat: (1) versiunea datelor se calculează **automat** din conținut (amprentă) — nu se mai mărește manual; (2) datele
  cu formă greșită se refac singure; (3) **plasă de siguranță** (`ErrorBoundary`): o eroare într-o pagină arată „Ceva n-a mers
  cum trebuie” cu „Reîncarcă pagina”, „Mergi la pagina principală” și „Reîncarcă lecțiile și scenariile” (contul și progresul
  rămân), iar meniul și celelalte pagini merg în continuare. Acoperit de 2 teste noi (Robustețe).
- ✅ **Glisarea cartonașelor cu mouse-ul (găsit de autor, 29.11.2026):** dacă trăgeai cartonașul în afara chenarului și
  eliberai acolo, rămânea agățat și nu mai revenea. Cauza: răspunsul se dădea doar la eliberarea butonului, iar eliberarea
  în afara chenarului / ferestrei nu ajungea mereu la cartonaș. Reparat (cerința autorului): răspunsul se dă **direct** când
  cartonașul ajunge la marginea chenarului sau când mouse-ul / degetul atinge marginea (fără eliberare); o glisare hotărâtă
  (≥ 90 px) eliberată contează și ea; sub 90 px cartonașul revine lin la loc; orice întrerupere (ieșire din fereastră,
  derulare, schimbare de tab) îl readuce la loc; cartonașul nu mai poate ieși din chenar. Test nou (desktop, mouse).
- ✅ **Text selectat din greșeală în blocuri (găsit de autor):** la apăsări repetate se selecta textul (ex. explicația unui punct),
  ceea ce încurca blocurile. Reparat (cerința autorului): **nimic din blocuri nu se mai poate selecta, copia sau trage**
  (clasa `.no-select` în `index.css`, pusă de `BlockView` pe fiecare bloc; fără meniul „ține apăsat” pe iPhone;
  imaginile nu se mai pot trage). Verificat de teste.
- ✅ **„Refresh” la apăsarea pe un element (găsit de autor):** cauza era serverul local (`npm run dev`), care reîncărca pagina
  deschisă de fiecare dată când agentul modifica `eustiu.md` sau testele (se vede în jurnalul serverului). Nu apare pe site-ul
  publicat. Reparat: `vite.config.ts` ignoră acum `eustiu.md`, `Readme.md`, `tests/` și `dist/` în dezvoltare.
- ✅ **„Găsește pericolele” nu era evident pe telefon (găsit de autor, după publicare):** imaginea nu sugera că trebuie atinsă.
  Adăugat un îndemn („push to action”): peste imagine apare „👆 Atinge pericolele din imagine” (pe calculator: „Dă click pe…”),
  cu degetul animat, care dispare la prima atingere și nu o blochează; plus rândul „👆 Atinge obiectele din imagine care ți
  se par periculoase.” sub cerință. Verificat de test (îndemnul apare, textul e potrivit dispozitivului, dispare după atingere).
- ✅ **Adevărat/Fals pe telefon — „animație inversă” după răspuns (găsit de autor):** după glisare apărea cartonașul cu
  „Corect” și, o clipă mai târziu, încă o mișcare a aceluiași cartonaș. Cauze: după răspuns rulau revenirea lină din locul
  glisării + „pop”/„tremurat” + apariția animată a explicației; iar la „Următorul cartonaș” chenarul era refolosit și cartonașul
  nou „aluneca” înapoi din dreapta. Reparat (cerința autorului): **după răspuns cartonașul apare direct, fără nicio animație**;
  fiecare cartonaș e un element nou, care apare direct la locul lui. Rămân doar revenirea după o glisare scurtă (neterminată)
  și plecarea cartonașului la „Următorul cartonaș”. Verificat de test (fără animații / tranziții după răspuns).
- ✅ Formulare schimbată la cererea autorului (caseta „Atenție”, lecția de test): „Un stingător de casă golește în aproximativ
  10–15 secunde” → „Un stingător pentru locuință funcționează doar aproximativ 10–15 secunde, până se termină conținutul.”

#### Întrebări pentru mai târziu (Etapa 4)
- Ilustrațiile SVG sunt simple („flat”). Le păstrăm sau le înlocuim mai târziu (fotografii / alte ilustrații)?
- Blocurile extra (Ține apăsat, Înainte/După, Potrivește perechile) — la „Dacă rămâne timp”.
- Lecția de test și lecția „ulei aprins” se verifică / înlocuiesc când redactăm conținutul real.

### Etapa 5a / 5b — decizii (stabilite cu autorul pe 04.12.2026)
**De ce două părți:** autorul vrea ca planul și progresul să fie disponibile pe orice dispozitiv (telefon azi, calculator
mâine), deci e nevoie de bază de date online și conturi reale înainte de Plan. Decizia de stocare a fost mutată din etapa 7.

**5a — Supabase + conturi reale** (deciziile 23–26)
- Autorul creează proiectul Supabase (regiunea Europa, server în UE) și dă agentului **Project URL** + cheia **publishable / anon**
  (publică prin natura ei). Cheia **secret / service_role** nu ajunge niciodată la agent sau în cod.
- Conturi: email + parolă și Google (configurarea Google Cloud se face împreună, pas cu pas).
- Fără emailuri (confirmare / resetare) până în etapa 9 — motiv: serviciul inclus Supabase trimite doar 2 emailuri/oră și
  doar membrilor echipei; e nevoie de un serviciu propriu (de ex. Brevo sau domeniu propriu).
- În bază: doar datele utilizatorilor (profiluri, progres, rezultate scenarii, runde, Plan). Datele vechi din browser se șterg.

**5b — Planul meu** (deciziile 27–28)
- Adresa `/plan`, „Planul meu” în meniul principal (vizibil și fără cont) + card de invitație pe pagina principală.
- **Prima completare = ghid animat în 5 pași:** Contacte → Puncte de întâlnire → Trusă → Casa mea → Gata!, cu o „carte de
  plan” care se construiește pe ecran; la final confetti + cardul de portofel. **Apoi = panou** cu carduri și cercuri de
  progres pe secțiuni + procentul total (refolosit la scorul de pregătire, etapa 6). Ghidul se poate relua.
- **Contacte:** 112 fix, primul, cu puls; avatare cu inițiale colorate după relație (familie, prieten, vecin, medic, altul);
  apel cu o atingere (`tel:`); contact principal ⭐ (primul după 112). Secțiunea se poate sări.
- **Puncte de întâlnire:** tipurile „lângă casă” / „în afara cartierului”; județ → localitate din liste (toate cele ~13.850
  de localități, inclusiv satele; fișiere JSON pe județ, încărcate la cerere; sursa: `catalin87/baza-de-date-localitati-romania`,
  licență Unlicense, cu diacritice și coordonate); hartă OpenStreetMap (`leaflet` + `react-leaflet`) deschisă pe localitate,
  cu marcaj animat care se mută pe locul exact; căutare după adresă opțională (Nominatim), doar la apăsarea butonului,
  cu nota că adresa se trimite la OpenStreetMap.
- **Trusa = rucsacul care se umple:** lista recomandată de Fii Pregătit (cu sursă) + produse proprii; la bifare iconița
  „zboară” în rucsac, rucsacul se umflă, indicatorul crește; la 100% rucsacul se închide + confetti. Cantitate și dată de
  expirare (calendar sau butoane rapide +6 luni / +1 an / +2 ani).
- **Casa mea:** casă ilustrată cu robinetul de gaz, tabloul electric, robinetul de apă, stingătorul, ieșirile, locul trusei;
  fiecare loc completat se „aprinde”; legături către lecțiile Incendii / Cutremur.
- **Notă liberă** pe panou.
- **Memento expirare:** punct roșu pe „Planul meu” în meniu; pe panou „Expiră curând” (≤ 30 de zile, portocaliu) și
  „Expirate” (roșu); buton „Adaugă în calendar” (fișier `.ics`, Google / Apple Calendar, alertă cu 7 zile înainte),
  pentru un produs sau pentru toate.
- **Plan gata:** card de portofel (contacte + puncte de întâlnire + logo; imagine sau printare la mărimea unui card bancar)
  și printare completă A4 (inclusiv trusa).
- **Confidențialitate:** vezi decizia 27.
- Modelul `Plan` se extinde: `meetingPoints` primesc `type`, `county`, `locality`, `lat`, `lng`; câmp nou `home` (locurile
  din „Casa mea”); contactele primesc `isPrimary`.
- Accesibilitate: „mișcare redusă” oprește animațiile; totul se poate folosi din tastatură.
- Ordinea de lucru: date și salvare (inclusiv mutarea planului de test în cont) → contacte → trusă + memento → puncte de
  întâlnire + hartă → Casa mea → ghid + panou → card de portofel + printare → teste.

### Etapa 5a — ✅ finalizată (04.12.2026): Supabase + conturi reale

#### Modificări (Etapa 5a) — 04.12.2026
- **Supabase:** proiectul `eu-stiu` (server în UE), creat de autor. `supabase/schema.sql` (rulat o dată în SQL Editor):
  tabelele `profiles`, `lesson_progress`, `scenario_results`, `rounds`; reguli de acces RLS (fiecare utilizator doar
  rândurile lui; vizitatorii fără cont — rolul `anon` — fără acces); trigger care creează profilul la fiecare cont nou
  (numele din formular sau de la Google); funcția `delete_own_account()`. Rolul nu poate fi schimbat din site (doar numele).
- `src/config.ts`: Project URL + cheia publishable (publice prin natura lor). `src/lib/supabase.ts`: clientul
  (sesiunea în browser, PKCE la întoarcerea de la Google). Dependență nouă: `@supabase/supabase-js`.
- **Conturi:** `services/authService.ts` rescris pe Supabase Auth — email + parolă, Google (`signInWithOAuth`),
  ieșire doar de pe dispozitivul curent (`scope: 'local'`), ștergerea contului; mesajele de eroare traduse.
  Șterse: `UserRepository`, `SessionRepository`, hash-urile de admin (decizia 15 → 24) și funcțiile de parolă din
  `utils/crypto.ts`. Admin = `profiles.role` (setat din SQL Editor, adresa nu apare în cod). `ProfileRepository` nou.
- `context/AuthContext.tsx`: starea `ready` (sesiunea salvată + datele contului încărcate înainte de afișare),
  evenimentele Supabase (ieșire în alt tab, întoarcerea de la Google), `deleteAccount`.
- **Date:** `repositories/userData.ts` — datele contului se încarcă o dată la autentificare și se citesc din memorie;
  salvările pleacă în fundal, la rând pentru același rând din bază. `ProgressRepository`, `ScenarioResultRepository`,
  `RoundRepository` păstrează aceeași interfață, deci paginile nu s-au schimbat.
- **Interfață:** `LoadingScreen` (apare doar dacă încărcarea durează peste 0,4 s); `SyncBanner` (avertisment galben sub
  meniu dacă serverul nu răspunde); `GoogleButton` — „Continuă cu Google” pe autentificare și înregistrare (la
  înregistrare cu mențiunea educativă, decizia 16); `DeleteAccount` — „Șterge contul și toate datele” în Contul meu,
  cu confirmare; textul de la înregistrare: contul se păstrează online, pe orice dispozitiv. `RequireAuth` păstrează
  parametrii din adresă (eroarea de la Google ajunge pe pagina de autentificare).
- **Decizia 25:** `repositories/legacy.ts` șterge din browser conturile și progresul vechi (preferințele rămân).
- **Performanță:** paginile mari (lecție, simulator, cont, admin, 404) se descarcă doar când sunt deschise (`lazy` +
  `Suspense` în `Layout`); lista blocurilor interactive mutată în `blocks/interactive.ts` (sursa unică, folosită și de
  definițiile blocurilor), ca progresul să nu mai încarce componentele blocurilor. Fișierul principal: 704 → 479 KB
  (210 → 141 KB comprimat).
- **Teste:** verifică datele direct în bază (`db()` în `tests/helpers.mjs`, cu sesiunea contului de test); fără cont se
  verifică faptul că nu pleacă nicio scriere spre bază; test nou de siguranță (alt cont și un vizitator nu văd datele
  contului); test pentru ștergerea contului; conturile create de teste se șterg singure la final.
  Suita: 53 trecute, 0 picate, 3 sărite (rulează doar pe desktop / doar pe telefon).
- **Configurat de autor:** Supabase — „Confirm email” oprit, Site URL + Redirect URLs (GitHub Pages și localhost);
  Google Cloud — proiect „Eu Stiu”, client Web (origini GitHub Pages + localhost, redirect spre Supabase), aplicația
  publicată; Google activat în Supabase. Autentificarea cu Google testată de autor.

#### Probleme găsite (Etapa 5a)
- Testele cu cont picau cu „email rate limit exceeded”: „Confirm email” era încă pornit în Supabase → oprit de autor.
- După „Ieși din cont”, o reîncărcare rapidă te readucea în cont (sesiunea se ștergea abia după răspunsul serverului)
  → ieșire „locală”: sesiunea se șterge din browser înaintea cererii la server.
- Două salvări rapide ale aceleiași lecții puteau ajunge la server în ordine inversă (cea veche o suprascria pe cea
  nouă) → salvările aceluiași rând stau la rând (`persist` cu cheie).
- În instrucțiuni, adresa locală dată greșit (`/eu-stiu/`) → corect: `http://localhost:5173/`.

#### Întrebări pentru mai târziu (Etapa 5a)
- Pagina Google afișează „continue to vasyzjgdmhljmsfxcjgr.supabase.co”; pentru „Eu Știu!” e nevoie de domeniu
  propriu (etapa 9, împreună cu emailurile de confirmare / resetare).
- Planul gratuit Supabase pune proiectul pe pauză după 7 zile fără activitate; se repornește din panou.
- O salvare se poate pierde dacă tabul se închide în mai puțin de o secundă după un răspuns (risc mic).

### Etapa 10a — ✅ terminată (14.12.2026): 4 blocuri noi
- **Potrivește perechi** (`match`, `src/blocks/match/`): 3–6 perechi; atingi stânga, apoi dreapta (amestecată, niciodată
  în ordinea corectă); culoare + număr pe pereche; la verificare cele greșite se desfac; după 2 greșeli „Arată perechile”.
- **Sortează în categorii** (`sort`, `src/blocks/sort/`): 2–3 coșuri, 4–10 cartonașe; atingi cartonașul, apoi coșul;
  cele greșite se întorc în teanc. În editor, „Coșul corect” se alege din coșurile blocului (`optionIndex` caută acum
  lista și în bloc, nu doar în element — `BlockForm.tsx`).
- **Înainte / după** (`compare`, `src/blocks/compare/`): două imagini suprapuse, glisor pe imagine + bară `range`
  (tastatură); **neinteractiv** (nu contează la terminare).
- **Mini-scenariu** (`choice`, `src/blocks/choice/`): o situație, 2–4 variante (exact una bună) cu consecință, „De ce?”;
  o singură alegere; la greșeală arată și varianta bună.
- Lecția-exemplu **„Prize și prelungitoare”** (Incendii, `src/data/lessons/prize-si-prelungitoare.json`) cu toate patru;
  ilustrațiile `public/ilustratii/prelungitor-inainte.svg` / `-dupa.svg`. Căutarea indexează textul blocurilor noi.
- Reparat: în editorul de lecții, „+ Capitol” stătea în `tablist` (axe: aria-required-children).
- Teste: „Lecție: blocurile noi …”, „Editor: blocurile noi …”; numărătorile Incendii actualizate (3 lecții).
  `checkLayoutAndA11y` spune acum și elementul cu problema.

### Etapa 9b — ✅ terminată (14.12.2026): Calitate
- `.github/workflows/deploy.yml`: job `test` (Chrome de pe runner, `CHROME_PATH`, fonturi emoji, TZ București) între
  build și deploy — site-ul se publică doar dacă trec toate testele. Prima rulare: la publicarea din 14.12.2026.
- Accesibilitate: axe cu `wcag21a/aa` + `wcag22aa`; audit de tastatură (15 pagini × 2) — reparate: blocurile ascunse
  până la scroll primesc focus (`.reveal:focus-within`), fără `autoFocus` pe butonul de start al Planului, căsuțe de
  bifat de 24 px. Căutarea păstrează intenționat focusul în câmpul de căutare.
- Culorile nedefinite (`navy-400`, `navy-600`, `accent-200`, `accent-300`) — definite în `src/index.css`.
- `Readme.md` final (cerințele cursului → implementare + fișiere, etapele, lucrul cu AI), capturi în `docs/capturi/`.

### Etapa 9a — ✅ terminată (14.12.2026): Securitate și conturi

#### Decizii (planul confirmat de autor pe 10.12.2026)
- **React Router 7** (repară GHSA-wrjc-x8rr-h8h6); suita completă de teste după trecere.
- **„Am uitat parola”:** link pe pagina de autentificare → pagină cu adresa de email → animație „plicul pleacă” + sfatul
  cu Spam. Același mesaj indiferent dacă adresa are cont (nu se poate afla cine are cont). Linkul din email → pagina
  **„Alege o parolă nouă”** (indicator de putere, afișare parolă) → intri direct în cont.
- **„Schimbă parola”** în Contul meu: parola actuală + cea nouă (indicator de putere). Conturile Google: mesaj că parola
  se schimbă din contul Google.
- **Pagina de confidențialitate** (`/confidentialitate`): întrebări + răspunsuri simple (ce date, unde — doar „Uniunea
  Europeană”, cine le vede, cum se șterg), limitele spuse cinstit; legată din subsol și prin text cu link sub butonul
  de înregistrare („Creând contul, ești de acord cu…”), fără bifă.
- **Emailuri prin Brevo** (decizia 40): autorul face setările ghidat pas cu pas (Gmail dedicat, Brevo, SMTP în Supabase,
  adresa paginii „Parolă nouă” la adresele permise); agentul scrie șablonul în română, cu logo și buton portocaliu.
  „Confirm email” rămâne oprit. Ordinea: întâi codul + verificarea locală a autorului, apoi setările Brevo.
- **Teste:** paginile noi, „Schimbă parola” cu un cont real de test, pagina de confidențialitate; primirea emailului o
  verifică autorul. La final: build, suita completă, Chrome desktop + telefon, capturi pentru clip, documentele.

#### Modificări (Etapa 9a) — 10.12.2026
- **React Router 7:** pachetul `react-router` (în locul lui `react-router-dom` 6); importurile schimbate în tot `src/`,
  scoase setările de compatibilitate (`future`) din `main.tsx`. `npm audit`: alerta de securitate a dispărut; rămân 2
  moderate doar în `@tailwindcss/typography` (unealtă de build). Unealta de test: `puppeteer-core` 24 → 26 (avea alerte).
- **Conturi (`authService.ts`):** `requestPasswordReset` (același răspuns pentru orice adresă; doar limita de emailuri și
  lipsa internetului se spun), `verifyRecoveryLink` (`verifyOtp` cu `token_hash`, merge pe orice dispozitiv),
  `setPassword`, `changePassword` (verifică întâi parola actuală). Mesaje noi: parolă identică, link expirat, sesiune
  expirată, orice răspuns 429. `PublicUser.hasPassword` (false = cont doar cu Google). În `AuthContext`: `openRecoveryLink`.
- **Pagini noi:** `/am-uitat-parola` (`ForgotPasswordPage.tsx`: adresa preluată din autentificare sau din cont, plicul
  care pleacă → cutia poștală, sfaturi Spam / o oră / alt dispozitiv, „Trimite din nou” după 60 s, „Am greșit adresa”),
  `/parola-noua` (`NewPasswordPage.tsx`: verifică linkul o singură dată, îl scoate din bara de adrese; fără link valid nu
  arată formularul; la final bifă + confetti + „Mergi la contul meu”), `/confidentialitate` (`PrivacyPage.tsx`: 3 carduri
  „Fără reclame / Nu dăm datele / Ștergi tot”, „Ce date am eu?” cu tab-uri Fără cont / Cont cu email / Cont cu Google,
  9 întrebări deschise la clic). Rutele noi au și fișierele lor în `dist/` (`static-routes.mjs`).
- **Componente noi:** `PasswordStrength.tsx` (bară în 4 segmente + sfat; parolele des folosite sunt „slabe” oricât de
  lungi), `ChangePassword.tsx` (secțiunea „🔑 Parola” din Contul meu, `#parola`). Animații noi: `fly-away`, `land`.
- **Legături:** „Am uitat parola” sub câmpul de parolă la autentificare; la înregistrare, text cu link spre
  confidențialitate (și în nota de la Google); „Confidențialitate” în subsol.
- **Corecturi de text:** caseta „Cum îmi sunt protejate datele?” (Planul meu) nu mai promite planul criptat pe telefon
  (decizia 39); „Șterge contul” spune acum că se șterg și insignele și Planul (așa era deja în bază).
- **Email:** șablonul `supabase/email/resetare-parola.html` (logo, buton portocaliu, „nu tu ai cerut?”, linkul de
  rezervă) + `public/email/logo.png` (iconița logo-ului, 128 px, pentru aplicațiile de email care nu afișează SVG).
- **Teste:** 4 noi — „Am uitat parola” (serverul simulat: adresa trimisă, adresa de întoarcere, mesajul neutru, limita
  de emailuri), linkul din email (fără link / expirat / valid → parola chiar se schimbă), „Schimbă parola” (parola
  actuală greșită, apoi schimbarea reală), confidențialitate (linkuri, tab-uri, „Uniunea Europeană”). Paginile noi
  intră și în verificarea de accesibilitate. Rezultat: **87 trecute, 0 picate, 5 sărite** (desktop + telefon).

#### Probleme găsite și rezolvate
- Puppeteer 26 nu mai înțelege `click({ clickCount: 3 })` (selectarea textului dintr-un câmp) → `click({ count: 3 })`;
  altfel textul nou se adăuga la cel vechi (picase și testul vechi „Cont”).
- Pe telefon, adresa de email se rupea în mijloc („ana@exe / mplu.ro”) → se rupe doar dacă nu încape pe un rând.
- `role="tabpanel"` pus direct pe listă strica lista pentru cititoarele de ecran → mutat pe un element care o cuprinde.
- Supabase trimite codul erorii în `error_code` (nu `code`) la răspunsurile vechi → mesajele se bazează și pe statusul 429.
- O rulare a suitei a lovit limita de autentificări Supabase; a doua rulare a trecut.

#### Ajustări după verificarea autorului (10.12.2026)
- „Am uitat parola” cu contul deschis trimitea la „Autentifică-te” (găsit de autor). Acum, în cont: textul spune că
  rămâi în cont, sfatul despre Google dispare, „Ți-ai amintit? **Schimb-o din Contul meu**” duce la `/cont#parola`
  (pagina coboară la secțiune și formularul e deja deschis), iar după trimitere „← Înapoi la Contul meu”. Testul
  „Schimbă parola” verifică și acest drum.
- Serverul local îl pornește de acum agentul (vezi „Mod de lucru”).

#### Bug-uri găsite de autor pe telefon (10.12.2026) — rezolvate (variantele recomandate, alese de autor)
- **„Găsește pericolele”:** îndemnul din mijlocul imaginii acoperea pericolele, iar atingerea care îl închidea era
  numărată „Nu e aici”. Acum îndemnul stă într-o bandă jos pe imagine, dispare singur după 3 s, iar cât e afișat o
  atingere pe lângă pericole doar îl închide (una pe un pericol îl și găsește). **Zone de atingere mai mari** decât
  cercul desenat: pe ecran tactil de 1,4× raza (minim 28 px), cu mouse-ul 1,15× (minim 18 px); la două zone
  suprapuse câștigă pericolul cel mai apropiat. Cercurile desenate și editorul nu se schimbă.
- **„Capitolul următor”:** pagina derula înainte ca noul capitol să apară, așa că pe telefon se vedea întâi finalul
  paginii. Acum, după afișare, pagina sare direct (fără animație) la începutul noului capitol (`LessonPage.tsx`).
- **Meniul:** butoanele de cont ies în evidență — fără cont: „Autentificare” cu contur portocaliu + „Creează cont”
  plin; cu cont: „👤 Contul meu” cu contur portocaliu + „Deconectează-te” (fost „Ieși”) cu contur roșiatic și iconiță
  de ieșire. Pe telefon stau jos, despărțite printr-o linie. Meniul complet apare de la 1280 px (la 1024 px, cu
  „Admin”, textele se rupeau pe două rânduri); sub această lățime, meniul cu buton.
  **Ajustat la cererea autorului („prea stridente”, „gentle dar premium”, la alegerea agentului):** contur de 1 px,
  semi-transparent, fundal ușor „de sticlă”; culoarea doar pe iconițe (👤 portocaliu, ieșire roz); „Creează cont”
  rămâne singurul buton plin, cu degradeu fin și umbră discretă.
- **Pagina de confidențialitate (cerut de autor):** secțiuni noi „📚 De unde vin informațiile” (Fii Pregătit / DSU,
  IGSU, Poliția Română, Crucea Roșie Română, DNSC — sursele citate efectiv în lecții, cu linkuri + „«Eu Știu!» te
  pregătește, nu te certifică”: scenariile nu înlocuiesc instruirea oficială) și „112 — În caz de urgență reală”
  (siguranța ta întâi, sună la 112 — gratuit, din orice rețea, fără credit —, ce spui dispecerului, urmezi indicațiile
  și RO-ALERT, SMS la 113 pentru persoanele cu deficiențe de auz sau de vorbire, fiipregatit.ro).
- **„Te pregătește, nu te certifică” și în alte locuri (ales de autor):** bandă discretă pe pagina principală, sub
  „Cum funcționează” (+ „De unde vin informațiile →”), și o notă în rezumatul rundei de scenarii
  (`components/PrepNote.tsx`). Pe pagina **Categorii**, jos: cardul „Un proiect de informare, nu un serviciu de urgență”
  („Nu suntem experți autorizați și nu ținem locul autorităților” + Din surse oficiale / Pentru pregătire / În
  realitate). **Decizia autorului:** fără îndemnuri de tipul „sună la 112” și fără butoane de apel în afara paginii de
  confidențialitate (risc de apel din greșeală; mesajul e că doar informăm, nu că suntem experți); pătratul „112” e
  decorativ, iar cardul e albastru-închis, nu roșu. Secțiunile de la confidențialitate au adrese directe:
  `/confidentialitate#surse`, `#urgenta`.
- **Lecția Cutremurul:** „pot urma replici” explicat: „alte cutremure, de obicei mai slabe, care pot veni în
  minutele, orele sau chiar zilele următoare și pot dărâma ce a fost deja slăbit” (data lecției: 10.12.2026).
- **Teste:** „Găsește pericolele” verifică acum că atingerea care închide îndemnul nu e o greșeală și că o atingere
  chiar în afara cercului perdelei o găsește; test nou pentru saltul la începutul capitolului.

#### Brevo și emailurile (14.12.2026)
- **Brevo Free** (300 emailuri/zi), expeditorul `contact.eustiu@gmail.com` (adresa de contact a proiectului, publică).
  Brevo **rescrie expeditorul** în `contact.eustiu@<cont>.brevosend.com` (regulile Gmail pentru adrese @gmail.com):
  poza de profil Google nu apare lângă nume; răspunsurile ajung tot la contact.eustiu@gmail.com. Gmail arată
  „Dezabonează-te” (antet adăugat de Brevo). Domeniu propriu (ex. `eustiu.ro`) = varianta de mai târziu, dacă
  proiectul continuă (decizia autorului: rămânem așa).
- Supabase → Authentication → Emails: **SMTP** `smtp-relay.brevo.com:587` (login + cheia SMTP doar în Supabase),
  interval 60 s; șabloane (toate în `supabase/email/`, același stil, cu logo):
  - **Reset password** ← `resetare-parola.html` (fără fraza cu 112, la cererea autorului);
  - **Security notifications → Password changed** ← `parola-schimbata.html` (anunț după orice schimbare de parolă);
  - **Magic link** ← `confirmare-stergere.html` — site-ul folosește linkul magic DOAR pentru confirmarea ștergerii.
- Linkurile din emailuri duc pe site-ul de pe care s-a făcut cererea (pe localhost → localhost).
- Logo pentru conturi/profil: `Documents/eu-stiu-logo/` (1024 px, în afara proiectului).

#### Contact și „Cere ștergerea datelor” (14.12.2026)
- Finalul paginii de confidențialitate (`#stergere`, discret): adresa de contact + panoul „Cere ștergerea datelor”
  (`src/components/DataDeletionRequest.tsx`): email + bifa „Înțeleg…” → `signInWithOtp` cu `shouldCreateUser: false`
  și linkul spre `/stergere-date`; mesaj neutru pentru orice adresă (nu se află cine are cont).
- **De ce nu șterge direct după adresă:** oricine ar putea șterge contul altcuiva. Linkul din email dovedește că adresa
  e a ta; pagina `/stergere-date` (`DataDeletionPage.tsx`) verifică linkul (`verifyOtp` tip `email`), cere încă o bifă
  și apoi șterge cu `delete_own_account`. Fără link valid nu șterge nimic.
- Teste: „Ștergerea datelor: …” (cerere, link, ștergere reală, contul nu mai există). `mockAuth` folosește acum
  priorități (mai multe pe aceeași pagină); `registerUser` întoarce `account.deleted` pentru testele care șterg singure.

### Etapa 7b — ✅ terminată (09.12.2026): Editorul de lecții, imagini, conținut exemplu

#### Decizii (planul confirmat de autor pe 09.12.2026)
- Capitole + „+ Adaugă bloc” (cele 7 tipuri), mutare prin tragere și ↑↓, duplicare, ștergere; formulare generate din
  `fields` (decizia 36); previzualizare live a capitolului; imagini încărcate în Supabase Storage (decizia 37); click pe
  imagine pentru zonele „Găsește pericolele” / punctele „Imaginii adnotate”.
- La final, la cererea autorului: lecții și scenarii exemplu în celelalte categorii (decizia 38).

#### Modificări (Etapa 7b) — 09.12.2026
- **Baza de date:** `supabase/005-imagini.sql` (rulat de autor): dosarul public `continut` (max. 3 MB, WebP / JPEG / PNG);
  doar adminii încarcă, înlocuiesc, șterg și văd lista. Verificat: un vizitator e refuzat la încărcare.
- **Blocuri:** fiecare tip are `empty()` (blocul gol, pentru „+ Adaugă bloc”); câmpuri noi în descriere (`optionIndex`
  pentru varianta corectă la quiz, `imageFrom`, `radiusKey`, `itemLabel`); reguli mai stricte (variante unice, explicații).
- **Logică:** `services/lessonValidation.ts` (regulile de publicare ale unei lecții, cu mesaje pe fiecare bloc),
  `editorService.ts` (lecție nouă / duplicat, id-uri de bloc, scenariile legate de o lecție).
- **Interfață:** `pages/admin/LessonEditorPage.tsx` (capitole, blocuri trăgibile, previzualizare, pe telefon tab-uri
  „Editează / Previzualizare”), `components/admin/BlockForm.tsx` (formularul generat, liste, alegerea punctelor pe
  imagine), `ImageField.tsx` (încărcare + galerie), `repositories/ImageRepository.ts`. O lecție legată de scenarii
  publicate nu se poate retrage / arhiva. Rută: `admin/lectii/:id`.
- **Conținut exemplu:** 5 lecții (Cutremur, Accidente auto, Siguranță digitală, Conflict, Situații sociale) și 9 scenarii
  (acum 16), cu toate tipurile de blocuri; 2 ilustrații noi (`accident-rutier.svg`, `sms-phishing.svg`, și în galeria
  editorului); insignele „Șofer pregătit” 🚗, „Scut digital” 🛡️, „Spirit calm” 🕊️, „Mână de ajutor” 🤝 (alese de autor).
  Din rezumatul lecției „Bucătăria și stingătorul” s-a scos fraza „Lecție provizorie, pentru testarea blocurilor interactive.”
- **Teste:** nou — un admin creează de la zero o lecție (text, quiz, pericole cu imagine încărcată și punct ales cu click),
  o publică și o parcurge pe site; încărcarea unei imagini de un cont obișnuit e refuzată (baza reală). Testele care
  depindeau de numărul de scenarii au fost actualizate.

#### Probleme găsite și rezolvate
- În test, o imagine de 1×1 px nu se putea „nimeri” cu click-ul → serverul simulat servește acum ilustrația bucătăriei.
- Punctele adnotate de pe SMS acopereau textul → mutate pe marginea mesajului.

### Etapa 7a — ✅ terminată (09.12.2026): Editorul admin — categorii și scenarii

#### Decizii (stabilite cu autorul pe 09.12.2026)
- Variantele recomandate: panou + liste, Ciornă + Publică, arhivare + ștergere definitivă, formular cu previzualizare live,
  capitole + blocuri trăgibile (7b), imagini încărcate din editor (7b). Eticheta „de test” scoasă de pe site.
- **Varianta combinată** (decizia 33), cerută de autor: editorul trebuie să existe și să meargă perfect, dar conținutul
  proiectului rămâne în fișiere. Stări și insigne: deciziile 34–35.
- Împărțire: **7a** = baza de date, panoul, categoriile (cu insigne) și scenariile; **7b** = lecțiile și imaginile.

#### Modificări (Etapa 7a) — 09.12.2026
- **Baza de date:** `supabase/004-continut.sql` (rulat de autor): tabelul `content_items` (`id`, `kind`, `status`, `data`
  = obiectul întreg, în forma din `src/data`, `sort_order`, date), adresă unică pe tip, funcția `is_admin()`. RLS: toți
  citesc doar ce e publicat; adminii văd tot și sunt singurii care scriu; ștergerea doar din arhivă. Verificat: un
  vizitator nu poate scrie (401), `is_admin()` = false.
- **Date:** `repositories/contentStore.ts` (proiect + publicat din editor; copie în browser `eustiu.editorContent`;
  App așteaptă la pornire cel mult 4 s; reîncărcare după publicare), `repositories/AdminContentRepository.ts`.
  `seed.ts` nu mai copiază conținutul în browser (copiile vechi se șterg, `legacy.ts`). `hooks/useContentVersion.ts`.
- **Logică:** `services/contentValidation.ts` (regulile câmpurilor, mesaje în română, verificarea formei la încărcare),
  `services/editorService.ts` (lista unificată, element nou / duplicat, contextul verificărilor, id-ul insignei).
- **Interfață:** `pages/admin/` (AdminPage, CategoryEditorPage, ScenarioEditorPage), `components/admin/` (câmpuri,
  stări, confirmări, avertisment pentru modificări nesalvate, EmojiPicker, EditorFrame, `useContentEditor`).
  `BadgeGrid` exportă `BadgeMedal` / `LockedBadge` (previzualizarea insignei). Rute: `admin/scenarii/:id`, `admin/categorii/:id`.
- **Scos:** `isDraft`, `DraftBadge`; lecția „Lecție de test: bucătăria și stingătorul” se numește acum „Bucătăria și stingătorul”.
- **Teste:** în test, „serverul” conținutului e simulat în memorie (`useContentBackend` în `helpers.mjs`), ca baza reală să
  nu se atingă. Noi: un admin creează de la zero categorie + insignă + scenariu → apar pe site, în scor, căutare și insigne;
  arhivare, ștergere, „Duplică în editor” identic; un cont obișnuit și un vizitator nu pot scrie și nu văd ciornele (baza reală).

#### Probleme găsite și rezolvate
- După prima salvare, adresa trece de la `/nou` la `/<id>` și pagina se montează din nou (plasa de siguranță din Layout
  depinde de adresă) → mesajul „Publicat” se pierdea; acum vine odată cu adresa nouă.

#### Ajustări după verificarea autorului (09.12.2026)
- „Ai modificări nesalvate” apare acum ca dialog al site-ului („Rămâi în editor” / „Ieși fără să salvezi”), nu ca fereastra
  browserului. Excepție inevitabilă: la închiderea / reîncărcarea tab-ului, browserul permite doar mesajul lui.

### Etapa 6 — ✅ terminată (09.12.2026): Progresul meu, insigne, căutare

#### Decizii (stabilite cu autorul pe 08.12.2026; toate variantele recomandate)
- **Scorul de pregătire** (decizia 29): calculat la fiecare afișare, nu stocat. Scenarii 50% (corect = 1 punct, încercat
  dar greșit / timp expirat = 0,5), lecții terminate 25%, procentul Planului 25%. Se raportează la tot conținutul existent:
  conținutul nou îl scade puțin (explicat pe pagină).
- **Pagina:** „Progresul meu” (`/progres`, în meniu, și pentru vizitatori). „Contul meu”: rezumat (inel mic + ultimele
  insigne) în locul secțiunii „În curând aici”.
- **Efect „WOW”:** inel animat cu cifra care crește, insigne câștigate care strălucesc, cele blocate în gri cu
  „mai ai X pași”, anunț „Insignă nouă!” cu confetti. Totul oprit la „mișcare redusă”.
- **Grafice (Recharts):** evoluția (% corect pe rundă, cu linia-țintă 80%), progres pe categorii, timp de reacție mediu
  pe categorii. Fiecare are o stare goală cu buton și un rezumat pentru cititoarele de ecran.
- **„Următorul pas”:** 1–3 sfaturi în ordinea importanței (rucsac expirat → scenarii greșite → scenarii neîncercate →
  Plan incomplet → lecții), cu buton direct. Mesajul de lângă scor nu laudă un scor slab.
- **Insigne (12)** (decizia 30): Primul pas 🎯, Cititor atent 📘, Fără greșeală ✅ (rundă ≥ 3 scenarii, toate corecte),
  Reacție rapidă ⚡ (corect în < 5 s), Nu renunț 🔁 (un scenariu greșit înainte, rezolvat acum), Stăpân pe foc 🔥,
  Pregătit la cutremur 🌍, Contacte gata 📞 (≥ 2), Știu unde ne întâlnim 📍, Rucsac pregătit 🎒 (tot bifat, nimic expirat),
  Pregătit 🏆 (scor ≥ 80%), Evacuare reușită 🛟 (pagina 404, insignă-surpriză).
- **Căutare** (`/cautare`, lupa din meniu): lecții + scenarii (titlu, rezumat, tot textul blocurilor), fără diacritice și
  fără litere mari, cuvântul evidențiat, filtre categorie / tip / dificultate / status, totul în adresă (link trimisibil).

#### Decizii luate pe parcurs (09.12.2026)
- **Insignele au tabelul lor** (`supabase/003-insigne.sql`, rulat de autor): o insignă câștigată rămâne câștigată (ex.
  „Pregătit” nu se pierde când apare conținut nou și scorul scade).
- **Insignele de categorie stau în datele categoriei** (câmpul `badge`: `id`, `title`, `icon` în `categories.json`), nu în
  cod. Autorul a respins insignele generate automat („Expert: …”): **numele se aleg de mână, în același stil**. În etapa 7,
  editorul îi dă autorului câmpurile „Numele insignei” și „Iconița” la categorie; fără nume = fără insignă.
- **Tot conținutul trebuie să se poată crea identic din editor** (cerința autorului): scorul, insignele, graficele și căutarea
  citesc conținutul prin repository-uri, fără liste în cod. Testul „conținut nou (ca din editor)” verifică asta.
- **Anunțul de insignă stă sus**, sub meniu (jos acoperea variantele din simulator); „Nu renunț” se acordă la finalul rundei.
- **Meniul de sus** trece în „hamburger” sub 1024 px (lg), pentru că are mai multe elemente.
- **Locul serverului:** doar „Uniunea Europeană”, fără țară (cerința autorului, reamintită; vezi decizia 32).

#### Modificări (Etapa 6) — 08–09.12.2026
- **Baza de date:** `supabase/003-insigne.sql` — tabelul `achievements` (`user_id`, `badge_id` ≤ 40 caractere, `earned_at`),
  RLS „doar titularul”, fără acces pentru vizitatori (verificat în test), șters odată cu contul.
- **Varianta de test fără cont** (decizia 31): `repositories/userData.ts` (`GUEST_ID`, `guestData` în cheia
  `eustiu.guestProgress`, `waitForSaves`, `loadFailed`); repository-urile Progress / ScenarioResult / Round / Achievement
  scriu în browser pentru `GUEST_ID`. `services/guestProgress.ts` mută totul în cont la autentificare (rezultatul mai bun
  câștigă, blocurile se unesc, rundele nu se dublează); copia din browser se șterge doar după confirmarea serverului.
  `hooks/useLearner.ts` (cont sau `GUEST_ID`). Paginile Lecție, Exersează și Categorie folosesc acum și varianta de test.
- **Logică:** `services/readinessService.ts` (snapshot, scor, pe categorii, istoric runde, sfaturi, mesaje),
  `services/badgeService.ts` (definiții, verificare, acordare, anunț), `services/searchService.ts` (index, căutare fără
  diacritice, fragment, evidențiere). `scenarioService.recordAnswer` întoarce acum dacă e o „revenire” (Nu renunț).
- **Interfață:** `pages/ProgressPage.tsx`, `pages/SearchPage.tsx`, `components/progress/` (ScoreRing + MiniRing,
  ProgressCharts, BadgeGrid), `components/BadgeToast.tsx` (în Layout; verifică insignele la schimbarea paginii, a contului
  sau a Planului), `hooks/useScrollToHash.ts`, `utils/motion.ts`. Header: lupă + „Progresul meu”. AccountPage: rezumat.
  NotFoundPage: salvează „Evacuare reușită”. AccountInvite / LessonPage: textele spun că fără cont se salvează temporar.
- **Rute directe:** `progres` și `cautare` adăugate în `scripts/static-routes.mjs`. Dependență nouă: `recharts` 2.15.
- **Teste:** 7 teste noi (progres fără cont, rundă + anunț, 404, mutarea în cont + baza de date, căutare, conținut nou
  ca din editor) + paginile noi în lista „Pagini”; testele vechi „fără cont nu se salvează” → „se salvează doar în browser”.

#### Probleme găsite și rezolvate
- Anunțul de insignă (jos) acoperea variantele de răspuns din simulator → mutat sus.
- Căutarea pierdea litere la scris rapid (fiecare literă schimba adresa) → textul se ține în pagină, adresa îl urmează.
- Pe telefon, filtrele ocupau jumătate de ecran → câte un rând derulabil; evidențierea rupea cuvintele; fragmentul începea
  în mijlocul unui cuvânt; timpul de reacție de 0 s nu avea bară.
- Teste fragile reparate: „produse expirate” calcula datele în UTC (pica între 00:00 și 02:00 ora României); „cont cu plan
  + plan de test” aștepta „rețea liniștită” → acum așteaptă confirmarea salvării Planului.
- După rularea SQL-ului, un tab deschis dinainte arăta „Nu ne-am putut conecta la server” → dispare la reîncărcare.
- Pagina Planului spunea „(în Irlanda)” → scos de pe site și din documente.
- De urmărit: fișierul principal JS are ~508 kB (avertisment de mărime la build, nu eroare).


### Etapa 5b — ✅ finalizată (04.12.2026): Planul meu

#### Modificări (Etapa 5b) — 04.12.2026
- **Baza de date:** `supabase/002-plan.sql` (rulat de autor): tabelul `plans` — un rând pe cont, tot planul într-un câmp
  JSON, reguli RLS (doar titularul), fără acces pentru vizitatori, șters automat odată cu contul, limită de mărime 200 KB.
- **Date și logică:** `types/plan.ts` (modelul extins: `meetingPoints` cu `type`, `county`, `locality`, `lat`, `lng`;
  `home`; `isPrimary` la contacte; `wizardDone`); `data/plan.ts` (lista rucsacului — 25 de produse în 5 grupe, după ghidul
  Fii Pregătit „Rucsacul de urgență”; cele două puncte de întâlnire și sfaturile din ghidul „Elaborează și exersează un plan
  de urgență”; relațiile; locurile din „Casa mea”; pragul de 30 de zile); `services/planService.ts` (plan gol, verificarea
  datelor salvate, progresul pe secțiuni, expirări, fișierul `.ics`); `services/planStore.ts` (starea comună: cont / test,
  mutarea planului de test, alegerea la conflict); `repositories/PlanRepository.ts` (cont: salvare grupată după 0,7 s,
  trimisă imediat la ieșirea din pagină; test: localStorage `eustiu.guestPlan`); `repositories/LocalityRepository.ts`.
- **Localități:** `scripts/build-localities.mjs` → `public/localitati/` (42 de județe, 13.851 de localități cu diacritice
  corecte și coordonate; un fișier pe județ, descărcat la cerere). Sursa: `catalin87/baza-de-date-localitati-romania` (Unlicense).
- **Interfață** (`pages/PlanPage.tsx`, `components/plan/`): ghidul cu introducere și 4 pași + final (`PlanWizard`), „cartea
  de plan” care se construiește alături (`PlanBook`), panoul cu cercuri de progres și editare pe loc (`PlanDashboard`,
  `ProgressRing`), contactele (`ContactsEditor`: 112 cu puls, avatare colorate, apel cu o atingere, ⭐ principal; ștergerea
  e în formularul de editare), punctele de întâlnire (`MeetingPointsEditor` + `MeetingMap`: județ → localitate cu căutare
  fără diacritice, hartă OpenStreetMap descărcată la cerere, marcaj care se trage / se mută cu o atingere, căutare opțională
  a adresei cu Nominatim, „Deschide în hărți”), rucsacul (`KitEditor` + `Backpack`: iconița „zboară” în rucsac, rucsacul se
  umflă și se umple, la 100% clapa se închide + confetti; cantitate, dată de expirare cu butoane rapide, produse proprii),
  „Casa mea” (`HomeEditor`: locurile se „aprind” pe casă, ferestrele se luminează la final), memento (punct roșu în meniu,
  „Ai produse expirate” / „Expiră curând”, „Adaugă în calendar”), cardul de portofel ca imagine (`walletCard.ts`, desenat pe
  canvas) și tipărirea cardului / a planului pe A4 (`PrintPlan`), transparența (`PrivacyNote`), bannerul de test
  (`GuestBanner`), alegerea între două planuri (`ConflictDialog`).
- **Site:** „Planul meu” în meniu (și fără cont), card pe pagina principală, link în Contul meu, ruta `/plan` (21 de rute
  statice). Animații noi în `index.css` (puls, umflare, strălucire, căderea marcajului), toate oprite la „mișcare redusă”.
- Dependențe noi: `leaflet`, `react-leaflet` (+ `@types/leaflet`).
- **Teste:** 5 teste noi (planul fără cont, punctele de întâlnire cu harta, expirările cu fișierul de calendar, mutarea în
  cont, alegerea între două planuri) + `/plan` în verificarea paginilor (accesibilitate). Suita: 62 trecute, 0 picate,
  4 sărite intenționat.

#### Ajustări după verificarea autorului (04.12.2026)
- **Explicația despre date** (`PrivacyNote`) rescrisă pe înțelesul oricui, ca întrebări și răspunsuri („Unde e păstrat?”,
  „Cine îl poate vedea?”, „Pot fi «furate» datele pe drum?”, „Le poate vedea cineva care lucrează la platformă?”, „Ce date
  trebuie să scriu?”, „Pot să-l șterg?”, plus harta și sfatul cu hârtia); butonul: „Cum îmi sunt protejate datele?”.
- **Locul serverului:** pe site și în documente se scrie doar „Uniunea Europeană”, fără țară sau oraș
  (cerința autorului, reamintită pe 09.12.2026).
- **Telefonul** (`utils/phone.ts`): câmpul păstrează doar cifre, spații și „+” la început (orice altceva tastat sau lipit
  dispare); acceptă numere românești (10 cifre, sau +40 + 9 cifre) și din străinătate (+prefix sau 00prefix, 8–15 cifre),
  cu mesaj clar pentru fiecare greșeală; numerele românești se aranjează (0722 123 456); linkul de apel transformă 00 în +.
- **Finalul ghidului și antetul panoului reacționează la plan** (`services/planFeedback.ts`): 5 niveluri (gol / început /
  jumătate / aproape / complet) cu emoji, titlu și text diferite; până la 3 sfaturi în ordinea importanței (produse expirate,
  contacte, puncte de întâlnire, „Casa mea”, rucsac, date de expirare lipsă), fiecare cu „Completează →” care duce direct
  la secțiune (`PlanTips`). Confetti doar de la 70% în sus și fără produse expirate; cardul de portofel apare doar dacă
  există contacte sau locuri de întâlnire.

#### Probleme găsite (Etapa 5b)
- Umplerea rucsacului era ascunsă de buzunar; pe telefon, cardurile contactelor aveau prea multe butoane; pe cardul de
  portofel, 112 se suprapunea peste „URGENȚE” → corectate după capturile din Chrome (desktop + telefon).
- Accesibilitate (axe): locurile de pe casă erau butoane în interiorul unei imagini → rămân doar scurtătură pentru mouse,
  câmpurile de text acoperă tastatura și cititoarele de ecran.
- Mutarea planului de test în cont: copia din browser se ștergea înaintea confirmării serverului (o reîncărcare rapidă
  putea pierde planul) → se șterge doar după confirmare; două planuri identice (mutare întreruptă) nu mai cer alegerea.
- Un plan început și redeschis pornea iar de la introducere → continuă direct cu pașii.
- Sursele aveau ș / ț cu sedilă → convertite în script.
- Testul „alegerea între două planuri” a picat de două ori, intermitent (trece singur și în suita completă de cele mai
  multe ori); pașii lui au acum etichete, ca la o nouă cădere să se vadă exact pasul. Cauză posibilă: limita Supabase de
  autentificări (~30 la 5 minute de pe aceeași adresă) — Authentication → Rate Limits.

#### Întrebări pentru mai târziu (Etapa 5b)
- O modificare a planului făcută cu mai puțin de o secundă înainte de închiderea paginii se poate pierde (risc mic).
- Planul intră în „scorul de pregătire” (etapa 6) prin procentul total (`planProgress`).
- Imaginile hărții vin de la OpenStreetMap (gratuit, cu atribuire); la trafic mare ar trebui un furnizor de hărți dedicat.

### Logo nou (30.11.2026, înainte de etapa 5)
- `BRANDING.md` adăugat în proiect (copiat identic din kit-ul autorului); iconițele kit-ului în `src/assets/brand/`.
- `components/Logo.tsx` rescris: mâna din kit (SVG inline) în locul bifei; textul „Eu Știu!” cu Plus Jakarta Sans 800
  (clasa `font-brand` din `index.css`); variante `dark` / `light`, mărimi `sm` / `md` / `lg`; `LogoMark` = doar iconița.
- Logo-ul apare în header (ca înainte) și acum și în footer (în locul textului simplu).
- `public/favicon.svg` înlocuit cu favicon-ul din kit (mâna albă pe portocaliu); apoi, la cererea autorului, cu varianta
  pe albastru închis (`#12203F`, mâna albă) — 30.11.2026.
- Dependență nouă: `@fontsource/plus-jakarta-sans` (doar grosimea 800, importată în `main.tsx`).
- **Inter inclus în proiect** (`@fontsource/inter`, grosimile 400–800): înainte fontul Inter era doar cerut în CSS, dar nu era
  încărcat, așa că textul apărea cu fontul sistemului (San Francisco / Segoe UI / Roboto) — arăta diferit de la un dispozitiv
  la altul. Acum arată identic peste tot.
- **`BRANDING.md` rescris** după aspectul real al platformei: logo (componenta, mărimi, culori, fișiere), paleta din
  `index.css`, culorile de stare, tipografia (Inter + Plus Jakarta Sans), butoanele, colțurile, umbrele, lățimile, iconițele
  (emoji), ilustrațiile, animațiile și accesibilitatea. Informațiile din kit care nu se aplică au fost înlocuite.

### Fundal alb la tragerea peste margine (30.11.2026, găsit de autor)
- Când pagina era trasă peste capăt (efectul „elastic” din Chrome/Safari), apărea fundal alb deasupra header-ului /
  sub footer. Reparat în `index.css`: efectul e oprit (`overscroll-behavior-y: none` pe `html` și `body`), iar fundalul din
  spate (`html`) e `navy-900`, culoarea header-ului, pentru browserele care îl arată totuși. Paginile păstrează fundalul
  deschis. În `index.html`: `<meta name="theme-color" content="#0b223d">` — bara browserului pe telefon are culoarea header-ului.

### Banner nou pe pagina principală + fără selecție de text pe tot site-ul (30.11.2026)
- **Banner (hero) refăcut** la cererea autorului („prea simplu”), fără video / animații grele — doar HTML/CSS/SVG.
  Au fost construite două variante pentru comparație („Ilustrație mare” și „Scenariu în acțiune”); autorul a ales
  **ilustrația**, cealaltă a fost ștearsă.
  - `components/hero/HeroIllustration.tsx` (nou): mâna din logo în centru, cu o lumină caldă în spate; cele 6 teme
    (iconița + numele scurt al categoriei, din datele categoriilor) pe o „orbită”, plutind ușor (`animate-float`, oprit la
    „mișcare redusă”); numele temelor se ascund pe ecrane foarte mici.
  - `HomePage.tsx`: fundal cu model discret de puncte + lumină caldă în colț; cardul 112 a devenit mai compact, sub ilustrație.
    Textul și butoanele din stânga au rămas neschimbate.
- **Fără selecție de text pe tot site-ul** (cerința autorului; înainte era doar în blocurile lecțiilor): `user-select: none`
  pe `body`, imaginile nu se mai pot trage, fără meniul „ține apăsat” pe iPhone. **Câmpurile de formular rămân selectabile**
  (altfel nu s-ar mai putea selecta / lipi textul scris). Testele verifică ambele lucruri.
  Limitare de știut: blochează evidențierea accidentală, dar nu e o protecție reală împotriva copierii (textul rămâne în
  codul paginii).

### Schimbare de poziționare (18.11.2026, după etapa 1)
Platforma devine una de pregătire prin scenarii ipotetice, cu Simulatorul de scenarii ca funcție principală (vezi SYSTEM, SCOPE, DECIZII 8–12).
Aplicat deja pe site: textele din Home (hero „Ghidurile îți spun ce să faci. «Eu Știu!» te pregătește să reacționezi”, buton „Începe să exersezi”, secțiunea
„Cum funcționează”), cele 6 categorii în ordinea importanței (2 noi, fără conținut încă: Conflict în public, Situații
sociale dificile), grilă pe 3 coloane; `Readme.md` actualizat.
**Roadmap-ul de mai sus a fost gândit pentru începutul semestrului și nu mai poate fi respectat.** Autorul mai are
~7 săptămâni: la începutul sesiunii următoare îl replanificăm împreună (→ ✅ replanificat 29.11.2026) (prioritate: auth → simulator → teorie interactivă →
plan de urgență → dashboard → admin).
