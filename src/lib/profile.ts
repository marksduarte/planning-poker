import type { Role } from './types';

const KEY = 'poker-plain:profile';

export interface Profile {
  name: string;
  role: Role;
}

export function loadProfile(): Profile | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as Partial<Profile>;
    if (typeof p.name === 'string' && (p.role === 'dev' || p.role === 'qa' || p.role === 'sm')) {
      return { name: p.name, role: p.role };
    }
  } catch {
    /* localStorage indisponível: segue sem perfil salvo */
  }
  return null;
}

export function saveProfile(p: Profile) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* ignora */
  }
}
