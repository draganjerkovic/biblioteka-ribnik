import { createFileRoute } from '@tanstack/react-router';
import { AuthForm } from '@/components/library/auth-form';
import { libraryHead } from '@/lib/library-head';
export const Route = createFileRoute('/registracija')({ head: () => libraryHead('Registracija', 'Kreirajte bibliotekarski nalog za vlastitu evidenciju članova i pozajmica.'), component: Registration });
function Registration() { return <AuthForm registration />; }
