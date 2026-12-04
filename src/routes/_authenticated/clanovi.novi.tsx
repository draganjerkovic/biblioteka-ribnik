import { useState, type FormEvent } from 'react';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { libraryClient, friendlyError } from '@/lib/library-client';
import { validateMember, memberPayload } from '@/lib/library-rules';
import { libraryHead } from '@/lib/library-head';
import { Field, PageHeading, BackToMembers } from '@/components/library/common';
export const Route = createFileRoute('/_authenticated/clanovi/novi')({ head: () => libraryHead('Dodaj člana', 'Upis novog člana u evidenciju Biblioteke Ribnik.'), component: NewMember });
function NewMember() {
 const [name, setName] = useState(''); const [error, setError] = useState(''); const [fieldError, setFieldError] = useState<string>(); const [busy, setBusy] = useState(false); const navigate = useNavigate(); const queryClient = useQueryClient(); const { user } = Route.useRouteContext();
 async function submit(event: FormEvent) { event.preventDefault(); if (busy) return; const validation = validateMember(name); setFieldError(validation); if (validation) return; setBusy(true); setError(''); const { data, error: insertError } = await libraryClient.from('members').insert(memberPayload(name, user.id)).select('*').single(); if (insertError) { setError(friendlyError(insertError)); setBusy(false); return; } await queryClient.invalidateQueries({ queryKey: ['members'] }); toast.success('Član je sačuvan'); await navigate({ to: '/clanovi/$id', params: { id: data.id } }); setBusy(false); }
 return <><PageHeading title="Dodaj člana" subtitle="Novi čitalac u vašoj bibliotekarskoj evidenciji." /><form className="form-surface" onSubmit={e => void submit(e)} noValidate>{error && <p className="error-message" role="alert">{error}</p>}<Field id="full-name" label="Ime i prezime" error={fieldError}><Input id="full-name" value={name} onChange={e => setName(e.target.value)} placeholder="npr. Ana Petrović" autoComplete="name" required maxLength={100} aria-invalid={Boolean(fieldError)} /></Field><div className="form-actions"><Button type="submit" disabled={busy}><UserPlus />{busy ? 'Čuvanje…' : 'Sačuvaj člana'}</Button><BackToMembers /></div></form></>;
}
