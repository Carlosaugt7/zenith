-- Adicionar coluna de parcelas na tabela de gastos do cartão
ALTER TABLE public.card_expenses 
ADD COLUMN IF NOT EXISTS installments INTEGER DEFAULT 1;
