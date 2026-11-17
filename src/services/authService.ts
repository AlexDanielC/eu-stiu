import type { PublicUser, Role, User } from '../types';
import { SessionRepository } from '../repositories/SessionRepository';
import { UserRepository } from '../repositories/UserRepository';
import { generateId, generateSalt, hashPassword, sha256Hex } from '../utils/crypto';
import { normalizeEmail } from '../utils/validation';

/**
 * Hash-uri SHA-256 ale email-urilor de admin (email normalizat: fără spații, litere mici).
 * În cod NU se păstrează adresa propriu-zisă, pentru că repo-ul este public.
 * Pentru a adăuga un admin: echo -n "email@exemplu.ro" | shasum -a 256
 */
const ADMIN_EMAIL_HASHES: readonly string[] = [
  '834d0956518a7425b898c92d82b0016436981de684c0875201552d022d9154b4',
];

export type AuthResult = { ok: true; user: PublicUser } | { ok: false; error: string };

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

function toPublic(user: User): PublicUser {
  return { id: user.id, name: user.name, email: user.email, role: user.role, createdAt: user.createdAt };
}

async function roleFor(email: string): Promise<Role> {
  return ADMIN_EMAIL_HASHES.includes(await sha256Hex(email)) ? 'admin' : 'user';
}

function startSession(user: User): void {
  SessionRepository.save({ userId: user.id, createdAt: new Date().toISOString() });
}

export const authService = {
  async register(input: RegisterInput): Promise<AuthResult> {
    const email = normalizeEmail(input.email);
    if (UserRepository.findByEmail(email)) {
      return { ok: false, error: 'Există deja un cont cu această adresă de email. Autentifică-te.' };
    }
    const salt = generateSalt();
    const user: User = {
      id: generateId(),
      name: input.name.trim(),
      email,
      passwordHash: await hashPassword(input.password, salt),
      salt,
      role: await roleFor(email),
      createdAt: new Date().toISOString(),
    };
    UserRepository.create(user);
    startSession(user);
    return { ok: true, user: toPublic(user) };
  },

  async login(emailInput: string, password: string): Promise<AuthResult> {
    const user = UserRepository.findByEmail(normalizeEmail(emailInput));
    const hash = user ? await hashPassword(password, user.salt) : null;
    if (!user || hash !== user.passwordHash) {
      return { ok: false, error: 'Email sau parolă greșită.' };
    }
    startSession(user);
    return { ok: true, user: toPublic(user) };
  },

  logout(): void {
    SessionRepository.clear();
  },

  getCurrentUser(): PublicUser | null {
    const session = SessionRepository.get();
    const user = session ? UserRepository.findById(session.userId) : undefined;
    return user ? toPublic(user) : null;
  },
};
