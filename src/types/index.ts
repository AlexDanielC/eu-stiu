export type Difficulty = 'usor' | 'mediu' | 'avansat';

/** Insigna unei categorii, denumită de mână (etapa 6); în etapa 7 se completează din editor. */
export interface CategoryBadge {
  /** Id stabil (max. 40 de caractere), ex. „stapan-pe-foc”. Nu se schimbă după publicare. */
  id: string;
  title: string;
  icon: string;
}

export interface Category {
  id: string;
  slug: string;
  title: string;
  description: string;
  icon: string;
  order: number;
  /** Lipsă = categoria nu are insignă (nu se generează una automat). */
  badge?: CategoryBadge;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

// ——— Blocurile lecțiilor (decizia 18). Fiecare tip are definiția lui în src/blocks/registry.ts ———

export type TextVariant = 'normal' | 'atentie' | 'sfat' | 'mit';

export interface TextBlock {
  id: string;
  type: 'text';
  variant: TextVariant;
  title?: string;
  /** Markdown (HTML-ul brut nu este randat). */
  body: string;
  /** Cale relativă la site (ex. „ilustratii/bucatarie.svg”) sau adresă completă. */
  image?: string;
  imageAlt?: string;
}

export interface KeyPointsBlock {
  id: string;
  type: 'keyPoints';
  points: string[];
}

export interface QuizBlock {
  id: string;
  type: 'quiz';
  questions: QuizQuestion[];
}

export interface OrderBlock {
  id: string;
  type: 'order';
  instruction: string;
  /** Pașii în ordinea corectă; platforma îi amestecă. */
  steps: string[];
  explanation: string;
}

export interface TrueFalseCard {
  statement: string;
  isTrue: boolean;
  explanation: string;
}

export interface TrueFalseBlock {
  id: string;
  type: 'trueFalse';
  instruction: string;
  cards: TrueFalseCard[];
}

/** Poziție pe imagine, în procente din lățime (x, r) și înălțime (y). */
export interface Hazard {
  x: number;
  y: number;
  r: number;
  title: string;
  explanation: string;
}

export interface HazardsBlock {
  id: string;
  type: 'hazards';
  instruction: string;
  image: string;
  imageAlt: string;
  hazards: Hazard[];
}

export interface AnnotationPoint {
  x: number;
  y: number;
  title: string;
  text: string;
}

export interface AnnotatedBlock {
  id: string;
  type: 'annotated';
  title?: string;
  image: string;
  imageAlt: string;
  points: AnnotationPoint[];
}

export interface MatchPair {
  left: string;
  right: string;
}

/** „Potrivește perechi”: fiecare element din stânga are perechea lui din dreapta (amestecată pe ecran). */
export interface MatchBlock {
  id: string;
  type: 'match';
  instruction: string;
  pairs: MatchPair[];
  explanation: string;
}

export interface SortItem {
  text: string;
  /** Indexul coșului corect, din `bins`. */
  bin: number;
}

/** „Sortează în categorii”: cartonașele se pun în 2–3 coșuri. */
export interface SortBlock {
  id: string;
  type: 'sort';
  instruction: string;
  bins: string[];
  items: SortItem[];
  explanation: string;
}

/** „Înainte / după”: două imagini suprapuse, cu un glisor între ele. */
export interface CompareBlock {
  id: string;
  type: 'compare';
  title?: string;
  before: string;
  beforeAlt: string;
  beforeLabel: string;
  after: string;
  afterAlt: string;
  afterLabel: string;
  caption: string;
}

export interface ChoiceOption {
  text: string;
  isCorrect: boolean;
  feedback: string;
}

/** „Mini-scenariu”: un „Ce ai face?” direct în lecție, fără cronometru. */
export interface ChoiceBlock {
  id: string;
  type: 'choice';
  situation: string;
  options: ChoiceOption[];
  explanation: string;
}

export type Block = TextBlock | KeyPointsBlock | QuizBlock | OrderBlock | TrueFalseBlock | HazardsBlock | AnnotatedBlock
  | MatchBlock | SortBlock | CompareBlock | ChoiceBlock;
export type BlockType = Block['type'];

export interface Chapter {
  title: string;
  blocks: Block[];
}

export interface Source {
  title: string;
  url: string;
  publisher: string;
}

export interface Lesson {
  id: string;
  categoryId: string;
  slug: string;
  title: string;
  summary: string;
  difficulty: Difficulty;
  durationMin: number;
  tags: string[];
  chapters: Chapter[];
  sources: Source[];
  updatedAt: string;
}

export type Role = 'user' | 'admin';

/** Contul autentificat, așa cum îl vede interfața (parola o verifică doar Supabase). */
export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
  /** false = cont creat doar cu Google (fără parolă pe „Eu Știu!”). */
  hasPassword: boolean;
}

export interface ScenarioOption {
  text: string;
  isCorrect: boolean;
  /** Ce s-ar întâmpla dacă alegi această variantă. */
  consequence: string;
}

export interface Scenario {
  id: string;
  categoryId: string;
  slug: string;
  title: string;
  situation: string;
  difficulty: Difficulty;
  /** Lipsă → DEFAULT_TIME_LIMIT_SEC (30 s). */
  timeLimitSec?: number;
  image?: string;
  imageAlt?: string;
  /** 3–4 variante, exact una corectă. */
  options: ScenarioOption[];
  /** Ce se întâmplă dacă nu reacționezi la timp (decizia 10). */
  timeoutConsequence: string;
  /** „De ce?” — explicația scenariului, afișată după orice răspuns. */
  explanation: string;
  relatedLessonSlug?: string;
  sources: Source[];
}

/** Cel mai bun rezultat al unui utilizator la un scenariu (doar acesta se păstrează). */
export interface ScenarioResult {
  userId: string;
  scenarioId: string;
  bestCorrect: boolean;
  /** Timpul celui mai bun răspuns; null dacă timpul a expirat. */
  bestTimeSec: number | null;
  attempts: number;
  lastAttemptAt: string;
}

/** O rundă terminată — istoric pentru „Ultimele tale încercări” și graficul din etapa 6. */
export interface RoundRecord {
  id: string;
  userId: string;
  /** null = rundă amestecată, din toate categoriile. */
  categoryId: string | null;
  total: number;
  correct: number;
  finishedAt: string;
}

/** Răspunsul dat la un scenariu, în timpul unei runde (nu se salvează ca atare). */
export interface ScenarioAnswer {
  scenarioId: string;
  /** Indexul variantei alese în lista originală; null = timpul a expirat. */
  chosenIndex: number | null;
  isCorrect: boolean;
  timeTakenSec: number;
}

export interface LessonProgress {
  userId: string;
  lessonId: string;
  /** Id-urile blocurilor interactive terminate. */
  doneBlocks: string[];
  /** Cel mai bun scor (răspunsuri corecte) la fiecare bloc quiz, după id-ul blocului. */
  quizScores: Record<string, number>;
  completed: boolean;
  attempts: number;
  lastAttemptAt: string;
}

/** O insignă câștigată (etapa 6). Definițiile insignelor sunt în services/badgeService.ts. */
export interface Achievement {
  userId: string;
  badgeId: string;
  earnedAt: string;
}
