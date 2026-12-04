import { Link, useRouter, type ErrorComponentProps } from '@tanstack/react-router';
import { BookOpen, LoaderCircle, Plus, ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { friendlyError } from '@/lib/library-client';
import { loanStatus, statusLabels } from '@/lib/library-rules';
export function PageHeading({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
  return <div className="page-heading"><div><h1 className="page-title">{title}</h1>{subtitle && <p className="page-subtitle">{subtitle}</p>}</div>{children && <div className="action-row">{children}</div>}</div>;
}
export function Status({ loan }: { loan: { due_on: string; returned_at: string | null } }) { const status = loanStatus(loan); return <span className={`status status-${status}`}>{statusLabels[status]}</span>; }
export function LoadingState() { return <div className="state-message" role="status"><LoaderCircle className="size-4 animate-spin" /> Učitavanje evidencije…</div>; }
export function DataError({ error, reset }: ErrorComponentProps) { const router = useRouter(); return <div><p className="error-message" role="alert">{friendlyError(error)}</p><Button variant="outline" onClick={() => { void router.invalidate(); reset(); }}>Pokušaj ponovo</Button></div>; }
export function EmptyState({ title, description, children }: { title: string; description: string; children?: ReactNode }) { return <div className="empty-state"><BookOpen /><h2>{title}</h2><p>{description}</p>{children}</div>; }
export function NewLoanLink({ memberId }: { memberId?: string }) { return <Button asChild><Link to="/pozajmice/nova" search={memberId ? { clan: memberId } : {}}><Plus />Nova pozajmica</Link></Button>; }
export function NewMemberLink() { return <Button asChild><Link to="/clanovi/novi"><Plus />Dodaj člana</Link></Button>; }
export function BackToMembers() { return <Button variant="ghost" asChild><Link to="/clanovi"><ArrowLeft />Nazad na članove</Link></Button>; }
export function Field({ id, label, error, children }: { id: string; label: string; error?: string | undefined; children: ReactNode }) { return <div className="form-field"><label htmlFor={id}>{label}</label>{children}{error && <p id={`${id}-error`} className="field-error" role="alert">{error}</p>}</div>; }
