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
      const { data: accounts } = await supabase.from('accounts').select('*');

      // 2. Dates for filtering
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
      const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString();

      // 3. Fetch transactions for Income/Expenses of current month
      const { data: transactions } = await supabase
        .from('transactions')
        .select('*')
        .gte('date', startOfMonth)
        .lte('date', endOfMonth);

      // 4. Fetch card expenses for current month
      // Note: We need to handle the potential case where card_expenses table doesn't exist yet gracefully if possible, 
      // but since we created it in a previous step, we'll assume it exists.
      let cardExpensesSum = 0;
      try {
        const { data: cardExpenses } = await supabase
          .from('card_expenses')
          .select('amount')
          .gte('date', startOfMonth)
          .lte('date', endOfMonth);

        if (cardExpenses) {
          cardExpensesSum = cardExpenses.reduce((acc, curr) => acc + Number(curr.amount), 0);
        }
      } catch (error) {
        console.log("Card expenses table or data unavailable");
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
      title: "Despesas de Cartão",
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
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
    >
      {balanceData.map((item, index) => (
        <motion.div key={item.title} variants={itemVariants}>
          <Card className={`overflow-hidden transition-all duration-300 hover:-translate-y-1 ${item.shadowClass}`}>
            <CardContent className="p-5">
              <div className="flex items-start justify-between mb-4">
                <div className={`p-3 rounded-xl ${item.gradient}`}>
                  <item.icon className="h-5 w-5 text-primary-foreground" />
                </div>
                <div
                  className={`flex items-center gap-1 text-sm font-medium ${item.trend === "up" ? "text-success" : "text-destructive"
                    }`}
                >
                  {item.trend === "up" ? (
                    <ArrowUpRight className="h-4 w-4" />
                  ) : (
                    <ArrowDownRight className="h-4 w-4" />
                  )}
                  <span>{item.change}</span>
                </div>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">{item.title}</p>
                <p className="text-2xl font-display font-bold text-foreground">{item.value}</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </motion.div>
  );
}
