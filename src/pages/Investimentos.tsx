import { useState } from "react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, TrendingUp, TrendingDown, PieChart, BarChart3, Wallet } from "lucide-react";
import { motion } from "framer-motion";
import { NovoInvestimentoModal } from "@/components/modals/NovoInvestimentoModal";
import { toast } from "@/hooks/use-toast";

const investimentos = [
  { id: 1, nome: "Tesouro Selic 2029", tipo: "Renda Fixa", valor: 25000, rentabilidade: 12.5, variacao: 0.8 },
  { id: 2, nome: "CDB Banco Inter", tipo: "Renda Fixa", valor: 15000, rentabilidade: 13.2, variacao: 0.5 },
  { id: 3, nome: "PETR4", tipo: "Ações", valor: 8500, rentabilidade: -2.3, variacao: -1.2 },
  { id: 4, nome: "VALE3", tipo: "Ações", valor: 12000, rentabilidade: 8.7, variacao: 2.1 },
  { id: 5, nome: "IVVB11", tipo: "ETF", valor: 18000, rentabilidade: 15.3, variacao: 0.9 },
  { id: 6, nome: "XPLG11", tipo: "FII", valor: 22000, rentabilidade: 6.8, variacao: -0.3 },
];

const categorias = [
  { nome: "Renda Fixa", valor: 40000, percentual: 40, cor: "bg-blue-500" },
  { nome: "Ações", valor: 20500, percentual: 20, cor: "bg-green-500" },
  { nome: "ETF", valor: 18000, percentual: 18, cor: "bg-purple-500" },
  { nome: "FII", valor: 22000, percentual: 22, cor: "bg-orange-500" },
];

export default function Investimentos() {
  const [novoInvestimentoOpen, setNovoInvestimentoOpen] = useState(false);
  const totalInvestido = investimentos.reduce((acc, inv) => acc + inv.valor, 0);

  const handleVerDetalhes = (inv: typeof investimentos[0]) => {
    toast({
      title: inv.nome,
      description: `Tipo: ${inv.tipo} | Rentabilidade: ${inv.rentabilidade}%`,
    });
  };

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <DashboardSidebar />
        <div className="flex-1 flex flex-col">
          <DashboardHeader />
          <main className="flex-1 p-6 overflow-auto">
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
                        <p className="text-2xl font-bold text-success">+12.4%</p>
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
                        <p className="text-2xl font-bold text-foreground">R$ 12.450</p>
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
                            <p className="font-medium text-foreground">{inv.nome}</p>
                            <p className="text-sm text-muted-foreground">{inv.tipo}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold text-foreground">
                              R$ {inv.valor.toLocaleString('pt-BR')}
                            </p>
                            <div className="flex items-center justify-end gap-1">
                              {inv.variacao >= 0 ? (
                                <TrendingUp className="h-3 w-3 text-success" />
                              ) : (
                                <TrendingDown className="h-3 w-3 text-destructive" />
                              )}
                              <span className={`text-sm ${inv.variacao >= 0 ? 'text-success' : 'text-destructive'}`}>
                                {inv.variacao >= 0 ? '+' : ''}{inv.variacao}%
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
                      {categorias.map((cat) => (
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
    </SidebarProvider>
  );
}
