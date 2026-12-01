-- Donations that fund OmniCiv's hosting (the eleven, 11 of 11).
--
-- The donate page (/donate) shows the running total and the donor wall from
-- this table. Donations arrive however the donor pays (payment link, bank
-- transfer, cash) and are recorded by an admin from Settings — there is no
-- public insert, so a row here always means money the owner has actually
-- received. The monthly goal is $21: three Render services on the $7 Starter
-- instance, always-on instead of sleeping after 15 minutes idle (Render's
-- published prices, checked late November 2026).
create table if not exists public.donations (
  id uuid primary key default gen_random_uuid(),
  amount_minor integer not null check (amount_minor > 0),
  currency text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  donor_name text, -- null = Anonymous
  message text,
  provider text, -- how it arrived: paystack, stripe, bank, cash, other
  provider_ref text unique, -- external receipt id when there is one
  status text not null default 'confirmed' check (status in ('confirmed', 'refunded')),
  created_at timestamptz not null default now()
);

alter table public.donations enable row level security;

-- Public reads see confirmed donations only (amount, name, message, date).
-- No INSERT / UPDATE / DELETE policy: rows are written through the
-- service-role client by the admin Settings action only.
create policy "donations_select_confirmed" on public.donations
  for select using (status = 'confirmed');
