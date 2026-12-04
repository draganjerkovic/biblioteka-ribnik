import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { BookOpen, Check } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from '@/components/ui/alert-dialog';
import { libraryClient, friendlyError, type Loan, type Member } from '@/lib/library-client';
import { formatDate, formatReturned, confirmedReturn } from '@/lib/library-rules';
import { Status } from './common';
export function LoanList({ loans, members, allowReturn = false }: { loans: Loan[]; members: Member[]; allowReturn?: boolean }) {
  const [selected, setSelected] = useState<Loan | null>(null); const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const queryClient = useQueryClient();
  const memberName = (loan: Loan) => members.find(m => m.id === loan.member_id)?.full_name ?? 'Član';
  async function returnBook() {
    if (!selected || busy) return; setBusy(true); setError('');
    const { data, error: updateError } = await libraryClient.from('loans').update({ returned_at: new Date().toISOString() }).eq('id', selected.id).is('returned_at', null).select('id');
    if (updateError) { setError(friendlyError(updateError)); setBusy(false); return; }
    await queryClient.invalidateQueries({ queryKey: ['loans'] });
    if (confirmedReturn(data)) { toast.success('Knjiga je označena kao vraćena'); setSelected(null); }
    else { setError('Pozajmica je već vraćena ili više nije dostupna. Evidencija je osvježena.'); }
    setBusy(false);
  }
  const returnAction = (loan: Loan) => loan.returned_at ? <span className="text-muted-foreground text-xs">{formatReturned(loan.returned_at)}</span> : <Button variant="outline" size="sm" disabled={busy} onClick={() => { setSelected(loan); setError(''); }}><Check />Označi kao vraćeno</Button>;
  return <><div className="table-wrap"><table className="data-table"><thead><tr><th>Knjiga</th>{!allowReturn && <th>Član biblioteke</th>}<th>Datum izdavanja</th><th>Rok vraćanja</th><th>Status</th>{allowReturn && <th>Vraćanje</th>}</tr></thead><tbody>{loans.map(loan => <tr key={loan.id}><td><div className="book-cell"><BookOpen /><div><div className="book-title">{loan.book_title}</div>{loan.author && <div className="book-author">{loan.author}</div>}</div></div></td>{!allowReturn && <td><Link to="/clanovi/$id" params={{ id: loan.member_id }}>{memberName(loan)}</Link></td>}<td>{formatDate(loan.borrowed_on)}</td><td>{formatDate(loan.due_on)}</td><td><Status loan={loan} /></td>{allowReturn && <td>{returnAction(loan)}</td>}</tr>)}</tbody></table></div>
  <div className="mobile-data">{loans.map(loan => <article className="mobile-record" key={loan.id}><div className="mobile-record-top"><div><h3 className="book-title">{loan.book_title}</h3>{loan.author && <p className="book-author">{loan.author}</p>}</div><Status loan={loan} /></div>{!allowReturn && <Link to="/clanovi/$id" params={{ id: loan.member_id }} className="mt-3 block text-xs">{memberName(loan)}</Link>}<dl className="mobile-record-details"><div><dt>Datum izdavanja</dt><dd>{formatDate(loan.borrowed_on)}</dd></div><div><dt>Rok vraćanja</dt><dd>{formatDate(loan.due_on)}</dd></div>{loan.returned_at && <div><dt>Vraćeno</dt><dd>{formatReturned(loan.returned_at)}</dd></div>}</dl>{allowReturn && !loan.returned_at && <div className="mobile-return">{returnAction(loan)}</div>}</article>)}</div>
  <AlertDialog open={Boolean(selected)} onOpenChange={value => { if (!value && !busy) setSelected(null); }}><AlertDialogContent className="max-w-[calc(100%-2rem)] sm:max-w-lg"><AlertDialogHeader><AlertDialogTitle>Potvrdi vraćanje knjige</AlertDialogTitle><AlertDialogDescription>Da li je knjiga „{selected?.book_title}“ vraćena u biblioteku? Biće zabilježeni trenutni datum i vrijeme.</AlertDialogDescription></AlertDialogHeader>{error && <p className="error-message" role="alert">{error}</p>}<AlertDialogFooter><AlertDialogCancel disabled={busy}>Odustani</AlertDialogCancel><Button disabled={busy} onClick={() => void returnBook()}><Check />{busy ? 'Čuvanje…' : 'Potvrdi vraćanje'}</Button></AlertDialogFooter></AlertDialogContent></AlertDialog></>;
}
