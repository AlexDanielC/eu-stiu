# Platforma „Eu Știu!”

> **Ghidurile îți spun ce să faci. „Eu Știu!” te pregătește să reacționezi.**

**Site-ul publicat:** https://alexdanielc.github.io/eu-stiu/

Proiect final la disciplina **„Programare asistată de Inteligența Artificială”**, Universitatea de Vest din Timișoara.
Autor: **Alex Daniel Chișea**.

„Eu Știu!” este o platformă web gratuită, în limba română, despre cum să reacționezi corect când contează: incendii,
cutremure, accidente rutiere, înșelătorii online, conflicte în public sau situații sociale dificile.

Funcția principală e **simulatorul de scenarii**. Treci prin situații ipotetice, inspirate din viața reală, și alegi
ce ai face dintre 3–4 variante, contra cronometru. Vezi imediat consecința alegerii tale, apoi primești un scor.
**Lecțiile** scurte, vizuale și interactive pregătesc scenariile, iar informațiile pornesc de la surse oficiale.
Utilizatorii își urmăresc **scorul de pregătire**, câștigă **insigne** și își construiesc **planul de urgență al
familiei**: contacte, puncte de întâlnire și un rucsac de urgență, cu memento pentru produsele care expiră.

Platforma nu copiază **Fii Pregătit**, platforma Departamentului pentru Situații de Urgență (DSU), ci o completează.
Ghidurile oficiale sunt citate ca surse, iar „Eu Știu!” adaugă exercițiul practic.
**„Eu Știu!” te pregătește, nu te certifică:** nu înlocuiește instruirea oficială și nu e un serviciu de urgență.

<p align="center">
  <img src="docs/capturi/desktop-01-acasa.png" alt="Pagina principală pe calculator" width="68%">
  <img src="docs/capturi/telefon-01-acasa.png" alt="Pagina principală pe telefon" width="22%">
</p>

---

## Cuprins

1. [Ce poate face un utilizator](#1-ce-poate-face-un-utilizator)
2. [Cerințele cursului și cum sunt îndeplinite](#2-cerințele-cursului-și-cum-sunt-îndeplinite)
3. [Ce am făcut, etapă cu etapă](#3-ce-am-făcut-etapă-cu-etapă)
4. [Tehnologii și arhitectură](#4-tehnologii-și-arhitectură)
5. [Siguranță, date personale și accesibilitate](#5-siguranță-date-personale-și-accesibilitate)
6. [Teste automate și publicare](#6-teste-automate-și-publicare)
7. [Cum am lucrat cu inteligența artificială](#7-cum-am-lucrat-cu-inteligența-artificială)
8. [Cum pornești proiectul](#8-cum-pornești-proiectul)
9. [Documentația proiectului](#9-documentația-proiectului)

---

## 1. Ce poate face un utilizator

| Funcție | Ce înseamnă pe site |
|---|---|
| **Simulatorul de scenarii** | Runde de 5 scenarii pe categorie sau „Scenarii aleatorii”. Fiecare are 3–4 variante, un cronometru și feedback cu consecința fiecărei alegeri și „De ce?”. Timpul expirat contează ca greșeală, pentru că și ezitarea are o consecință. Mai există „Exersează doar ce ai greșit” și „Reia runda”. Cronometrul se oprește cât ești în alt tab, iar pe telefon poți primi vibrații. |
| **Lecții interactive** | Capitole construite din 11 tipuri de blocuri: Text, Reține, Quiz, Ordonează pașii, Adevărat / Fals (cu glisare), Găsește pericolele din imagine, Imagine adnotată, Potrivește perechi, Sortează în categorii, Înainte / după (glisor) și Mini-scenariu. Ai progres pe capitole, confetti la final și surse la fiecare lecție. |
| **Planul meu** | Un ghid în 4 pași: contacte (112 mereu primul, apel cu o atingere), puncte de întâlnire pe hartă (toate localitățile din țară), rucsacul de urgență după lista Fii Pregătit (cu date de expirare), „Casa mea” (robineți, tablou electric, ieșiri) pe o casă ilustrată, memento pentru produsele care expiră (și în calendar), card de portofel și planul complet pe A4. |
| **Progresul meu** | Scorul de pregătire (50% scenarii, 25% lecții, 25% plan), „Următorul pas” cu sfaturi concrete, grafice cu evoluția pe runde, progresul pe categorii și timpul de reacție, plus 16 insigne cu nume alese de mână. |
| **Căutare** | Caută în lecții și scenarii fără să conteze diacriticele, cu filtre pe categorie, tip, dificultate și status (nou / în curs / terminat). |
| **Conturi** | Înregistrare și autentificare cu email și parolă sau cu Google, „Am uitat parola” (link pe email care merge și pe alt dispozitiv), „Schimbă parola”, „Șterge contul și toate datele”. Se poate folosi și **fără cont**: progresul stă temporar în browser și se mută automat în cont la înregistrare. |
| **Confidențialitate** | O pagină pe limba oricui: ce date păstrăm, unde, cine le vede, cum le ștergi, de unde vin informațiile și ce faci într-o urgență reală. La final ai contactul și formularul „Cere ștergerea datelor” (cu confirmare pe email). |
| **Editorul admin** | Doar pentru admini. Categorii (cu insignă proprie), scenarii și lecții create direct de pe site, cu previzualizare pe loc, ciorne, publicare, arhivă și imagini încărcate. Ce publici apare imediat în scor, căutare și insigne. |
| **Pagina 404** | Un mini-scenariu glumeț, cu insigna „Evacuare reușită”. |

<p align="center">
  <img src="docs/capturi/desktop-06-simulator.png" alt="Simulatorul de scenarii" width="49%">
  <img src="docs/capturi/desktop-04-lectie.png" alt="O lecție interactivă" width="49%">
</p>
<p align="center">
  <img src="docs/capturi/desktop-08-progres.png" alt="Progresul meu: scorul de pregătire și graficele" width="49%">
  <img src="docs/capturi/desktop-07-plan.png" alt="Planul meu de urgență" width="49%">
</p>

---

## 2. Cerințele cursului și cum sunt îndeplinite

| Cerința | Cum e îndeplinită | Unde se vede în cod |
|---|---|---|
| **User authentication** (autentificare) | Conturi reale prin **Supabase Auth**: înregistrare, autentificare și ieșire cu email și parolă, plus **„Continuă cu Google”** (OAuth, cu PKCE). Roluri `user` și `admin`: paginile de admin sunt închise pentru ceilalți, iar regula e verificată și în baza de date. Mai sunt: resetarea parolei prin email (Brevo), schimbarea parolei cu parola actuală, indicatorul de putere a parolei, ștergerea contului. | `src/services/authService.ts`, `src/context/AuthContext.tsx`, `src/components/RequireAuth.tsx`, `src/pages/LoginPage.tsx`, `RegisterPage.tsx`, `ForgotPasswordPage.tsx`, `NewPasswordPage.tsx` |
| **Database operations** (baza de date) | **PostgreSQL în Supabase**, cu server în Uniunea Europeană. Are 7 tabele (`profiles`, `lesson_progress`, `scenario_results`, `rounds`, `plans`, `achievements`, `content_items`) și un spațiu de stocare pentru imagini. Fiecare tabel are reguli **RLS**: fiecare utilizator își vede doar datele lui, iar conținutul îl scriu doar adminii. Aplicația ajunge la date **doar prin straturi de repository**. | `supabase/*.sql`, `src/repositories/*`, `src/lib/supabase.ts` |
| **CRUD** (creare, citire, modificare, ștergere) | (1) **Planul meu**: contacte, puncte de întâlnire și produse din rucsac (adaugi, vezi, modifici, ștergi), plus „Șterge tot planul”. (2) **Editorul admin**: categorii, scenarii și lecții (creare, editare, ciornă, publicare, retragere, arhivare, restaurare; în lecții, blocuri adăugate, mutate, duplicate și șterse), plus imagini încărcate. (3) **Contul**: crearea lui, schimbarea parolei, ștergerea contului cu toate datele. | `src/components/plan/*`, `src/pages/admin/*`, `src/services/editorService.ts`, `src/repositories/AdminContentRepository.ts`, `PlanRepository.ts` |
| **Responsive design** | Gândit întâi pentru telefon (**Tailwind CSS 4**), cu meniu separat pentru telefon și zone de atingere mărite. Testele rulează **fiecare pagină pe desktop (1366×900) și pe telefon (390×844)** și verifică automat că nimic nu iese din ecran. | `src/index.css`, `src/components/Header.tsx`, `tests/helpers.mjs` (verificarea de depășire) |
| **Form handling** (formulare) | Formularele de autentificare, înregistrare, parolă uitată și parolă nouă, schimbarea parolei, planul de urgență (telefoane din România sau din străinătate, adrese, date de expirare), editorul de conținut și cererea de ștergere a datelor. Toate au **validare** pe loc, mesaje de eroare în română legate de câmp (accesibil), iar în editor primești o întrebare la ieșire dacă ai modificări nesalvate. | `src/utils/validation.ts`, `src/components/FormField.tsx`, `src/services/contentValidation.ts`, `lessonValidation.ts`, `src/components/admin/*` |
| **State management** (gestionarea stării) | **React Context** pentru cont (`AuthContext`) și **hook-uri** proprii pentru progres, plan, conținut și cronometru (`useLearner`, `usePlan`, `useContentVersion`, `useCountdown`). Simulatorul are stare proprie (runda, cronometrul, alegerea, feedbackul), iar progresul fără cont se mută în cont la înregistrare. | `src/context/`, `src/hooks/`, `src/components/ScenarioPlayer.tsx`, `src/services/guestProgress.ts` |
| **Search / filter** (căutare și filtre) | Căutare în lecții și scenarii, **fără să conteze diacriticele** („stingator” găsește „stingător”), cu filtre pe categorie, tip, dificultate și status. Filtrele rămân în adresa paginii, ca să poată fi trimise ca link. | `src/services/searchService.ts`, `src/pages/SearchPage.tsx` |
| **Data visualization** (grafice) | Pagina **Progresul meu**: inelul scorului de pregătire, grafice **Recharts** (evoluția pe runde, progresul pe categorii, timpul de reacție), insignele, panoul planului cu cât de complet e rucsacul și cifrele din panoul de admin. | `src/components/progress/ProgressCharts.tsx`, `src/pages/ProgressPage.tsx`, `src/services/readinessService.ts` |
| **Teste** (în plus) | **67 de teste automate end-to-end**, fiecare rulat pe desktop și pe telefon, cu verificări de accesibilitate (axe, WCAG 2.2 AA) și de erori din consolă. Pe GitHub rulează automat la fiecare publicare, iar site-ul se publică doar dacă trec toate. | `tests/e2e.mjs`, `tests/helpers.mjs`, `.github/workflows/deploy.yml` |

---

## 3. Ce am făcut, etapă cu etapă

Fiecare etapă a fost discutată și aprobată înainte de implementare, verificată de mine în browser și publicată. Pe
scurt (detaliile, pe limba oricui, sunt în [`CHANGELOG.md`](CHANGELOG.md)):

| Data | Etapa | Ce s-a adăugat |
|---|---|---|
| 18.11.2026 | **1 + 2** — Fundația | Proiectul (Vite, React, TypeScript, Tailwind), navigarea, pagina principală, cele 6 categorii, prima lecție, conturile cu roluri și straturile de repository, prima publicare pe GitHub Pages, pagina 404 ca mini-scenariu. |
| 29.11.2026 | **3** — Simulatorul | Runde de scenarii cu cronometru, feedback, „De ce?”, scor, „Exersează doar ce ai greșit”, vibrații pe telefon. |
| 29.11.2026 | **4** — Lecții interactive | Cele 7 tipuri de blocuri, progresul pe capitole, confetti, „Ultimele tale încercări”. |
| 30.11.2026 | Identitatea vizuală | Logo-ul (mâna ridicată), pagina principală ilustrată, fontul inclus în site. |
| 04.12.2026 | **5a** — Baza de date reală | Supabase: conturi reale, autentificare cu Google, progres pe orice dispozitiv, reguli RLS, ștergerea contului. |
| 04.12.2026 | **5b** — Planul meu | Ghidul în 4 pași, contacte, puncte de întâlnire cu hartă, rucsacul cu date de expirare, Casa mea, memento, cardul de portofel. |
| 09.12.2026 | **6** — Progres și căutare | Scorul de pregătire, graficele, 12 insigne (apoi 16), căutarea cu filtre, progresul fără cont mutat în cont. |
| 09.12.2026 | **7a + 7b** — Editorul admin | Panoul de admin, editoarele de categorii, scenarii și lecții, imaginile încărcate, conținut-exemplu în toate categoriile. |
| 10–14.12.2026 | **9a** — Securitate și conturi | React Router 7, parola uitată sau schimbată, pagina de confidențialitate (surse, „te pregătește, nu te certifică”, urgența reală), emailurile prin Brevo, contactul și „Cere ștergerea datelor”, reparații pe telefon. |
| 14.12.2026 | **9b** — Calitate | Testele rulate automat pe GitHub înainte de publicare, verificarea accesibilității (WCAG 2.1 / 2.2 și tastatura), acest README. |
| 14.12.2026 | **10a** — Exerciții noi | 4 blocuri noi: Potrivește perechi, Sortează în categorii, Înainte / după (glisor), Mini-scenariu; lecția „Prize și prelungitoare”. |
| urmează | **10b, 10c, 11, 8** | Scenarii ramificate, categoriile noi (Autoapărare — doar prevenție, Orientare și supraviețuire), verificarea completă de securitate și legală; la final, conținutul real în toate categoriile. |

<p align="center">
  <img src="docs/capturi/desktop-09-cautare.png" alt="Căutarea cu filtre" width="49%">
  <img src="docs/capturi/desktop-11-confidentialitate.png" alt="Pagina de confidențialitate" width="49%">
</p>

---

## 4. Tehnologii și arhitectură

- **Interfața:** React 18, TypeScript (mod strict), Vite 6, Tailwind CSS 4, React Router 7.
- **Server și date:** Supabase (Auth, PostgreSQL cu RLS, Storage pentru imagini), cu server în Uniunea Europeană.
- **Emailuri:** Brevo (SMTP), cu șabloane proprii în culorile site-ului (`supabase/email/`).
- **Hărți:** Leaflet. **Grafice:** Recharts. **Tragere și sortare** în editor: dnd-kit.
- **Găzduire:** GitHub Pages, publicat automat prin GitHub Actions.

**Cum e organizat codul (`src/`):**

```
pages/          paginile (Acasă, Categorii, Lecție, Simulator, Plan, Progres, Căutare, Cont, Admin/…)
components/     componentele reutilizabile (meniu, carduri, formulare, simulator, plan, editor)
blocks/         tipurile de blocuri din lecții; fiecare își are componenta și regulile de validare
context/        AuthContext: contul curent
hooks/          logica refolosită: progresul, planul, cronometrul, vibrațiile…
services/       regulile aplicației: scor, insigne, căutare, plan, editor, autentificare
repositories/   singurul loc care vorbește cu baza de date / browserul (înlocuibil fără schimbări în pagini)
data/           conținutul din proiect: categorii, lecții, scenarii (JSON)
utils/          validări și formatări
```

**Principii urmate:** paginile nu vorbesc direct cu baza de date (doar prin `repositories/`). Conținutul creat din
editor arată și se comportă identic cu cel din fișiere. Paginile mari se descarcă doar când sunt deschise. Fiecare
rută are fișierul ei, ca linkurile directe să meargă pe GitHub Pages (`scripts/static-routes.mjs`).

---

## 5. Siguranță, date personale și accesibilitate

**Siguranță**
- Parolele le verifică doar serverul; în browser nu stă nicio parolă.
- Fiecare tabel are reguli RLS: fiecare utilizator își vede doar datele lui, iar conținutul îl scriu doar adminii.
  Regulile sunt verificate de teste, care încearcă scrierea fără drept.
- Răspunsurile la „Am uitat parola” și la „Cere ștergerea datelor” sunt la fel pentru orice adresă, ca nimeni să nu
  poată afla cine are cont pe site.
- Ștergerea datelor cerută prin formular se face doar din linkul trimis pe adresa contului, după încă o confirmare.
- Linkurile din emailuri sunt de unică folosință, expiră într-o oră și dispar din bara de adrese după folosire.

**Date personale** — se colectează doar ce e nevoie: emailul, un nume (poate fi doar prenumele), progresul și,
opțional, planul. Totul poate fi văzut și șters oricând, iar pagina de confidențialitate explică totul pe limba oricui.

**Accesibilitate**
- Verificată automat cu **axe-core** (WCAG 2.0, 2.1 și 2.2, nivel AA) pe fiecare pagină și în stările importante, pe
  desktop și pe telefon.
- Se poate folosi doar cu tastatura: „Sari la conținut”, focus vizibil, „Găsește pericolele” cu săgeți și Enter,
  ținte de atingere de cel puțin 24 px.
- Etichete și mesaje pentru cititoarele de ecran, zone `aria-live` pentru feedback, animații oprite pentru cine le
  dezactivează din sistem, contrast verificat.

---

## 6. Teste automate și publicare

Testele deschid Google Chrome (Puppeteer) și folosesc site-ul ca un om: își fac cont, trec prin lecții, joacă runde,
completează planul, creează conținut ca admin, își schimbă parola, își șterg contul. Fiecare test rulează **pe desktop
și pe telefon** și verifică, pe lângă rezultat, accesibilitatea, depășirea ecranului și erorile din consolă.

```bash
npm run test:e2e                  # build + toate testele
node tests/e2e.mjs simulator      # doar testele care conțin cuvântul „simulator”
```

**Publicarea** (`.github/workflows/deploy.yml`): la fiecare actualizare, GitHub construiește site-ul, rulează toate
testele și **publică doar dacă trec**. Dacă un test pică, rămâne online versiunea de dinainte.

---

## 7. Cum am lucrat cu inteligența artificială

Proiectul a fost dezvoltat **împreună cu un agent AI (Claude Code)**, așa cum cere disciplina:

- **Eu am stabilit ce se face și cum trebuie să arate.** Ideea, publicul, categoriile, ordinea etapelor și fiecare
  decizie de produs: de exemplu, fără tratament medical, fără butoane de apel la 112 în afara paginii dedicate,
  insigne cu nume alese de mână, locul serverului afișat doar ca „Uniunea Europeană”. Agentul propune variante, iar eu
  aleg.
- **Agentul a scris codul și testele**, pe baza unui fișier de specificație ținut la zi
  ([`eustiu.md`](eustiu.md)), cu scopul, cerințele, modelele de date, **jurnalul de decizii (peste 40)** și starea
  fiecărei etape. Așa, agentul reia lucrul exact de unde a rămas, de la o sesiune la alta.
- **Fiecare etapă a trecut prin verificarea mea** în browser, pe calculator și pe telefon. Bug-urile găsite de mine
  sunt notate și reparate, cu teste noi care le prind pe viitor.
- **Reguli de lucru stabilite pe parcurs:** de exemplu, rularea doar a testelor afectate în timpul lucrului și a
  suitei complete la final de zi, commit doar după confirmarea mea, nicio cheie secretă în proiect.

---

## 8. Cum pornești proiectul

Ai nevoie de [Node.js](https://nodejs.org/) (versiunea 22) și, pentru teste, de Google Chrome. Din folderul `Eu stiu`:

```bash
npm install      # doar prima dată
npm run dev      # pornește site-ul la http://localhost:5173
npm run build    # versiunea de producție, în dist/
```

Pe Windows, în PowerShell, scrie `npm.cmd` în loc de `npm`. Proiectul folosește doar cheia **publică** Supabase
(`src/config.ts`); nicio cheie secretă nu e în cod. Setările serviciilor externe (Supabase, Google, Brevo) sunt
descrise în [`DEZVOLTARE.md`](DEZVOLTARE.md).

---

## 9. Documentația proiectului

| Fișier | Pentru cine | Ce conține |
|---|---|---|
| [`Readme.md`](Readme.md) | oricine | Prezentarea de față |
| [`CHANGELOG.md`](CHANGELOG.md) | utilizatori | Ce s-a schimbat pe site, pe date, pe limba oricui |
| [`eustiu.md`](eustiu.md) | dezvoltare (om și AI) | Specificația, deciziile și jurnalul fiecărei etape |
| [`DEZVOLTARE.md`](DEZVOLTARE.md) | dezvoltare | Serviciile externe și setările lor, comenzi, publicare, teste |
| [`BRANDING.md`](BRANDING.md) | design | Logo-ul, culorile și fonturile |

---

*„Eu Știu!” · proiect educațional, Universitatea de Vest din Timișoara · 2026.
Informațiile au scop educativ și nu înlocuiesc instruirea oficială.*
