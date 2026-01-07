-- ================================================================
-- MIGRAÇÃO PARA SISTEMA DE FAMÍLIA/GRUPO COMPARTILHADO
-- Execute este script no SQL Editor do Supabase Dashboard
-- ================================================================

-- 1. CRIAR TABELA DE FAMÍLIAS
create table if not exists families (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  name text not null default 'Minha Família',
  owner_id uuid references auth.users(id) -- Quem criou a família
);

-- 2. ADICIONAR family_id AO PROFILES
alter table profiles add column if not exists family_id uuid references families(id);

-- 3. ADICIONAR family_id A TODAS AS TABELAS FINANCEIRAS
alter table accounts add column if not exists family_id uuid references families(id);
alter table transactions add column if not exists family_id uuid references families(id);
alter table goals add column if not exists family_id uuid references families(id);
alter table bills add column if not exists family_id uuid references families(id);
alter table investments add column if not exists family_id uuid references families(id);
alter table credit_cards add column if not exists family_id uuid references families(id);

-- 4. ATUALIZAR A TABELA family_members PARA USAR family_id
alter table family_members add column if not exists family_id uuid references families(id);

-- 5. ATIVAR RLS NA TABELA FAMILIES
alter table families enable row level security;

-- Políticas para FAMILIES
create policy "Ver própria família" on families
  for select using (
    id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );
create policy "Criar família" on families
  for insert with check (owner_id = auth.uid());
create policy "Atualizar própria família" on families
  for update using (owner_id = auth.uid());

-- 6. POLÍTICAS DE RLS PARA DADOS COMPARTILHADOS POR FAMÍLIA
-- Primeiro, remover políticas antigas (se existirem)
drop policy if exists "Usuários podem ver suas próprias contas" on accounts;
drop policy if exists "Usuários podem criar suas próprias contas" on accounts;
drop policy if exists "Usuários podem atualizar suas próprias contas" on accounts;
drop policy if exists "Usuários podem deletar suas próprias contas" on accounts;

-- ACCOUNTS - Compartilhado por família
alter table accounts enable row level security;
create policy "Família pode ver contas" on accounts
  for select using (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );
create policy "Família pode criar contas" on accounts
  for insert with check (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );
create policy "Família pode atualizar contas" on accounts
  for update using (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );
create policy "Família pode deletar contas" on accounts
  for delete using (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );

-- TRANSACTIONS - Compartilhado por família
alter table transactions enable row level security;
drop policy if exists "Usuários podem ver suas próprias transações" on transactions;
drop policy if exists "Usuários podem criar suas próprias transações" on transactions;
drop policy if exists "Usuários podem atualizar suas próprias transações" on transactions;
drop policy if exists "Usuários podem deletar suas próprias transações" on transactions;

create policy "Família pode ver transações" on transactions
  for select using (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );
create policy "Família pode criar transações" on transactions
  for insert with check (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );
create policy "Família pode atualizar transações" on transactions
  for update using (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );
create policy "Família pode deletar transações" on transactions
  for delete using (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );

-- GOALS - Compartilhado por família
alter table goals enable row level security;
drop policy if exists "Usuários podem ver suas próprias metas" on goals;
drop policy if exists "Usuários podem criar suas próprias metas" on goals;
drop policy if exists "Usuários podem atualizar suas próprias metas" on goals;
drop policy if exists "Usuários podem deletar suas próprias metas" on goals;

create policy "Família pode ver metas" on goals
  for select using (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );
create policy "Família pode criar metas" on goals
  for insert with check (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );
create policy "Família pode atualizar metas" on goals
  for update using (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );
create policy "Família pode deletar metas" on goals
  for delete using (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );

-- BILLS - Compartilhado por família
alter table bills enable row level security;
create policy "Família pode ver contas a pagar" on bills
  for select using (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );
create policy "Família pode criar contas a pagar" on bills
  for insert with check (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );
create policy "Família pode atualizar contas a pagar" on bills
  for update using (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );
create policy "Família pode deletar contas a pagar" on bills
  for delete using (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );

-- INVESTMENTS - Compartilhado por família
alter table investments enable row level security;
create policy "Família pode ver investimentos" on investments
  for select using (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );
create policy "Família pode criar investimentos" on investments
  for insert with check (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );
create policy "Família pode atualizar investimentos" on investments
  for update using (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );
create policy "Família pode deletar investimentos" on investments
  for delete using (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );

-- CREDIT_CARDS - Compartilhado por família
alter table credit_cards enable row level security;
create policy "Família pode ver cartões" on credit_cards
  for select using (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );
create policy "Família pode criar cartões" on credit_cards
  for insert with check (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );
create policy "Família pode atualizar cartões" on credit_cards
  for update using (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );
create policy "Família pode deletar cartões" on credit_cards
  for delete using (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );

-- 7. ATUALIZAR FUNÇÃO handle_new_user PARA CRIAR FAMÍLIA AUTOMATICAMENTE
-- OU VINCULAR A UMA FAMÍLIA EXISTENTE (SE CONVIDADO)
create or replace function public.handle_new_user()
returns trigger as $$
declare
  is_first_user boolean;
  existing_invite record;
  new_family_id uuid;
begin
  -- Verifica se é o primeiro usuário do sistema
  select count(*) = 1 into is_first_user from auth.users;

  -- Verifica se existe um convite pendente para este email
  select * into existing_invite from family_members 
  where email = new.email and status = 'pending' 
  limit 1;

  if existing_invite is not null then
    -- Usuário foi convidado - vincular à família existente
    new_family_id := existing_invite.family_id;
    
    -- Atualizar o convite para ativo
    update family_members 
    set status = 'active', user_id = new.id 
    where id = existing_invite.id;
  else
    -- Novo usuário - criar nova família
    insert into families (name, owner_id)
    values ('Família ' || coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)), new.id)
    returning id into new_family_id;
  end if;

  -- Insere o perfil público
  insert into public.profiles (id, email, full_name, role, family_id)
  values (
    new.id, 
    new.email,
    new.raw_user_meta_data->>'full_name',
    case when is_first_user then 'admin' else 'user' end,
    new_family_id
  );
  
  -- Se for o primeiro, também atualiza os metadados do App
  if is_first_user then
    update auth.users 
    set raw_app_meta_data = jsonb_set(coalesce(raw_app_meta_data, '{}'::jsonb), '{role}', '"admin"') 
    where id = new.id;
  end if;

  return new;
end;
$$ language plpgsql security definer;

-- 8. ATUALIZAR POLÍTICAS DE family_members
drop policy if exists "Ver membros da família" on family_members;
drop policy if exists "Convidar membros" on family_members;
drop policy if exists "Atualizar convites" on family_members;
drop policy if exists "Remover membros" on family_members;

create policy "Ver membros da minha família" on family_members
  for select using (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );
create policy "Convidar para minha família" on family_members
  for insert with check (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );
create policy "Atualizar membros da família" on family_members
  for update using (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );
create policy "Remover da minha família" on family_members
  for delete using (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );

-- ================================================================
-- MIGRAÇÃO DE DADOS EXISTENTES (EXECUTE APENAS UMA VEZ!)
-- ================================================================

-- Para cada usuário existente que não tem família, criar uma
DO $$
DECLARE
  user_record record;
  new_family_id uuid;
BEGIN
  FOR user_record IN 
    SELECT p.id, p.email, p.full_name 
    FROM profiles p 
    WHERE p.family_id IS NULL
  LOOP
    -- Criar família para o usuário
    INSERT INTO families (name, owner_id)
    VALUES ('Família ' || COALESCE(user_record.full_name, split_part(user_record.email, '@', 1)), user_record.id)
    RETURNING id INTO new_family_id;
    
    -- Atualizar o profile
    UPDATE profiles SET family_id = new_family_id WHERE id = user_record.id;
  END LOOP;
END $$;

-- Atualizar dados financeiros existentes para a família do primeiro usuário
-- (Isso vincula dados "órfãos" à primeira família encontrada)
DO $$
DECLARE
  first_family_id uuid;
BEGIN
  SELECT id INTO first_family_id FROM families LIMIT 1;
  
  IF first_family_id IS NOT NULL THEN
    UPDATE accounts SET family_id = first_family_id WHERE family_id IS NULL;
    UPDATE transactions SET family_id = first_family_id WHERE family_id IS NULL;
    UPDATE goals SET family_id = first_family_id WHERE family_id IS NULL;
    UPDATE bills SET family_id = first_family_id WHERE family_id IS NULL;
    UPDATE investments SET family_id = first_family_id WHERE family_id IS NULL;
    UPDATE credit_cards SET family_id = first_family_id WHERE family_id IS NULL;
    UPDATE family_members SET family_id = first_family_id WHERE family_id IS NULL;
  END IF;
END $$;

-- ================================================================
-- PARA VINCULAR SUA ESPOSA À SUA FAMÍLIA (EXECUTE MANUALMENTE)
-- Substitua os valores abaixo pelos corretos:
-- ================================================================
/*
-- 1. Encontre o ID da sua família:
SELECT f.id as family_id, f.name, p.email as owner_email 
FROM families f 
JOIN profiles p ON p.id = f.owner_id;

-- 2. Atualize o profile da sua esposa com o family_id correto:
-- Substitua 'SEU_FAMILY_ID' e 'email_da_andressa@...'
UPDATE profiles 
SET family_id = 'SEU_FAMILY_ID_AQUI' 
WHERE email = 'email_da_andressa@exemplo.com';
*/
