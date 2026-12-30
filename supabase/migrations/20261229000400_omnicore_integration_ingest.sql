-- Migration 004: Ingestão Idempotente OmniCore2 -> Zenith (Fase D)
-- Executa somente na visão empresarial (is_corporate = true), com controle de versão monotônica.

BEGIN;

CREATE TABLE IF NOT EXISTS public.integration_sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES public.families(id) ON DELETE CASCADE,
  source_system text NOT NULL DEFAULT 'omnicore2',
  connection_id uuid NOT NULL,
  target_account_id uuid NOT NULL REFERENCES public.accounts(id),
  default_category text NOT NULL DEFAULT 'OmniCore2',
  api_base_url text NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'disabled')),
  last_sync_at timestamptz,
  last_sync_status text,
  last_error text,
  processed_count bigint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_integration_source_conn UNIQUE (source_system, connection_id)
);

CREATE TABLE IF NOT EXISTS public.integration_inbox (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_system text NOT NULL DEFAULT 'omnicore2',
  connection_id uuid NOT NULL,
  external_id uuid NOT NULL,
  last_event_id uuid NOT NULL,
  last_version bigint NOT NULL,
  transaction_id uuid REFERENCES public.transactions(id),
  status text NOT NULL DEFAULT 'applied' CHECK (status IN ('applied', 'tombstoned', 'error')),
  error_message text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_inbox_source_conn_ext UNIQUE (source_system, connection_id, external_id)
);

CREATE TABLE IF NOT EXISTS public.integration_processed_events (
  source_system text NOT NULL,
  connection_id uuid NOT NULL,
  event_id uuid NOT NULL,
  processed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (source_system, event_id, connection_id)
);

ALTER TABLE public.integration_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.integration_inbox ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.integration_processed_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "integration_sources_family_select" ON public.integration_sources;
CREATE POLICY "integration_sources_family_select"
  ON public.integration_sources FOR SELECT TO authenticated
  USING (family_id = public.get_auth_user_family_id());

DROP POLICY IF EXISTS "integration_sources_family_manage" ON public.integration_sources;
CREATE POLICY "integration_sources_family_manage"
  ON public.integration_sources FOR ALL TO authenticated
  USING (family_id = public.get_auth_user_family_id())
  WITH CHECK (family_id = public.get_auth_user_family_id());

DROP POLICY IF EXISTS "integration_inbox_family_select" ON public.integration_inbox;
CREATE POLICY "integration_inbox_family_select"
  ON public.integration_inbox FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.integration_sources s
      WHERE s.source_system = integration_inbox.source_system
        AND s.connection_id = integration_inbox.connection_id
        AND s.family_id = public.get_auth_user_family_id()
    )
  );

-- RPC protegida para o worker/Edge Function (service_role)
CREATE OR REPLACE FUNCTION public.rpc_ingest_omnicore_event(
  p_source_system text,
  p_connection_id uuid,
  p_event_id uuid,
  p_external_id uuid,
  p_version bigint,
  p_operation text,
  p_tx_type text,
  p_amount_cents bigint,
  p_effective_date date,
  p_description text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_src public.integration_sources;
  v_inbox public.integration_inbox;
  v_tx public.transactions;
  v_new_amount numeric(14,2);
  v_old_signed numeric(14,2);
  v_new_signed numeric(14,2);
  v_delta numeric(14,2);
BEGIN
  IF current_setting('role', true) <> 'service_role' THEN
    RAISE EXCEPTION 'Somente service_role pode ingerir eventos de integração';
  END IF;

  -- 1. Idempotência por event_id
  IF EXISTS (
    SELECT 1 FROM public.integration_processed_events
    WHERE source_system = p_source_system AND event_id = p_event_id AND connection_id = p_connection_id
  ) THEN
    RETURN jsonb_build_object('status', 'already_processed');
  END IF;

  SELECT * INTO v_src
  FROM public.integration_sources
  WHERE source_system = p_source_system AND connection_id = p_connection_id AND status = 'active'
  FOR UPDATE;

  IF v_src.id IS NULL THEN
    RAISE EXCEPTION 'Conexão de integração não encontrada ou inativa';
  END IF;

  SELECT * INTO v_inbox
  FROM public.integration_inbox
  WHERE source_system = p_source_system AND connection_id = p_connection_id AND external_id = p_external_id
  FOR UPDATE;

  -- 2. Recusar versões antigas ou fora de ordem
  IF v_inbox.id IS NOT NULL AND p_version <= v_inbox.last_version THEN
    INSERT INTO public.integration_processed_events (source_system, connection_id, event_id)
    VALUES (p_source_system, p_connection_id, p_event_id);
    RETURN jsonb_build_object('status', 'ignored_stale_version', 'last_version', v_inbox.last_version);
  END IF;

  PERFORM 1 FROM public.accounts WHERE id = v_src.target_account_id FOR UPDATE;

  IF p_operation = 'TOMBSTONE' THEN
    IF v_inbox.id IS NOT NULL AND v_inbox.transaction_id IS NOT NULL THEN
      SELECT * INTO v_tx FROM public.transactions WHERE id = v_inbox.transaction_id FOR UPDATE;
      IF v_tx.id IS NOT NULL AND NOT v_tx.is_reversed THEN
        UPDATE public.accounts
        SET balance = round(coalesce(balance, 0) + CASE WHEN v_tx.type = 'income' THEN -v_tx.amount ELSE v_tx.amount END, 2)
        WHERE id = v_tx.account_id;

        UPDATE public.transactions
        SET is_reversed = true, reversed_at = now(), updated_at = now()
        WHERE id = v_tx.id;

        INSERT INTO public.transactions (
          family_id, account_id, description, amount, type, category, date, is_corporate, reversal_of_id
        ) VALUES (
          v_src.family_id, v_tx.account_id, 'Estorno OmniCore2: ' || v_tx.description,
          v_tx.amount, CASE WHEN v_tx.type = 'income' THEN 'expense' ELSE 'income' END,
          v_tx.category, (now() AT TIME ZONE 'America/Manaus')::date, true, v_tx.id
        );
      END IF;
    END IF;

    INSERT INTO public.integration_inbox (source_system, connection_id, external_id, last_event_id, last_version, transaction_id, status)
    VALUES (p_source_system, p_connection_id, p_external_id, p_event_id, p_version, v_inbox.transaction_id, 'tombstoned')
    ON CONFLICT (source_system, connection_id, external_id) DO UPDATE
    SET last_event_id = EXCLUDED.last_event_id, last_version = EXCLUDED.last_version, status = 'tombstoned', updated_at = now();

  ELSIF p_operation = 'UPSERT' THEN
    IF p_amount_cents IS NULL OR p_amount_cents <= 0 OR p_tx_type NOT IN ('income', 'expense') OR p_effective_date IS NULL THEN
      RAISE EXCEPTION 'Payload UPSERT inválido para evento %', p_event_id;
    END IF;

    v_new_amount := round((p_amount_cents::numeric / 100.0), 2);
    v_new_signed := CASE WHEN p_tx_type = 'income' THEN v_new_amount ELSE -v_new_amount END;

    IF v_inbox.id IS NULL OR v_inbox.transaction_id IS NULL THEN
      UPDATE public.accounts SET balance = round(coalesce(balance, 0) + v_new_signed, 2) WHERE id = v_src.target_account_id;

      INSERT INTO public.transactions (
        family_id, account_id, description, amount, type, category, date, is_corporate, idempotency_key
      ) VALUES (
        v_src.family_id, v_src.target_account_id, coalesce(nullif(trim(p_description), ''), 'OmniCore2'),
        v_new_amount, p_tx_type, v_src.default_category, p_effective_date, true,
        'omnicore2:' || p_connection_id::text || ':' || p_external_id::text
      ) RETURNING * INTO v_tx;
    ELSE
      SELECT * INTO v_tx FROM public.transactions WHERE id = v_inbox.transaction_id FOR UPDATE;
      IF v_tx.is_reversed THEN
        -- Reabertura após tombstone: cria novo movimento efetivado
        UPDATE public.accounts SET balance = round(coalesce(balance, 0) + v_new_signed, 2) WHERE id = v_src.target_account_id;
        INSERT INTO public.transactions (
          family_id, account_id, description, amount, type, category, date, is_corporate
        ) VALUES (
          v_src.family_id, v_src.target_account_id, coalesce(nullif(trim(p_description), ''), 'OmniCore2'),
          v_new_amount, p_tx_type, v_src.default_category, p_effective_date, true
        ) RETURNING * INTO v_tx;
      ELSE
        v_old_signed := CASE WHEN v_tx.type = 'income' THEN v_tx.amount ELSE -v_tx.amount END;
        v_delta := v_new_signed - v_old_signed;
        IF v_delta <> 0 THEN
          UPDATE public.accounts SET balance = round(coalesce(balance, 0) + v_delta, 2) WHERE id = v_tx.account_id;
        END IF;

        UPDATE public.transactions
        SET description = coalesce(nullif(trim(p_description), ''), v_tx.description),
            amount = v_new_amount,
            type = p_tx_type,
            date = p_effective_date,
            updated_at = now()
        WHERE id = v_tx.id
        RETURNING * INTO v_tx;
      END IF;
    END IF;

    INSERT INTO public.integration_inbox (source_system, connection_id, external_id, last_event_id, last_version, transaction_id, status)
    VALUES (p_source_system, p_connection_id, p_external_id, p_event_id, p_version, v_tx.id, 'applied')
    ON CONFLICT (source_system, connection_id, external_id) DO UPDATE
    SET last_event_id = EXCLUDED.last_event_id, last_version = EXCLUDED.last_version,
        transaction_id = EXCLUDED.transaction_id, status = 'applied', updated_at = now();
  ELSE
    RAISE EXCEPTION 'Operação desconhecida: %', p_operation;
  END IF;

  INSERT INTO public.integration_processed_events (source_system, connection_id, event_id)
  VALUES (p_source_system, p_connection_id, p_event_id);

  UPDATE public.integration_sources
  SET processed_count = processed_count + 1, last_sync_at = now(), last_sync_status = 'ok', last_error = null
  WHERE id = v_src.id;

  RETURN jsonb_build_object('status', 'applied', 'transaction_id', v_tx.id);
END;
$$;

REVOKE ALL ON FUNCTION public.rpc_ingest_omnicore_event(text, uuid, uuid, uuid, bigint, text, text, bigint, date, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_ingest_omnicore_event(text, uuid, uuid, uuid, bigint, text, text, bigint, date, text) TO service_role;

COMMIT;
