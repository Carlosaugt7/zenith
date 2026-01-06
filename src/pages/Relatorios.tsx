import { useState } from "react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileText, Download, BarChart3, PieChart, TrendingUp, Calendar, Filter } from "lucide-react";
import { motion } from "framer-motion";
import { FiltroModal } from "@/components/modals/FiltroModal";
import { ExportarModal } from "@/components/modals/ExportarModal";
import { toast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const relatorios = [
  { id: 1, nome: "Demonstrativo de Resultados (DRE)", descricao: "Receitas, despesas e lucro do período", icon: BarChart3, cor: "bg-blue-500" },
  { id: 2, nome: "Fluxo de Caixa", descricao: "Entradas e saídas de dinheiro", icon: TrendingUp, cor: "bg-green-500" },
  { id: 3, nome: "Análise por Categoria", descricao: "Gastos divididos por categoria", icon: PieChart, cor: "bg-purple-500" },
  { id: 4, nome: "Balanço Patrimonial", descricao: "Ativos, passivos e patrimônio líquido", icon: FileText, cor: "bg-orange-500" },
  { id: 5, nome: "Extrato Consolidado", descricao: "Todas as movimentações do período", icon: Calendar, cor: "bg-pink-500" },
  { id: 6, nome: "Relatório de Investimentos", descricao: "Performance da carteira", icon: TrendingUp, cor: "bg-cyan-500" },
];

export default function Relatorios() {
  const [filtroOpen, setFiltroOpen] = useState(false);
  const [exportarOpen, setExportarOpen] = useState(false);
  const [relatorioSelecionado, setRelatorioSelecionado] = useState<string>("");

  const { data: summary } = useQuery({
    queryKey: ['reports-summary'],
    queryFn: async () => {
      const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString();
      const { data: transactions } = await supabase
        .from('transactions')
        .select('*')
        .gte('date', startOfMonth);

      const income = transactions?.filter(t => t.type === 'income').reduce((acc, t) => acc + Number(t.amount), 0) || 0;
      const expense = transactions?.filter(t => t.type === 'expense').reduce((acc, t) => acc + Number(t.amount), 0) || 0;
      const balance = income - expense;
      const savingsRate = income > 0 ? Math.round(((income - expense) / income) * 100) : 0;

      return { income, expense, balance, savingsRate };
    }
  });

  const handleExportar = (relatorio: typeof relatorios[0], formato: string) => {
    setRelatorioSelecionado(relatorio.nome);
    toast({
      title: "Exportando relatório",
      description: `${relatorio.nome} em formato ${formato.toUpperCase()}`,
    });
  };

  const handleBaixarHistorico = (nome: string) => {
    toast({
      title: "Download iniciado",
      description: `Baixando ${nome}`,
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
                  <h1 className="text-2xl font-display font-bold text-foreground">Relatórios</h1>
                  <p className="text-muted-foreground">Gere relatórios detalhados das suas finanças</p>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => setFiltroOpen(true)}>
                    <Filter className="h-4 w-4 mr-2" />
                    Filtrar Período
                  </Button>
                </div>
              </div>

              {/* Relatórios Rápidos */}
              <Card>
                <CardHeader>
                  <CardTitle>Resumo do Mês</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 md:grid-cols-4">
                    <div className="p-4 rounded-lg bg-success/10">
                      <p className="text-sm text-muted-foreground">Receitas</p>
                      <p className="text-2xl font-bold text-success">
                        R$ {summary?.income?.toLocaleString('pt-BR') || '0,00'}
                      </p>
                    </div>
                    <div className="p-4 rounded-lg bg-destructive/10">
                      <p className="text-sm text-muted-foreground">Despesas</p>
                      <p className="text-2xl font-bold text-destructive">
                        R$ {summary?.expense?.toLocaleString('pt-BR') || '0,00'}
                      </p>
                    </div>
                    <div className="p-4 rounded-lg bg-primary/10">
                      <p className="text-sm text-muted-foreground">Saldo</p>
                      <p className="text-2xl font-bold text-primary">
                        R$ {summary?.balance?.toLocaleString('pt-BR') || '0,00'}
                      </p>
                    </div>
                    <div className="p-4 rounded-lg bg-accent/10">
                      <p className="text-sm text-muted-foreground">Economia</p>
                      <p className="text-2xl font-bold text-accent">
                        {summary?.savingsRate || 0}%
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Grid de Relatórios */}
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {relatorios.map((relatorio, index) => (
                  <motion.div
                    key={relatorio.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <Card className="hover:shadow-lg transition-shadow h-full">
                      <CardContent className="p-6">
                        <div className="flex items-start gap-4">
                          <div className={`w-12 h-12 rounded-xl ${relatorio.cor} flex items-center justify-center flex-shrink-0`}>
                            <relatorio.icon className="h-6 w-6 text-white" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-foreground mb-1">{relatorio.nome}</h3>
                            <p className="text-sm text-muted-foreground mb-4">{relatorio.descricao}</p>
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                className="flex-1"
                                onClick={() => handleExportar(relatorio, "pdf")}
                              >
                                <Download className="h-4 w-4 mr-1" />
                                PDF
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="flex-1"
                                onClick={() => handleExportar(relatorio, "excel")}
                              >
                                <Download className="h-4 w-4 mr-1" />
                                Excel
                              </Button>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>

              {/* Histórico */}
              <Card>
                <CardHeader>
                  <CardTitle>Relatórios Gerados Recentemente</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {/* Histórico vazio ou dinâmico futuramente */}
                    <div className="text-center py-4 text-muted-foreground">
                      Nenhum relatório gerado recentemente.
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </main>
        </div>
      </div>

      <FiltroModal open={filtroOpen} onOpenChange={setFiltroOpen} tipo="relatorios" />
      <ExportarModal open={exportarOpen} onOpenChange={setExportarOpen} tipo={relatorioSelecionado} />
    </SidebarProvider>
  );
}
