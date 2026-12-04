import { useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { loansOptions, membersOptions } from '@/lib/library-queries';
import { loanStatus, type LoanStatus } from '@/lib/library-rules';
import { libraryHead } from '@/lib/library-head';
import { LoanList } from '@/components/library/loan-list';
import { PageHeading, NewLoanLink, EmptyState, LoadingState, DataError } from '@/components/library/common';
export const Route = createFileRoute('/_authenticated/pozajmice/')({ head: () => libraryHead('Pozajmice', 'Sve pozajmice knjiga s pretragom i pregledom rokova vraćanja.'), loader: async ({ context }) => { await Promise.all([context.queryClient.ensureQueryData(loansOptions(context.user.id)), context.queryClient.ensureQueryData(membersOptions(context.user.id))]); }, component: Loans, pendingComponent: LoadingState, errorComponent: DataError });
function Loans() {
 const { user } = Route.useRouteContext(); const { data: loans } = useSuspenseQuery(loansOptions(user.id)); const { data: members } = useSuspenseQuery(membersOptions(user.id)); const [search, setSearch] = useState(''); const [filter, setFilter] = useState<LoanStatus | ''>('');
 const filtered = loans.filter(loan => (!filter || loanStatus(loan) === filter) && `${loan.book_title} ${members.find(m => m.id === loan.member_id)?.full_name ?? ''}`.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()));
 return <><PageHeading title="Pozajmice" subtitle={`${loans.length} pozajmica u vašoj evidenciji`}><NewLoanLink /></PageHeading><div className="data-toolbar"><div className="search-control"><Search /><Input aria-label="Pretraga pozajmica" placeholder="Pretraži knjigu ili člana…" value={search} onChange={e => setSearch(e.target.value)} /></div><select className="filter-select" aria-label="Filter po statusu" value={filter} onChange={e => { const value = e.target.value; if (value === '' || value === 'active' || value === 'overdue' || value === 'returned') setFilter(value); }}><option value="">Svi statusi</option><option value="active">Aktivna</option><option value="overdue">Rok prekoračen</option><option value="returned">Vraćena</option></select></div>{filtered.length ? <LoanList loans={filtered} members={members} /> : <EmptyState title={loans.length ? 'Nema rezultata' : 'Još nema pozajmica'} description={loans.length ? 'Nijedna pozajmica ne odgovara izabranoj pretrazi.' : 'Evidentirajte prvu knjigu izdatu članu.'}>{loans.length ? <Button variant="outline" onClick={() => { setSearch(''); setFilter(''); }}>Poništi pretragu i filter</Button> : <NewLoanLink />}</EmptyState>}</>;
}
