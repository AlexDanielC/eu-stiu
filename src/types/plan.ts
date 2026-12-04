/** Planul de urgență (etapa 5b, deciziile 27–28). Se salvează ca un singur obiect, pe cont sau temporar în browser. */

export type Relation = 'familie' | 'prieten' | 'vecin' | 'medic' | 'altul';

export interface PlanContact {
  id: string;
  /** Poate fi și o poreclă („Mama”, „Vecina de la 3”) — nu cerem nume de familie. */
  name: string;
  relation: Relation;
  phone: string;
  /** „Pe cine suni prima dată” — cel mult unul. */
  isPrimary: boolean;
}

export type MeetingPointType = 'langa-casa' | 'in-afara-cartierului';

export interface MeetingPoint {
  id: string;
  type: MeetingPointType;
  /** Ce e locul: „Parcul din fața blocului”, „Casa bunicilor”. */
  label: string;
  county: string;
  locality: string;
  address: string;
  /** Locul exact de pe hartă (marcajul mutat de utilizator); null = doar localitatea. */
  lat: number | null;
  lng: number | null;
}

export interface KitItem {
  id: string;
  name: string;
  icon: string;
  quantity: string;
  checked: boolean;
  /** Data de expirare, „AAAA-LL-ZZ”; lipsă = nu expiră / necunoscută. */
  expiresAt?: string;
  /** Id-ul din lista recomandată (Fii Pregătit); lipsă = produs adăugat de utilizator. */
  catalogId?: string;
}

export type HomeSpotId = 'gaz' | 'electric' | 'apa' | 'stingator' | 'iesiri' | 'trusa';

export interface Plan {
  contacts: PlanContact[];
  meetingPoints: MeetingPoint[];
  kitItems: KitItem[];
  /** „Casa mea”: unde se află fiecare loc important (text liber). */
  home: Partial<Record<HomeSpotId, string>>;
  notes: string;
  /** Ghidul de la prima completare a fost terminat (după aceea pagina e panoul). */
  wizardDone: boolean;
  updatedAt: string;
}
