import { motion } from "framer-motion";
import { Wallet, TrendingUp, TrendingDown, PiggyBank, ArrowUpRight, ArrowDownRight, CreditCard } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { localToday, monthRange, summarize, cents, type FinanceScope } from "@/lib/financial-period";
import { fetchPeriodTransactions } from "@/lib/financial-query";

// Remover dados estáticos balanceData

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5 },
  },
};

export function BalanceCards({ month = localToday().slice(0, 7), scope = "all" }: { month?: string; scope?: FinanceScope }) {
  const { data: dashboardData, isPending, isError, error, refetch } = useQuery({
    queryKey: ['dashboard-balances', month, scope],
    queryFn: async () => {
      const range = monthRange(month);
      let accountsQuery = supabase.from('accounts').select('id,balance,type,is_corporate');
      if (scope === 'personal') accountsQuery = accountsQuery.or('is_corporate.eq.false,is_corporate.is.null');
      if (scope === 'business') accountsQuery = accountsQuery.eq('is_corporate', true);

      const [accountsResult, transactions, cardsResult] = await Promise.all([
        accountsQuery,
        fetchPeriodTransactions(range, scope),
        scope === 'business'
          ? Promise.resolve({ data: [] as Array<{ used_amount: number | null }>, error: null })
          : supabase.from('credit_cards').select('used_amount'),
      ]);
      if (accountsResult.error) throw accountsResult.error;
      if (cardsResult.error) throw cardsResult.error;
      const accounts = accountsResult.data || [];
      const accountTotal = (rows: typeof accounts) => rows.reduce((sum, a) => sum + Math.round(Number(a.balance || 0) * 100), 0) / 100;
      const totals = summarize(transactions, range);
      const cardCents = (cardsResult.data || []).reduce((sum, c) => {
        const val = Number(c.used_amount ?? 0);
        return sum + (Number.isFinite(val) && val > 0 ? Math.round(val * 100) : 0);
      }, 0);
      return {
        totalBalance: accountTotal(accounts),
        investments: accountTotal(accounts.filter(a => a.type === 'Investimentos' || a.type === 'Investment')),
        monthlyIncome: totals.income,
        transactionExpenses: totals.expense,
        cardExpensesSum: cardCents / 100,
      };
    },
    staleTime: 0,
    refetchOnWindowFocus: true
  });
  if (isError) {
    return (
      <Card className="p-4 flex flex-wrap items-center justify-between gap-3" role="alert">
        <span className="text-sm">
          Não foi possível carregar os saldos{error instanceof Error ? ` (${error.message})` : ""}.
        </span>
        <Button variant="outline" size="sm" onClick={() => refetch()}>
          Tentar novamente
        </Button>
      </Card>
    );
  }
  if (isPending) return <Card className="p-4" aria-busy="true">Carregando os saldos…</Card>;

  const balanceData = [
    {
      title: "Saldo atual",
      value: (dashboardData?.totalBalance || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }),
      change: "Atual",
      trend: "up",
      icon: Wallet,
      gradient: "gradient-primary",
      shadowClass: "shadow-primary",
    },
    {
      title: "Receitas do Mês",
      value: (dashboardData?.monthlyIncome || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }),
      change: "Período",
      trend: "up",
      icon: TrendingUp,
      gradient: "gradient-success",
      shadowClass: "hover:shadow-lg",
    },
    {
      title: "Despesas do Mês",
      value: (dashboardData?.transactionExpenses || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }),
      change: "Caixa",
      trend: "down",
      icon: TrendingDown,
      gradient: "bg-destructive",
      shadowClass: "hover:shadow-lg",
    },
    {
      title: "Faturas em aberto (atual)",
      value: (dashboardData?.cardExpensesSum || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }),
      change: "Crédito",
      trend: "down",
      icon: CreditCard,
      gradient: "bg-purple-500",
      shadowClass: "hover:shadow-lg",
    },
    {
      title: "Investimentos (atual)",
      value: (dashboardData?.investments || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }),
      change: "Período",
      trend: "up",
      icon: PiggyBank,
      gradient: "gradient-gold",
      shadowClass: "shadow-gold",
    },
  ];
  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-3 md:gap-4"
    >
      {balanceData.map((item, index) => (
        <motion.div key={item.title} variants={itemVariants} className={index === 0 ? 'col-span-2 sm:col-span-1' : ''}>
          <Card className={`overflow-hidden transition-all duration-300 hover:-translate-y-1 active:scale-[0.98] touch-manipulation ${item.shadowClass}`}>
            <CardContent className="p-3 md:p-5">
              <div className="flex items-start justify-between mb-2 md:mb-4">
                <div className={`p-2 md:p-3 rounded-lg md:rounded-xl ${item.gradient}`}>
                  <item.icon className="h-4 w-4 md:h-5 md:w-5 text-primary-foreground" />
                </div>
                <div
                  className={`flex items-center gap-0.5 md:gap-1 text-[10px] md:text-sm font-medium ${item.trend === "up" ? "text-success" : "text-destructive"
                    }`}
                >
                  {item.trend === "up" ? (
                    <ArrowUpRight className="h-3 w-3 md:h-4 md:w-4" />
                  ) : (
                    <ArrowDownRight className="h-3 w-3 md:h-4 md:w-4" />
                  )}
                  <span className="hidden sm:inline">{item.change}</span>
                </div>
              </div>
              <div>
                <p className="text-[10px] md:text-sm text-muted-foreground mb-0.5 md:mb-1 truncate">{item.title}</p>
                <p className="text-base md:text-2xl font-display font-bold text-foreground break-words tabular-nums">{item.value}</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </motion.div>
  );
}
