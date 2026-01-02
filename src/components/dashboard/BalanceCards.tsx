import { motion } from "framer-motion";
import { Wallet, TrendingUp, TrendingDown, PiggyBank, ArrowUpRight, ArrowDownRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

const balanceData = [
  {
    title: "Saldo Total",
    value: "R$ 45.680,00",
    change: "+12,5%",
    trend: "up",
    icon: Wallet,
    gradient: "gradient-primary",
    shadowClass: "shadow-primary",
  },
  {
    title: "Receitas do Mês",
    value: "R$ 12.450,00",
    change: "+8,2%",
    trend: "up",
    icon: TrendingUp,
    gradient: "gradient-success",
    shadowClass: "hover:shadow-lg",
  },
  {
    title: "Despesas do Mês",
    value: "R$ 7.890,00",
    change: "-3,4%",
    trend: "down",
    icon: TrendingDown,
    gradient: "bg-destructive",
    shadowClass: "hover:shadow-lg",
  },
  {
    title: "Investimentos",
    value: "R$ 28.340,00",
    change: "+5,7%",
    trend: "up",
    icon: PiggyBank,
    gradient: "gradient-gold",
    shadowClass: "shadow-gold",
  },
];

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
                  className={`flex items-center gap-1 text-sm font-medium ${
                    item.trend === "up" ? "text-success" : "text-destructive"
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
