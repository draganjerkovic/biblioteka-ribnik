export type LoanStatus = 'active' | 'overdue' | 'returned';
export const statusLabels: Record<LoanStatus, string> = { active: 'Aktivna', overdue: 'Rok prekoračen', returned: 'Vraćena' };
export function sarajevoToday(now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Sarajevo', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const get = (type: string) => parts.find(p => p.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}
export function loanStatus(loan: { returned_at: string | null; due_on: string }, today = sarajevoToday()): LoanStatus {
  if (loan.returned_at) return 'returned';
  return loan.due_on < today ? 'overdue' : 'active';
}
export function formatDate(value: string): string {
  const [year, month, day] = value.slice(0, 10).split('-');
  return `${day}.${month}.${year}.`;
}
export function formatReturned(value: string): string {
  return new Intl.DateTimeFormat('sr-Latn-BA', { timeZone: 'Europe/Sarajevo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(value));
}
export function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
export function validateMember(name: string): string | undefined {
  const length = name.trim().length;
  return length < 2 || length > 100 ? 'Ime i prezime mora imati od 2 do 100 znakova.' : undefined;
}
export type LoanInput = { member_id: string; book_title: string; author: string; borrowed_on: string; due_on: string };
export function validateLoan(input: LoanInput): Partial<Record<keyof LoanInput, string>> {
  const errors: Partial<Record<keyof LoanInput, string>> = {};
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(input.member_id)) errors.member_id = 'Izaberite člana biblioteke.';
  if (input.book_title.trim().length < 2 || input.book_title.trim().length > 150) errors.book_title = 'Naslov mora imati od 2 do 150 znakova.';
  if (input.author.trim().length > 120) errors.author = 'Autor može imati najviše 120 znakova.';
  if (!isCalendarDate(input.borrowed_on)) errors.borrowed_on = 'Unesite ispravan datum izdavanja.';
  if (!isCalendarDate(input.due_on)) errors.due_on = 'Unesite ispravan rok vraćanja.';
  else if (isCalendarDate(input.borrowed_on) && input.due_on < input.borrowed_on) errors.due_on = 'Rok vraćanja ne može biti prije datuma izdavanja.';
  return errors;
}
export function memberPayload(full_name: string, userId: string) { return { user_id: userId, full_name: full_name.trim() }; }
export function loanPayload(input: LoanInput, userId: string) { return { user_id: userId, member_id: input.member_id, book_title: input.book_title.trim(), author: input.author.trim() || null, borrowed_on: input.borrowed_on, due_on: input.due_on }; }
export function confirmedWrite(rows: unknown[] | null): boolean { return rows?.length === 1; }
export const confirmedReturn = confirmedWrite;
export function profilePayload(userId: string, displayName: string) { return { id: userId, display_name: displayName.trim() }; }
export function validateRegistrationPassword(password: string, confirmation: string): { password?: string; confirmation?: string } {
  return {
    ...(password.length < 8 ? { password: 'Lozinka mora imati najmanje 8 znakova.' } : {}),
    ...(confirmation !== password ? { confirmation: 'Lozinke se ne podudaraju.' } : {}),
  };
}
