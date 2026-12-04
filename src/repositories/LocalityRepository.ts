/**
 * Județele și localitățile din România (decizia 17), pentru punctele de întâlnire.
 * Fișierele stau în public/localitati/ (generate cu scripts/build-localities.mjs) și se descarcă
 * doar când e nevoie: lista județelor, apoi doar județul ales.
 */

export interface County { slug: string; name: string }
/** [nume, latitudine, longitudine] */
export type Locality = [string, number, number];

const base = `${import.meta.env.BASE_URL}localitati/`;
let counties: Promise<County[]> | null = null;
const localities = new Map<string, Promise<Locality[]>>();

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return response.json() as Promise<T>;
}

export const LocalityRepository = {
  getCounties(): Promise<County[]> {
    counties ??= fetchJson<County[]>(`${base}judete.json`).catch((error) => { counties = null; throw error; });
    return counties;
  },

  getLocalities(countySlug: string): Promise<Locality[]> {
    let request = localities.get(countySlug);
    if (!request) {
      request = fetchJson<Locality[]>(`${base}${countySlug}.json`).catch((error) => { localities.delete(countySlug); throw error; });
      localities.set(countySlug, request);
    }
    return request;
  },
};
