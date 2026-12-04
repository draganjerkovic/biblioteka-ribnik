import { createFileRoute } from '@tanstack/react-router';
import { AuthForm, safeDestination } from '@/components/library/auth-form';
import { libraryHead } from '@/lib/library-head';
export const Route = createFileRoute('/prijava')({ validateSearch: (search: Record<string, unknown>): { redirect?: string } => typeof search['redirect'] === 'string' ? { redirect: safeDestination(search['redirect']) } : {}, head: () => libraryHead('Prijava', 'Prijavite se u svoju privatnu evidenciju Biblioteke Ribnik.'), component: Login });
function Login() { const search = Route.useSearch(); return <AuthForm redirect={search.redirect ?? '/'} />; }
