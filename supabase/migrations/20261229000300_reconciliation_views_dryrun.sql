-- Migration 003: Reconciliação Histórica Read-Only (Dry-Run por Conta)
-- Não altera nenhum saldo; apenas expõe relatório antes/depois para auditoria humana.

BEGIN;

CREATE OR REPLACE FUNCTION public.fn_account_reconciliation_report()
RETURNS TABLE (
  account_id uuid,
  account_name text,
  is_corporate boolean,
  stored_balance numeric(14,2),
  opening_movements numeric(14,2),
  external_incomes numeric(14,2),
  external_expenses numeric(14,2),
  transfers_in numeric(14,2),
  transfers_out numeric(14,2),
  ledger_balance numeric(14,2),
  discrepancy numeric(14,2),
  status text
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
  WITH agg AS (
    SELECT
      t.account_id,
      coalesce(sum(CASE WHEN (t.is_opening_balance OR lower(coalesce(t.category, '')) = 'saldo inicial')
        THEN CASE WHEN t.type = 'income' THEN t.amount ELSE -t.amount END ELSE 0 END), 0)::numeric(14,2) AS opening_movements,
      coalesce(sum(CASE WHEN NOT t.is_opening_balance AND lower(coalesce(t.category, '')) NOT IN ('saldo inicial', 'transferência', 'transferencia')
        AND t.type = 'income' THEN t.amount ELSE 0 END), 0)::numeric(14,2) AS external_incomes,
      coalesce(sum(CASE WHEN NOT t.is_opening_balance AND lower(coalesce(t.category, '')) NOT IN ('saldo inicial', 'transferência', 'transferencia')
        AND t.type = 'expense' THEN t.amount ELSE 0 END), 0)::numeric(14,2) AS external_expenses,
      coalesce(sum(CASE WHEN (t.transfer_group_id IS NOT NULL OR lower(coalesce(t.category, '')) IN ('transferência', 'transferencia') OR t.type = 'transfer')
        AND t.type = 'income' THEN t.amount ELSE 0 END), 0)::numeric(14,2) AS transfers_in,
      coalesce(sum(CASE WHEN (t.transfer_group_id IS NOT NULL OR lower(coalesce(t.category, '')) IN ('transferência', 'transferencia') OR t.type = 'transfer')
        AND t.type = 'expense' THEN t.amount ELSE 0 END), 0)::numeric(14,2) AS transfers_out
    FROM public.transactions t
    GROUP BY t.account_id
  )
  SELECT
    a.id AS account_id,
    a.name AS account_name,
    coalesce(a.is_corporate, false) AS is_corporate,
    round(coalesce(a.balance, 0), 2) AS stored_balance,
    coalesce(agg.opening_movements, 0) AS opening_movements,
    coalesce(agg.external_incomes, 0) AS external_incomes,
    coalesce(agg.external_expenses, 0) AS external_expenses,
    coalesce(agg.transfers_in, 0) AS transfers_in,
    coalesce(agg.transfers_out, 0) AS transfers_out,
    round(
      coalesce(agg.opening_movements, 0)
      + coalesce(agg.external_incomes, 0)
      - coalesce(agg.external_expenses, 0)
      + coalesce(agg.transfers_in, 0)
      - coalesce(agg.transfers_out, 0),
      2
    ) AS ledger_balance,
    round(
      coalesce(a.balance, 0) - (
        coalesce(agg.opening_movements, 0)
        + coalesce(agg.external_incomes, 0)
        - coalesce(agg.external_expenses, 0)
        + coalesce(agg.transfers_in, 0)
        - coalesce(agg.transfers_out, 0)
      ),
      2
    ) AS discrepancy,
    CASE
      WHEN round(coalesce(a.balance, 0) - (
        coalesce(agg.opening_movements, 0)
        + coalesce(agg.external_incomes, 0)
        - coalesce(agg.external_expenses, 0)
        + coalesce(agg.transfers_in, 0)
        - coalesce(agg.transfers_out, 0)
      ), 2) = 0 THEN 'conciliado'
      ELSE 'divergente_revisar'
    END AS status
  FROM public.accounts a
  LEFT JOIN agg ON agg.account_id = a.id
  ORDER BY a.name;
$$;

REVOKE ALL ON FUNCTION public.fn_account_reconciliation_report() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_account_reconciliation_report() TO authenticated;

COMMIT;
