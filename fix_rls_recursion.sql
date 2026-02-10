-- ==============================================================================
-- CORREÇÃO DE ERRO "INFINITE RECURSION" EM POLÍCIAS DE SEGURANÇA (RLS)
-- Este script corrige os erros que estão impedindo o carregamento dos menus.
-- ==============================================================================

-- 1. CRIAR FUNÇÃO SEGURA PARA OBTER FAMILY_ID
-- Esta função usa SECURITY DEFINER para bypassar o RLS ao buscar o ID da família,
-- evitando o ciclo infinito de verificações de permissão.
CREATE OR REPLACE FUNCTION public.get_auth_user_family_id()
RETURNS uuid
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT family_id FROM public.profiles WHERE id = auth.uid();
$$;

-- 2. CORRIGIR RLS APENAS DA TABELA PROFILES (CAUSA RAIZ)
-- Removemos as políticas antigas que causavam recursão e usamos a nova função.

DROP POLICY IF EXISTS "Users can view profiles" ON public.profiles;
DROP POLICY IF EXISTS "Ver membros da família" ON public.profiles;
DROP POLICY IF EXISTS "Membros da família podem ver perfis" ON public.profiles;

CREATE POLICY "Users can view profiles" ON public.profiles
FOR SELECT USING (
  auth.uid() = id -- O usuário sempre pode ver a si mesmo
  OR 
  family_id = get_auth_user_family_id() -- Pode ver membros da mesma família (sem recursão)
);

-- 3. OTIMIZAR POLÍTICAS DAS OUTRAS TABELAS PARA USAR A FUNÇÃO SEGURA
-- Isso previne erros futuros e melhora a performance.

-- TRANSACTIONS
DROP POLICY IF EXISTS "Família pode ver transações" ON public.transactions;
CREATE POLICY "Família pode ver transações" ON public.transactions
FOR SELECT USING (
  family_id = get_auth_user_family_id()
);

-- PAYABLES (Contas a Pagar - Empresa)
DROP POLICY IF EXISTS "Usuários podem ver contas a pagar da família" ON public.payables;
CREATE POLICY "Usuários podem ver contas a pagar da família" ON public.payables
FOR SELECT USING (
  family_id = get_auth_user_family_id()
);

-- RECEIVABLES (Contas a Receber - Empresa)
DROP POLICY IF EXISTS "Usuários podem ver contas a receber da família" ON public.receivables;
CREATE POLICY "Usuários podem ver contas a receber da família" ON public.receivables
FOR SELECT USING (
  family_id = get_auth_user_family_id()
);

-- PRODUCTS (Estoque - Empresa)
DROP POLICY IF EXISTS "Usuários podem ver produtos da família" ON public.products;
CREATE POLICY "Usuários podem ver produtos da família" ON public.products
FOR SELECT USING (
  family_id = get_auth_user_family_id()
);

-- FIXED EXPENSES (Despesas Fixas)
-- Usando a lógica que você estava tentando implementar, mas de forma segura
DROP POLICY IF EXISTS "Membros da família podem ver despesas fixas uns dos outros" ON public.fixed_expenses;
DROP POLICY IF EXISTS "Users can view own fixed expenses" ON public.fixed_expenses;

CREATE POLICY "Membros da família podem ver despesas fixas" ON public.fixed_expenses
FOR SELECT USING (
  user_id = auth.uid() -- Próprias
  OR 
  user_id IN ( -- De membros da família
    SELECT id FROM public.profiles WHERE family_id = get_auth_user_family_id()
  )
);
-- ou simplesmente, se fixed_expenses tiver family_id:
-- family_id = get_auth_user_family_id()

-- CORRIGIR POLÍTICAS DE INSERT/UPDATE/DELETE (Opcional, mas recomendado para consistência)
-- ... (pode ser feito depois se o erro de visualização persistir, mas o SELECT é o crítico para carregar as telas)
