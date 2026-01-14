-- =====================================================
-- ZENITH - Módulo Empresarial
-- Tabelas para Contas a Pagar, Contas a Receber e Estoque
-- Execute este script no SQL Editor do Supabase
-- =====================================================

-- 1. Tabela de Contas a Pagar
CREATE TABLE IF NOT EXISTS payables (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  family_id uuid REFERENCES families(id) ON DELETE CASCADE,
  description text NOT NULL,
  amount numeric NOT NULL,
  due_date date NOT NULL,
  paid_date date,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'overdue', 'cancelled')),
  category text,
  supplier text,
  notes text,
  recurrent boolean DEFAULT false,
  recurrence_type text CHECK (recurrence_type IN ('monthly', 'weekly', 'yearly', NULL))
);

-- 2. Tabela de Contas a Receber
CREATE TABLE IF NOT EXISTS receivables (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  family_id uuid REFERENCES families(id) ON DELETE CASCADE,
  description text NOT NULL,
  amount numeric NOT NULL,
  due_date date NOT NULL,
  received_date date,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'received', 'overdue', 'cancelled')),
  category text,
  customer text,
  notes text,
  recurrent boolean DEFAULT false,
  recurrence_type text CHECK (recurrence_type IN ('monthly', 'weekly', 'yearly', NULL))
);

-- 3. Tabela de Produtos (Estoque)
CREATE TABLE IF NOT EXISTS products (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  family_id uuid REFERENCES families(id) ON DELETE CASCADE,
  name text NOT NULL,
  sku text,
  description text,
  category text,
  unit text DEFAULT 'un',
  quantity numeric DEFAULT 0,
  min_quantity numeric DEFAULT 0,
  cost_price numeric DEFAULT 0,
  sale_price numeric DEFAULT 0,
  supplier text,
  active boolean DEFAULT true
);

-- 4. Tabela de Movimentações de Estoque
CREATE TABLE IF NOT EXISTS stock_movements (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  product_id uuid REFERENCES products(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('in', 'out', 'adjustment')),
  quantity numeric NOT NULL,
  unit_price numeric,
  notes text
);

-- 5. Tabela de Notas Fiscais (simplificada para controle interno)
CREATE TABLE IF NOT EXISTS invoices (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  family_id uuid REFERENCES families(id) ON DELETE CASCADE,
  number text,
  type text NOT NULL CHECK (type IN ('incoming', 'outgoing')),
  customer_supplier text,
  total_amount numeric NOT NULL,
  issue_date date NOT NULL,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'issued', 'cancelled')),
  notes text
);

-- =====================================================
-- RLS (Row Level Security) Policies
-- =====================================================

ALTER TABLE payables ENABLE ROW LEVEL SECURITY;
ALTER TABLE receivables ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;

-- Políticas para Contas a Pagar
CREATE POLICY "Usuários podem ver contas a pagar da família" ON payables
  FOR SELECT USING (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );

CREATE POLICY "Usuários podem inserir contas a pagar" ON payables
  FOR INSERT WITH CHECK (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );

CREATE POLICY "Usuários podem atualizar contas a pagar da família" ON payables
  FOR UPDATE USING (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );

CREATE POLICY "Usuários podem deletar contas a pagar da família" ON payables
  FOR DELETE USING (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );

-- Políticas para Contas a Receber
CREATE POLICY "Usuários podem ver contas a receber da família" ON receivables
  FOR SELECT USING (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );

CREATE POLICY "Usuários podem inserir contas a receber" ON receivables
  FOR INSERT WITH CHECK (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );

CREATE POLICY "Usuários podem atualizar contas a receber da família" ON receivables
  FOR UPDATE USING (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );

CREATE POLICY "Usuários podem deletar contas a receber da família" ON receivables
  FOR DELETE USING (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );

-- Políticas para Produtos
CREATE POLICY "Usuários podem ver produtos da família" ON products
  FOR SELECT USING (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );

CREATE POLICY "Usuários podem inserir produtos" ON products
  FOR INSERT WITH CHECK (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );

CREATE POLICY "Usuários podem atualizar produtos da família" ON products
  FOR UPDATE USING (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );

CREATE POLICY "Usuários podem deletar produtos da família" ON products
  FOR DELETE USING (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );

-- Políticas para Movimentações de Estoque
CREATE POLICY "Usuários podem ver movimentações de estoque" ON stock_movements
  FOR SELECT USING (
    product_id IN (
      SELECT id FROM products WHERE family_id IN (
        SELECT family_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Usuários podem inserir movimentações de estoque" ON stock_movements
  FOR INSERT WITH CHECK (
    product_id IN (
      SELECT id FROM products WHERE family_id IN (
        SELECT family_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

-- Políticas para Notas Fiscais
CREATE POLICY "Usuários podem ver notas fiscais da família" ON invoices
  FOR SELECT USING (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );

CREATE POLICY "Usuários podem inserir notas fiscais" ON invoices
  FOR INSERT WITH CHECK (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );

CREATE POLICY "Usuários podem atualizar notas fiscais da família" ON invoices
  FOR UPDATE USING (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );

CREATE POLICY "Usuários podem deletar notas fiscais da família" ON invoices
  FOR DELETE USING (
    family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid())
  );

-- =====================================================
-- Função para atualizar estoque automaticamente
-- =====================================================
CREATE OR REPLACE FUNCTION update_product_stock()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.type = 'in' THEN
    UPDATE products SET quantity = quantity + NEW.quantity WHERE id = NEW.product_id;
  ELSIF NEW.type = 'out' THEN
    UPDATE products SET quantity = quantity - NEW.quantity WHERE id = NEW.product_id;
  ELSIF NEW.type = 'adjustment' THEN
    UPDATE products SET quantity = NEW.quantity WHERE id = NEW.product_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_stock_movement
  AFTER INSERT ON stock_movements
  FOR EACH ROW EXECUTE FUNCTION update_product_stock();

-- =====================================================
-- Função para atualizar status de vencidos automaticamente
-- =====================================================
CREATE OR REPLACE FUNCTION update_overdue_status()
RETURNS void AS $$
BEGIN
  -- Atualizar contas a pagar vencidas
  UPDATE payables 
  SET status = 'overdue' 
  WHERE status = 'pending' AND due_date < CURRENT_DATE;
  
  -- Atualizar contas a receber vencidas
  UPDATE receivables 
  SET status = 'overdue' 
  WHERE status = 'pending' AND due_date < CURRENT_DATE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
