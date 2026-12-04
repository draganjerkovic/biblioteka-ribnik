import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { membersOptions, loansOptions } from '@/lib/library-queries';
import { libraryHead } from '@/lib/library-head';
import { formatDate, loanStatus } from '@/lib/library-rules';
import { LoanList } from '@/components/library/loan-list';
import { PageHeading, NewLoanLink, BackToMembers, EmptyState, LoadingState, DataError } from '@/components/library/common';
export const Route = createFileRoute('/_authenticated/clanovi/$id')({ head: () => libraryHead('Profil člana', 'Pozajmljene i vraćene knjige izabranog člana biblioteke.'), loader: async ({ context }) => { await Promise.all([context.queryClient.ensureQueryData(membersOptions(context.user.id)), context.queryClient.ensureQueryData(loansOptions(context.user.id))]); }, component: MemberProfile, pendingComponent: LoadingState, errorComponent: DataError });
function MemberProfile() {
 const { user } = Route.useRouteContext(); const { id } = Route.useParams(); const { data: members } = useSuspenseQuery(membersOptions(user.id)); const { data: allLoans } = useSuspenseQuery(loansOptions(user.id)); const member = members.find(m => m.id === id);
 if (!member) return <EmptyState title="Član nije pronađen" description="Ovaj član nije dostupan u vašoj evidenciji."><BackToMembers /></EmptyState>;
 const loans = allLoans.filter(loan => loan.member_id === id); const active = loans.filter(loan => !loan.returned_at).length; const overdue = loans.filter(loan => loanStatus(loan) === 'overdue').length;
 return <><div className="mb-5"><BackToMembers /></div><PageHeading title={member.full_name} subtitle={`Član od ${formatDate(member.created_at)}`}><NewLoanLink memberId={id} /></PageHeading><div className="profile-counts"><span><strong>{loans.length}</strong> ukupno pozajmica</span><span><strong>{active}</strong> nevraćenih knjiga</span><span><strong>{overdue}</strong> prekoračenih rokova</span></div><div className="section-heading"><h2>Pozajmice člana</h2></div>{loans.length ? <LoanList loans={loans} members={[member]} allowReturn /> : <EmptyState title="Još nema pozajmica" description="Ovaj član još nije pozajmio knjigu."><NewLoanLink memberId={id} /></EmptyState>}</>;
}
