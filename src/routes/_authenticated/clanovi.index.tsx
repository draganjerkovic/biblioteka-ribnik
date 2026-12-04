import { useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Search, ArrowRight, UserRound } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { membersOptions, loansOptions } from '@/lib/library-queries';
import { libraryHead } from '@/lib/library-head';
import { formatDate } from '@/lib/library-rules';
import { PageHeading, NewMemberLink, EmptyState, LoadingState, DataError } from '@/components/library/common';
export const Route = createFileRoute('/_authenticated/clanovi/')({ head: () => libraryHead('Članovi', 'Pregled i pretraga članova vaše bibliotekarske evidencije.'), loader: async ({ context }) => { await Promise.all([context.queryClient.ensureQueryData(membersOptions(context.user.id)), context.queryClient.ensureQueryData(loansOptions(context.user.id))]); }, component: Members, pendingComponent: LoadingState, errorComponent: DataError });
function Members() {
  const { user } = Route.useRouteContext(); const { data: members } = useSuspenseQuery(membersOptions(user.id)); const { data: loans } = useSuspenseQuery(loansOptions(user.id)); const [search, setSearch] = useState('');
  const filtered = members.filter(member => member.full_name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()));
  const active = (id: string) => loans.filter(loan => loan.member_id === id && !loan.returned_at).length;
  return <><PageHeading title="Članovi biblioteke" subtitle={`${members.length} članova u vašoj evidenciji`}><NewMemberLink /></PageHeading><div className="data-toolbar"><div className="search-control"><Search /><Input value={search} onChange={e => setSearch(e.target.value)} aria-label="Pretraga članova po imenu" placeholder="Pretraži članove po imenu…" /></div></div>{filtered.length === 0 ? <EmptyState title={members.length === 0 ? 'Još nema članova' : 'Nema pronađenih članova'} description={members.length === 0 ? 'Dodajte prvog člana u svoju evidenciju.' : 'Pokušajte s drugim imenom ili poništite pretragu.'}>{members.length === 0 ? <NewMemberLink /> : <Button variant="outline" onClick={() => setSearch('')}>Poništi pretragu</Button>}</EmptyState> : <><div className="table-wrap"><table className="data-table"><thead><tr><th>Ime i prezime</th><th>Datum upisa</th><th>Nevraćene knjige</th><th /></tr></thead><tbody>{filtered.map(member => <tr key={member.id}><td><Link to="/clanovi/$id" params={{ id: member.id }} className="book-cell"><UserRound className="size-4" />{member.full_name}</Link></td><td>{formatDate(member.created_at)}</td><td>{active(member.id)}</td><td><Button variant="ghost" size="icon" asChild><Link to="/clanovi/$id" params={{ id: member.id }} aria-label={`Otvori profil: ${member.full_name}`}><ArrowRight /></Link></Button></td></tr>)}</tbody></table></div><div className="mobile-data">{filtered.map(member => <article className="mobile-record" key={member.id}><Link to="/clanovi/$id" params={{ id: member.id }} className="mobile-record-top"><h2 className="book-title">{member.full_name}</h2><ArrowRight className="size-4" /></Link><dl className="mobile-record-details"><div><dt>Datum upisa</dt><dd>{formatDate(member.created_at)}</dd></div><div><dt>Nevraćene knjige</dt><dd>{active(member.id)}</dd></div></dl></article>)}</div></>}</>;
}
