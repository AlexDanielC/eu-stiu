import type { User } from '../types';
import { readJson, writeJson } from '../utils/storage';

const KEY = 'users';

function readAll(): User[] {
  return readJson<User[]>(KEY, []);
}

export const UserRepository = {
  findByEmail(email: string): User | undefined {
    return readAll().find((user) => user.email === email);
  },

  findById(id: string): User | undefined {
    return readAll().find((user) => user.id === id);
  },

  create(user: User): User {
    writeJson(KEY, [...readAll(), user]);
    return user;
  },
};
