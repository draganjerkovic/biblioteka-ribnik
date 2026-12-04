import { createContext, useContext } from 'react';
import type { User } from '@supabase/supabase-js';
export type LibraryAuth = { user: User | null; loading: boolean };
export const AuthContext = createContext<LibraryAuth>({ user: null, loading: true });
export const useLibraryAuth = () => useContext(AuthContext);
