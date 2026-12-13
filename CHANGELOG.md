# Jurnal de actualizări — „Eu Știu!”

Ce s-a schimbat pe platformă, de la cea mai nouă actualizare la cea mai veche, pe limba oricui.
Detaliile tehnice (fișiere, decizii, probleme găsite) sunt în `eustiu.md`, la etapa respectivă.
Site-ul publicat: https://alexdanielc.github.io/eu-stiu/

**Cum se completează:** la fiecare actualizare publicată se adaugă o intrare nouă **sus**, cu data, un titlu scurt
și ce s-a schimbat, grupat pe: **Nou**, **Schimbat**, **Reparat**, **Siguranță**. Doar ce observă cineva care
folosește site-ul (sau ce contează pentru datele lui) — nu fiecare fișier modificat.

---

## 14.12.2026 — Exerciții noi în lecții
*Etapele 9b și 10a*

**Nou**
- **4 tipuri noi de exerciții în lecții:** „Potrivește perechi”, „Sortează în categorii”, „Înainte / după” (cu un
  glisor între două imagini) și „Mini-scenariu” (un „Ce ai face?” fără cronometru). Se pot crea și din editor.
- **Lecție nouă la Incendii:** „Prize și prelungitoare”, cu toate exercițiile noi.

**Schimbat**
- Site-ul se folosește mai ușor doar cu tastatura, iar câteva texte au acum culoarea corectă (mai ușor de citit).
- Căsuțele de bifat sunt mai mari.
- Fiecare actualizare a site-ului e verificată automat de teste înainte să fie publicată.

## 14.12.2026 — Emailuri și ștergerea datelor
*Etapa 9a*

**Nou**
- **Emailuri cu aspectul site-ului** (logo, culori): linkul pentru parola nouă, un anunț când parola contului a fost
  schimbată (cu „Nu am fost eu”) și confirmarea ștergerii datelor.
- **Contact:** adresa contact.eustiu@gmail.com, la finalul paginii de confidențialitate.
- **„Cere ștergerea datelor”** (finalul paginii de confidențialitate), pentru cine nu mai poate intra în cont: primești
  un link pe email, mai confirmi o dată, iar contul și toate datele lui se șterg definitiv.

**Siguranță**
- Ștergerea cerută din formular se face doar din linkul trimis pe adresa contului, după încă o confirmare: nimeni nu
  poate șterge contul altcuiva știindu-i doar adresa. Răspunsul formularului e același pentru orice adresă.

## 10.12.2026 — Parole și confidențialitate
*Etapa 9a*

**Nou**
- **„Am uitat parola”:** de pe pagina de autentificare primești pe email un link și îți alegi o parolă nouă. Linkul
  merge și pe alt dispozitiv (de exemplu, pe telefon).
- **„Schimbă parola”** în Contul meu, cu parola actuală și cea nouă.
- **Indicator de putere a parolei:** îți arată pe loc cât de sigură e parola nouă și ce o poate îmbunătăți.
- **Pagina de confidențialitate** (legată din subsolul fiecărei pagini și de la înregistrare): ce date păstrăm, unde,
  cine le vede și cum le ștergi, pe înțelesul oricui. Plus: **de unde vin informațiile** (sursele oficiale folosite în
  lecții) și **ce faci într-o urgență reală**.
- **„Eu Știu! te pregătește, nu te certifică”:** spus clar pe pagina principală, după fiecare rundă de scenarii și pe
  pagina Categorii („Un proiect de informare, nu un serviciu de urgență”).

**Schimbat**
- „Șterge contul” spune acum complet ce se șterge: și insignele, și Planul meu.
- **Meniul:** „Autentificare”, „Creează cont”, „Contul meu” și „Deconectează-te” (fost „Ieși”) sunt butoane care se văd
  ușor; pe telefon stau jos în meniu, separate de restul.
- Lecția despre cutremur explică acum ce sunt **replicile**.

**Reparat**
- **„Găsește pericolele”:** îndemnul nu mai acoperă imaginea, atingerea care îl închide nu mai e numărată ca greșeală,
  iar obiectele se nimeresc mai ușor cu degetul.
- **„Capitolul următor”** te duce la începutul noului capitol, nu la finalul paginii.

**Siguranță**
- Site-ul folosește o versiune nouă a componentei de navigare, care repară o problemă de securitate cunoscută.
- „Am uitat parola” răspunde la fel pentru orice adresă, ca nimeni să nu poată afla cine are cont.
- Linkul din email merge o singură dată, timp de o oră, și dispare din bara de adrese după ce e folosit.

---

## 09.12.2026 — Editorul de lecții și conținut nou
*Etapa 7b*

**Nou**
- **Lecții create direct de pe site** (doar adminii): capitole din blocuri interactive (text, quiz, adevărat / fals,
  ordonează pașii, găsește pericolele, imagine adnotată, de reținut), cu previzualizare pe loc.
- **Imagini în lecții:** se încarcă din editor și se micșorează automat; zonele cu pericole și punctele se aleg cu un click
  pe imagine.
- **Conținut în toate categoriile:** lecții și scenarii noi la Cutremur, Accidente auto, Siguranță digitală, Conflict în
  public și Situații sociale dificile.
- **4 insigne noi:** „Șofer pregătit”, „Scut digital”, „Spirit calm” și „Mână de ajutor”.

**Siguranță**
- Doar adminii pot încărca imagini — regula e verificată de serverul de imagini.

---

## 09.12.2026 — Editorul de conținut
*Etapa 7a*

**Nou**
- **Panoul de administrare** (doar pentru admini): scenarii și categorii noi, create direct de pe site, cu previzualizare
  pe loc. Ce publici apare imediat pe site și intră automat în scorul de pregătire, în căutare și în insigne.
- **Insigna categoriei:** fiecare categorie nouă poate avea insigna ei, cu nume și emoji alese din editor.
- **Ciorne și arhivă:** conținutul se poate salva ca ciornă, publica, retrage, arhiva sau restaura.

**Schimbat**
- Eticheta „Scenariu de test — de verificat de autor” nu mai apare; lecția de la Incendii se numește „Bucătăria și stingătorul”.

**Siguranță**
- Doar adminii pot crea sau modifica conținut — regula e verificată în baza de date; ciornele nu le vede nimeni altcineva.

---

## 09.12.2026 — Progresul meu, insigne și căutare
*Etapa 6*

**Nou**
- **„Progresul meu”** în meniu: scorul tău de pregătire, ca un inel care se umple, calculat din scenarii (50%),
  lecții (25%) și Planul de urgență (25%).
- **„Următorul pas”:** 1–3 sfaturi concrete, cu buton direct (ex. „Reia runda”, „Completează planul”).
- **Grafice:** evoluția ta de la o rundă la alta, progresul pe categorii și timpul de reacție.
- **12 insigne** de câștigat (ex. „Reacție rapidă”, „Stăpân pe foc”, „Rucsac pregătit”), cu anunț și confetti când
  câștigi una. O insignă câștigată rămâne a ta.
- **Căutare** (lupa din meniu): în lecții și scenarii, fără să conteze diacriticele, cu filtre pe categorie, tip,
  dificultate și status.

**Schimbat**
- **Fără cont**, rezultatele, lecțiile și insignele se păstrează acum temporar în browser; la crearea contului se mută
  automat în cont.
- „Contul meu” arată scorul și ultimele insigne, cu legătură spre „Progresul meu”.
- Insigna-glumă „Evacuare reușită” de pe pagina 404 se salvează acum.

**Siguranță**
- Pe pagina Planului, locul serverului apare doar ca „Uniunea Europeană”.

---

## 04.12.2026 — Planul meu de urgență
*Etapa 5b*

**Nou**
- **„Planul meu”** în meniu: un ghid în 4 pași care te ajută să-ți faci planul de urgență al familiei, cu un rezumat
  care se construiește pe ecran pe măsură ce completezi.
- **Contacte:** 112 mereu primul, contactele tale cu avatare colorate, apel cu o atingere, contact principal ⭐.
- **Puncte de întâlnire:** alegi județul și localitatea (toate localitățile din țară), apoi locul exact pe hartă.
- **Rucsacul de urgență:** lista recomandată de Fii Pregătit; bifezi ce ai și rucsacul se umple. Poți pune data de
  expirare și adăuga produse proprii.
- **Casa mea:** unde sunt robinetele, tabloul electric, stingătorul, ieșirile și rucsacul — se aprind pe o casă ilustrată.
- **Memento:** un punct roșu în meniu și o listă cu ce a expirat sau expiră în 30 de zile; „Adaugă în calendar”, cu
  alertă cu o săptămână înainte.
- **Card de portofel** (imagine pentru telefon sau de printat) și **planul complet pe A4**.
- Poți încerca planul și fără cont; la crearea contului se mută automat în cont.
- La final (și pe panou), platforma îți spune sincer cât de gata e planul și ce merită făcut mai întâi, cu un buton
  care te duce direct acolo.
- Numerele de telefon: doar cifre, din România sau din străinătate (cu prefixul țării).

**Siguranță**
- Planul se salvează doar în contul tău și doar tu îl poți vedea. Îl poți șterge oricând, definitiv.
- „Cum îmi sunt protejate datele?”: explicații simple, întrebare cu întrebare, chiar pe pagina planului.

---

## 04.12.2026 — Conturi reale și autentificare cu Google
*Etapa 5a*

**Nou**
- Conturi reale, păstrate online: intri în cont de pe telefon sau de pe calculator și îți găsești progresul la lecții,
  rezultatele la scenarii și rundele jucate.
- „Continuă cu Google” pe paginile de autentificare și de înregistrare.
- „Șterge contul și toate datele”, în Contul meu, cu o confirmare înainte.
- Un avertisment galben apare sub meniu dacă serverul nu răspunde (de exemplu fără internet), ca să știi că progresul
  s-ar putea să nu se salveze.

**Schimbat**
- Site-ul se încarcă mai repede: paginile mari (lecțiile, simulatorul) se descarcă doar când le deschizi.
- „Ieși din cont” te scoate doar de pe dispozitivul curent; celelalte rămân conectate.
- Conturile de test și progresul salvate înainte în browser au fost șterse (contul se face din nou, o singură dată).

**Siguranță**
- Parola o verifică doar serverul; nu mai stă în browser.
- Fiecare utilizator își vede doar datele lui; un vizitator fără cont nu vede nimic din baza de date.
- Datele stau pe un server din Uniunea Europeană.

**Reparat**
- Două salvări rapide pentru aceeași lecție nu se mai pot suprascrie una pe alta.

---

## 30.11.2026 — Logo nou și pagină principală ilustrată

**Nou**
- Logo nou: mâna ridicată pe pătrat portocaliu, în meniu și în subsol; iconița din tab-ul browserului, pe albastru închis.
- Pagina principală are o ilustrație: logo-ul în centru, cu cele 6 teme plutind în jurul lui.

**Schimbat**
- Textul arată la fel pe orice dispozitiv (fontul Inter e inclus în site).
- Textul nu se mai poate selecta din greșeală (câmpurile de formular rămân selectabile).

**Reparat**
- Nu mai apare fundal alb când pagina e trasă peste margine, pe telefon.

---

## 29.11.2026 — Simulatorul de scenarii și lecțiile interactive
*Etapele 3 și 4*

**Nou**
- **Simulatorul de scenarii:** runde de 5 scenarii inspirate din viața reală, cu 3–4 variante și cronometru. După fiecare
  răspuns vezi consecința alegerii, varianta corectă și „De ce?”. Timpul expirat contează ca răspuns greșit.
- Runde pe categorie sau „Scenarii aleatorii”, din toate categoriile; „Exersează doar ce ai greșit” și „Reia runda”.
- Cronometrul se oprește cât ești plecat din tab; pe telefon, vibrații la 30 s și în ultimele 5 s (se pot opri).
- **Lecții din blocuri interactive:** Text, Reține, Quiz, Ordonează pașii, Adevărat / Fals (cu glisare),
  Găsește pericolele din imagine, Imagine adnotată.
- Progresul la lecții: „Activități terminate X din Y”, capitolele terminate cu ✓, confetti la final.
- Cu cont: „Ultimele tale încercări” și „Lecții terminate” în Contul meu; „✓ Rezolvat” la scenarii și „✓ Terminată” la lecții.
- Lecție de test „Bucătăria și stingătorul”, cu câte un exemplu din fiecare tip de bloc.

**Reparat**
- Linkurile directe către o pagină (de exemplu o categorie) răspund corect pe GitHub Pages.
- Ordinea titlurilor pe pagina Categorii și „Categorii” în traseul de navigare al lecției (accesibilitate).

---

## 18.11.2026 — Prima versiune publicată

**Nou**
- Platforma online, pe GitHub Pages.
- Pagina principală, cele 6 categorii (în ordinea importanței), pagina de categorie și pagina de lecție cu capitole,
  „Reține” și quiz.
- Prima lecție: „Ce faci dacă ia foc uleiul în tigaie”.
- Conturi (înregistrare, autentificare, Contul meu) și pagina de admin (deocamdată goală).
- Pagina 404 ca mini-scenariu glumeț, cu insigna „Evacuare reușită”.

**Schimbat**
- Platforma a devenit una de **pregătire prin scenarii** („Ghidurile îți spun ce să faci. «Eu Știu!» te pregătește
  să reacționezi”), nu o bibliotecă de ghiduri.
