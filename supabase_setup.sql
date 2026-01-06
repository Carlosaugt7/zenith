-- 1. Criação da tabela de Perfis (Profiles) para armazenar Role (Função)
-- Esta tabela estende a tabela auth.users padrão do Supabase
create table public.profiles (
  id uuid not null references auth.users on delete cascade primary key,
  email text not null,
  full_name text,
  role text default 'user',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Ativar segurança (RLS)
alter table public.profiles enable row level security;

-- Políticas de acesso
create policy "Perfis públicos são visíveis por todos" on public.profiles for select using (true);
create policy "Usuários podem editar seu próprio perfil" on public.profiles for update using (auth.uid() = id);

-- 2. Função para gerenciar novos usuários e definir Admin
create or replace function public.handle_new_user()
returns trigger as $$
declare
  is_first_user boolean;
begin
  -- Verifica se é o primeiro usuário do sistema
  select count(*) = 1 into is_first_user from auth.users;

  -- Insere o perfil público
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id, 
    new.email,
    new.raw_user_meta_data->>'full_name',
    case when is_first_user then 'admin' else 'user' end
  );
  
  -- Se for o primeiro, também atualiza os metadados do App (mais seguro)
  if is_first_user then
    update auth.users 
    set raw_app_meta_data = jsonb_set(coalesce(raw_app_meta_data, '{}'::jsonb), '{role}', '"admin"') 
    where id = new.id;
  end if;

  return new;
end;
$$ language plpgsql security definer;

-- 3. Trigger que dispara sempre que um usuário é criado
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 4. Criar as outras tabelas do sistema (caso não existam)
create table if not exists transactions (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  description text not null,
  amount numeric not null,
  type text not null, -- 'income', 'expense'
  category text,
  account_id uuid, -- linkar com accounts no futuro
  date date default now()
);

create table if not exists accounts (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  name text not null,
  type text not null,
  balance numeric default 0,
  icon_key text,
  color text
);

create table if not exists goals (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  name text not null,
  target_amount numeric not null,
  current_amount numeric default 0,
  deadline date,
  icon_key text,
  color text
);

create table if not exists bills (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  description text not null,
  amount numeric not null,
  due_date date,
  status text default 'pending',
  category text
);

create table if not exists investments (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  name text not null,
  type text not null,
  amount numeric not null,
  profitability numeric default 0
);

create table if not exists credit_cards (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  name text not null,
  number text,
  limit_amount numeric not null,
  used_amount numeric default 0,
  due_day integer not null,
  color text
);

-- Limpar dados para teste limpo (Opcional, cuidado!)
-- truncate table transactions, accounts, goals, bills, investments, credit_cards, profiles cascade;
