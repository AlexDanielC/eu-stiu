import type { Role } from '../types';
import { supabase } from '../lib/supabase';

export interface Profile {
  name: string;
  role: Role;
  createdAt: string;
}

/** Profilul contului (tabelul profiles): numele și rolul. Rolul se schimbă doar din panoul Supabase. */
export const ProfileRepository = {
  async get(userId: string): Promise<Profile | null> {
    const { data, error } = await supabase.from('profiles').select('name, role, created_at').eq('id', userId).maybeSingle();
    if (error || !data) {
      if (error) console.error('Profilul nu s-a putut încărca:', error);
      return null;
    }
    return { name: data.name as string, role: data.role === 'admin' ? 'admin' : 'user', createdAt: data.created_at as string };
  },
};
