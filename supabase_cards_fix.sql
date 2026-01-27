-- 1. Adicionar colunas faltantes em card_expenses se não existirem
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'card_expenses' AND column_name = 'installments') THEN
        ALTER TABLE public.card_expenses ADD COLUMN installments INTEGER DEFAULT 1;
    END IF;
END $$;

-- 2. Função para recalcular o limite usado do cartão automaticamente
CREATE OR REPLACE FUNCTION public.recalculate_card_usage()
RETURNS TRIGGER AS $$
BEGIN
    -- Determinar qual cartão precisa ser recalculado
    -- Se for INSERT ou UPDATE, usamos NEW.credit_card_id
    -- Se for DELETE, usamos OLD.credit_card_id
    DECLARE
        target_card_id UUID;
        total_used DECIMAL(12,2);
    BEGIN
        IF (TG_OP = 'DELETE') THEN
            target_card_id := OLD.credit_card_id;
        ELSE
            target_card_id := NEW.credit_card_id;
        END IF;

        -- Calcular a soma de todas as despesas deste cartão
        SELECT COALESCE(SUM(amount), 0)
        INTO total_used
        FROM public.card_expenses
        WHERE credit_card_id = target_card_id;

        -- Atualizar a tabela de cartões
        UPDATE public.credit_cards
        SET used_amount = total_used
        WHERE id = target_card_id;

        -- Se for um UPDATE que mudou de cartão (raro, mas possível), recalcular o antigo também
        IF (TG_OP = 'UPDATE' AND OLD.credit_card_id IS DISTINCT FROM NEW.credit_card_id) THEN
            SELECT COALESCE(SUM(amount), 0)
            INTO total_used
            FROM public.card_expenses
            WHERE credit_card_id = OLD.credit_card_id;

            UPDATE public.credit_cards
            SET used_amount = total_used
            WHERE id = OLD.credit_card_id;
        END IF;
        
        RETURN NULL;
    END;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Criar a Trigger
DROP TRIGGER IF EXISTS on_card_expense_change ON public.card_expenses;

CREATE TRIGGER on_card_expense_change
AFTER INSERT OR UPDATE OR DELETE ON public.card_expenses
FOR EACH ROW EXECUTE PROCEDURE public.recalculate_card_usage();

-- 4. Recalcular tudo agora para corrigir inconsistências atuais
DO $$
DECLARE
    card RECORD;
    total_used DECIMAL(12,2);
BEGIN
    FOR card IN SELECT id FROM public.credit_cards LOOP
        SELECT COALESCE(SUM(amount), 0)
        INTO total_used
        FROM public.card_expenses
        WHERE credit_card_id = card.id;

        UPDATE public.credit_cards
        SET used_amount = total_used
        WHERE id = card.id;
    END LOOP;
END $$;
