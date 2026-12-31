import { useState } from "react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { MobileBottomNav } from "@/components/navigation/MobileBottomNav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, TrendingUp, TrendingDown, PieChart, BarChart3, Wallet } from "lucide-react";
import { motion } from "framer-motion";
import { NovoInvestimentoModal } from "@/components/modals/NovoInvestimentoModal";
import { toast } from "@/hooks/use-toast";

import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const categorias = [
  { nome: "Renda Fixa", valor: 0, percentual: 0, cor: "bg-blue-500" },
  { nome: "Ações", valor: 0, percentual: 0, cor: "bg-green-500" },
  { nome: "ETF", valor: 0, percentual: 0, cor: "bg-purple-500" },
  { nome: "FII", valor: 0, percentual: 0, cor: "bg-orange-500" },
];

export default function Investimentos() {
  const [novoInvestimentoOpen, setNovoInvestimentoOpen] = useState(false);

  const { data: investimentos = [] } = useQuery({
    queryKey: ['investments'],
    queryFn: async () => {
      // Assuming 'investments' table exists. If not, this will return empty or error which we catch.
      const { data, error } = await supabase
        .from('investments')
        .select('*');

      if (error) {
        console.error("Erro ao buscar investimentos:", error);
        return [];
      }
      return data;
    }
  });

  const totalInvestido = investimentos.reduce((acc: number, inv: any) => acc + Number(inv.amount || 0), 0);

  // Recalculate categories based on data
  const categoriasAtualizadas = categorias.map(cat => {
    const totalCat = investimentos
      .filter((i: any) => i.type === cat.nome)
      .reduce((acc: number, i: any) => acc + Number(i.amount || 0), 0);
    return {
      ...cat,
      valor: totalCat,
      percentual: totalInvestido > 0 ? Math.round((totalCat / totalInvestido) * 100) : 0
    };
  });

  const handleVerDetalhes = (inv: typeof investimentos[0]) => {
    toast({
      title: inv.nome,
      description: `Tipo: ${inv.type} | Rentabilidade: ${inv.profitability || 0}%`,
    });
  };

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <DashboardSidebar />
        <div className="flex-1 min-w-0 flex flex-col">
          <DashboardHeader />
          <main className="flex-1 p-4 md:p-6 overflow-auto pb-nav">
            <div className="max-w-7xl mx-auto space-y-6">
              {/* Header */}
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-2xl font-display font-bold text-foreground">Investimentos</h1>
                  <p className="text-muted-foreground">Acompanhe sua carteira de investimentos</p>
                </div>
                <Button
                  className="gradient-primary text-primary-foreground shadow-primary"
                  onClick={() => setNovoInvestimentoOpen(true)}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Novo Investimento
                </Button>
              </div>

              {/* Cards de Resumo */}
              <div className="grid gap-4 md:grid-cols-3">
                <Card className="bg-gradient-to-br from-primary/10 to-primary/5">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center">
                        <Wallet className="h-6 w-6 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Total Investido</p>
                        <p className="text-2xl font-bold text-foreground">
                          R$ {totalInvestido.toLocaleString('pt-BR')}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card className="bg-gradient-to-br from-success/10 to-success/5">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-success/20 flex items-center justify-center">
                        <TrendingUp className="h-6 w-6 text-success" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Rentabilidade Total</p>
                        <p className="text-2xl font-bold text-success">0.0%</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card className="bg-gradient-to-br from-accent/10 to-accent/5">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-accent/20 flex items-center justify-center">
                        <BarChart3 className="h-6 w-6 text-accent" />
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Lucro Estimado</p>
                        <p className="text-2xl font-bold text-foreground">R$ 0,00</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="grid gap-6 lg:grid-cols-3">
                {/* Lista de Investimentos */}
                <Card className="lg:col-span-2">
                  <CardHeader>
                    <CardTitle>Meus Investimentos</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {investimentos.map((inv, index) => (
                        <motion.div
                          key={inv.id}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.05 }}
                          className="flex items-center justify-between p-4 rounded-lg bg-muted/50 hover:bg-muted transition-colors cursor-pointer"
                          onClick={() => handleVerDetalhes(inv)}
                        >
                          <div>
                            <p className="font-medium text-foreground">{inv.name}</p>
                            <p className="text-sm text-muted-foreground">{inv.type}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold text-foreground">
                              R$ {Number(inv.amount).toLocaleString('pt-BR')}
                            </p>
                            <div className="flex items-center justify-end gap-1">
                              {/* Variation logic would go here if available in DB */}
                              <span className="text-sm text-muted-foreground">
                                {inv.profitability ? `${inv.profitability}%` : '-'}
                              </span>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Distribuição */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <PieChart className="h-5 w-5" />
                      Distribuição
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {categoriasAtualizadas.map((cat) => (
                        <div key={cat.nome} className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="text-foreground">{cat.nome}</span>
                            <span className="text-muted-foreground">{cat.percentual}%</span>
                          </div>
                          <div className="h-2 bg-muted rounded-full overflow-hidden">
                            <div
                              className={`h-full ${cat.cor} rounded-full`}
                              style={{ width: `${cat.percentual}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </main>
        </div>
      </div>

      <NovoInvestimentoModal open={novoInvestimentoOpen} onOpenChange={setNovoInvestimentoOpen} />
      <MobileBottomNav />
    </SidebarProvider>
  );
}
