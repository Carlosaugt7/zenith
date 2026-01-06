import { motion } from "framer-motion";
import { Wallet, TrendingUp, TrendingDown, PiggyBank, ArrowUpRight, ArrowDownRight } from "lucide-react";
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
      // Fetch accounts for Total Balance and Investments
      const { data: accounts } = await supabase.from('accounts').select('*');

      // Fetch transactions for Income/Expenses of current month
      const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString();
      const { data: transactions } = await supabase
        .from('transactions')
        .select('*')
        .gte('date', startOfMonth);

      const totalBalance = accounts?.reduce((acc, curr) => acc + Number(curr.balance), 0) || 0;
      const investments = accounts?.filter(a => a.type === 'Investimentos' || a.type === 'Investment')
        .reduce((acc, curr) => acc + Number(curr.balance), 0) || 0;

      const monthlyIncome = transactions?.filter(t => t.type === 'income')
        .reduce((acc, curr) => acc + Number(curr.amount), 0) || 0;

      const monthlyExpenses = transactions?.filter(t => t.type === 'expense')
        .reduce((acc, curr) => acc + Number(curr.amount), 0) || 0;

      return {
        totalBalance,
        monthlyIncome,
        monthlyExpenses,
        investments
      };
    }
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
      value: (dashboardData?.monthlyExpenses || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }),
      change: "0%",
      trend: "down",
      icon: TrendingDown,
      gradient: "bg-destructive",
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
