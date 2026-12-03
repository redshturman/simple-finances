-- Finanzas del hogar: esquema + Row Level Security
-- Ejecutar completo en Supabase > SQL Editor.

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
create table public.accounts (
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
  -- 'gasto' suma; 'payback' es dinero que te devuelven y resta del total
  kind text not null default 'gasto' check (kind in ('gasto', 'payback'))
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
  account_id uuid references public.accounts(id) on delete set null,
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  amount numeric(12,2) not null default 0,
  paid boolean not null default false,
  created_at timestamptz not null default now()
);

create index on public.household_members (user_id);
create index on public.expenses (household_id, month_id);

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
alter table public.accounts enable row level security;
alter table public.categories enable row level security;
alter table public.budgets enable row level security;
alter table public.months enable row level security;
alter table public.expenses enable row level security;

create policy "ver hogar" on public.households for select using (public.is_member(id));
create policy "editar hogar" on public.households for update using (public.is_member(id));
create policy "ver miembros" on public.household_members for select using (public.is_member(household_id));
create policy "salir del hogar" on public.household_members for delete using (user_id = auth.uid());
-- Las altas de miembros solo ocurren vía create_household / join_household.

do $$
declare t text;
begin
  foreach t in array array['accounts', 'categories', 'budgets', 'months', 'expenses'] loop
    execute format('create policy "miembros leen" on public.%I for select using (public.is_member(household_id))', t);
    execute format('create policy "miembros insertan" on public.%I for insert with check (public.is_member(household_id))', t);
    execute format('create policy "miembros editan" on public.%I for update using (public.is_member(household_id)) with check (public.is_member(household_id))', t);
    execute format('create policy "miembros borran" on public.%I for delete using (public.is_member(household_id))', t);
  end loop;
end $$;

-- ---------- Funciones ----------
create or replace function public.seed_defaults(hid uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into categories (household_id, name, color, kind) values
    (hid, 'Suscripciones', '#8b5cf6', 'gasto'),
    (hid, 'Vivienda', '#f59e0b', 'gasto'),
    (hid, 'Coche', '#ef4444', 'gasto'),
    (hid, 'Comida', '#22c55e', 'gasto'),
    (hid, 'Ahorro / Inversión', '#0ea5e9', 'gasto'),
    (hid, 'Glovo', '#f97316', 'gasto'),
    (hid, 'Deudas', '#64748b', 'gasto'),
    (hid, 'Paybacks', '#14b8a6', 'payback');
  insert into accounts (household_id, name, color, position) values
    (hid, 'Triodos', '#10b981', 0),
    (hid, 'Personal BBVA', '#3b82f6', 1),
    (hid, 'Gastos conjuntos BBVA', '#f59e0b', 2),
    (hid, 'Paybacks', '#14b8a6', 3),
    (hid, 'Ahorro / Inversión', '#6366f1', 4);
  insert into budgets (household_id, name, amount, category_id)
    select hid, b.name, b.amount, (select id from categories where household_id = hid and name = b.cat)
    from (values ('Casa', 50, 'Vivienda'), ('Comida', 160, 'Comida'), ('Glovo', 110, 'Glovo')) as b(name, amount, cat);
end $$;

-- Datos de ejemplo del Excel original en el mes actual del hogar.
-- auth.uid() es null al ejecutarlo desde el SQL Editor (rol postgres): se permite.
create or replace function public.seed_example_data(hid uuid)
returns void language plpgsql security definer set search_path = public as $$
declare mid uuid;
begin
  if auth.uid() is not null and not public.is_member(hid) then
    raise exception 'No perteneces a este hogar';
  end if;
  insert into months (household_id, year, month)
    values (hid, extract(year from now())::int, extract(month from now())::int)
    on conflict (household_id, year, month) do nothing;
  select id into mid from months
    where household_id = hid and year = extract(year from now())::int and month = extract(month from now())::int;
  insert into expenses (household_id, month_id, account_id, category_id, name, amount)
  select hid, mid,
    (select id from accounts where household_id = hid and name = e.acc),
    (select id from categories where household_id = hid and name = e.cat),
    e.name, e.amount
  from (values
    ('Triodos', 'Deudas', 'Wizink', 100.00),
    ('Triodos', 'Suscripciones', 'Kinepolis', 7.40),
    ('Personal BBVA', 'Deudas', 'Préstamo', 125.00),
    ('Personal BBVA', 'Suscripciones', 'YT Premium', 29.99),
    ('Personal BBVA', 'Suscripciones', 'Copilot', 37.04),
    ('Personal BBVA', 'Suscripciones', 'ChatGPT', 7.99),
    ('Gastos conjuntos BBVA', 'Coche', 'Coche', 427.27),
    ('Gastos conjuntos BBVA', 'Coche', 'Parking', 95.00),
    ('Gastos conjuntos BBVA', 'Suscripciones', 'Netflix', 14.99),
    ('Gastos conjuntos BBVA', 'Suscripciones', 'Disney+', 15.99),
    ('Gastos conjuntos BBVA', 'Coche', 'Gasolina', 100.00),
    ('Paybacks', 'Paybacks', 'Wizink Yol', 50.00),
    ('Paybacks', 'Paybacks', 'YT+', 24.99),
    ('Ahorro / Inversión', 'Ahorro / Inversión', 'SP500', 100.00),
    ('Ahorro / Inversión', 'Ahorro / Inversión', 'Semiconductores', 100.00)
  ) as e(acc, cat, name, amount);
end $$;

create or replace function public.create_household(hname text)
returns uuid language plpgsql security definer set search_path = public as $$
declare hid uuid;
begin
  if auth.uid() is null then raise exception 'No autenticado'; end if;
  insert into households (name) values (coalesce(nullif(hname, ''), 'Mi hogar')) returning id into hid;
  insert into household_members (household_id, user_id, role) values (hid, auth.uid(), 'owner');
  perform public.seed_defaults(hid);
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

revoke all on function public.seed_defaults(uuid) from public, anon, authenticated;
revoke all on function public.seed_example_data(uuid) from public, anon;
revoke all on function public.create_household(text) from public, anon;
revoke all on function public.join_household(text) from public, anon;
grant execute on function public.seed_example_data(uuid), public.create_household(text), public.join_household(text) to authenticated;
