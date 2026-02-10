import { motion } from "framer-motion";
import { Wallet, TrendingUp, TrendingDown, PiggyBank, ArrowUpRight, ArrowDownRight, CreditCard } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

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

export function BalanceCards() {
  const { data: dashboardData } = useQuery({
    queryKey: ['dashboard-balances'],
    queryFn: async () => {
      // 1. Fetch accounts for Total Balance and Investments
      const { data: accounts } = await supabase.from('accounts').select('*').neq('is_corporate', true);

      // 2. Dates for filtering
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
      const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString();

      // 3. Fetch transactions for Income/Expenses of current month
      const { data: transactions } = await supabase
        .from('transactions')
        .select('*')
        .neq('is_corporate', true) // Exclude company transactions
        .gte('date', startOfMonth)
        .lte('date', endOfMonth);

      // 4. Fetch total credit card outstanding balance (used_amount)
      let cardExpensesSum = 0;
      try {
        const { data: creditCards } = await supabase
          .from('credit_cards')
          .select('used_amount');

        if (creditCards) {
          cardExpensesSum = creditCards.reduce((acc, curr) => acc + Number(curr.used_amount || 0), 0);
        }
      } catch (error) {
        console.log("Error fetching credit cards:", error);
      }

      // 5. Calculate Metrics
      const totalBalance = accounts?.reduce((acc, curr) => acc + Number(curr.balance), 0) || 0;

      const investments = accounts?.filter(a => a.type === 'Investimentos' || a.type === 'Investment')
        .reduce((acc, curr) => acc + Number(curr.balance), 0) || 0;

      const monthlyIncome = transactions?.filter(t => t.type === 'income')
        .reduce((acc, curr) => acc + Number(curr.amount), 0) || 0;

      // Monthly Expenses = Transactions (Expenses) + Credit Card Expenses
      const transactionExpenses = transactions?.filter(t => t.type === 'expense')
        .reduce((acc, curr) => acc + Number(curr.amount), 0) || 0;

      const monthlyExpenses = transactionExpenses + cardExpensesSum;

      return {
        totalBalance,
        monthlyIncome,
        monthlyExpenses,
        transactionExpenses,
        cardExpensesSum,
        investments
      };
    },
    staleTime: 0,
    refetchOnWindowFocus: true
  });

  const balanceData = [
    {
      title: "Saldo Total",
      value: (dashboardData?.totalBalance || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }),
      change: "+0%", // Calcular variação necessitaria de dados históricos
      trend: "up",
      icon: Wallet,
      gradient: "gradient-primary",
      shadowClass: "shadow-primary",
    },
    {
      title: "Receitas do Mês",
      value: (dashboardData?.monthlyIncome || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }),
      change: "+0%",
      trend: "up",
      icon: TrendingUp,
      gradient: "gradient-success",
      shadowClass: "hover:shadow-lg",
    },
    {
      title: "Despesas do Mês",
      value: (dashboardData?.transactionExpenses || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }),
      change: "Débito/Transf.",
      trend: "down",
      icon: TrendingDown,
      gradient: "bg-destructive",
      shadowClass: "hover:shadow-lg",
    },
    {
      title: "Faturas (Total)",
      value: (dashboardData?.cardExpensesSum || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }),
      change: "Crédito",
      trend: "down",
      icon: CreditCard,
      gradient: "bg-purple-500",
      shadowClass: "hover:shadow-lg",
    },
    {
      title: "Investimentos",
      value: (dashboardData?.investments || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }),
      change: "+0%",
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
                <p className="text-base md:text-2xl font-display font-bold text-foreground truncate">{item.value}</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </motion.div>
  );
}
