-- CORREÇÃO DEFINITIVA DAS POLÍTICAS RLS
-- Execute tudo de uma vez no SQL Editor do Supabase

-- ============================================
-- PASSO 1: Garantir que o perfil tem family_id correto
-- ============================================

-- Ver os dados atuais
SELECT p.id, p.email, p.full_name, p.family_id, p.role FROM profiles p;
SELECT * FROM families;

-- ============================================
-- PASSO 2: Remover TODAS as políticas antigas de profiles
-- ============================================

DROP POLICY IF EXISTS "Admins can update all profiles" ON profiles;
DROP POLICY IF EXISTS "Admins can delete profiles" ON profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
DROP POLICY IF EXISTS "Enable read access for users" ON profiles;
DROP POLICY IF EXISTS "Enable insert for users" ON profiles;
DROP POLICY IF EXISTS "Enable update for users" ON profiles;

-- ============================================
-- PASSO 3: Criar políticas SIMPLES que funcionam
-- ============================================

-- Política para usuários verem seu próprio perfil E perfis da mesma família
CREATE POLICY "Users can view profiles" ON profiles
  FOR SELECT USING (
    auth.uid() = id 
    OR family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );

-- Política para usuários atualizarem seu próprio perfil
CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- Política para inserção de novos perfis
CREATE POLICY "Users can insert own profile" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- ============================================
-- PASSO 4: Corrigir políticas de ACCOUNTS
-- ============================================

DROP POLICY IF EXISTS "Users can view own accounts" ON accounts;
DROP POLICY IF EXISTS "Users can insert own accounts" ON accounts;
DROP POLICY IF EXISTS "Users can update own accounts" ON accounts;
DROP POLICY IF EXISTS "Users can delete own accounts" ON accounts;

-- Ver todas as contas e seus family_ids
SELECT a.*, f.name as family_name FROM accounts a LEFT JOIN families f ON a.family_id = f.id;

-- Política para usuários verem contas da sua família
CREATE POLICY "Users can view family accounts" ON accounts
  FOR SELECT USING (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );

-- Política para inserir contas
CREATE POLICY "Users can insert accounts" ON accounts
  FOR INSERT WITH CHECK (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );

-- Política para atualizar contas
CREATE POLICY "Users can update accounts" ON accounts
  FOR UPDATE USING (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );

-- Política para deletar contas
CREATE POLICY "Users can delete accounts" ON accounts
  FOR DELETE USING (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );

-- ============================================
-- PASSO 5: Corrigir políticas de FAMILIES
-- ============================================

DROP POLICY IF EXISTS "Users can view own family" ON families;
DROP POLICY IF EXISTS "Users can update own family" ON families;

CREATE POLICY "Users can view own family" ON families
  FOR SELECT USING (
    id IN (SELECT family_id FROM profiles WHERE profiles.id = auth.uid())
  );

CREATE POLICY "Users can update own family" ON families
  FOR UPDATE USING (
    id IN (SELECT family_id FROM profiles WHERE profiles.id = auth.uid())
  );

-- ============================================
-- PASSO 6: Definir seu usuário como admin
-- ============================================

UPDATE profiles SET role = 'admin' WHERE email = 'carlosaugt7@gmail.com';

-- ============================================
-- VERIFICAÇÃO FINAL
-- ============================================

SELECT 'CONFIGURAÇÃO CONCLUÍDA!' as status;
SELECT p.id, p.email, p.full_name, p.family_id, p.role FROM profiles p;
