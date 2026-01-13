-- SCRIPT CORRETIVO - Execute este SQL no Supabase para corrigir o problema
-- Este script vai restaurar as políticas e garantir que você seja admin

-- 1. PRIMEIRO: Definir seu usuário como admin
-- Substitua 'carlosaugt7@gmail.com' pelo seu email se for diferente
UPDATE profiles 
SET role = 'admin' 
WHERE email = 'carlosaugt7@gmail.com';

-- 2. REMOVER as políticas problemáticas que criamos
DROP POLICY IF EXISTS "Admins can update all profiles" ON profiles;
DROP POLICY IF EXISTS "Admins can delete profiles" ON profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;

-- 3. RECRIAR políticas de forma segura (sem conflitos)

-- Política para usuários verem seu próprio perfil
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT USING (auth.uid() = id);

-- Política para admins verem todos os perfis
CREATE POLICY "Admins can view all profiles" ON profiles
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid() 
      AND p.role = 'admin'
    )
  );

-- Política para usuários atualizarem seu próprio perfil
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- Política para admins atualizarem qualquer perfil
CREATE POLICY "Admins can update all profiles" ON profiles
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid() 
      AND p.role = 'admin'
    )
  );

-- Política para admins deletarem perfis (exceto o próprio)
CREATE POLICY "Admins can delete profiles" ON profiles
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid() 
      AND p.role = 'admin'
    )
    AND auth.uid() != id -- não pode deletar a si mesmo
  );

-- 4. GARANTIR que as colunas existem (sem apagar dados)
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS plan text DEFAULT 'free';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS status text DEFAULT 'active';

-- 5. VERIFICAR: Rode este SELECT para confirmar que você é admin
SELECT id, email, full_name, role, plan, status FROM profiles WHERE email = 'carlosaugt7@gmail.com';
