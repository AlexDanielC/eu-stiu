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
