export type Difficulty = 'usor' | 'mediu' | 'avansat';

export interface Category {
  id: string;
  slug: string;
  title: string;
  description: string;
  icon: string;
  order: number;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface Chapter {
  title: string;
  /** Conținut în format Markdown (HTML-ul brut nu este randat). */
  body: string;
  image?: string;
  imageAlt?: string;
  keyPoints: string[];
  quiz: QuizQuestion[];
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

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  salt: string;
  role: Role;
  createdAt: string;
}

/** Utilizatorul fără date sensibile — ce se expune în interfață. */
export type PublicUser = Omit<User, 'passwordHash' | 'salt'>;

export interface Session {
  userId: string;
  createdAt: string;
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
  /** Scenariu provizoriu, de verificat de autor. */
  isDraft?: boolean;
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
  /** Cel mai bun scor (răspunsuri corecte) la quiz-ul fiecărui capitol, după indexul capitolului. */
  chapterScores: Record<number, number>;
  completed: boolean;
  /** Suma celor mai bune scoruri pe capitole. */
  bestScore: number;
  attempts: number;
  lastAttemptAt: string;
}
