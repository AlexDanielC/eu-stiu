# Platforma „Eu Știu!”

„Eu Știu!” este o platformă web gratuită, în limba română, despre cum să reacționezi corect când contează: incendii, cutremure, accidente rutiere, înșelătorii online, conflicte în public sau situații sociale dificile. Ghidurile îți spun ce să faci; „Eu Știu!” te pregătește să reacționezi. Funcția principală este simulatorul de scenarii: treci prin scenarii ipotetice, inspirate din viața reală, alegi ce ai face dintre 3–4 variante contra cronometru și vezi imediat consecința alegerii tale, apoi primești un scor. Lecțiile scurte, vizuale și interactive pregătesc scenariile, iar toate informațiile au la bază surse oficiale. Utilizatorii își urmăresc scorul de pregătire, câștigă insigne și își construiesc propriul plan de urgență, cu contacte, puncte de întâlnire și o trusă de urgență cu memento pentru produsele care expiră. Platforma nu copiază Fii Pregătit, platforma Departamentului pentru Situații de Urgență (DSU), ci o completează: ghidurile oficiale sunt citate ca surse, iar „Eu Știu!” adaugă exercițiul practic: îți pui la încercare deciziile pe scenarii, înainte să fie nevoie de ele.

## Cum pornești aplicația

Ai nevoie de [Node.js](https://nodejs.org/) instalat. Din folderul `Eu stiu`:

```bash
npm install      # doar prima dată
npm run dev      # pornește aplicația, apoi deschide adresa afișată (de obicei http://localhost:5173)
```

Pentru o versiune de producție: `npm run build` (rezultatul apare în folderul `dist/`).

## Teste automate

```bash
npm run test:e2e                  # build + toate testele, pe desktop și pe telefon (~2 minute)
npm run test:e2e -- simulator     # doar testele care conțin cuvântul „simulator”
E2E_URL=https://alexdanielc.github.io/eu-stiu node tests/e2e.mjs   # testează site-ul publicat
```

Testele deschid Google Chrome (trebuie să fie instalat; altă cale se poate da cu `CHROME_PATH=...`) și verifică paginile,
contul, lecțiile, progresul și simulatorul de scenarii, inclusiv accesibilitatea (axe) și erorile din consolă.
