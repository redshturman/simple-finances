-- Finanzas del hogar: esquema + Row Level Security
-- Ejecutar completo en Supabase > SQL Editor. No crea ningún dato predeterminado.

create extension if not exists pgcrypto;

-- ---------- Hogar y miembros ----------
create table public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  invite_code text not null unique default encode(gen_random_bytes(6), 'hex'),
  created_at timestamptz not null default now()
);

create table public.household_members (
  household_id uuid not null references public.households(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  created_at timestamptz not null default now(),
  primary key (household_id, user_id)
);

-- ---------- Datos ----------
create table public.banks (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  name text not null,
  color text not null default '#6366f1',
  position int not null default 0
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  name text not null,
  color text not null default '#10b981',
  -- 'gasto' suma; 'reembolso' es dinero que te devuelven y resta del total
  kind text not null default 'gasto' check (kind in ('gasto', 'reembolso'))
);

create table public.budgets (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  name text not null,
  amount numeric(12,2) not null default 0,
  -- el gasto real del presupuesto = gastos del mes en esta categoría
  category_id uuid references public.categories(id) on delete set null
);

create table public.months (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  year int not null,
  month int not null check (month between 1 and 12),
  unique (household_id, year, month)
);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  month_id uuid not null references public.months(id) on delete cascade,
  bank_id uuid references public.banks(id) on delete set null,
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  amount numeric(12,2) not null default 0,
  paid boolean not null default false,
  created_at timestamptz not null default now()
);

-- Productos de inversión definidos por el usuario (p. ej. "S&P 500", tipo ETF)
create table public.investments (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  name text not null,
  type text not null default 'otro' check (type in ('etf', 'fondo', 'acciones', 'cripto', 'otro'))
);

-- Dinero aportado cada mes a ahorro o a inversión (y en qué inversión)
create table public.savings_entries (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  month_id uuid not null references public.months(id) on delete cascade,
  kind text not null check (kind in ('ahorro', 'inversion')),
  investment_id uuid references public.investments(id) on delete set null,
  amount numeric(12,2) not null default 0,
  created_at timestamptz not null default now()
);

create index on public.household_members (user_id);
create index on public.expenses (household_id, month_id);
create index on public.savings_entries (household_id, month_id);

-- ---------- Seguridad ----------
-- SECURITY DEFINER evita recursión de RLS al consultar la pertenencia.
create or replace function public.is_member(hid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.household_members
    where household_id = hid and user_id = auth.uid()
  );
$$;

alter table public.households enable row level security;
alter table public.household_members enable row level security;
alter table public.banks enable row level security;
alter table public.categories enable row level security;
alter table public.budgets enable row level security;
alter table public.months enable row level security;
alter table public.expenses enable row level security;
alter table public.investments enable row level security;
alter table public.savings_entries enable row level security;

create policy "ver hogar" on public.households for select using (public.is_member(id));
create policy "editar hogar" on public.households for update using (public.is_member(id));
create policy "ver miembros" on public.household_members for select using (public.is_member(household_id));
create policy "salir del hogar" on public.household_members for delete using (user_id = auth.uid());
-- Las altas de miembros solo ocurren vía create_household / join_household.

do $$
declare t text;
begin
  foreach t in array array['banks', 'categories', 'budgets', 'months', 'expenses', 'investments', 'savings_entries'] loop
    execute format('create policy "miembros leen" on public.%I for select using (public.is_member(household_id))', t);
    execute format('create policy "miembros insertan" on public.%I for insert with check (public.is_member(household_id))', t);
    execute format('create policy "miembros editan" on public.%I for update using (public.is_member(household_id)) with check (public.is_member(household_id))', t);
    execute format('create policy "miembros borran" on public.%I for delete using (public.is_member(household_id))', t);
  end loop;
end $$;

-- ---------- Funciones ----------
create or replace function public.create_household(hname text)
returns uuid language plpgsql security definer set search_path = public as $$
declare hid uuid;
begin
  if auth.uid() is null then raise exception 'No autenticado'; end if;
  insert into households (name) values (coalesce(nullif(hname, ''), 'Mi hogar')) returning id into hid;
  insert into household_members (household_id, user_id, role) values (hid, auth.uid(), 'owner');
  return hid;
end $$;

create or replace function public.join_household(code text)
returns uuid language plpgsql security definer set search_path = public as $$
declare hid uuid;
begin
  if auth.uid() is null then raise exception 'No autenticado'; end if;
  select id into hid from households where invite_code = lower(trim(code));
  if hid is null then raise exception 'Código de invitación no válido'; end if;
  insert into household_members (household_id, user_id) values (hid, auth.uid()) on conflict do nothing;
  return hid;
end $$;

revoke all on function public.create_household(text) from public, anon;
revoke all on function public.join_household(text) from public, anon;
grant execute on function public.create_household(text), public.join_household(text) to authenticated;
