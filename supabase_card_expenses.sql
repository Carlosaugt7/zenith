-- =============================================
-- TABELA DE GASTOS DO CARTÃO DE CRÉDITO
-- =============================================
-- Execute este script no SQL Editor do Supabase

-- Criar tabela de gastos do cartão
CREATE TABLE IF NOT EXISTS public.card_expenses (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  credit_card_id UUID NOT NULL REFERENCES public.credit_cards(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  family_id UUID REFERENCES public.families(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Habilitar RLS
ALTER TABLE public.card_expenses ENABLE ROW LEVEL SECURITY;

-- Políticas de acesso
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

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_card_expenses_credit_card_id ON public.card_expenses(credit_card_id);
CREATE INDEX IF NOT EXISTS idx_card_expenses_family_id ON public.card_expenses(family_id);
