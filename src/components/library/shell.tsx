import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpen, House, Users, BookMarked, Plus, LogOut, LogIn, CalendarDays, Menu, UserRound, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLibraryAuth } from '@/lib/library-auth';
import { libraryClient, friendlyError } from '@/lib/library-client';
import { profileOptions } from '@/lib/library-queries';
import { sarajevoToday } from '@/lib/library-rules';
import { toast } from 'sonner';
import type { ReactNode } from 'react';
const navigation = [ { to: '/', label: 'Početna', icon: House }, { to: '/clanovi', label: 'Članovi', icon: Users }, { to: '/pozajmice', label: 'Pozajmice', icon: BookMarked } ] as const;
export function LibraryShell({ children }: { children: ReactNode }) {
  const auth = useLibraryAuth(); const location = useLocation(); const navigate = useNavigate(); const queryClient = useQueryClient();
  const [open, setOpen] = useState(false); const [signingOut, setSigningOut] = useState(false); const [today, setToday] = useState('');
  const profile = useQuery({ ...profileOptions(auth.user?.id ?? ''), enabled: Boolean(auth.user), retry: false });
  useEffect(() => { setOpen(false); }, [location.pathname]);
  useEffect(() => { setToday(sarajevoToday()); const interval = setInterval(() => setToday(sarajevoToday()), 60_000); return () => clearInterval(interval); }, []);
  const name = profile.data?.display_name || auth.user?.user_metadata['display_name'] || auth.user?.email || 'Bibliotekar';
  async function signOut() {
    setSigningOut(true);
    await queryClient.cancelQueries(); queryClient.clear();
    const { error } = await libraryClient.auth.signOut();
    if (error) { toast.error(friendlyError(error)); setSigningOut(false); return; }
    await navigate({ to: '/', replace: true }); setSigningOut(false);
  }
  const title = location.pathname === '/' ? 'Početna' : location.pathname.startsWith('/clanovi') ? 'Članovi' : location.pathname.startsWith('/pozajmice') ? 'Pozajmice' : location.pathname === '/registracija' ? 'Registracija' : location.pathname === '/profil' ? 'Moj profil' : 'Prijava';
  return <div className="app-shell">
    {open && <div className="menu-backdrop" onClick={() => setOpen(false)} aria-hidden="true" />}
    <aside className={`sidebar ${open ? 'is-open' : ''}`} aria-label="Glavna navigacija">
      <Link to="/" className="brand"><span className="brand-icon"><BookOpen className="size-24/24" /></span><span><span className="brand-label block">BIBLIOTEKA</span><span className="brand-title">Ribnik</span></span></Link>
      <p className="nav-label">RADNI PROSTOR</p>
      <nav className="nav-list">{navigation.map(item => <Link className="nav-item" data-active={item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to)} to={item.to} key={item.to}><item.icon />{item.label}</Link>)}<Link className="nav-item" data-active={location.pathname === '/pozajmice/nova'} to="/pozajmice/nova" search={{}}><Plus />Nova pozajmica</Link></nav>
      <div className="sidebar-bottom">{auth.loading ? <p className="account-role">Provjera prijave…</p> : auth.user ? <><Link to="/profil" className="account"><span className="account-avatar"><UserRound className="size-4" /></span><span className="account-text"><span className="account-name block">{String(name)}</span><span className="account-role block">Bibliotekar</span></span></Link><Button className="w-full justify-start" variant="ghost" disabled={signingOut} onClick={() => void signOut()}><LogOut />{signingOut ? 'Odjava…' : 'Odjavi se'}</Button></> : <><div className="account"><span className="account-avatar"><UserRound className="size-4" /></span><span><span className="account-name block">Dobro došli</span><span className="account-role block">Niste prijavljeni</span></span></div><Button className="w-full justify-start" variant="ghost" asChild><Link to="/prijava" search={{}}><LogIn />Prijavi se<ArrowRight className="ml-auto" /></Link></Button></>}</div>
    </aside>
    <div className="workspace"><header className="topbar"><div className="topbar-title"><Button className="mobile-menu" variant="ghost" size="icon" onClick={() => setOpen(!open)} aria-label={open ? 'Zatvori meni' : 'Otvori meni'} aria-expanded={open}><Menu /></Button><House className="size-3.5" /><span>/</span><span>{title}</span></div><div className="topbar-right"><span className="date-line"><CalendarDays className="size-3.5" />{today && new Intl.DateTimeFormat('sr-Latn-BA', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Sarajevo' }).format(new Date(`${today}T12:00:00Z`))}</span><span className="visitor-tag">{auth.user ? 'Bibliotekar' : 'Posjetilac'}</span></div></header><main className="page-content">{children}</main><footer className="footer"><span>© {today.slice(0, 4) || '2026'} Biblioteka Ribnik</span><span>Mjesto za knjige. Prostor za znanje.</span></footer></div>
  </div>;
}
