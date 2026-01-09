-- ==========================================================
-- SCRIPT COMPLETO: GASTOS DO CARTÃO + PARCELAS
-- ==========================================================

-- 1. Criar tabela de gastos do cartão se não existir
CREATE TABLE IF NOT EXISTS public.card_expenses (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  credit_card_id UUID NOT NULL REFERENCES public.credit_cards(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  family_id UUID REFERENCES public.families(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Adicionar coluna de parcelas se ela não existir
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_schema = 'public' 
                   AND table_name = 'card_expenses' 
                   AND column_name = 'installments') THEN
        ALTER TABLE public.card_expenses ADD COLUMN installments INTEGER DEFAULT 1;
    END IF;
END $$;

-- 3. Habilitar RLS (Segurança)
ALTER TABLE public.card_expenses ENABLE ROW LEVEL SECURITY;

-- 4. Recriar Políticas de Acesso (primeiro removemos as antigas para evitar erro de duplicidade)
DROP POLICY IF EXISTS "Usuários podem ver gastos da família" ON public.card_expenses;
DROP POLICY IF EXISTS "Usuários podem inserir gastos" ON public.card_expenses;
DROP POLICY IF EXISTS "Usuários podem atualizar gastos da família" ON public.card_expenses;
DROP POLICY IF EXISTS "Usuários podem excluir gastos da família" ON public.card_expenses;

-- Criar novas políticas
CREATE POLICY "Usuários podem ver gastos da família" 
ON public.card_expenses FOR SELECT 
USING (
  family_id IN (
    SELECT family_id FROM public.profiles WHERE id = auth.uid()
  )
);

CREATE POLICY "Usuários podem inserir gastos" 
ON public.card_expenses FOR INSERT 
WITH CHECK (
  family_id IN (
    SELECT family_id FROM public.profiles WHERE id = auth.uid()
  )
);

CREATE POLICY "Usuários podem atualizar gastos da família" 
ON public.card_expenses FOR UPDATE 
USING (
  family_id IN (
    SELECT family_id FROM public.profiles WHERE id = auth.uid()
  )
);

CREATE POLICY "Usuários podem excluir gastos da família" 
ON public.card_expenses FOR DELETE 
USING (
  family_id IN (
    SELECT family_id FROM public.profiles WHERE id = auth.uid()
  )
);

-- 5. Criar índices para performance
CREATE INDEX IF NOT EXISTS idx_card_expenses_credit_card_id ON public.card_expenses(credit_card_id);
CREATE INDEX IF NOT EXISTS idx_card_expenses_family_id ON public.card_expenses(family_id);
