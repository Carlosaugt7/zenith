-- ================================================================
-- AUTOMAÇÃO DE SALDOS (TRIGGER)
-- Execute este script no SQL Editor do Supabase Dashboard
-- ================================================================

-- 1. Função que será chamada pelo Trigger para atualizar saldos
create or replace function public.update_account_balance()
returns trigger as $$
begin
  -- Se for INSERT (Nova transação)
  if (TG_OP = 'INSERT') then
    if (NEW.type = 'income') then
      update accounts 
      set balance = balance + NEW.amount 
      where id = NEW.account_id;
    elsif (NEW.type = 'expense') then
      update accounts 
      set balance = balance - NEW.amount 
      where id = NEW.account_id;
    end if;
  end if;

  -- Se for DELETE (Remover transação)
  if (TG_OP = 'DELETE') then
    if (OLD.type = 'income') then
      update accounts 
      set balance = balance - OLD.amount 
      where id = OLD.account_id;
    elsif (OLD.type = 'expense') then
      update accounts 
      set balance = balance + OLD.amount 
      where id = OLD.account_id;
    end if;
  end if;

  -- Se for UPDATE (Editar transação)
  if (TG_OP = 'UPDATE') then
    -- Reverter o efeito da transação antiga
    if (OLD.type = 'income') then
      update accounts set balance = balance - OLD.amount where id = OLD.account_id;
    elsif (OLD.type = 'expense') then
      update accounts set balance = balance + OLD.amount where id = OLD.account_id;
    end if;
    
    -- Aplicar o efeito da nova transação
    if (NEW.type = 'income') then
      update accounts set balance = balance + NEW.amount where id = NEW.account_id;
    elsif (NEW.type = 'expense') then
      update accounts set balance = balance - NEW.amount where id = NEW.account_id;
    end if;
  end if;

  return null;
end;
$$ language plpgsql security definer;

-- 2. Criar o Trigger na tabela de TRANSAÇÕES
drop trigger if exists on_transaction_change on transactions;
create trigger on_transaction_change
after insert or update or delete on transactions
for each row execute procedure public.update_account_balance();

-- 3. SCRIPT DE CORREÇÃO (Recalcular saldos atuais)
-- Este comando irá atualizar o saldo de TODAS as contas baseado nas transações existentes.
-- Execute-o apenas se você quiser sincronizar o saldo das contas AGORA.
DO $$
DECLARE
  acc record;
  calc_balance numeric;
BEGIN
  FOR acc IN SELECT * FROM accounts LOOP
    -- Calcular saldo baseado em (Soma Receitas - Soma Despesas) para esta conta
    SELECT COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE -amount END), 0)
    INTO calc_balance
    FROM transactions
    WHERE account_id = acc.id;
    
    -- Atualizar a conta com o saldo calculado
    UPDATE accounts SET balance = calc_balance WHERE id = acc.id;
  END LOOP;
END $$;
