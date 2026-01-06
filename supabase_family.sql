-- Tabela para gerenciar membros da família / convites
create table if not exists family_members (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  email text not null,
  role text not null default 'membro', -- 'admin', 'membro', 'visualizador'
  status text not null default 'pending', -- 'pending', 'active'
  user_id uuid references auth.users(id), -- Será preenchido quando o usuário aceitar/criar conta
  invited_by uuid references auth.users(id) -- Quem convidou
);

-- Política de segurança (RLS)
alter table family_members enable row level security;

-- Permitir leitura para membros da mesma "família" (simplificado: ver todos onde sou convidado ou convidei)
create policy "Ver membros da família" on family_members
  for select using (
    auth.uid() = user_id OR 
    auth.uid() = invited_by OR
    email = (select email from auth.users where id = auth.uid())
  );

-- Permitir inserir convites (qualquer usuário autenticado)
create policy "Convidar membros" on family_members
  for insert with check (auth.uid() = invited_by);

-- Permitir atualizar (ex: aceitar convite)
create policy "Atualizar convites" on family_members
  for update using (
    auth.uid() = user_id OR 
    auth.uid() = invited_by OR
    email = (select email from auth.users where id = auth.uid())
  );

-- Permitir excluir
create policy "Remover membros" on family_members
  for delete using (auth.uid() = invited_by);
