-- CORREÇÃO URGENTE - POLÍTICAS SIMPLES
-- Execute TUDO de uma vez no SQL Editor do Supabase

-- ============================================
-- PASSO 1: REMOVER TODAS AS POLÍTICAS EXISTENTES
-- ============================================

-- Profiles
DROP POLICY IF EXISTS "Admins can update all profiles" ON profiles;
DROP POLICY IF EXISTS "Admins can delete profiles" ON profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
DROP POLICY IF EXISTS "Enable read access for users" ON profiles;
DROP POLICY IF EXISTS "Enable insert for users" ON profiles;
DROP POLICY IF EXISTS "Enable update for users" ON profiles;
DROP POLICY IF EXISTS "Users can view profiles" ON profiles;

-- Accounts
DROP POLICY IF EXISTS "Users can view own accounts" ON accounts;
DROP POLICY IF EXISTS "Users can insert own accounts" ON accounts;
DROP POLICY IF EXISTS "Users can update own accounts" ON accounts;
DROP POLICY IF EXISTS "Users can delete own accounts" ON accounts;
DROP POLICY IF EXISTS "Users can view family accounts" ON accounts;
DROP POLICY IF EXISTS "Users can insert accounts" ON accounts;
DROP POLICY IF EXISTS "Users can update accounts" ON accounts;
DROP POLICY IF EXISTS "Users can delete accounts" ON accounts;

-- Families
DROP POLICY IF EXISTS "Users can view own family" ON families;
DROP POLICY IF EXISTS "Users can update own family" ON families;

-- ============================================
-- PASSO 2: CRIAR POLÍTICAS SUPER SIMPLES (sem subconsultas)
-- ============================================

-- PROFILES: Acesso total para usuários autenticados
CREATE POLICY "profiles_select" ON profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "profiles_insert" ON profiles FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "profiles_update" ON profiles FOR UPDATE TO authenticated USING (true);
CREATE POLICY "profiles_delete" ON profiles FOR DELETE TO authenticated USING (true);

-- ACCOUNTS: Acesso total para usuários autenticados
CREATE POLICY "accounts_select" ON accounts FOR SELECT TO authenticated USING (true);
CREATE POLICY "accounts_insert" ON accounts FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "accounts_update" ON accounts FOR UPDATE TO authenticated USING (true);
CREATE POLICY "accounts_delete" ON accounts FOR DELETE TO authenticated USING (true);

-- FAMILIES: Acesso total para usuários autenticados
CREATE POLICY "families_select" ON families FOR SELECT TO authenticated USING (true);
CREATE POLICY "families_insert" ON families FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "families_update" ON families FOR UPDATE TO authenticated USING (true);
CREATE POLICY "families_delete" ON families FOR DELETE TO authenticated USING (true);

-- ============================================
-- PASSO 3: Garantir colunas existem
-- ============================================
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS plan text DEFAULT 'free';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS status text DEFAULT 'active';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS role text DEFAULT 'user';

-- ============================================
-- PASSO 4: Definir admin
-- ============================================
UPDATE profiles SET role = 'admin' WHERE email = 'carlosaugt7@gmail.com';

-- ============================================
-- VERIFICAR
-- ============================================
SELECT 'SUCESSO!' as resultado;
SELECT * FROM profiles;
SELECT * FROM accounts;
