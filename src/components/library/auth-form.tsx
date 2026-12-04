import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { LogIn, UserPlus, ArrowRight, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useLibraryAuth } from '@/lib/library-auth';
import { libraryClient, friendlyError } from '@/lib/library-client';
import { validateRegistrationPassword } from '@/lib/library-rules';
import { Field, PageHeading, LoadingState } from './common';
export function safeDestination(value: unknown): string { return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') && !value.includes('\\') ? value : '/'; }
export function AuthForm({ registration = false, redirect = '/' }: { registration?: boolean; redirect?: string }) {
  const auth = useLibraryAuth(); const navigate = useNavigate();
  const [email, setEmail] = useState(''); const [name, setName] = useState(''); const [password, setPassword] = useState(''); const [confirmation, setConfirmation] = useState(''); const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [sent, setSent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  useEffect(() => { if (!auth.loading && auth.user) void navigate({ to: safeDestination(redirect), replace: true }); }, [auth.loading, auth.user, navigate, redirect]);
  async function submit(event: FormEvent) {
    event.preventDefault(); if (busy) return;
    const validation: Record<string, string> = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) validation['email'] = 'Unesite ispravnu e-mail adresu.';
    if (registration && (name.trim().length < 2 || name.trim().length > 100)) validation['name'] = 'Prikazno ime mora imati od 2 do 100 znakova.';
    if (registration) Object.assign(validation, validateRegistrationPassword(password, confirmation));
    if (!password) validation['password'] = 'Unesite lozinku.';
    setErrors(validation); if (Object.keys(validation).length) return;
    setBusy(true); setError('');
    if (registration) {
      const { data, error: authError } = await libraryClient.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: window.location.origin, data: { display_name: name.trim() } } });
      if (authError) setError(friendlyError(authError));
      else if (!data.session) setSent(true);
      else await navigate({ to: '/', replace: true });
    } else {
      const { error: authError } = await libraryClient.auth.signInWithPassword({ email: email.trim(), password });
      if (authError) setError(friendlyError(authError)); else await navigate({ to: safeDestination(redirect), replace: true });
    }
    setBusy(false);
  }
  if (auth.loading) return <LoadingState />;
  return <div className="auth-layout"><PageHeading title={registration ? 'Kreiraj nalog' : 'Dobro došli nazad'} subtitle={registration ? 'Vaša privatna evidencija u Biblioteci Ribnik.' : 'Prijavite se u Biblioteku Ribnik.'} /><div className="form-surface">{sent ? <div className="success-message" role="status"><Mail className="size-6 mb-3" /><h2 className="font-semibold">Provjerite svoj e-mail</h2><p>Poslali smo vam link za potvrdu naloga. Otvorite ga da biste završili registraciju, a zatim se prijavite.</p><Button asChild className="mt-5"><Link to="/prijava" search={{}}>Na prijavu<ArrowRight /></Link></Button></div> : <form onSubmit={event => void submit(event)} noValidate>{error && <p className="error-message" role="alert">{error}</p>}{registration && <Field id="display-name" label="Prikazno ime" error={errors['name']}><Input id="display-name" value={name} onChange={e => setName(e.target.value)} autoComplete="name" required maxLength={100} aria-invalid={Boolean(errors['name'])} /></Field>}<Field id="email" label="E-mail adresa" error={errors['email']}><Input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="ime@primjer.com" autoComplete="email" required aria-invalid={Boolean(errors['email'])} /></Field><Field id="password" label="Lozinka" error={errors['password']}><Input id="password" type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete={registration ? 'new-password' : 'current-password'} required aria-invalid={Boolean(errors['password'])} />{registration && <p className="mt-2 text-xs text-muted-foreground">Najmanje 8 znakova.</p>}</Field>{registration && <Field id="confirmation" label="Potvrda lozinke" error={errors['confirmation']}><Input id="confirmation" type="password" value={confirmation} onChange={e => setConfirmation(e.target.value)} autoComplete="new-password" required aria-invalid={Boolean(errors['confirmation'])} /></Field>}<Button className="w-full h-11" type="submit" disabled={busy}>{registration ? <UserPlus /> : <LogIn />}{busy ? 'Sačekajte…' : registration ? 'Kreiraj nalog' : 'Prijavi se'}</Button></form>}</div><p className="auth-footnote">{registration ? <>Već imate nalog? <Link to="/prijava" search={{}}>Prijavi se</Link></> : <>Nemate nalog? <Link to="/registracija">Kreiraj nalog</Link></>}</p></div>;
}
