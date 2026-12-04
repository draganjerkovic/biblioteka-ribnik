# Biblioteka Ribnik

Web aplikacija za bibliotekara: evidencija članova, izdavanja knjiga, rokova vraćanja i vraćenih knjiga. Svaki bibliotekar ima svoj nalog i vidi samo svoje zapise. Član biblioteke nije korisnički nalog.

**Aplikacija:** https://ribnik-reading-room.lovable.app

## Stranice
- `/` – početna stranica; za prijavljenog korisnika pregled aktivnih, prekoračenih i vraćenih pozajmica.
- `/registracija`, `/prijava` – registracija i prijava e-mailom i lozinkom.
- `/clanovi` – spisak i pretraga članova; `/clanovi/novi` – upis novog člana.
- `/clanovi/:id` – detalji člana, njegove pozajmice i vraćanje knjige.
- `/pozajmice` – spisak pozajmica s pretragom i filterom statusa.
- `/pozajmice/nova` – izdavanje knjige (naslov, autor, datum izdavanja i rok).
- `/profil` – profil bibliotekara i izmjena prikaznog imena.

## Tehnologije
React 19, TypeScript, TanStack Start i TanStack Router, TanStack Query, Supabase (PostgreSQL baza i Auth), Tailwind CSS v4.

## Pokretanje
```sh
bun install
bun run dev
```
Testovi: `bunx vitest run`  
Produkcijski build: `bun run build`

Datoteke `.env` i `.env.production` sadrže samo javni Supabase URL i publishable ključ.

## Baza podataka
- `members` – članovi biblioteke: `id`, `user_id`, `full_name`, `created_at`.
- `loans` – pozajmice: `id`, `user_id`, `member_id`, `book_title`, `author`, `borrowed_on`, `due_on`, `returned_at`, `created_at`.
- `profiles` – profil bibliotekara: `id` (veza na `auth.users`), `display_name`, `created_at`.

Sve tabele imaju uključen RLS: korisnik može čitati i upisivati samo svoje zapise. Kod pozajmice se može mijenjati samo `returned_at`, i to jednom (iz prazno u datum vraćanja). Brisanje nije predviđeno.

Priprema baze: u SQL Editoru Supabase projekta pokrenuti `db/biblioteka-ribnik.sql`, a zatim `db/popravka-upisa.sql`. Skripte dodaju samo ono što nedostaje i ne diraju postojeće podatke.

## Pravila
- Status pozajmice: **Vraćena** ako postoji datum vraćanja, **Rok prekoračen** ako je rok prošao (po vremenu Europe/Sarajevo), inače **Aktivna**.
- Ime člana 2–100 znakova, naslov knjige 2–150, autor do 120 znakova.
- Rok vraćanja ne može biti prije datuma izdavanja.
- Lozinka najmanje 8 znakova i potvrda mora biti ista.

## Objavljivanje
U Supabase postavkama (**Authentication → URL Configuration**) adresa aplikacije je upisana kao Site URL i dodata u Redirect URLs, kako bi link za potvrdu e-maila vodio nazad na aplikaciju.
