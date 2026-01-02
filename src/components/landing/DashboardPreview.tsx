import { motion } from "framer-motion";
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  PiggyBank,
  ArrowUpRight,
  ArrowDownRight,
  MoreHorizontal
} from "lucide-react";

const statsCards = [
  { 
    title: "Saldo Total", 
    value: "R$ 45.230,00", 
    change: "+12,5%", 
    trend: "up",
    icon: DollarSign 
  },
  { 
    title: "Receitas", 
    value: "R$ 18.450,00", 
    change: "+8,2%", 
    trend: "up",
    icon: TrendingUp 
  },
  { 
    title: "Despesas", 
    value: "R$ 6.320,00", 
    change: "-3,1%", 
    trend: "down",
    icon: TrendingDown 
  },
  { 
    title: "Investimentos", 
    value: "R$ 32.100,00", 
    change: "+15,8%", 
    trend: "up",
    icon: PiggyBank 
  },
];

const recentTransactions = [
  { name: "Mercado Livre", category: "Compras", amount: "-R$ 459,90", date: "Hoje", type: "expense" },
  { name: "Salário", category: "Receita", amount: "+R$ 8.500,00", date: "Ontem", type: "income" },
  { name: "Netflix", category: "Assinaturas", amount: "-R$ 55,90", date: "02 Jan", type: "expense" },
  { name: "Freelance", category: "Receita", amount: "+R$ 2.400,00", date: "01 Jan", type: "income" },
];

export const DashboardPreview = () => {
  return (
    <section id="dashboard" className="py-24 lg:py-32 bg-secondary/30 relative overflow-hidden">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-3xl mx-auto mb-16"
        >
          <span className="inline-block px-4 py-1.5 rounded-full bg-success/10 text-success text-sm font-semibold mb-4">
            Dashboard
          </span>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-display font-bold text-foreground mb-6">
            Visualize suas finanças com{" "}
            <span className="text-gradient-primary">clareza total</span>
          </h2>
          <p className="text-lg text-muted-foreground">
            Dashboard intuitivo e personalizável com todas as informações que você precisa.
          </p>
        </motion.div>

        {/* Dashboard Preview */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="relative"
        >
          {/* Glowing Background */}
          <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-transparent to-accent/20 rounded-3xl blur-3xl" />
          
          {/* Dashboard Container */}
          <div className="relative bg-card border border-border rounded-3xl shadow-xl overflow-hidden">
            {/* Browser Bar */}
            <div className="flex items-center gap-2 px-4 py-3 border-b border-border bg-secondary/50">
              <div className="flex gap-1.5">
                <div className="w-3 h-3 rounded-full bg-destructive/60" />
                <div className="w-3 h-3 rounded-full bg-warning/60" />
                <div className="w-3 h-3 rounded-full bg-success/60" />
              </div>
              <div className="flex-1 flex justify-center">
                <div className="px-4 py-1 rounded-lg bg-background text-sm text-muted-foreground">
                  app.zenith.com.br/dashboard
                </div>
              </div>
            </div>

            {/* Dashboard Content */}
            <div className="p-6 lg:p-8">
              {/* Stats Grid */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6 mb-8">
                {statsCards.map((stat, index) => (
                  <motion.div
                    key={stat.title}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.5, delay: index * 0.1 }}
                    className="p-5 rounded-2xl bg-background border border-border hover:border-primary/30 transition-colors"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                        stat.trend === "up" ? "bg-success/10" : "bg-destructive/10"
                      }`}>
                        <stat.icon className={`w-5 h-5 ${
                          stat.trend === "up" ? "text-success" : "text-destructive"
                        }`} />
                      </div>
                      <span className={`inline-flex items-center text-xs font-medium ${
                        stat.trend === "up" ? "text-success" : "text-destructive"
                      }`}>
                        {stat.trend === "up" ? (
                          <ArrowUpRight className="w-3 h-3 mr-0.5" />
                        ) : (
                          <ArrowDownRight className="w-3 h-3 mr-0.5" />
                        )}
                        {stat.change}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground mb-1">{stat.title}</p>
                    <p className="text-xl lg:text-2xl font-bold text-foreground">{stat.value}</p>
                  </motion.div>
                ))}
              </div>

              {/* Charts and Transactions Row */}
              <div className="grid lg:grid-cols-5 gap-6">
                {/* Chart Placeholder */}
                <div className="lg:col-span-3 p-6 rounded-2xl bg-background border border-border">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="font-display font-bold text-foreground">Fluxo de Caixa</h3>
                    <button className="p-2 rounded-lg hover:bg-secondary transition-colors">
                      <MoreHorizontal className="w-5 h-5 text-muted-foreground" />
                    </button>
                  </div>
                  {/* Fake Chart */}
                  <div className="h-48 flex items-end justify-between gap-2 px-4">
                    {[65, 40, 80, 55, 90, 75, 95, 60, 85, 70, 88, 78].map((height, i) => (
                      <motion.div
                        key={i}
                        initial={{ height: 0 }}
                        whileInView={{ height: `${height}%` }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.6, delay: i * 0.05 }}
                        className={`flex-1 rounded-t-lg ${
                          i === 6 ? "gradient-primary" : "bg-primary/20"
                        }`}
                      />
                    ))}
                  </div>
                  <div className="flex justify-between mt-4 text-xs text-muted-foreground px-4">
                    <span>Jan</span>
                    <span>Fev</span>
                    <span>Mar</span>
                    <span>Abr</span>
                    <span>Mai</span>
                    <span>Jun</span>
                    <span>Jul</span>
                    <span>Ago</span>
                    <span>Set</span>
                    <span>Out</span>
                    <span>Nov</span>
                    <span>Dez</span>
                  </div>
                </div>

                {/* Recent Transactions */}
                <div className="lg:col-span-2 p-6 rounded-2xl bg-background border border-border">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="font-display font-bold text-foreground">Últimas Transações</h3>
                    <a href="#" className="text-sm text-primary hover:underline">Ver todas</a>
                  </div>
                  <div className="space-y-4">
                    {recentTransactions.map((tx, index) => (
                      <motion.div
                        key={index}
                        initial={{ opacity: 0, x: 20 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.4, delay: index * 0.1 }}
                        className="flex items-center justify-between py-3 border-b border-border last:border-0"
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                            tx.type === "income" ? "bg-success/10" : "bg-destructive/10"
                          }`}>
                            {tx.type === "income" ? (
                              <ArrowUpRight className="w-5 h-5 text-success" />
                            ) : (
                              <ArrowDownRight className="w-5 h-5 text-destructive" />
                            )}
                          </div>
                          <div>
                            <p className="font-medium text-foreground">{tx.name}</p>
                            <p className="text-xs text-muted-foreground">{tx.category}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className={`font-semibold ${
                            tx.type === "income" ? "text-success" : "text-foreground"
                          }`}>{tx.amount}</p>
                          <p className="text-xs text-muted-foreground">{tx.date}</p>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
