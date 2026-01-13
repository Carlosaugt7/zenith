-- Script para adicionar colunas necessárias para a funcionalidade de Admin
-- Execute este SQL no editor SQL do Supabase

-- Adicionar coluna 'plan' na tabela profiles (se não existir)
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS plan text DEFAULT 'free';

-- Adicionar coluna 'status' na tabela profiles (se não existir)
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS status text DEFAULT 'active';

-- Criar política para permitir que admins atualizem qualquer perfil
DO $$
BEGIN
  -- Drop policy if exists to avoid error
  DROP POLICY IF EXISTS "Admins can update all profiles" ON profiles;
END $$;

CREATE POLICY "Admins can update all profiles" ON profiles
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role = 'admin'
    )
  );

-- Criar política para permitir que admins excluam perfis
DO $$
BEGIN
  DROP POLICY IF EXISTS "Admins can delete profiles" ON profiles;
END $$;

CREATE POLICY "Admins can delete profiles" ON profiles
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role = 'admin'
    )
  );

-- Criar política para permitir que admins vejam todos os perfis
DO $$
BEGIN
  DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;
END $$;

CREATE POLICY "Admins can view all profiles" ON profiles
  FOR SELECT USING (
    auth.uid() = id 
    OR EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role = 'admin'
    )
  );
