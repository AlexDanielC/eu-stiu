/**
 * Generează listele de localități pentru Planul de urgență (decizia 17, etapa 5b):
 *   public/localitati/judete.json            → [{ slug, name }]
 *   public/localitati/<slug-judet>.json      → [[nume, lat, lng], …] sortate alfabetic
 *
 * Sursa: https://github.com/catalin87/baza-de-date-localitati-romania (licență Unlicense),
 * fișierul date/localitati.csv (nume cu diacritice + coordonate).
 * Se rulează doar când vrem să actualizăm datele:
 *   node scripts/build-localities.mjs calea/spre/localitati.csv
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const input = process.argv[2];
if (!input) {
  console.error('Folosire: node scripts/build-localities.mjs calea/spre/localitati.csv');
  process.exit(1);
}

/** Numele județelor cu diacritice (în sursă sunt fără). */
const COUNTY_NAMES = {
  Alba: 'Alba', Arad: 'Arad', Arges: 'Argeș', Bacau: 'Bacău', Bihor: 'Bihor', 'Bistrita-Nasaud': 'Bistrița-Năsăud',
  Botosani: 'Botoșani', Braila: 'Brăila', Brasov: 'Brașov', Bucuresti: 'București', Buzau: 'Buzău', Calarasi: 'Călărași',
  'Caras-Severin': 'Caraș-Severin', Cluj: 'Cluj', Constanta: 'Constanța', Covasna: 'Covasna', Dambovita: 'Dâmbovița',
  Dolj: 'Dolj', Galati: 'Galați', Giurgiu: 'Giurgiu', Gorj: 'Gorj', Harghita: 'Harghita', Hunedoara: 'Hunedoara',
  Ialomita: 'Ialomița', Iasi: 'Iași', Ilfov: 'Ilfov', Maramures: 'Maramureș', Mehedinti: 'Mehedinți', Mures: 'Mureș',
  Neamt: 'Neamț', Olt: 'Olt', Prahova: 'Prahova', Salaj: 'Sălaj', 'Satu Mare': 'Satu Mare', Sibiu: 'Sibiu',
  Suceava: 'Suceava', Teleorman: 'Teleorman', Timis: 'Timiș', Tulcea: 'Tulcea', Valcea: 'Vâlcea', Vaslui: 'Vaslui',
  Vrancea: 'Vrancea',
};

/** Un rând CSV cu câmpuri între ghilimele. */
function parseLine(line) {
  const fields = [];
  let current = '';
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"' && line[i + 1] === '"' && quoted) { current += '"'; i += 1; }
    else if (char === '"') quoted = !quoted;
    else if (char === ',' && !quoted) { fields.push(current); current = ''; }
    else current += char;
  }
  fields.push(current);
  return fields;
}

/** Sursa scrie ș / ț cu sedilă (ş, ţ); în română corect e cu virgulă dedesubt. */
const fixDiacritics = (text) => text.replace(/ş/g, 'ș').replace(/Ş/g, 'Ș').replace(/ţ/g, 'ț').replace(/Ţ/g, 'Ț');

const slugify = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const lines = readFileSync(input, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/).filter(Boolean);
const header = parseLine(lines[0]);
const col = (name) => header.indexOf(name);
const [iName, iCounty, iLat, iLng] = [col('diacritice'), col('judet'), col('lat'), col('lng')];

const byCounty = new Map();
for (const line of lines.slice(1)) {
  const fields = parseLine(line);
  const county = COUNTY_NAMES[fields[iCounty]];
  const lat = Number(fields[iLat]);
  const lng = Number(fields[iLng]);
  if (!county || !fields[iName] || !Number.isFinite(lat) || !Number.isFinite(lng)) continue;
  const list = byCounty.get(county) ?? new Map();
  // Nume duplicate în același județ (sate omonime): le păstrăm pe toate, cu coordonate diferite.
  const key = `${fields[iName]}|${lat.toFixed(3)}|${lng.toFixed(3)}`;
  list.set(key, [fixDiacritics(fields[iName].trim()), Number(lat.toFixed(5)), Number(lng.toFixed(5))]);
  byCounty.set(county, list);
}

const outDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'localitati');
mkdirSync(outDir, { recursive: true });
const collator = new Intl.Collator('ro');
const counties = [...byCounty.keys()].sort(collator.compare).map((name) => ({ slug: slugify(name), name }));
let total = 0;
for (const { slug, name } of counties) {
  const list = [...byCounty.get(name).values()].sort((a, b) => collator.compare(a[0], b[0]));
  total += list.length;
  writeFileSync(join(outDir, `${slug}.json`), JSON.stringify(list));
}
writeFileSync(join(outDir, 'judete.json'), JSON.stringify(counties));
console.log(`build-localities: ${counties.length} județe, ${total} localități → public/localitati/`);
