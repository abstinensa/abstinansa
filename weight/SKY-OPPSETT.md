# Slå på sky-lagring for Vektreisen ☁️

Med sky-lagring lagres fremgangen din automatisk på nett og synkes mellom alle
enhetene dine (telefon, PC, ny telefon). Du logger inn med e-post – ingen passord.

Det koster **0 kr** for én person, og den statiske siden forblir statisk: den
snakker direkte med Supabase fra nettleseren. Hele oppsettet tar ca. **5 minutter**.

> Til den tekniske: vi bruker Supabase (gratisnivå). Den statiske siden laster
> `@supabase/supabase-js` (fast versjon med integritetssjekk) fra CDN, autentiserer med magic-link OTP, og lagrer
> hele app-tilstanden som én `jsonb`-rad per bruker, beskyttet av Row Level
> Security. Uten utfylt `supabase-config.js` faller appen tilbake til ren
> `localStorage` (offline-first) – ingenting knekker.

---

## 1. Lag et gratis Supabase-prosjekt
1. Gå til **https://supabase.com** → **Start your project** → logg inn (GitHub funker).
2. **New project** → gi det et navn (f.eks. `vektreisen`), velg region (Frankfurt),
   sett et database-passord (du trenger det ikke senere). Vent ~1 min.

## 2. Lag tabellen + sikkerhetsregler
1. I prosjektet: venstre meny → **SQL Editor** → **New query**.
2. Lim inn alt under og trykk **Run**:

```sql
create table if not exists public.vektreisen (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.vektreisen enable row level security;

create policy "egne data – les"      on public.vektreisen
  for select using (auth.uid() = user_id);
create policy "egne data – sett inn" on public.vektreisen
  for insert with check (auth.uid() = user_id);
create policy "egne data – oppdater" on public.vektreisen
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
```

Dette sørger for at **kun du** kan se og endre dine egne data.

## 3. Tillat innlogging fra siden
1. Venstre meny → **Authentication** → **URL Configuration**.
2. **Site URL**: `https://abstinensa.no/weight/`
3. **Redirect URLs** → legg til (begge):
   - `https://abstinensa.no/weight/`
   - `https://abstinensa.no/weightloss`
4. (E-post-innlogging / "Email OTP" er på som standard – ingenting å gjøre.)

## 4. Sett nøklene utenfor git
1. Venstre meny → **Project Settings** → **API**.
2. Kopier project URL og **publishable** nøkkelen (aldri secret-nøkkelen).
3. Eksporter dem i skallet, og generer konfigen lokalt:

```bash
export SUPABASE_URL="https://<project-ref>.supabase.co"
export SUPABASE_ANON_KEY="<publishable key>"
python scripts/weight/write-supabase-config.py
```

4. Ikke commit `weight/supabase-config.js` etterpå. Filen i git skal ha tomme
   felt, så GitHub Pages kjører appen med lokal lagring. En commit med URL
   eller nøkkel stoppes av sikkerhetssjekken. Bekreft at Row Level Security
   er på for tabellen `vektreisen` før du bruker nøkkelen noe sted.

---

## Slik kjennes det
- Skriv e-posten din → trykk lenken du får på mail → du er innlogget.
- Alt du har logget lokalt **slås sammen** med skyen (ingen veiinger forsvinner).
- Logg inn med samme e-post på en ny enhet → hele reisen er der.

Er feltene i `supabase-config.js` tomme, fungerer appen akkurat som før, med
lokal lagring + nedlastbar sikkerhetskopi.
