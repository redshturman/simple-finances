-- Ingresos mensuales (nómina, extras...). Ejecutar después de 001_init.sql.
create table public.income_entries (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  month_id uuid not null references public.months(id) on delete cascade,
  name text not null,
  amount numeric(12,2) not null default 0,
  created_at timestamptz not null default now()
);

create index on public.income_entries (household_id, month_id);

alter table public.income_entries enable row level security;

create policy "miembros leen" on public.income_entries for select using (public.is_member(household_id));
create policy "miembros insertan" on public.income_entries for insert with check (public.is_member(household_id));
create policy "miembros editan" on public.income_entries for update
  using (public.is_member(household_id)) with check (public.is_member(household_id));
create policy "miembros borran" on public.income_entries for delete using (public.is_member(household_id));
