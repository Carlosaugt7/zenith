-- ==========================================================
-- CORREÇÃO DE PERMISSÕES PARA ATUALIZAR SALDO (ACCOUNTS)
-- ==========================================================

-- 1. Garantir que RLS está habilitado
ALTER TABLE public.accounts ENABLE ROW LEVEL SECURITY;

-- 2. Remover políticas antigas que podem estar bloqueando ou sendo restritivas demais
DROP POLICY IF EXISTS "Usuários podem ver contas da família" ON public.accounts;
DROP POLICY IF EXISTS "Usuários podem inserir contas da família" ON public.accounts;
DROP POLICY IF EXISTS "Usuários podem atualizar contas da família" ON public.accounts;
DROP POLICY IF EXISTS "Usuários podem excluir contas da família" ON public.accounts;

-- Também remover políticas baseadas apenas em user_id se existirem (do template antigo)
DROP POLICY IF EXISTS "Users can view their own accounts" ON public.accounts;
DROP POLICY IF EXISTS "Users can insert their own accounts" ON public.accounts;
DROP POLICY IF EXISTS "Users can update their own accounts" ON public.accounts;
DROP POLICY IF EXISTS "Users can delete their own accounts" ON public.accounts;


-- 3. Criar Novas Políticas Baseadas em Família

-- SELECT: Ver contas da minha família
CREATE POLICY "Usuários podem ver contas da família" 
ON public.accounts FOR SELECT 
USING (
  family_id IN (
    SELECT family_id FROM public.profiles WHERE id = auth.uid()
  )
);

-- INSERT: Criar contas na minha família
CREATE POLICY "Usuários podem inserir contas da família" 
ON public.accounts FOR INSERT 
WITH CHECK (
  family_id IN (
    SELECT family_id FROM public.profiles WHERE id = auth.uid()
  )
);

-- UPDATE: Atualizar contas da minha família (CRÍTICO PARA MUDANÇA DE SALDO)
CREATE POLICY "Usuários podem atualizar contas da família" 
ON public.accounts FOR UPDATE 
USING (
  family_id IN (
    SELECT family_id FROM public.profiles WHERE id = auth.uid()
  )
);

-- DELETE: Excluir contas da minha família
CREATE POLICY "Usuários podem excluir contas da família" 
ON public.accounts FOR DELETE 
USING (
  family_id IN (
    SELECT family_id FROM public.profiles WHERE id = auth.uid()
  )
);

-- 4. Opcional: Indexar family_id em accounts para performance
CREATE INDEX IF NOT EXISTS idx_accounts_family_id ON public.accounts(family_id);
