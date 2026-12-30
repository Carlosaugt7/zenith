import { supabase } from '@/integrations/supabase/client';
import type { DateRange, FinanceScope, FinanceTransaction } from './financial-period';

// A segurança depende das políticas RLS; este filtro é apenas o recorte funcional.
// Fase inicial: paginação ordenada. Substituir por agregação SQL/RPC após auditar o banco.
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
    rows.push(...(data || []));
    if (!data || data.length < pageSize) return rows;
  }
}
