-- Add Policy for Family Access to Fixed Expenses

-- 1. Permitir visualização (SELECT) para membros da mesma família
CREATE POLICY "Membros da família podem ver despesas fixas uns dos outros"
ON public.fixed_expenses
FOR SELECT
USING (
  auth.uid() = user_id -- O próprio usuário
  OR 
  EXISTS ( -- Ou alguém da mesma família
    SELECT 1 FROM public.profiles p1
    JOIN public.profiles p2 ON p1.family_id = p2.family_id
    WHERE p1.id = fixed_expenses.user_id -- Quem criou a despesa
    AND p2.id = auth.uid() -- Quem está tentando ler
    AND p1.family_id IS NOT NULL -- Deve ter família
  )
);

-- 2. Permitir edição (UPDATE) para membros da família
CREATE POLICY "Membros da família podem editar despesas fixas da família"
ON public.fixed_expenses
FOR UPDATE
USING (
  auth.uid() = user_id
  OR 
  EXISTS (
    SELECT 1 FROM public.profiles p1
    JOIN public.profiles p2 ON p1.family_id = p2.family_id
    WHERE p1.id = fixed_expenses.user_id
    AND p2.id = auth.uid()
    AND p1.family_id IS NOT NULL
  )
);

-- 3. Permitir exclusão (DELETE) para membros da família
CREATE POLICY "Membros da família podem excluir despesas fixas da família"
ON public.fixed_expenses
FOR DELETE
USING (
  auth.uid() = user_id
  OR 
  EXISTS (
    SELECT 1 FROM public.profiles p1
    JOIN public.profiles p2 ON p1.family_id = p2.family_id
    WHERE p1.id = fixed_expenses.user_id
    AND p2.id = auth.uid()
    AND p1.family_id IS NOT NULL
  )
);

-- NOTA: Se já existirem policies conflitantes, elas devem ser removidas antes.
-- Para garantir, vamos remover policies antigas se existirem (com nomes genéricos comuns)
DROP POLICY IF EXISTS "Users can view own fixed expenses" ON public.fixed_expenses;
DROP POLICY IF EXISTS "Users can update own fixed expenses" ON public.fixed_expenses;
DROP POLICY IF EXISTS "Users can delete own fixed expenses" ON public.fixed_expenses;
DROP POLICY IF EXISTS "Users can insert own fixed expenses" ON public.fixed_expenses;

-- Recriar Insert simplificado (apenas o próprio usuário cria para si mesmo inicialmente, mas visível para outros depois)
CREATE POLICY "Users can insert own fixed expenses"
ON public.fixed_expenses
FOR INSERT
WITH CHECK (auth.uid() = user_id);
