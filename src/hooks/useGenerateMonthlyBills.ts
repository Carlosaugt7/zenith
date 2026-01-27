import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { startOfMonth, endOfMonth, setDate, min } from "date-fns";

export function useGenerateMonthlyBills() {
  return useQuery({
    queryKey: ['generate-monthly-bills'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;

      // 1. Buscar despesas fixas ativas
      const { data: fixedExpenses, error: fixedError } = await supabase
        .from('fixed_expenses')
        .select('*')
        .eq('user_id', user.id)
        .eq('active', true);

      if (fixedError) throw fixedError;
      if (!fixedExpenses || fixedExpenses.length === 0) return null;

      // 2. Buscar bills já geradas neste mês para despesas fixas
      const today = new Date();
      const firstDay = startOfMonth(today);
      const lastDay = endOfMonth(today);

      const { data: existingBills, error: billsError } = await supabase
        .from('bills')
        .select('fixed_expense_id')
        .eq('user_id', user.id)
        .gte('due_date', firstDay.toISOString())
        .lte('due_date', lastDay.toISOString())
        .not('fixed_expense_id', 'is', null);

      if (billsError) throw billsError;

      const generatedIds = new Set(existingBills?.map(b => b.fixed_expense_id));
      const billsToCreate = [];

      // 3. Identificar quais precisam ser geradas
      for (const expense of fixedExpenses) {
        if (!generatedIds.has(expense.id)) {
          // Calcular data de vencimento (ajustando para dias inválidos ex: 31 fev)
          let dueDate = setDate(today, expense.due_day);
          
          // Se o dia setado mudou o mês (ex: 31 Fev vira Março), ajusta para último dia do mês correto
          if (dueDate.getMonth() !== today.getMonth()) {
             dueDate = lastDay;
          }

          billsToCreate.push({
            user_id: user.id,
            description: expense.title,
            amount: expense.amount,
            category: expense.category,
            due_date: dueDate.toISOString(),
            status: 'pending',
            type: 'expense',
            fixed_expense_id: expense.id
          });
        }
      }

      // 4. Criar bills faltantes
      if (billsToCreate.length > 0) {
        const { error: insertError } = await supabase
          .from('bills')
          .insert(billsToCreate);
        
        if (insertError) {
          console.error("Erro ao gerar contas fixas:", insertError);
          throw insertError;
        }
        
        return { generated: billsToCreate.length };
      }

      return { generated: 0 };
    },
    // Executar apenas uma vez por mount/sessão ou com intervalo longo
    staleTime: 1000 * 60 * 60, // 1 hora
  });
}
