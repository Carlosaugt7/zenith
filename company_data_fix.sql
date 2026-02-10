-- Adicionar coluna is_corporate para distinguir dados pessoais de empresariais
-- Padrão é FALSE (Pessoal) para manter compatibilidade
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS is_corporate BOOLEAN DEFAULT FALSE;
ALTER TABLE payables ADD COLUMN IF NOT EXISTS is_corporate BOOLEAN DEFAULT FALSE;
ALTER TABLE receivables ADD COLUMN IF NOT EXISTS is_corporate BOOLEAN DEFAULT FALSE;
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS is_corporate BOOLEAN DEFAULT FALSE;

-- Atualizar políticas RLS (se necessário) para permitir que usuários vejam ambos os tipos de dados
-- Assumindo que o RLS atual filtra apenas por user_id, o que já é suficiente.

-- Exemplo de como migrar transações existentes se necessário (Opcional, deixado comentado)
-- UPDATE transactions SET is_corporate = TRUE WHERE description ILIKE '%LTDA%';
