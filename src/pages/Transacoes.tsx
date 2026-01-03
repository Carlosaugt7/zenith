import { useState } from "react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Search, Filter, ArrowUpRight, ArrowDownLeft, Download } from "lucide-react";
import { motion } from "framer-motion";
import { NovaTransacaoModal } from "@/components/modals/NovaTransacaoModal";
import { FiltroModal } from "@/components/modals/FiltroModal";
import { ExportarModal } from "@/components/modals/ExportarModal";

const transacoes = [
  { id: 1, descricao: "Salário", categoria: "Receita", valor: 8500, tipo: "entrada", data: "01/01/2026", conta: "Nubank" },
  { id: 2, descricao: "Aluguel", categoria: "Moradia", valor: 2200, tipo: "saida", data: "05/01/2026", conta: "Itaú" },
  { id: 3, descricao: "Supermercado", categoria: "Alimentação", valor: 850, tipo: "saida", data: "08/01/2026", conta: "Nubank" },
  { id: 4, descricao: "Freelance", categoria: "Receita Extra", valor: 3200, tipo: "entrada", data: "10/01/2026", conta: "Nubank" },
  { id: 5, descricao: "Academia", categoria: "Saúde", valor: 120, tipo: "saida", data: "10/01/2026", conta: "Nubank" },
  { id: 6, descricao: "Internet", categoria: "Serviços", valor: 150, tipo: "saida", data: "12/01/2026", conta: "Itaú" },
  { id: 7, descricao: "Restaurante", categoria: "Alimentação", valor: 180, tipo: "saida", data: "14/01/2026", conta: "Nubank" },
  { id: 8, descricao: "Dividendos", categoria: "Investimentos", valor: 450, tipo: "entrada", data: "15/01/2026", conta: "XP" },
];

export default function Transacoes() {
  const [novaTransacaoOpen, setNovaTransacaoOpen] = useState(false);
  const [filtroOpen, setFiltroOpen] = useState(false);
  const [exportarOpen, setExportarOpen] = useState(false);
  const [busca, setBusca] = useState("");

  const transacoesFiltradas = transacoes.filter(t => 
    t.descricao.toLowerCase().includes(busca.toLowerCase()) ||
    t.categoria.toLowerCase().includes(busca.toLowerCase())
  );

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
                  <h1 className="text-2xl font-display font-bold text-foreground">Transações</h1>
                  <p className="text-muted-foreground">Visualize e gerencie suas movimentações</p>
                </div>
                <Button 
                  className="gradient-primary text-primary-foreground shadow-primary"
                  onClick={() => setNovaTransacaoOpen(true)}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Nova Transação
                </Button>
              </div>

              {/* Filtros */}
              <Card>
                <CardContent className="p-4">
                  <div className="flex flex-col sm:flex-row gap-4">
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input 
                        placeholder="Buscar transações..." 
                        className="pl-10"
                        value={busca}
                        onChange={(e) => setBusca(e.target.value)}
                      />
                    </div>
                    <Button variant="outline" onClick={() => setFiltroOpen(true)}>
                      <Filter className="h-4 w-4 mr-2" />
                      Filtros
                    </Button>
                    <Button variant="outline" onClick={() => setExportarOpen(true)}>
                      <Download className="h-4 w-4 mr-2" />
                      Exportar
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Lista de Transações */}
              <Card>
                <CardHeader>
                  <CardTitle>Histórico de Transações</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {transacoesFiltradas.map((transacao, index) => (
                      <motion.div
                        key={transacao.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.05 }}
                        className="flex items-center justify-between p-4 rounded-lg bg-muted/50 hover:bg-muted transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-4">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                            transacao.tipo === 'entrada' ? 'bg-success/20 text-success' : 'bg-destructive/20 text-destructive'
                          }`}>
                            {transacao.tipo === 'entrada' ? (
                              <ArrowDownLeft className="h-5 w-5" />
                            ) : (
                              <ArrowUpRight className="h-5 w-5" />
                            )}
                          </div>
                          <div>
                            <p className="font-medium text-foreground">{transacao.descricao}</p>
                            <p className="text-sm text-muted-foreground">{transacao.categoria} • {transacao.conta}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className={`font-semibold ${
                            transacao.tipo === 'entrada' ? 'text-success' : 'text-destructive'
                          }`}>
                            {transacao.tipo === 'entrada' ? '+' : '-'} R$ {transacao.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </p>
                          <p className="text-sm text-muted-foreground">{transacao.data}</p>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </main>
        </div>
      </div>

      <NovaTransacaoModal open={novaTransacaoOpen} onOpenChange={setNovaTransacaoOpen} />
      <FiltroModal open={filtroOpen} onOpenChange={setFiltroOpen} tipo="transacoes" />
      <ExportarModal open={exportarOpen} onOpenChange={setExportarOpen} tipo="transações" />
    </SidebarProvider>
  );
}
