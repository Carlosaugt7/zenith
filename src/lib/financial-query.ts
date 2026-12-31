import { supabase } from '@/integrations/supabase/client';
import type { DateRange, FinanceScope, FinanceTransaction } from './financial-period';

function normalizeRow(raw: {
  id: string;
  date: string | null;
  type: string | null;
  amount: string | number | null;
  category?: string | null;
}): FinanceTransaction | null {
  if (!raw.date || !/^\d{4}-\d{2}-\d{2}/.test(String(raw.date))) return null;
  const cleanDate = String(raw.date).slice(0, 10);

  const num = Number(raw.amount);
  if (!Number.isFinite(num) || num === 0) return null;

  const rawType = (raw.type || '').trim().toLowerCase();
  let normalizedType: string;
  if (rawType === 'transfer' || rawType === 'transferencia' || rawType === 'transferência') {
    normalizedType = 'transfer';
  } else if (rawType === 'income' || rawType === 'receita' || rawType === 'entrada') {
    normalizedType = num < 0 ? 'expense' : 'income';
  } else if (rawType === 'expense' || rawType === 'despesa' || rawType === 'saida' || rawType === 'saída') {
    normalizedType = num < 0 ? 'income' : 'expense';
  } else {
    // Tipo legado desconhecido não deve derrubar o Dashboard inteiro
    return null;
  }

  const normalizedAmount = (Math.round(Math.abs(num) * 100) / 100).toFixed(2);

  return {
    id: raw.id,
    date: cleanDate,
    type: normalizedType,
    amount: normalizedAmount,
    category: raw.category ?? null,
  };
}

// A segurança depende das políticas RLS; este filtro é apenas o recorte funcional.
export async function fetchPeriodTransactions(range: DateRange, scope: FinanceScope): Promise<FinanceTransaction[]> {
  const rows: FinanceTransaction[] = [];
  const pageSize = 500;
  for (let offset = 0; ; offset += pageSize) {
    let q = supabase.from('transactions').select('id,date,type,amount,category')
      .gte('date', range.start).lt('date', range.end);
    if (scope === 'personal') q = q.or('is_corporate.eq.false,is_corporate.is.null');
    if (scope === 'business') q = q.eq('is_corporate', true);
    const { data, error } = await q.order('date').order('id').range(offset, offset + pageSize - 1);
    if (error) throw error;
    for (const item of data || []) {
      const norm = normalizeRow(item);
      if (norm) rows.push(norm);
    }
    if (!data || data.length < pageSize) return rows;
  }
}
