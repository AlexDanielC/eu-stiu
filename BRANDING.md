# Eu Știu! — Identitate vizuală

> Descrie aspectul **real** al platformei, așa cum e implementat în cod (actualizat 30.11.2026).
> Sursa de adevăr pentru culori și animații: `src/index.css` (blocul `@theme`). Din kit-ul de branding inițial
> s-au preluat logo-ul, favicon-ul și fonturile (Plus Jakarta Sans pentru logo, Inter pentru text) — `eustiu.md`, decizia 22.

## Logo
- **Simbol:** mână ridicată, siluetă plină, albă pe un pătrat portocaliu rotunjit (gestul elevului care spune „Eu știu!”).
- **Componentă:** `src/components/Logo.tsx` → `<Logo variant="dark|light" size="sm|md|lg" link />`.
  SVG-ul e inline (nu depinde de imagini externe). `<LogoMark />` = doar iconița.
  - `dark` = pe fundal închis (header, footer); `light` = pe fundal deschis.
  - Mărimi: `sm` iconiță 32 px + text 18 px (footer), `md` 40 px + 20 px (header), `lg` 56 px + 30 px.
- **Iconița:** pătrat `#E8823A`, colțuri `rx=17` din 64 (≈ 27%), mâna albă ≈ 82% din pătrat.
- **Textul „Eu Știu!”:** Plus Jakarta Sans 800, `letter-spacing: -0.02em` (clasa `font-brand` din `index.css`).
  | | pe fundal închis (`dark`) | pe fundal deschis (`light`) |
  |---|---|---|
  | „Eu” | `#FFFFFF` | `#12203F` |
  | „Știu!” | `#F0954F` | `#C2611D` |
- **Unde apare:** header (link spre pagina principală) și footer.
- **Fișiere:** `public/favicon.svg` (favicon: mâna albă pe pătrat albastru închis `#12203F` — ales de autor, 30.11.2026), `src/assets/brand/logo-icon.svg` (iconița), `src/assets/brand/hand-mark.svg`
  (doar mâna, în `currentColor`).
- **Reguli:** numele se scrie mereu „Eu Știu!” (Ș mare, cu semnul exclamării, cu diacritice); nu se deformează mâna,
  nu se desenează doar din contur, nu se schimbă culorile logo-ului.
- Culorile logo-ului (`#E8823A`, `#F0954F`, `#C2611D`, `#12203F`) se folosesc **doar în logo**; restul site-ului
  folosește paleta de mai jos.

## Culori (tokeni Tailwind din `src/index.css`)
| Token | Hex | Folosire |
|---|---|---|
| `navy-950` | `#071629` | footer, text principal pe fundal deschis |
| `navy-900` | `#0B223D` | header, hero, antete de pagină, butoane închise |
| `navy-800` | `#102F52` | carduri / hover pe fundal închis |
| `navy-700` | `#173C66` | element activ în meniu, text |
| `navy-500` | `#2F5D93` | text secundar, contururi pe fundal închis |
| `navy-300` | `#7C9FC9` | text secundar pe fundal închis |
| `navy-200` | `#AEC4E0` | contururi de butoane secundare și câmpuri |
| `navy-100` | `#D6E2F0` | contururi de carduri, separatoare, text pe fundal închis |
| `navy-50` | `#EEF3F9` | fundaluri discrete (casete „Reține”, insigne) |
| `accent-700` | `#C2410C` | butoane principale cu text alb, linkuri pe fundal deschis |
| `accent-600` | `#EA580C` | hover pentru butoanele `accent-700` |
| `accent-500` | `#F97316` | butonul principal pe fundal închis, bara casetei „Reține”, conturul de focus |
| `accent-400` | `#FB923C` | accente pe fundal închis, hover |
| `accent-100` / `accent-50` | `#FFE4CC` / `#FFF4EB` | fundaluri discrete (etichete de bloc, disclaimer) |
| `surface` | `#F6F8FB` | fundalul paginilor |
| alb | `#FFFFFF` | carduri |

**Culori de stare** (paleta standard Tailwind):
- **verde** (`emerald`): corect, terminat, „Sfat”, cronometrul la început;
- **roșu** (`rose`): greșit, erori, „Mit”, cronometrul în ultimele 5 s;
- **chihlimbar** (`amber`): timp expirat, „Atenție”, conținut de test, pericole arătate.

## Tipografie
- **Textul și titlurile:** Inter (400, 500, 600, 700, 800), inclus în proiect prin `@fontsource/inter` — arată la fel
  pe orice dispozitiv (Apple, Windows, Android).
- **Logo:** Plus Jakarta Sans 800, inclus în proiect prin `@fontsource/plus-jakarta-sans`.
- Fonturile se încarcă din site, nu de la Google Fonts (vizitatorii nu sunt trimiși la Google). Se încarcă în `src/main.tsx`.
- **Mărimi:** titlul paginii (h1) 30 px → 36 px pe ecrane mari (`text-3xl md:text-4xl`); hero 36 → 48 px;
  h2 20–30 px; text 16–18 px; etichete 12–14 px. Titlurile sunt `font-bold` / `font-extrabold`.

## Componente
- **Buton principal:** fundal `accent-700`, text alb, `font-semibold`, hover `accent-600`.
- **Buton principal pe fundal închis** (hero, header „Creează cont”): fundal `accent-500`, text `navy-950`, hover `accent-400`.
- **Buton secundar:** fundal alb, contur `navy-200`, text `navy-800`, hover `navy-50`.
- **Buton închis** („Următorul scenariu”, „Capitolul următor”): fundal `navy-900`, text alb, hover `navy-700`.
- **Colțuri:** butoane și câmpuri 12 px (`rounded-xl`); carduri 16 px (`rounded-2xl`); secțiuni mari și antete
  24 px (`rounded-3xl`); insigne, etichete și puncte complet rotunjite (`rounded-full`).
- **Carduri:** fundal alb, contur `navy-100`, umbră mică (`shadow-sm`); la hover contur `accent-400` și umbră `shadow-md`.
- **Lățime:** paginile cel mult 1152 px (`max-w-6xl`); pagini de citit / exersat mai înguste (`max-w-3xl`, `max-w-4xl`);
  formularele de cont 448 px (`max-w-md`). Margine laterală 16 px (`px-4`).
- **Ecrane:** gândit întâi pentru telefon; pragurile Tailwind standard (640 / 768 / 1024 px).

## Iconițe și ilustrații
- **Iconițe:** emoji (categorii, tipuri de blocuri, butoane, mesaje) — decizie păstrată.
- **SVG inline:** logo-ul, butonul de meniu (hamburger), ilustrația paginii 404.
- **Ilustrații:** SVG în stil „flat”, cu culorile site-ului, în `public/ilustratii/`. Orice SVG nou are obligatoriu
  `width`, `height` și `viewBox`.

## Animații
- Tokeni în `@theme`: `rise` (apariție de jos), `pop` (succes), `shake` (greșit / atenție), `urgent` (cronometrul
  în ultimele 5 s); blocurile lecțiilor apar animat la derulare (`.reveal`); confetti la terminarea unei lecții.
- Toate se opresc la „mișcare redusă” (`prefers-reduced-motion`), prin varianta `motion-safe:`.

## Accesibilitate
- Focus vizibil: contur `accent-500` de 3 px (fără contur pe titlurile care primesc focus doar din cod, `tabindex="-1"`).
- Contrast verificat automat (axe) în testele end-to-end.
- Conținutul blocurilor interactive nu se poate selecta sau trage (`.no-select`), ca să nu se încurce la atingeri repetate.
