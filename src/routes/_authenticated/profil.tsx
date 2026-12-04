import { useState, type FormEvent } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery, useQueryClient } from '@tanstack/react-query';
import { Save } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { libraryClient, friendlyError } from '@/lib/library-client';
import { profileOptions } from '@/lib/library-queries';
import { profilePayload, confirmedWrite } from '@/lib/library-rules';
import { libraryHead } from '@/lib/library-head';
import { PageHeading, Field, LoadingState, DataError } from '@/components/library/common';
export const Route = createFileRoute('/_authenticated/profil')({ head: () => libraryHead('Moj profil', 'Privatni profil bibliotekara Biblioteke Ribnik.'), loader: async ({ context }) => { await context.queryClient.ensureQueryData(profileOptions(context.user.id)); }, component: Profile, pendingComponent: LoadingState, errorComponent: DataError });
function Profile() {
  const { user } = Route.useRouteContext();
  const { data: profile } = useSuspenseQuery(profileOptions(user.id));
  const [name, setName] = useState(profile?.display_name ?? String(user.user_metadata['display_name'] ?? ''));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const queryClient = useQueryClient();
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const clean = name.trim();
    if (clean.length < 2 || clean.length > 100) { setError('Prikazno ime mora imati od 2 do 100 znakova.'); return; }
    setBusy(true); setError('');
    const { data: updated, error: updateError } = await libraryClient.from('profiles').update({ display_name: clean }).eq('id', user.id).select('id');
    if (updateError) {
      setError(friendlyError(updateError));
    } else if (updated.length === 0) {
      // Profil nije postojao: kreira se prvi put, vlastitim identifikatorom.
      const { data: inserted, error: insertError } = await libraryClient.from('profiles').insert(profilePayload(user.id, clean)).select('id');
      if (insertError) setError(friendlyError(insertError));
      else if (!confirmedWrite(inserted)) setError('Profil nije sačuvan. Provjerite prijavu i dozvole u bazi.');
      else { await queryClient.invalidateQueries({ queryKey: ['profile', user.id] }); toast.success('Profil je sačuvan'); }
    } else {
      await queryClient.invalidateQueries({ queryKey: ['profile', user.id] });
      toast.success('Profil je sačuvan');
    }
    setBusy(false);
  }
  return <><PageHeading title="Moj profil" subtitle="Vaši podaci vidljivi su samo vama." /><form className="form-surface" onSubmit={e => void submit(e)} noValidate>{error && <p className="error-message" role="alert">{error}</p>}<Field id="profile-email" label="E-mail adresa"><Input id="profile-email" value={user.email ?? ''} readOnly /></Field><Field id="profile-name" label="Prikazno ime"><Input id="profile-name" value={name} onChange={e => setName(e.target.value)} required maxLength={100} /></Field><div className="form-actions"><Button disabled={busy} type="submit"><Save />{busy ? 'Čuvanje…' : 'Sačuvaj profil'}</Button></div></form></>;
}
