import { createClient } from '@supabase/supabase-js';
export type Member = { id: string; user_id: string; full_name: string; created_at: string };
export type Loan = { id: string; user_id: string; member_id: string; book_title: string; author: string | null; borrowed_on: string; due_on: string; returned_at: string | null; created_at: string };
export type Profile = { id: string; display_name: string | null; created_at: string };
type Table<Row, Insert, Update> = { Row: Row; Insert: Insert; Update: Update; Relationships: [] };
type Database = { public: { Tables: {
  members: Table<Member, { user_id: string; full_name: string }, never>;
  loans: Table<Loan, { user_id: string; member_id: string; book_title: string; author: string | null; borrowed_on: string; due_on: string }, { returned_at: string }>;
  profiles: Table<Profile, { id: string; display_name: string | null }, { display_name: string | null }>;
}; Views: Record<string, never>; Functions: Record<string, never>; Enums: Record<string, never>; CompositeTypes: Record<string, never> } };
// Public configuration only. Fixed fallbacks keep publishing bound to the requested project.
export const libraryClient = createClient<Database>(
  import.meta.env['VITE_SUPABASE_URL'] || 'https://hxppfgvjnlpfeccvdxhq.supabase.co',
  import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY'] || 'sb_publishable_XNcRSjdTjyTNtD-O6i-Z7A_AOlkUmba',
  { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } },
);
export function friendlyError(error: unknown): string {
  const message = error instanceof Error ? error.message : typeof error === 'object' && error !== null && 'message' in error ? String(error.message) : '';
  if (/Invalid login credentials/i.test(message)) return 'E-mail ili lozinka nisu ispravni.';
  if (/Email not confirmed/i.test(message)) return 'Potvrdite e-mail prije prijave. Provjerite poštu.';
  if (/already registered|already been registered/i.test(message)) return 'Nalog s ovom e-mail adresom već postoji.';
  if (/rate limit|too many|after \d+ seconds/i.test(message)) return 'Previše pokušaja. Sačekajte malo pa pokušajte ponovo.';
  if (/permission denied|row-level security/i.test(message)) return 'Baza nije dozvolila čuvanje. Pokrenite skriptu popravka-upisa.sql u SQL Editoru.';
  if (/schema cache|does not exist|Could not find the table/i.test(message)) return 'Evidencija nije spremna. Potrebno je provjeriti tabele u postojećoj bazi.';
  if (/fetch|network/i.test(message)) return 'Veza nije uspjela. Provjerite internet i pokušajte ponovo.';
  const code = typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : '';
  return `Radnja nije uspjela. Pokušajte ponovo ili provjerite postavke baze.${code ? ` (šifra: ${code})` : ''}`;
}
