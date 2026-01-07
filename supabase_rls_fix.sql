-- ================================================================
-- SCRIPT DE CORREÇÃO DE RLS (Row Level Security) 
-- Execute este script no SQL Editor do Supabase Dashboard
-- ================================================================

-- OPÇÃO 1: DESATIVAR RLS (mais simples, para desenvolvimento)
-- Isso permite que qualquer usuário autenticado acesse os dados
-- CUIDADO: Use apenas em desenvolvimento ou apps pessoais!

-- Desativar RLS nas tabelas principais
ALTER TABLE accounts DISABLE ROW LEVEL SECURITY;
ALTER TABLE transactions DISABLE ROW LEVEL SECURITY;
ALTER TABLE goals DISABLE ROW LEVEL SECURITY;
ALTER TABLE bills DISABLE ROW LEVEL SECURITY;
ALTER TABLE investments DISABLE ROW LEVEL SECURITY;
ALTER TABLE credit_cards DISABLE ROW LEVEL SECURITY;

-- ================================================================
-- OPÇÃO 2: CONFIGURAR RLS CORRETAMENTE (recomendado para produção)
-- ================================================================
-- Se você preferir manter a segurança, adicione user_id às tabelas
-- e configure políticas. Descomente o código abaixo:

/*
-- Adicionar coluna user_id às tabelas (se não existir)
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id);
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id);
ALTER TABLE goals ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id);
ALTER TABLE bills ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id);
ALTER TABLE investments ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id);
ALTER TABLE credit_cards ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id);

-- Ativar RLS
ALTER TABLE accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE investments ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_cards ENABLE ROW LEVEL SECURITY;

-- Políticas para ACCOUNTS
CREATE POLICY "Usuários podem ver suas próprias contas" ON accounts
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Usuários podem criar suas próprias contas" ON accounts
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Usuários podem atualizar suas próprias contas" ON accounts
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Usuários podem deletar suas próprias contas" ON accounts
  FOR DELETE USING (auth.uid() = user_id);

-- Políticas para TRANSACTIONS
CREATE POLICY "Usuários podem ver suas próprias transações" ON transactions
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Usuários podem criar suas próprias transações" ON transactions
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Usuários podem atualizar suas próprias transações" ON transactions
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Usuários podem deletar suas próprias transações" ON transactions
  FOR DELETE USING (auth.uid() = user_id);

-- Políticas para GOALS
CREATE POLICY "Usuários podem ver suas próprias metas" ON goals
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Usuários podem criar suas próprias metas" ON goals
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Usuários podem atualizar suas próprias metas" ON goals
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Usuários podem deletar suas próprias metas" ON goals
  FOR DELETE USING (auth.uid() = user_id);

-- Políticas para BILLS
CREATE POLICY "Usuários podem ver suas próprias contas a pagar" ON bills
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Usuários podem criar suas próprias contas a pagar" ON bills
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Usuários podem atualizar suas próprias contas a pagar" ON bills
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Usuários podem deletar suas próprias contas a pagar" ON bills
  FOR DELETE USING (auth.uid() = user_id);

-- Políticas para INVESTMENTS
CREATE POLICY "Usuários podem ver seus próprios investimentos" ON investments
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Usuários podem criar seus próprios investimentos" ON investments
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Usuários podem atualizar seus próprios investimentos" ON investments
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Usuários podem deletar seus próprios investimentos" ON investments
  FOR DELETE USING (auth.uid() = user_id);

-- Políticas para CREDIT_CARDS
CREATE POLICY "Usuários podem ver seus próprios cartões" ON credit_cards
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Usuários podem criar seus próprios cartões" ON credit_cards
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Usuários podem atualizar seus próprios cartões" ON credit_cards
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Usuários podem deletar seus próprios cartões" ON credit_cards
  FOR DELETE USING (auth.uid() = user_id);
*/
