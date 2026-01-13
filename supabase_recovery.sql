-- SCRIPT DE RECUPERAÇÃO E CORREÇÃO DO SISTEMA
-- Execute PASSO A PASSO no SQL Editor do Supabase

-- ============================================
-- PASSO 1: Verificar se as tabelas existem e listar dados
-- ============================================

-- Ver todas as tabelas do projeto
SELECT table_name FROM information_schema.tables WHERE table_schema = 'public';

-- Ver dados na tabela profiles
SELECT * FROM profiles;

-- Ver dados na tabela families  
SELECT * FROM families;

-- Ver dados na tabela accounts
SELECT * FROM accounts;

-- ============================================
-- PASSO 2: Desabilitar RLS temporariamente para debug (CUIDADO - apenas para teste)
-- ============================================
-- ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;
-- ALTER TABLE families DISABLE ROW LEVEL SECURITY;
-- ALTER TABLE accounts DISABLE ROW LEVEL SECURITY;

-- ============================================
-- PASSO 3: Recriar usuario Carlos como admin (ajuste o email se necessário)
-- ============================================

-- Primeiro, verificar se o profile existe
SELECT * FROM profiles WHERE email LIKE '%carlos%';

-- Se não existir, verificar na auth.users
SELECT id, email, created_at FROM auth.users;

-- ============================================
-- PASSO 4: Corrigir políticas RLS
-- ============================================

-- REMOVER todas as políticas problemáticas
DROP POLICY IF EXISTS "Admins can update all profiles" ON profiles;
DROP POLICY IF EXISTS "Admins can delete profiles" ON profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;

-- Política básica: usuários podem ver seu próprio perfil
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT USING (auth.uid() = id);

-- Política básica: usuários podem atualizar seu próprio perfil
CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- Inserção permitida para novos usuários
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
CREATE POLICY "Users can insert own profile" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- ============================================
-- PASSO 5: Garantir colunas necessárias existem
-- ============================================
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS plan text DEFAULT 'free';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS status text DEFAULT 'active';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS role text DEFAULT 'user';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS family_id uuid REFERENCES families(id);

-- ============================================
-- PASSO 6: Se os dados sumiram, verificar se ainda estão no banco
-- ============================================

-- Contar registros em cada tabela
SELECT 'profiles' as tabela, COUNT(*) as total FROM profiles
UNION ALL
SELECT 'families' as tabela, COUNT(*) as total FROM families
UNION ALL
SELECT 'accounts' as tabela, COUNT(*) as total FROM accounts
UNION ALL
SELECT 'transactions' as tabela, COUNT(*) as total FROM transactions;

-- ============================================
-- PASSO 7: Se você precisar recriar o seu perfil manualmente
-- ============================================

-- NOTA: Substitua os valores conforme necessário
-- INSERT INTO profiles (id, email, full_name, role, plan, status)
-- SELECT id, email, raw_user_meta_data->>'full_name', 'admin', 'free', 'active'
-- FROM auth.users 
-- WHERE email = 'carlosaugt7@gmail.com'
-- ON CONFLICT (id) DO UPDATE SET role = 'admin';

-- ============================================
-- PASSO 8: Habilitar RLS novamente (se você desabilitou)
-- ============================================
-- ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE families ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE accounts ENABLE ROW LEVEL SECURITY;
