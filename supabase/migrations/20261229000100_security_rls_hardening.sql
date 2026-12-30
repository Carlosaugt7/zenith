-- Migration 001: Security & RLS Hardening (Zenith P0)
-- Baseado no diagnóstico real do catálogo em 29/12/2026.
-- Executar em homologação após backup testado.

BEGIN;

-- 1. Funções auxiliares seguras (sem recursão de RLS, search_path fixo)
CREATE OR REPLACE FUNCTION public.get_auth_user_family_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT p.family_id
  FROM public.profiles p
  WHERE p.id = auth.uid()
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.role = 'admin'
  );
$$;

-- Fixar search_path nas funções SECURITY DEFINER existentes
ALTER FUNCTION public.handle_new_user() SET search_path = public, pg_temp;
ALTER FUNCTION public.recalculate_card_usage() SET search_path = public, pg_temp;
ALTER FUNCTION public.update_overdue_status() SET search_path = public, pg_temp;
ALTER FUNCTION public.update_product_stock() SET search_path = public, pg_temp;

-- Revogar acesso anônimo/público às funções privilegiadas
REVOKE ALL ON FUNCTION public.get_auth_user_family_id() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_auth_user_family_id() TO authenticated;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.recalculate_card_usage() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.update_overdue_status() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.update_product_stock() FROM PUBLIC, anon, authenticated;

-- 2. Proteger colunas sensíveis de profiles contra auto-promoção
CREATE OR REPLACE FUNCTION public.protect_profile_sensitive_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  -- Permitir alterações internas de serviço/postgres (auth.uid() IS NULL) ou admin autenticado
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    IF NEW.role IS DISTINCT FROM OLD.role THEN
      RAISE EXCEPTION 'Alteração de role não autorizada';
    END IF;
    IF NEW.plan IS DISTINCT FROM OLD.plan THEN
      RAISE EXCEPTION 'Alteração de plano não autorizada';
    END IF;
    IF NEW.status IS DISTINCT FROM OLD.status THEN
      RAISE EXCEPTION 'Alteração de status não autorizada';
    END IF;
    IF NEW.family_id IS DISTINCT FROM OLD.family_id AND OLD.family_id IS NOT NULL THEN
      RAISE EXCEPTION 'Alteração direta de family_id não autorizada';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.protect_profile_sensitive_columns() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_protect_profile_sensitive_columns ON public.profiles;
CREATE TRIGGER trg_protect_profile_sensitive_columns
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.protect_profile_sensitive_columns();

-- 3. Remover política pública insegura em profiles e substituir políticas recursivas
DROP POLICY IF EXISTS "Perfis públicos são visíveis por todos" ON public.profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins can update all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins can delete profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can view profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Usuários podem editar seu próprio perfil" ON public.profiles;

CREATE POLICY "profiles_select_isolated"
ON public.profiles FOR SELECT TO authenticated
USING (
  auth.uid() = id
  OR (family_id IS NOT NULL AND family_id = public.get_auth_user_family_id())
  OR public.is_admin()
);

CREATE POLICY "profiles_update_isolated"
ON public.profiles FOR UPDATE TO authenticated
USING (auth.uid() = id OR public.is_admin())
WITH CHECK (auth.uid() = id OR public.is_admin());

CREATE POLICY "profiles_delete_admin"
ON public.profiles FOR DELETE TO authenticated
USING (public.is_admin() AND auth.uid() <> id);

-- 4. Garantir políticas com TO authenticated e sem subconsulta recursiva nas tabelas principais
DROP POLICY IF EXISTS "Família pode ver contas" ON public.accounts;
DROP POLICY IF EXISTS "Família pode criar contas" ON public.accounts;
DROP POLICY IF EXISTS "Família pode atualizar contas" ON public.accounts;
DROP POLICY IF EXISTS "Família pode deletar contas" ON public.accounts;

CREATE POLICY "accounts_select_family"
ON public.accounts FOR SELECT TO authenticated
USING (family_id = public.get_auth_user_family_id());

CREATE POLICY "accounts_insert_family"
ON public.accounts FOR INSERT TO authenticated
WITH CHECK (family_id = public.get_auth_user_family_id());

CREATE POLICY "accounts_update_family"
ON public.accounts FOR UPDATE TO authenticated
USING (family_id = public.get_auth_user_family_id())
WITH CHECK (family_id = public.get_auth_user_family_id());

CREATE POLICY "accounts_delete_family"
ON public.accounts FOR DELETE TO authenticated
USING (family_id = public.get_auth_user_family_id());

DROP POLICY IF EXISTS "Família pode ver transações" ON public.transactions;
DROP POLICY IF EXISTS "Família pode criar transações" ON public.transactions;
DROP POLICY IF EXISTS "Família pode atualizar transações" ON public.transactions;
DROP POLICY IF EXISTS "Família pode deletar transações" ON public.transactions;

CREATE POLICY "transactions_select_family"
ON public.transactions FOR SELECT TO authenticated
USING (family_id = public.get_auth_user_family_id());

CREATE POLICY "transactions_insert_family"
ON public.transactions FOR INSERT TO authenticated
WITH CHECK (family_id = public.get_auth_user_family_id());

CREATE POLICY "transactions_update_family"
ON public.transactions FOR UPDATE TO authenticated
USING (family_id = public.get_auth_user_family_id())
WITH CHECK (family_id = public.get_auth_user_family_id());

CREATE POLICY "transactions_delete_family"
ON public.transactions FOR DELETE TO authenticated
USING (family_id = public.get_auth_user_family_id());

DROP POLICY IF EXISTS "Família pode ver cartões" ON public.credit_cards;
DROP POLICY IF EXISTS "Família pode criar cartões" ON public.credit_cards;
DROP POLICY IF EXISTS "Família pode atualizar cartões" ON public.credit_cards;
DROP POLICY IF EXISTS "Família pode deletar cartões" ON public.credit_cards;

CREATE POLICY "credit_cards_select_family"
ON public.credit_cards FOR SELECT TO authenticated
USING (family_id = public.get_auth_user_family_id());

CREATE POLICY "credit_cards_insert_family"
ON public.credit_cards FOR INSERT TO authenticated
WITH CHECK (family_id = public.get_auth_user_family_id());

CREATE POLICY "credit_cards_update_family"
ON public.credit_cards FOR UPDATE TO authenticated
USING (family_id = public.get_auth_user_family_id())
WITH CHECK (family_id = public.get_auth_user_family_id());

CREATE POLICY "credit_cards_delete_family"
ON public.credit_cards FOR DELETE TO authenticated
USING (family_id = public.get_auth_user_family_id());

DROP POLICY IF EXISTS "Ver própria família" ON public.families;
DROP POLICY IF EXISTS "Criar família" ON public.families;
DROP POLICY IF EXISTS "Atualizar própria família" ON public.families;

CREATE POLICY "families_select_member"
ON public.families FOR SELECT TO authenticated
USING (id = public.get_auth_user_family_id() OR owner_id = auth.uid());

CREATE POLICY "families_insert_owner"
ON public.families FOR INSERT TO authenticated
WITH CHECK (owner_id = auth.uid());

CREATE POLICY "families_update_owner"
ON public.families FOR UPDATE TO authenticated
USING (owner_id = auth.uid())
WITH CHECK (owner_id = auth.uid());

-- 5. Habilitar RLS em TODAS as tabelas do schema public (crítico: 5 estavam desligadas)
ALTER TABLE public.accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.card_expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.families ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.family_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fixed_expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.investments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.receivables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

COMMIT;
