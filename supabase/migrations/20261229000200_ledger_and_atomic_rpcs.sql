-- Migration 002: Ledger, Ciclos de Fatura (Regime de Caixa) e RPCs Atômicas (Zenith P0/P1)
-- Uma única autoridade de saldo via RPCs transacionais no PostgreSQL.

BEGIN;

-- 1. Evolução segura da tabela transactions (colunas nullable/defaults preservam histórico)
ALTER TABLE public.transactions
  ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id),
  ADD COLUMN IF NOT EXISTS transfer_group_id uuid,
  ADD COLUMN IF NOT EXISTS related_account_id uuid REFERENCES public.accounts(id),
  ADD COLUMN IF NOT EXISTS bill_id uuid REFERENCES public.bills(id),
  ADD COLUMN IF NOT EXISTS payable_id uuid REFERENCES public.payables(id),
  ADD COLUMN IF NOT EXISTS receivable_id uuid REFERENCES public.receivables(id),
  ADD COLUMN IF NOT EXISTS card_invoice_id uuid,
  ADD COLUMN IF NOT EXISTS is_opening_balance boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_reversed boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS reversed_at timestamptz,
  ADD COLUMN IF NOT EXISTS reversed_by uuid REFERENCES auth.users(id),
  ADD COLUMN IF NOT EXISTS reversal_of_id uuid REFERENCES public.transactions(id),
  ADD COLUMN IF NOT EXISTS idempotency_key text,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- Garantir constraint de valor positivo apenas para novos/atualizados registros (NOT VALID evita quebra com legado antes da reconciliação)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'transactions_amount_positive_chk'
  ) THEN
    ALTER TABLE public.transactions
      ADD CONSTRAINT transactions_amount_positive_chk CHECK (amount > 0) NOT VALID;
  END IF;
END $$;

-- Índices para paginação determinística, escopo e idempotência
CREATE INDEX IF NOT EXISTS idx_transactions_family_date_id
  ON public.transactions (family_id, date DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_transactions_family_corp_date_id
  ON public.transactions (family_id, is_corporate, date DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_transactions_account_date
  ON public.transactions (account_id, date DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_transactions_transfer_group
  ON public.transactions (transfer_group_id)
  WHERE transfer_group_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_transactions_family_idempotency
  ON public.transactions (family_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

-- 2. Despesas fixas -> bills: chave única por competência (evita duplicação concorrente)
ALTER TABLE public.bills
  ADD COLUMN IF NOT EXISTS reference_month text,
  ADD COLUMN IF NOT EXISTS paid_at timestamptz,
  ADD COLUMN IF NOT EXISTS paid_account_id uuid REFERENCES public.accounts(id);

UPDATE public.bills
SET reference_month = to_char(due_date, 'YYYY-MM')
WHERE reference_month IS NULL AND due_date IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_bills_family_fixed_month
  ON public.bills (family_id, fixed_expense_id, reference_month)
  WHERE fixed_expense_id IS NOT NULL AND reference_month IS NOT NULL;

-- 3. Cartões de crédito: ciclos de fatura (Regime de Caixa) sem apagar card_expenses
ALTER TABLE public.credit_cards
  ADD COLUMN IF NOT EXISTS closing_day integer;

CREATE TABLE IF NOT EXISTS public.credit_card_invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  credit_card_id uuid NOT NULL REFERENCES public.credit_cards(id) ON DELETE CASCADE,
  family_id uuid NOT NULL REFERENCES public.families(id) ON DELETE CASCADE,
  reference_month text NOT NULL, -- YYYY-MM
  closing_date date,
  due_date date,
  total_amount numeric(14,2) NOT NULL DEFAULT 0,
  paid_amount numeric(14,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed', 'partial', 'paid')),
  paid_at timestamptz,
  payment_account_id uuid REFERENCES public.accounts(id),
  payment_transaction_id uuid REFERENCES public.transactions(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_credit_card_invoice_month UNIQUE (credit_card_id, reference_month)
);

ALTER TABLE public.credit_card_invoices ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "credit_card_invoices_select_family" ON public.credit_card_invoices;
CREATE POLICY "credit_card_invoices_select_family"
  ON public.credit_card_invoices FOR SELECT TO authenticated
  USING (family_id = public.get_auth_user_family_id());

ALTER TABLE public.card_expenses
  ADD COLUMN IF NOT EXISTS invoice_id uuid REFERENCES public.credit_card_invoices(id),
  ADD COLUMN IF NOT EXISTS reference_month text;

ALTER TABLE public.transactions
  DROP CONSTRAINT IF EXISTS fk_transactions_card_invoice;
ALTER TABLE public.transactions
  ADD CONSTRAINT fk_transactions_card_invoice
  FOREIGN KEY (card_invoice_id) REFERENCES public.credit_card_invoices(id);

-- 4. Trilha de auditoria financeira
CREATE TABLE IF NOT EXISTS public.transaction_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL,
  transaction_id uuid REFERENCES public.transactions(id),
  actor_user_id uuid REFERENCES auth.users(id),
  action text NOT NULL CHECK (action IN ('create', 'update', 'reverse', 'transfer', 'pay_bill', 'settle_corporate', 'pay_card_invoice', 'opening_balance')),
  before_data jsonb,
  after_data jsonb,
  reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.transaction_audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "transaction_audit_logs_select_family" ON public.transaction_audit_logs;
CREATE POLICY "transaction_audit_logs_select_family"
  ON public.transaction_audit_logs FOR SELECT TO authenticated
  USING (family_id = public.get_auth_user_family_id());

-- 5. Garantir que nenhuma trigger legada de transactions esteja ativa (RPC é autoridade única)
DROP TRIGGER IF EXISTS on_transaction_change ON public.transactions;

-- 6. RPC 1: Criar conta com abertura auditável
CREATE OR REPLACE FUNCTION public.rpc_create_account(
  p_name text,
  p_type text,
  p_opening_balance numeric DEFAULT 0,
  p_icon_key text DEFAULT 'wallet',
  p_color text DEFAULT '#6366f1',
  p_is_corporate boolean DEFAULT false,
  p_idempotency_key text DEFAULT NULL
)
RETURNS public.accounts
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_family_id uuid := public.get_auth_user_family_id();
  v_account public.accounts;
  v_opening numeric(14,2) := round(coalesce(p_opening_balance, 0), 2);
  v_today date := (now() AT TIME ZONE 'America/Manaus')::date;
BEGIN
  IF v_user_id IS NULL OR v_family_id IS NULL THEN
    RAISE EXCEPTION 'Usuário ou família não autenticados';
  END IF;
  IF trim(coalesce(p_name, '')) = '' THEN
    RAISE EXCEPTION 'Nome da conta é obrigatório';
  END IF;

  INSERT INTO public.accounts (name, type, balance, icon_key, color, family_id, is_corporate)
  VALUES (trim(p_name), trim(p_type), v_opening, p_icon_key, p_color, v_family_id, coalesce(p_is_corporate, false))
  RETURNING * INTO v_account;

  IF v_opening <> 0 THEN
    INSERT INTO public.transactions (
      user_id, family_id, account_id, description, amount, type, category, date,
      is_corporate, is_opening_balance, idempotency_key
    ) VALUES (
      v_user_id,
      v_family_id,
      v_account.id,
      'Saldo Inicial - ' || trim(p_name),
      abs(v_opening),
      CASE WHEN v_opening >= 0 THEN 'income' ELSE 'expense' END,
      'Saldo Inicial',
      v_today,
      coalesce(p_is_corporate, false),
      true,
      CASE WHEN p_idempotency_key IS NOT NULL THEN p_idempotency_key || ':opening' ELSE NULL END
    );

    INSERT INTO public.transaction_audit_logs (family_id, actor_user_id, action, after_data)
    VALUES (v_family_id, v_user_id, 'opening_balance', to_jsonb(v_account));
  END IF;

  RETURN v_account;
END;
$$;

-- 7. RPC 2: Criar transação ou transferência atômica (com lock em ordem estável e idempotência)
CREATE OR REPLACE FUNCTION public.rpc_create_transaction(
  p_account_id uuid,
  p_type text,
  p_amount numeric,
  p_description text,
  p_category text,
  p_date date,
  p_is_corporate boolean DEFAULT false,
  p_dest_account_id uuid DEFAULT NULL,
  p_idempotency_key text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_family_id uuid := public.get_auth_user_family_id();
  v_amount numeric(14,2) := round(p_amount, 2);
  v_existing public.transactions;
  v_acc_origin public.accounts;
  v_acc_dest public.accounts;
  v_tx_out public.transactions;
  v_tx_in public.transactions;
  v_group_id uuid;
  v_first_id uuid;
  v_second_id uuid;
BEGIN
  IF v_user_id IS NULL OR v_family_id IS NULL THEN
    RAISE EXCEPTION 'Usuário ou família não autenticados';
  END IF;
  IF v_amount IS NULL OR v_amount <= 0 THEN
    RAISE EXCEPTION 'Valor da transação deve ser maior que zero';
  END IF;
  IF p_type NOT IN ('income', 'expense', 'transfer') THEN
    RAISE EXCEPTION 'Tipo de transação inválido: %', p_type;
  END IF;
  IF p_date IS NULL THEN
    RAISE EXCEPTION 'Data da transação é obrigatória';
  END IF;

  IF p_idempotency_key IS NOT NULL THEN
    SELECT * INTO v_existing
    FROM public.transactions
    WHERE family_id = v_family_id AND idempotency_key = p_idempotency_key
    LIMIT 1;

    IF FOUND THEN
      RETURN jsonb_build_object('idempotent_replay', true, 'transaction', to_jsonb(v_existing));
    END IF;
  END IF;

  IF p_type = 'transfer' THEN
    IF p_dest_account_id IS NULL OR p_dest_account_id = p_account_id THEN
      RAISE EXCEPTION 'Conta de destino inválida para transferência';
    END IF;

    -- Lock em ordem estável de UUID para evitar deadlock
    v_first_id := LEAST(p_account_id, p_dest_account_id);
    v_second_id := GREATEST(p_account_id, p_dest_account_id);

    PERFORM 1 FROM public.accounts WHERE id = v_first_id AND family_id = v_family_id FOR UPDATE;
    PERFORM 1 FROM public.accounts WHERE id = v_second_id AND family_id = v_family_id FOR UPDATE;

    SELECT * INTO v_acc_origin FROM public.accounts WHERE id = p_account_id AND family_id = v_family_id;
    SELECT * INTO v_acc_dest FROM public.accounts WHERE id = p_dest_account_id AND family_id = v_family_id;

    IF v_acc_origin.id IS NULL OR v_acc_dest.id IS NULL THEN
      RAISE EXCEPTION 'Conta de origem ou destino não encontrada na família';
    END IF;

    v_group_id := gen_random_uuid();

    UPDATE public.accounts SET balance = round(coalesce(balance, 0) - v_amount, 2) WHERE id = v_acc_origin.id;
    UPDATE public.accounts SET balance = round(coalesce(balance, 0) + v_amount, 2) WHERE id = v_acc_dest.id;

    INSERT INTO public.transactions (
      user_id, family_id, account_id, related_account_id, transfer_group_id,
      description, amount, type, category, date, is_corporate, idempotency_key
    ) VALUES (
      v_user_id, v_family_id, v_acc_origin.id, v_acc_dest.id, v_group_id,
      coalesce(nullif(trim(p_description), ''), 'Transferência para ' || v_acc_dest.name),
      v_amount, 'expense', 'Transferência', p_date, coalesce(p_is_corporate, false),
      p_idempotency_key
    ) RETURNING * INTO v_tx_out;

    INSERT INTO public.transactions (
      user_id, family_id, account_id, related_account_id, transfer_group_id,
      description, amount, type, category, date, is_corporate, idempotency_key
    ) VALUES (
      v_user_id, v_family_id, v_acc_dest.id, v_acc_origin.id, v_group_id,
      coalesce(nullif(trim(p_description), ''), 'Transferência de ' || v_acc_origin.name),
      v_amount, 'income', 'Transferência', p_date, coalesce(p_is_corporate, false),
      CASE WHEN p_idempotency_key IS NOT NULL THEN p_idempotency_key || ':dest' ELSE NULL END
    ) RETURNING * INTO v_tx_in;

    INSERT INTO public.transaction_audit_logs (family_id, transaction_id, actor_user_id, action, after_data)
    VALUES (v_family_id, v_tx_out.id, v_user_id, 'transfer', jsonb_build_object('out', to_jsonb(v_tx_out), 'in', to_jsonb(v_tx_in)));

    RETURN jsonb_build_object('idempotent_replay', false, 'transaction', to_jsonb(v_tx_out), 'counterpart', to_jsonb(v_tx_in));
  END IF;

  -- Receita ou despesa simples
  SELECT * INTO v_acc_origin
  FROM public.accounts
  WHERE id = p_account_id AND family_id = v_family_id
  FOR UPDATE;

  IF v_acc_origin.id IS NULL THEN
    RAISE EXCEPTION 'Conta não encontrada na família';
  END IF;

  UPDATE public.accounts
  SET balance = round(coalesce(balance, 0) + CASE WHEN p_type = 'income' THEN v_amount ELSE -v_amount END, 2)
  WHERE id = v_acc_origin.id;

  INSERT INTO public.transactions (
    user_id, family_id, account_id, description, amount, type, category, date, is_corporate, idempotency_key
  ) VALUES (
    v_user_id, v_family_id, v_acc_origin.id, trim(p_description), v_amount, p_type,
    coalesce(nullif(trim(p_category), ''), 'Outros'), p_date, coalesce(p_is_corporate, false), p_idempotency_key
  ) RETURNING * INTO v_tx_out;

  INSERT INTO public.transaction_audit_logs (family_id, transaction_id, actor_user_id, action, after_data)
  VALUES (v_family_id, v_tx_out.id, v_user_id, 'create', to_jsonb(v_tx_out));

  RETURN jsonb_build_object('idempotent_replay', false, 'transaction', to_jsonb(v_tx_out));
END;
$$;

-- 8. RPC 3: Edição auditável de transação (ajusta saldo atomicamente)
CREATE OR REPLACE FUNCTION public.rpc_update_transaction(
  p_transaction_id uuid,
  p_description text,
  p_category text,
  p_date date,
  p_amount numeric,
  p_is_corporate boolean
)
RETURNS public.transactions
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_family_id uuid := public.get_auth_user_family_id();
  v_old public.transactions;
  v_new public.transactions;
  v_new_amount numeric(14,2) := round(p_amount, 2);
  v_delta numeric(14,2);
BEGIN
  IF v_user_id IS NULL OR v_family_id IS NULL THEN
    RAISE EXCEPTION 'Usuário ou família não autenticados';
  END IF;
  IF v_new_amount IS NULL OR v_new_amount <= 0 THEN
    RAISE EXCEPTION 'Valor inválido';
  END IF;

  SELECT * INTO v_old
  FROM public.transactions
  WHERE id = p_transaction_id AND family_id = v_family_id
  FOR UPDATE;

  IF v_old.id IS NULL THEN
    RAISE EXCEPTION 'Transação não encontrada';
  END IF;
  IF v_old.is_reversed OR v_old.reversal_of_id IS NOT NULL THEN
    RAISE EXCEPTION 'Transação estornada ou de estorno não pode ser editada';
  END IF;
  IF v_old.transfer_group_id IS NOT NULL THEN
    RAISE EXCEPTION 'Transferência vinculada deve ser estornada e lançada novamente';
  END IF;

  IF v_old.account_id IS NOT NULL THEN
    PERFORM 1 FROM public.accounts WHERE id = v_old.account_id AND family_id = v_family_id FOR UPDATE;
    v_delta := v_new_amount - v_old.amount;
    IF v_delta <> 0 THEN
      UPDATE public.accounts
      SET balance = round(coalesce(balance, 0) + CASE WHEN v_old.type = 'income' THEN v_delta ELSE -v_delta END, 2)
      WHERE id = v_old.account_id;
    END IF;
  END IF;

  UPDATE public.transactions
  SET description = trim(p_description),
      category = coalesce(nullif(trim(p_category), ''), v_old.category),
      date = coalesce(p_date, v_old.date),
      amount = v_new_amount,
      is_corporate = coalesce(p_is_corporate, v_old.is_corporate),
      updated_at = now()
  WHERE id = v_old.id
  RETURNING * INTO v_new;

  INSERT INTO public.transaction_audit_logs (family_id, transaction_id, actor_user_id, action, before_data, after_data)
  VALUES (v_family_id, v_new.id, v_user_id, 'update', to_jsonb(v_old), to_jsonb(v_new));

  RETURN v_new;
END;
$$;

-- 9. RPC 4: Estorno auditável (simétrico para transferências)
CREATE OR REPLACE FUNCTION public.rpc_reverse_transaction(
  p_transaction_id uuid,
  p_reason text DEFAULT 'Estorno solicitado pelo usuário',
  p_idempotency_key text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_family_id uuid := public.get_auth_user_family_id();
  v_target public.transactions;
  v_row public.transactions;
  v_rev public.transactions;
  v_revs jsonb := '[]'::jsonb;
  v_today date := (now() AT TIME ZONE 'America/Manaus')::date;
  v_acc_ids uuid[];
BEGIN
  IF v_user_id IS NULL OR v_family_id IS NULL THEN
    RAISE EXCEPTION 'Usuário ou família não autenticados';
  END IF;

  SELECT * INTO v_target
  FROM public.transactions
  WHERE id = p_transaction_id AND family_id = v_family_id
  FOR UPDATE;

  IF v_target.id IS NULL THEN
    RAISE EXCEPTION 'Transação não encontrada';
  END IF;
  IF v_target.is_reversed THEN
    RETURN jsonb_build_object('already_reversed', true, 'transaction_id', v_target.id);
  END IF;
  IF v_target.reversal_of_id IS NOT NULL THEN
    RAISE EXCEPTION 'Não é possível estornar um lançamento de estorno';
  END IF;

  -- Lock de contas envolvidas em ordem estável
  IF v_target.transfer_group_id IS NOT NULL THEN
    SELECT array_agg(DISTINCT account_id ORDER BY account_id) INTO v_acc_ids
    FROM public.transactions
    WHERE transfer_group_id = v_target.transfer_group_id AND family_id = v_family_id AND account_id IS NOT NULL;
  ELSE
    v_acc_ids := ARRAY[v_target.account_id];
  END IF;

  IF v_acc_ids IS NOT NULL THEN
    PERFORM 1 FROM public.accounts WHERE id = ANY(v_acc_ids) AND family_id = v_family_id ORDER BY id FOR UPDATE;
  END IF;

  FOR v_row IN
    SELECT * FROM public.transactions
    WHERE family_id = v_family_id
      AND is_reversed = false
      AND (
        (v_target.transfer_group_id IS NOT NULL AND transfer_group_id = v_target.transfer_group_id)
        OR (v_target.transfer_group_id IS NULL AND id = v_target.id)
      )
    ORDER BY id
  LOOP
    IF v_row.account_id IS NOT NULL THEN
      UPDATE public.accounts
      SET balance = round(coalesce(balance, 0) + CASE WHEN v_row.type = 'income' THEN -v_row.amount ELSE v_row.amount END, 2)
      WHERE id = v_row.account_id;
    END IF;

    UPDATE public.transactions
    SET is_reversed = true, reversed_at = now(), reversed_by = v_user_id, updated_at = now()
    WHERE id = v_row.id;

    INSERT INTO public.transactions (
      user_id, family_id, account_id, related_account_id, transfer_group_id,
      description, amount, type, category, date, is_corporate,
      is_opening_balance, reversal_of_id, idempotency_key
    ) VALUES (
      v_user_id, v_family_id, v_row.account_id, v_row.related_account_id, v_row.transfer_group_id,
      'Estorno: ' || v_row.description,
      v_row.amount,
      CASE WHEN v_row.type = 'income' THEN 'expense' ELSE 'income' END,
      v_row.category,
      v_today,
      v_row.is_corporate,
      v_row.is_opening_balance,
      v_row.id,
      CASE WHEN p_idempotency_key IS NOT NULL THEN p_idempotency_key || ':' || v_row.id::text ELSE NULL END
    ) RETURNING * INTO v_rev;

    v_revs := v_revs || jsonb_build_array(to_jsonb(v_rev));

    INSERT INTO public.transaction_audit_logs (family_id, transaction_id, actor_user_id, action, before_data, after_data, reason)
    VALUES (v_family_id, v_row.id, v_user_id, 'reverse', to_jsonb(v_row), to_jsonb(v_rev), p_reason);
  END LOOP;

  RETURN jsonb_build_object('already_reversed', false, 'reversals', v_revs);
END;
$$;

-- 10. RPC 5: Pagamento atômico de bill (PagarContaModal)
CREATE OR REPLACE FUNCTION public.rpc_pay_bill(
  p_bill_id uuid,
  p_account_id uuid,
  p_payment_date date DEFAULT NULL,
  p_idempotency_key text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_family_id uuid := public.get_auth_user_family_id();
  v_bill public.bills;
  v_acc public.accounts;
  v_tx public.transactions;
  v_pay_date date := coalesce(p_payment_date, (now() AT TIME ZONE 'America/Manaus')::date);
BEGIN
  IF v_user_id IS NULL OR v_family_id IS NULL THEN
    RAISE EXCEPTION 'Usuário ou família não autenticados';
  END IF;

  SELECT * INTO v_bill FROM public.bills WHERE id = p_bill_id AND family_id = v_family_id FOR UPDATE;
  IF v_bill.id IS NULL THEN
    RAISE EXCEPTION 'Conta a pagar não encontrada';
  END IF;
  IF v_bill.status = 'paid' THEN
    RETURN jsonb_build_object('already_paid', true, 'bill_id', v_bill.id);
  END IF;

  SELECT * INTO v_acc FROM public.accounts WHERE id = p_account_id AND family_id = v_family_id FOR UPDATE;
  IF v_acc.id IS NULL THEN
    RAISE EXCEPTION 'Conta bancária não encontrada';
  END IF;

  UPDATE public.accounts
  SET balance = round(coalesce(balance, 0) - v_bill.amount, 2)
  WHERE id = v_acc.id;

  INSERT INTO public.transactions (
    user_id, family_id, account_id, bill_id, description, amount, type, category, date, is_corporate, idempotency_key
  ) VALUES (
    v_user_id, v_family_id, v_acc.id, v_bill.id, v_bill.description, v_bill.amount,
    'expense', coalesce(v_bill.category, 'Contas'), v_pay_date, coalesce(v_acc.is_corporate, false), p_idempotency_key
  ) RETURNING * INTO v_tx;

  UPDATE public.bills
  SET status = 'paid', paid_at = now(), paid_account_id = v_acc.id
  WHERE id = v_bill.id;

  INSERT INTO public.transaction_audit_logs (family_id, transaction_id, actor_user_id, action, after_data)
  VALUES (v_family_id, v_tx.id, v_user_id, 'pay_bill', to_jsonb(v_tx));

  RETURN jsonb_build_object('already_paid', false, 'transaction', to_jsonb(v_tx));
END;
$$;

-- 11. RPC 6: Baixa atômica de payable/receivable empresarial (Empresa.tsx)
CREATE OR REPLACE FUNCTION public.rpc_settle_corporate_item(
  p_kind text,
  p_item_id uuid,
  p_account_id uuid,
  p_settlement_date date DEFAULT NULL,
  p_idempotency_key text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_family_id uuid := public.get_auth_user_family_id();
  v_acc public.accounts;
  v_payable public.payables;
  v_receivable public.receivables;
  v_tx public.transactions;
  v_date date := coalesce(p_settlement_date, (now() AT TIME ZONE 'America/Manaus')::date);
BEGIN
  IF v_user_id IS NULL OR v_family_id IS NULL THEN
    RAISE EXCEPTION 'Usuário ou família não autenticados';
  END IF;
  IF p_kind NOT IN ('payable', 'receivable') THEN
    RAISE EXCEPTION 'Tipo inválido: %', p_kind;
  END IF;

  SELECT * INTO v_acc FROM public.accounts WHERE id = p_account_id AND family_id = v_family_id FOR UPDATE;
  IF v_acc.id IS NULL THEN
    RAISE EXCEPTION 'Conta bancária não encontrada';
  END IF;

  IF p_kind = 'payable' THEN
    SELECT * INTO v_payable FROM public.payables WHERE id = p_item_id AND family_id = v_family_id FOR UPDATE;
    IF v_payable.id IS NULL THEN RAISE EXCEPTION 'Título a pagar não encontrado'; END IF;
    IF v_payable.status = 'paid' THEN RETURN jsonb_build_object('already_settled', true); END IF;

    UPDATE public.accounts SET balance = round(coalesce(balance, 0) - v_payable.amount, 2) WHERE id = v_acc.id;
    INSERT INTO public.transactions (
      user_id, family_id, account_id, payable_id, description, amount, type, category, date, is_corporate, idempotency_key
    ) VALUES (
      v_user_id, v_family_id, v_acc.id, v_payable.id, v_payable.description, v_payable.amount,
      'expense', coalesce(v_payable.category, 'Empresa'), v_date, true, p_idempotency_key
    ) RETURNING * INTO v_tx;

    UPDATE public.payables SET status = 'paid', paid_date = v_date WHERE id = v_payable.id;
  ELSE
    SELECT * INTO v_receivable FROM public.receivables WHERE id = p_item_id AND family_id = v_family_id FOR UPDATE;
    IF v_receivable.id IS NULL THEN RAISE EXCEPTION 'Título a receber não encontrado'; END IF;
    IF v_receivable.status = 'received' THEN RETURN jsonb_build_object('already_settled', true); END IF;

    UPDATE public.accounts SET balance = round(coalesce(balance, 0) + v_receivable.amount, 2) WHERE id = v_acc.id;
    INSERT INTO public.transactions (
      user_id, family_id, account_id, receivable_id, description, amount, type, category, date, is_corporate, idempotency_key
    ) VALUES (
      v_user_id, v_family_id, v_acc.id, v_receivable.id, v_receivable.description, v_receivable.amount,
      'income', coalesce(v_receivable.category, 'Vendas'), v_date, true, p_idempotency_key
    ) RETURNING * INTO v_tx;

    UPDATE public.receivables SET status = 'received', received_date = v_date WHERE id = v_receivable.id;
  END IF;

  INSERT INTO public.transaction_audit_logs (family_id, transaction_id, actor_user_id, action, after_data)
  VALUES (v_family_id, v_tx.id, v_user_id, 'settle_corporate', to_jsonb(v_tx));

  RETURN jsonb_build_object('already_settled', false, 'transaction', to_jsonb(v_tx));
END;
$$;

-- 12. RPC 7: Baixa segura de fatura de cartão em Regime de Caixa (sem apagar card_expenses)
CREATE OR REPLACE FUNCTION public.rpc_pay_credit_card_invoice(
  p_credit_card_id uuid,
  p_reference_month text,
  p_account_id uuid,
  p_amount numeric,
  p_payment_date date DEFAULT NULL,
  p_idempotency_key text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_family_id uuid := public.get_auth_user_family_id();
  v_card public.credit_cards;
  v_acc public.accounts;
  v_invoice public.credit_card_invoices;
  v_tx public.transactions;
  v_amount numeric(14,2) := round(p_amount, 2);
  v_pay_date date := coalesce(p_payment_date, (now() AT TIME ZONE 'America/Manaus')::date);
BEGIN
  IF v_user_id IS NULL OR v_family_id IS NULL THEN
    RAISE EXCEPTION 'Usuário ou família não autenticados';
  END IF;
  IF v_amount IS NULL OR v_amount <= 0 THEN
    RAISE EXCEPTION 'Valor do pagamento deve ser maior que zero';
  END IF;
  IF p_reference_month !~ '^\d{4}-\d{2}$' THEN
    RAISE EXCEPTION 'Mês de referência inválido (esperado YYYY-MM)';
  END IF;

  SELECT * INTO v_card FROM public.credit_cards WHERE id = p_credit_card_id AND family_id = v_family_id FOR UPDATE;
  IF v_card.id IS NULL THEN RAISE EXCEPTION 'Cartão não encontrado'; END IF;

  SELECT * INTO v_acc FROM public.accounts WHERE id = p_account_id AND family_id = v_family_id FOR UPDATE;
  IF v_acc.id IS NULL THEN RAISE EXCEPTION 'Conta bancária não encontrada'; END IF;

  -- Idempotência pela transação
  IF p_idempotency_key IS NOT NULL THEN
    SELECT * INTO v_tx FROM public.transactions WHERE family_id = v_family_id AND idempotency_key = p_idempotency_key LIMIT 1;
    IF FOUND THEN
      RETURN jsonb_build_object('idempotent_replay', true, 'transaction', to_jsonb(v_tx));
    END IF;
  END IF;

  INSERT INTO public.credit_card_invoices (credit_card_id, family_id, reference_month, total_amount, paid_amount, status)
  VALUES (v_card.id, v_family_id, p_reference_month, coalesce(v_card.used_amount, 0), 0, 'open')
  ON CONFLICT (credit_card_id, reference_month) DO NOTHING;

  SELECT * INTO v_invoice
  FROM public.credit_card_invoices
  WHERE credit_card_id = v_card.id AND reference_month = p_reference_month
  FOR UPDATE;

  -- Debita conta bancária e registra 1 saída no caixa (compras no cartão não contam de novo)
  UPDATE public.accounts SET balance = round(coalesce(balance, 0) - v_amount, 2) WHERE id = v_acc.id;

  INSERT INTO public.transactions (
    user_id, family_id, account_id, card_invoice_id, description, amount, type, category, date, is_corporate, idempotency_key
  ) VALUES (
    v_user_id, v_family_id, v_acc.id, v_invoice.id,
    'Pagamento Fatura ' || v_card.name || ' (' || p_reference_month || ')',
    v_amount, 'expense', 'Cartão de Crédito', v_pay_date, coalesce(v_acc.is_corporate, false), p_idempotency_key
  ) RETURNING * INTO v_tx;

  UPDATE public.credit_card_invoices
  SET paid_amount = round(paid_amount + v_amount, 2),
      status = CASE WHEN paid_amount + v_amount >= total_amount THEN 'paid' ELSE 'partial' END,
      paid_at = now(),
      payment_account_id = v_acc.id,
      payment_transaction_id = v_tx.id,
      updated_at = now()
  WHERE id = v_invoice.id
  RETURNING * INTO v_invoice;

  UPDATE public.credit_cards
  SET used_amount = GREATEST(0, round(coalesce(used_amount, 0) - v_amount, 2))
  WHERE id = v_card.id;

  INSERT INTO public.transaction_audit_logs (family_id, transaction_id, actor_user_id, action, after_data)
  VALUES (v_family_id, v_tx.id, v_user_id, 'pay_card_invoice', to_jsonb(v_invoice));

  RETURN jsonb_build_object('idempotent_replay', false, 'invoice', to_jsonb(v_invoice), 'transaction', to_jsonb(v_tx));
END;
$$;

-- Permissões explícitas nas RPCs
REVOKE ALL ON FUNCTION public.rpc_create_account(text, text, numeric, text, text, boolean, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_create_account(text, text, numeric, text, text, boolean, text) TO authenticated;

REVOKE ALL ON FUNCTION public.rpc_create_transaction(uuid, text, numeric, text, text, date, boolean, uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_create_transaction(uuid, text, numeric, text, text, date, boolean, uuid, text) TO authenticated;

REVOKE ALL ON FUNCTION public.rpc_update_transaction(uuid, text, text, date, numeric, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_update_transaction(uuid, text, text, date, numeric, boolean) TO authenticated;

REVOKE ALL ON FUNCTION public.rpc_reverse_transaction(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_reverse_transaction(uuid, text, text) TO authenticated;

REVOKE ALL ON FUNCTION public.rpc_pay_bill(uuid, uuid, date, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_pay_bill(uuid, uuid, date, text) TO authenticated;

REVOKE ALL ON FUNCTION public.rpc_settle_corporate_item(text, uuid, uuid, date, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_settle_corporate_item(text, uuid, uuid, date, text) TO authenticated;

REVOKE ALL ON FUNCTION public.rpc_pay_credit_card_invoice(uuid, text, uuid, numeric, date, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rpc_pay_credit_card_invoice(uuid, text, uuid, numeric, date, text) TO authenticated;

COMMIT;
